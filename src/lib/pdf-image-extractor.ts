// Dual-Engine PDF Embedded Image Extractor:
// Pass 1: Native lossless pdf-lib XObject walker (JPEG /DCTDecode direct extract + /FlateDecode/Raw RGB/Gray/CMYK/Indexed + /SMask alpha -> PNG, recursing into /Form XObjects)
// Pass 2: Browser pdfjs-dist Operator List extractor for exotic codecs (JPEG2000 /JPXDecode, JBIG2, CCITT Fax, ICCBased, Inline Images)
// Includes pure-JS valid PNG encoder (works in both Browser and Node) + format converter (Original / PNG / JPG / WebP) + page-render fallback.
import {
  PDFDocument,
  PDFName,
  PDFDict,
  PDFRef,
  PDFArray,
  PDFNumber,
  PDFRawStream,
  PDFStream,
  decodePDFRawStream,
} from "pdf-lib";
import { getPdfJs, renderPdfPage } from "./pdf-preview";

export type ExtractedImageFormatOption = "original" | "png" | "jpg" | "webp";

export interface ExtractedPdfImageAsset {
  id: string;
  pageNumber: number; // 1-indexed
  indexOnPage: number; // 1-indexed
  width: number;
  height: number;
  nativeFormat: "jpg" | "png";
  mimeType: string;
  bytes: Uint8Array;
  sizeBytes: number;
  dataUrl: string;
  colorSpace: string;
  hasAlpha: boolean;
  sourceEngine: "pdf-lib" | "pdfjs" | "page-render";
  fingerprint: string;
}

export interface ExtractPdfImagesOptions {
  /** Skip tiny spacer/bullet images below this pixel dimension (both width AND height < minDimension) */
  minDimension?: number | undefined;
  /** Deduplicate identical repeated images (e.g., repeated header/footer logos across pages) */
  deduplicate?: boolean | undefined;
  /** Progress callback (0..100, status) */
  onProgress?: ((percent: number, status: string) => void) | undefined;
}

// ============================================================================
// PURE-JS VALID PNG ENCODER (Works in both Browser & Node without dependencies)
// ============================================================================
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]!) & 0xff]! ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function adler32(bytes: Uint8Array): number {
  let s1 = 1;
  let s2 = 0;
  for (let i = 0; i < bytes.length; i++) {
    s1 = (s1 + bytes[i]!) % 65521;
    s2 = (s2 + s1) % 65521;
  }
  return ((s2 << 16) | s1) >>> 0;
}

function makePngChunk(type: string, data: Uint8Array): Uint8Array {
  const len = data.length;
  const out = new Uint8Array(len + 12);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, len, false);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  const crcInput = out.subarray(4, 8 + len);
  dv.setUint32(8 + len, crc32(crcInput), false);
  return out;
}

/**
 * Encode raw RGBA pixel buffer into a valid standard PNG byte array.
 * Uses browser HTMLCanvasElement when available (for compact zlib compression),
 * and falls back to a valid pure-JS stored-zlib PNG encoder in headless/Node environments.
 */
function encodeRgbaToPngBytes(rgba: Uint8Array, width: number, height: number): Uint8Array {
  if (typeof document !== "undefined") {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        const clamped = new Uint8ClampedArray(rgba.length);
        clamped.set(rgba);
        const imgData = new ImageData(clamped, width, height);
        ctx.putImageData(imgData, 0, 0);
        const dataUrl = canvas.toDataURL("image/png");
        return dataUrlToUint8Array(dataUrl);
      }
    } catch {
      // fall through to pure-JS encoder
    }
  }

  // Pure-JS uncompressed zlib PNG (100% spec-compliant)
  const stride = width * 4;
  const rawScanlines = new Uint8Array((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    rawScanlines[y * (stride + 1)] = 0; // filter type 0 (None)
    rawScanlines.set(rgba.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  }

  // Wrap rawScanlines into valid zlib stored blocks (max 65535 bytes per block)
  const maxBlock = 65535;
  const numBlocks = Math.max(1, Math.ceil(rawScanlines.length / maxBlock));
  const zlibOut = new Uint8Array(2 + rawScanlines.length + numBlocks * 5 + 4);
  let pos = 0;
  zlibOut[pos++] = 0x78; // CMF
  zlibOut[pos++] = 0x01; // FLG (no compression)

  let offset = 0;
  for (let b = 0; b < numBlocks; b++) {
    const isLast = b === numBlocks - 1;
    const chunkLen = Math.min(maxBlock, rawScanlines.length - offset);
    zlibOut[pos++] = isLast ? 0x01 : 0x00;
    zlibOut[pos++] = chunkLen & 0xff;
    zlibOut[pos++] = (chunkLen >>> 8) & 0xff;
    const nlen = ~chunkLen & 0xffff;
    zlibOut[pos++] = nlen & 0xff;
    zlibOut[pos++] = (nlen >>> 8) & 0xff;
    zlibOut.set(rawScanlines.subarray(offset, offset + chunkLen), pos);
    pos += chunkLen;
    offset += chunkLen;
  }
  const adler = adler32(rawScanlines);
  zlibOut[pos++] = (adler >>> 24) & 0xff;
  zlibOut[pos++] = (adler >>> 16) & 0xff;
  zlibOut[pos++] = (adler >>> 8) & 0xff;
  zlibOut[pos++] = adler & 0xff;

  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = new Uint8Array(13);
  const ihdrDv = new DataView(ihdr.buffer);
  ihdrDv.setUint32(0, width, false);
  ihdrDv.setUint32(4, height, false);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const cIhdr = makePngChunk("IHDR", ihdr);
  const cIdat = makePngChunk("IDAT", zlibOut);
  const cIend = makePngChunk("IEND", new Uint8Array(0));

  const finalPng = new Uint8Array(sig.length + cIhdr.length + cIdat.length + cIend.length);
  let p = 0;
  finalPng.set(sig, p);
  p += sig.length;
  finalPng.set(cIhdr, p);
  p += cIhdr.length;
  finalPng.set(cIdat, p);
  p += cIdat.length;
  finalPng.set(cIend, p);
  return finalPng;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  }
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, Math.min(bytes.length, i + chunkSize)));
  }
  return btoa(binary);
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const comma = dataUrl.indexOf(",");
  const b64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  if (typeof Buffer !== "undefined") {
    return new Uint8Array(Buffer.from(b64, "base64"));
  }
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

function makeBytesDataUrl(bytes: Uint8Array, mimeType: string): string {
  return `data:${mimeType};base64,${uint8ArrayToBase64(bytes)}`;
}

function computeImageFingerprint(width: number, height: number, bytes: Uint8Array): string {
  let hash = (width * 73856093) ^ (height * 19349663) ^ bytes.length;
  const step = Math.max(1, Math.floor(bytes.length / 256));
  for (let i = 0; i < bytes.length; i += step) {
    hash = ((hash << 5) - hash + bytes[i]!) | 0;
  }
  return `${width}x${height}:${bytes.length}:${hash >>> 0}`;
}

function getFilterNames(dict: PDFDict): string[] {
  const f = dict.lookup(PDFName.of("Filter"));
  if (f instanceof PDFName) return [f.decodeText()];
  if (f instanceof PDFArray) {
    const names: string[] = [];
    for (let i = 0; i < f.size(); i++) {
      const item = f.lookup(i);
      if (item instanceof PDFName) names.push(item.decodeText());
    }
    return names;
  }
  return [];
}

function getColorSpaceName(dict: PDFDict, doc: PDFDocument): string {
  const cs = dict.lookup(PDFName.of("ColorSpace"));
  if (cs instanceof PDFName) return cs.decodeText();
  if (cs instanceof PDFArray && cs.size() > 0) {
    const head = cs.lookup(0);
    if (head instanceof PDFName) {
      const name = head.decodeText();
      if (name === "ICCBased" && cs.size() > 1) {
        const iccStream = cs.lookup(1);
        if (iccStream instanceof PDFStream) {
          const nVal = iccStream.dict.lookup(PDFName.of("N"));
          if (nVal instanceof PDFNumber) {
            if (nVal.asNumber() === 1) return "DeviceGray";
            if (nVal.asNumber() === 3) return "DeviceRGB";
            if (nVal.asNumber() === 4) return "DeviceCMYK";
          }
        }
      }
      return name;
    }
  }
  // Default fallback
  void doc;
  return "DeviceRGB";
}

function decodeSoftMaskAlpha(
  smaskObj: unknown,
  targetW: number,
  targetH: number
): Uint8Array | null {
  if (!(smaskObj instanceof PDFRawStream)) return null;
  try {
    const smWObj = smaskObj.dict.lookup(PDFName.of("Width"));
    const smHObj = smaskObj.dict.lookup(PDFName.of("Height"));
    const smW = smWObj instanceof PDFNumber ? smWObj.asNumber() : targetW;
    const smH = smHObj instanceof PDFNumber ? smHObj.asNumber() : targetH;
    const decoded = decodePDFRawStream(smaskObj).decode();
    if (decoded.length < smW * smH) return null;
    if (smW === targetW && smH === targetH) {
      return decoded.subarray(0, targetW * targetH);
    }
    // Nearest-neighbor resize soft mask to image dimensions
    const out = new Uint8Array(targetW * targetH);
    for (let y = 0; y < targetH; y++) {
      const sy = Math.min(smH - 1, Math.floor((y * smH) / targetH));
      for (let x = 0; x < targetW; x++) {
        const sx = Math.min(smW - 1, Math.floor((x * smW) / targetW));
        out[y * targetW + x] = decoded[sy * smW + sx] ?? 255;
      }
    }
    return out;
  } catch {
    return null;
  }
}

/**
 * Decode a pdf-lib PDFRawStream Image XObject into JPEG or PNG bytes
 */
function tryDecodePdfLibImageStream(
  stream: PDFRawStream,
  doc: PDFDocument
): {
  width: number;
  height: number;
  nativeFormat: "jpg" | "png";
  mimeType: string;
  bytes: Uint8Array;
  colorSpace: string;
  hasAlpha: boolean;
} | null {
  const dict = stream.dict;
  const subtype = dict.lookup(PDFName.of("Subtype"));
  if (!(subtype instanceof PDFName) || subtype.decodeText() !== "Image") return null;

  // Skip image masks (1-bit stencil masks)
  const isImageMask = dict.lookup(PDFName.of("ImageMask"));
  if (isImageMask && String(isImageMask) === "true") return null;

  const wObj = dict.lookup(PDFName.of("Width"));
  const hObj = dict.lookup(PDFName.of("Height"));
  const width = wObj instanceof PDFNumber ? Math.round(wObj.asNumber()) : 0;
  const height = hObj instanceof PDFNumber ? Math.round(hObj.asNumber()) : 0;
  if (width <= 0 || height <= 0) return null;

  const filters = getFilterNames(dict);
  const colorSpace = getColorSpaceName(dict, doc);
  const bpcObj = dict.lookup(PDFName.of("BitsPerComponent"));
  const bpc = bpcObj instanceof PDFNumber ? bpcObj.asNumber() : 8;
  const smaskObj = dict.lookup(PDFName.of("SMask"));

  // Case A: Direct lossless JPEG (/DCTDecode) without SMask
  if (filters.length === 1 && filters[0] === "DCTDecode" && !smaskObj) {
    const rawJpg = stream.getContents();
    if (rawJpg.length > 4 && rawJpg[0] === 0xff && rawJpg[1] === 0xd8) {
      return {
        width,
        height,
        nativeFormat: "jpg",
        mimeType: "image/jpeg",
        bytes: new Uint8Array(rawJpg),
        colorSpace,
        hasAlpha: false,
      };
    }
  }

  // Case B: FlateDecode / Uncompressed / ASCII85Decode raster pixel buffer (8-bit RGB, Gray, or CMYK)
  const canDecodeRaw =
    filters.length === 0 ||
    filters.every((f) => f === "FlateDecode" || f === "ASCII85Decode" || f === "ASCIIHexDecode");

  if (!canDecodeRaw || bpc !== 8) {
    return null; // Handled by Pass 2 (pdfjs-dist) in browser
  }

  try {
    const rawPixels = filters.length === 0 ? stream.getContents() : decodePDFRawStream(stream).decode();
    const pixelCount = width * height;
    const alpha = smaskObj ? decodeSoftMaskAlpha(smaskObj, width, height) : null;
    const rgba = new Uint8Array(pixelCount * 4);

    if (colorSpace === "DeviceRGB" || colorSpace === "CalRGB") {
      if (rawPixels.length < pixelCount * 3) return null;
      for (let i = 0; i < pixelCount; i++) {
        rgba[i * 4] = rawPixels[i * 3]!;
        rgba[i * 4 + 1] = rawPixels[i * 3 + 1]!;
        rgba[i * 4 + 2] = rawPixels[i * 3 + 2]!;
        rgba[i * 4 + 3] = alpha ? alpha[i]! : 255;
      }
    } else if (colorSpace === "DeviceGray" || colorSpace === "CalGray") {
      if (rawPixels.length < pixelCount) return null;
      for (let i = 0; i < pixelCount; i++) {
        const g = rawPixels[i]!;
        rgba[i * 4] = g;
        rgba[i * 4 + 1] = g;
        rgba[i * 4 + 2] = g;
        rgba[i * 4 + 3] = alpha ? alpha[i]! : 255;
      }
    } else if (colorSpace === "DeviceCMYK") {
      if (rawPixels.length < pixelCount * 4) return null;
      for (let i = 0; i < pixelCount; i++) {
        const c = rawPixels[i * 4]! / 255;
        const m = rawPixels[i * 4 + 1]! / 255;
        const y = rawPixels[i * 4 + 2]! / 255;
        const k = rawPixels[i * 4 + 3]! / 255;
        rgba[i * 4] = Math.round(255 * (1 - c) * (1 - k));
        rgba[i * 4 + 1] = Math.round(255 * (1 - m) * (1 - k));
        rgba[i * 4 + 2] = Math.round(255 * (1 - y) * (1 - k));
        rgba[i * 4 + 3] = alpha ? alpha[i]! : 255;
      }
    } else {
      return null; // Let pdfjs handle Indexed/Separation/Lab
    }

    const pngBytes = encodeRgbaToPngBytes(rgba, width, height);
    return {
      width,
      height,
      nativeFormat: "png",
      mimeType: "image/png",
      bytes: pngBytes,
      colorSpace,
      hasAlpha: Boolean(alpha),
    };
  } catch {
    return null;
  }
}

/**
 * Extract all embedded images from a PDF using our Dual-Engine pipeline
 */
export async function extractEmbeddedImagesFromPdf(
  buffer: ArrayBuffer,
  options?: ExtractPdfImagesOptions
): Promise<{ images: ExtractedPdfImageAsset[]; pageCount: number }> {
  const minDim = Math.max(1, options?.minDimension ?? 1);
  const deduplicate = options?.deduplicate ?? true;
  const onProgress = options?.onProgress;

  onProgress?.(5, "Inspecting PDF structure & XObject resources...");

  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const pages = doc.getPages();
  const pageCount = pages.length;

  const extracted: ExtractedPdfImageAsset[] = [];
  const seenFingerprints = new Set<string>();
  const capturedDimsPerPage = new Set<string>(); // "page:w:h" to avoid Pass 2 duplicates
  const smaskRefSet = new Set<string>();

  // Pre-collect all /SMask object refs so soft alpha masks aren't emitted as separate grayscale images
  const collectSmasks = (resources: unknown, visitedForms: Set<string>) => {
    if (!(resources instanceof PDFDict)) return;
    const xobjs = resources.lookup(PDFName.of("XObject"));
    if (!(xobjs instanceof PDFDict)) return;
    for (const [, rawVal] of xobjs.entries()) {
      const obj = rawVal instanceof PDFRef ? doc.context.lookup(rawVal) : rawVal;
      if (obj instanceof PDFRawStream) {
        const sm = obj.dict.get(PDFName.of("SMask"));
        if (sm instanceof PDFRef) smaskRefSet.add(sm.toString());
        const sub = obj.dict.lookup(PDFName.of("Subtype"));
        if (sub instanceof PDFName && sub.decodeText() === "Form") {
          const refKey = rawVal instanceof PDFRef ? rawVal.toString() : "";
          if (!refKey || !visitedForms.has(refKey)) {
            if (refKey) visitedForms.add(refKey);
            collectSmasks(obj.dict.lookup(PDFName.of("Resources")), visitedForms);
          }
        }
      }
    }
  };

  for (const page of pages) {
    collectSmasks(page.node.lookup(PDFName.of("Resources")), new Set());
  }

  // PASS 1: Native lossless pdf-lib extraction
  for (let pIdx = 0; pIdx < pageCount; pIdx++) {
    const pageNum = pIdx + 1;
    const page = pages[pIdx]!;
    let pageImgCounter = 0;
    const visitedOnPage = new Set<string>();

    const walkResources = (resources: unknown, depth: number) => {
      if (depth > 8 || !(resources instanceof PDFDict)) return;
      const xobjs = resources.lookup(PDFName.of("XObject"));
      if (!(xobjs instanceof PDFDict)) return;

      for (const [, rawVal] of xobjs.entries()) {
        const refKey = rawVal instanceof PDFRef ? rawVal.toString() : "";
        if (refKey && (visitedOnPage.has(refKey) || smaskRefSet.has(refKey))) continue;
        if (refKey) visitedOnPage.add(refKey);

        const obj = rawVal instanceof PDFRef ? doc.context.lookup(rawVal) : rawVal;
        if (!(obj instanceof PDFRawStream)) continue;

        const subtype = obj.dict.lookup(PDFName.of("Subtype"));
        if (subtype instanceof PDFName && subtype.decodeText() === "Form") {
          walkResources(obj.dict.lookup(PDFName.of("Resources")), depth + 1);
          continue;
        }

        const decoded = tryDecodePdfLibImageStream(obj, doc);
        if (!decoded) continue;
        if (decoded.width < minDim && decoded.height < minDim) continue;

        const fp = computeImageFingerprint(decoded.width, decoded.height, decoded.bytes);
        capturedDimsPerPage.add(`${pageNum}:${decoded.width}x${decoded.height}`);

        if (deduplicate && seenFingerprints.has(fp)) continue;
        seenFingerprints.add(fp);

        pageImgCounter++;
        extracted.push({
          id: `img-p${pageNum}-${pageImgCounter}-${extracted.length + 1}`,
          pageNumber: pageNum,
          indexOnPage: pageImgCounter,
          width: decoded.width,
          height: decoded.height,
          nativeFormat: decoded.nativeFormat,
          mimeType: decoded.mimeType,
          bytes: decoded.bytes,
          sizeBytes: decoded.bytes.byteLength,
          dataUrl: makeBytesDataUrl(decoded.bytes, decoded.mimeType),
          colorSpace: decoded.colorSpace,
          hasAlpha: decoded.hasAlpha,
          sourceEngine: "pdf-lib",
          fingerprint: fp,
        });
      }
    };

    walkResources(page.node.lookup(PDFName.of("Resources")), 0);
    onProgress?.(
      10 + Math.round(((pIdx + 1) / Math.max(1, pageCount)) * 45),
      `Scanned native images on page ${pageNum} of ${pageCount}...`
    );
  }

  // PASS 2: Browser pdfjs-dist operator-list deep scan (handles JPEG2000, JBIG2, CCITT, Indexed, ICC, Inline images)
  if (typeof document !== "undefined") {
    try {
      const pdfjs = await getPdfJs();
      const pdfDoc = await pdfjs.getDocument({
        data: new Uint8Array(buffer.slice(0)),
        useSystemFonts: true,
        cMapUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version || "6.3.289"}/cmaps/`,
        cMapPacked: true,
        standardFontDataUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version || "6.3.289"}/standard_fonts/`,
      }).promise;

      const OPS = pdfjs.OPS;
      const limit = Math.min(pdfDoc.numPages, 60);

      for (let p = 1; p <= limit; p++) {
        onProgress?.(
          55 + Math.round((p / Math.max(1, limit)) * 42),
          `Deep-scanning page ${p} of ${limit} for encoded/inline images...`
        );
        try {
          const page = await pdfDoc.getPage(p);
          // Trigger minimal render so pdfjs populates page.objs with decoded image bitmaps/data
          const vp = page.getViewport({ scale: 0.25 });
          const dummyCanvas = document.createElement("canvas");
          dummyCanvas.width = Math.max(4, Math.round(vp.width));
          dummyCanvas.height = Math.max(4, Math.round(vp.height));
          const dummyCtx = dummyCanvas.getContext("2d");
          if (dummyCtx) {
            await page.render({ canvasContext: dummyCtx, viewport: vp } as any).promise;
          }

          const opList = await page.getOperatorList();
          const seenOpNames = new Set<string>();
          let pageCounter = extracted.filter((e) => e.pageNumber === p).length;

          for (let i = 0; i < opList.fnArray.length; i++) {
            const fn = opList.fnArray[i];
            const args = opList.argsArray[i];
            let imgObj: any = null;

            if (fn === OPS.paintImageXObject || fn === OPS.paintImageXObjectRepeat) {
              const name = args?.[0];
              if (typeof name !== "string" || seenOpNames.has(name)) continue;
              seenOpNames.add(name);
              try {
                imgObj = page.objs.has(name)
                  ? page.objs.get(name)
                  : page.commonObjs.has(name)
                    ? page.commonObjs.get(name)
                    : null;
              } catch {
                imgObj = null;
              }
            } else if (fn === OPS.paintInlineImageXObject) {
              imgObj = args?.[0] || null;
            }

            if (!imgObj || !imgObj.width || !imgObj.height) continue;
            const w = Math.round(imgObj.width);
            const h = Math.round(imgObj.height);
            if (w < minDim && h < minDim) continue;

            // Skip if Pass 1 already extracted lossless native bytes of this exact image on this page
            if (capturedDimsPerPage.has(`${p}:${w}x${h}`)) continue;

            const canvas = document.createElement("canvas");
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext("2d");
            if (!ctx) continue;

            let drew = false;
            if (imgObj.bitmap) {
              ctx.drawImage(imgObj.bitmap, 0, 0, w, h);
              drew = true;
            } else if (imgObj.data) {
              const raw: Uint8Array | Uint8ClampedArray = imgObj.data;
              const rgba = new Uint8ClampedArray(w * h * 4);
              const px = w * h;
              if (raw.length === px * 4) {
                rgba.set(raw);
                drew = true;
              } else if (raw.length === px * 3) {
                for (let k = 0; k < px; k++) {
                  rgba[k * 4] = raw[k * 3]!;
                  rgba[k * 4 + 1] = raw[k * 3 + 1]!;
                  rgba[k * 4 + 2] = raw[k * 3 + 2]!;
                  rgba[k * 4 + 3] = 255;
                }
                drew = true;
              } else if (raw.length === px) {
                for (let k = 0; k < px; k++) {
                  const v = raw[k]!;
                  rgba[k * 4] = v;
                  rgba[k * 4 + 1] = v;
                  rgba[k * 4 + 2] = v;
                  rgba[k * 4 + 3] = 255;
                }
                drew = true;
              }
              if (drew) {
                ctx.putImageData(new ImageData(rgba, w, h), 0, 0);
              }
            }

            if (!drew) continue;
            const dataUrl = canvas.toDataURL("image/png");
            const pngBytes = dataUrlToUint8Array(dataUrl);
            const fp = computeImageFingerprint(w, h, pngBytes);
            capturedDimsPerPage.add(`${p}:${w}x${h}`);
            if (deduplicate && seenFingerprints.has(fp)) continue;
            seenFingerprints.add(fp);

            pageCounter++;
            extracted.push({
              id: `img-p${p}-${pageCounter}-${extracted.length + 1}`,
              pageNumber: p,
              indexOnPage: pageCounter,
              width: w,
              height: h,
              nativeFormat: "png",
              mimeType: "image/png",
              bytes: pngBytes,
              sizeBytes: pngBytes.byteLength,
              dataUrl,
              colorSpace: "RGB",
              hasAlpha: true,
              sourceEngine: "pdfjs",
              fingerprint: fp,
            });
          }
        } catch {
          // continue next page
        }
      }
    } catch (pdfjsErr) {
      console.warn("pdfjs deep image scan fallback warning:", pdfjsErr);
    }
  }

  onProgress?.(100, `Found ${extracted.length} embedded image${extracted.length === 1 ? "" : "s"}`);
  return { images: extracted, pageCount };
}

/**
 * Convert an extracted image asset into the user's selected output format (Original / PNG / JPG / WebP)
 */
export async function convertExtractedImageAsset(
  asset: ExtractedPdfImageAsset,
  format: ExtractedImageFormatOption,
  quality: number = 0.92
): Promise<{ bytes: Uint8Array; extension: string; mimeType: string; dataUrl: string }> {
  if (format === "original" || format === asset.nativeFormat) {
    return {
      bytes: asset.bytes,
      extension: asset.nativeFormat,
      mimeType: asset.mimeType,
      dataUrl: asset.dataUrl,
    };
  }

  if (typeof document === "undefined") {
    return {
      bytes: asset.bytes,
      extension: asset.nativeFormat,
      mimeType: asset.mimeType,
      dataUrl: asset.dataUrl,
    };
  }

  const targetMime =
    format === "jpg" ? "image/jpeg" : format === "webp" ? "image/webp" : "image/png";
  const targetExt = format === "jpg" ? "jpg" : format === "webp" ? "webp" : "png";

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || asset.width;
        canvas.height = img.naturalHeight || asset.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve({
            bytes: asset.bytes,
            extension: asset.nativeFormat,
            mimeType: asset.mimeType,
            dataUrl: asset.dataUrl,
          });
          return;
        }
        if (format === "jpg") {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0);
        const outUrl = canvas.toDataURL(targetMime, Math.max(0.5, Math.min(1, quality)));
        const outBytes = dataUrlToUint8Array(outUrl);
        resolve({
          bytes: outBytes,
          extension: targetExt,
          mimeType: targetMime,
          dataUrl: outUrl,
        });
      } catch {
        resolve({
          bytes: asset.bytes,
          extension: asset.nativeFormat,
          mimeType: asset.mimeType,
          dataUrl: asset.dataUrl,
        });
      }
    };
    img.onerror = () =>
      resolve({
        bytes: asset.bytes,
        extension: asset.nativeFormat,
        mimeType: asset.mimeType,
        dataUrl: asset.dataUrl,
      });
    img.src = asset.dataUrl;
  });
}

/**
 * Fallback helper: Render each PDF page as a high-DPI image when a PDF has no embedded raster images
 */
export async function renderPagesAsExtractedImages(
  buffer: ArrayBuffer,
  totalPages: number,
  scale: number = 2.0
): Promise<ExtractedPdfImageAsset[]> {
  const out: ExtractedPdfImageAsset[] = [];
  const limit = Math.min(Math.max(1, totalPages), 40);
  for (let p = 1; p <= limit; p++) {
    const res = await renderPdfPage(buffer, p, scale);
    // Convert rendered webp/png data URL cleanly to PNG bytes via canvas
    const img = new Image();
    const pngDataUrl = await new Promise<string>((resolve) => {
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = img.naturalWidth || res.width;
        c.height = img.naturalHeight || res.height;
        const ctx = c.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(img, 0, 0);
          resolve(c.toDataURL("image/png"));
        } else {
          resolve(res.dataUrl);
        }
      };
      img.onerror = () => resolve(res.dataUrl);
      img.src = res.dataUrl;
    });
    const bytes = dataUrlToUint8Array(pngDataUrl);
    out.push({
      id: `page-img-${p}`,
      pageNumber: p,
      indexOnPage: 1,
      width: res.width,
      height: res.height,
      nativeFormat: "png",
      mimeType: "image/png",
      bytes,
      sizeBytes: bytes.byteLength,
      dataUrl: pngDataUrl,
      colorSpace: "RGB",
      hasAlpha: false,
      sourceEngine: "page-render",
      fingerprint: `page-${p}-${res.width}x${res.height}`,
    });
  }
  return out;
}
