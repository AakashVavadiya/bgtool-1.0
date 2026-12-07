// Multi-format image-to-PDF engine: PNG, WebP, HEIC/HEIF, SVG, Multi-Page TIFF (Baseline 6.0 + PackBits + LZW), and JPG.
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { extractEmbeddedImagesFromBinary } from "./zip-and-ole";
import { resolvePageDimensions, toWinAnsiSafe } from "./pdf-layout-builder";
import type { ToPdfConversionResult, ToPdfOptions } from "./types";

export interface DecodedRgbaFrame {
  width: number;
  height: number;
  rgba: Uint8ClampedArray;
}

/** Decompress TIFF PackBits RLE (Compression tag 32773) */
function decodePackBits(src: Uint8Array, expectedLen: number): Uint8Array {
  const out = new Uint8Array(expectedLen);
  let i = 0;
  let o = 0;
  while (i < src.length && o < expectedLen) {
    const raw = src[i++]!;
    const n = raw > 127 ? raw - 256 : raw;
    if (n >= 0) {
      const count = n + 1;
      for (let k = 0; k < count && i < src.length && o < expectedLen; k++) {
        out[o++] = src[i++]!;
      }
    } else if (n !== -128) {
      const count = 1 - n;
      const val = i < src.length ? src[i++]! : 0;
      for (let k = 0; k < count && o < expectedLen; k++) {
        out[o++] = val;
      }
    }
  }
  return out;
}

/** Decompress TIFF LZW (Compression tag 5, MSB-first per TIFF 6.0 Section 13) */
function decodeTiffLzw(src: Uint8Array, expectedLen: number): Uint8Array {
  const CLEAR = 256;
  const EOI = 257;
  const out = new Uint8Array(expectedLen);
  let outPos = 0;

  let bitPos = 0;
  const readCode = (bitLen: number): number => {
    let code = 0;
    for (let b = 0; b < bitLen; b++) {
      const byteIdx = bitPos >> 3;
      const bitIdx = 7 - (bitPos & 7);
      bitPos++;
      if (byteIdx >= src.length) return EOI;
      code = (code << 1) | ((src[byteIdx]! >> bitIdx) & 1);
    }
    return code;
  };

  let table: Uint8Array[] = [];
  let codeSize = 9;
  const resetTable = () => {
    table = new Array(258);
    for (let i = 0; i < 256; i++) table[i] = new Uint8Array([i]);
    table[CLEAR] = new Uint8Array(0);
    table[EOI] = new Uint8Array(0);
    codeSize = 9;
  };
  resetTable();

  let prevEntry: Uint8Array | null = null;
  while (outPos < expectedLen) {
    const code = readCode(codeSize);
    if (code === EOI) break;
    if (code === CLEAR) {
      resetTable();
      prevEntry = null;
      continue;
    }

    let entry: Uint8Array;
    if (code < table.length && table[code]) {
      entry = table[code]!;
    } else if (code === table.length && prevEntry) {
      entry = new Uint8Array(prevEntry.length + 1);
      entry.set(prevEntry);
      entry[prevEntry.length] = prevEntry[0]!;
    } else {
      break;
    }

    const take = Math.min(entry.length, expectedLen - outPos);
    out.set(entry.subarray(0, take), outPos);
    outPos += take;

    if (prevEntry && table.length < 4096) {
      const next = new Uint8Array(prevEntry.length + 1);
      next.set(prevEntry);
      next[prevEntry.length] = entry[0]!;
      table.push(next);
      // TIFF LZW bumps codeSize one code earlier than GIF (at 511, 1023, 2047)
      if (table.length === 511) codeSize = 10;
      else if (table.length === 1023) codeSize = 11;
      else if (table.length === 2047) codeSize = 12;
    }
    prevEntry = entry;
  }

  return out;
}

/**
 * Pure TypeScript Multi-Page Baseline TIFF 6.0 decoder.
 * Supports Little-Endian (II) and Big-Endian (MM), multi-IFD chained pages,
 * Uncompressed (1), LZW (5), PackBits (32773), 1-bit B&W, 8-bit Grayscale, Palette, RGB, and RGBA.
 */
export function decodeMultiPageTiff(buffer: ArrayBuffer): DecodedRgbaFrame[] {
  const bytes = new Uint8Array(buffer);
  if (bytes.length < 8) throw new Error("Invalid TIFF file (too small).");

  const isLE = bytes[0] === 0x49 && bytes[1] === 0x49;
  const isBE = bytes[0] === 0x4d && bytes[1] === 0x4d;
  if (!isLE && !isBE) throw new Error("Invalid TIFF byte-order header.");

  const view = new DataView(buffer);
  const magic = view.getUint16(2, isLE);
  if (magic !== 42) throw new Error(`Unsupported TIFF version (${magic}).`);

  const readValues = (type: number, count: number, valFieldOff: number): number[] => {
    const typeSize =
      type === 1 || type === 2 || type === 6 || type === 7
        ? 1
        : type === 3 || type === 8
          ? 2
          : type === 4 || type === 9 || type === 11
            ? 4
            : type === 5 || type === 10 || type === 12
              ? 8
              : 1;
    const totalBytes = typeSize * count;
    const baseOff = totalBytes <= 4 ? valFieldOff : view.getUint32(valFieldOff, isLE);
    const out: number[] = [];
    for (let i = 0; i < count; i++) {
      const o = baseOff + i * typeSize;
      if (o + typeSize > bytes.length) break;
      if (type === 1) out.push(bytes[o]!);
      else if (type === 3) out.push(view.getUint16(o, isLE));
      else if (type === 4) out.push(view.getUint32(o, isLE));
      else if (type === 5) {
        const num = view.getUint32(o, isLE);
        const den = view.getUint32(o + 4, isLE) || 1;
        out.push(num / den);
      } else out.push(bytes[o]!);
    }
    return out;
  };

  const frames: DecodedRgbaFrame[] = [];
  let ifdOffset = view.getUint32(4, isLE);
  const visited = new Set<number>();

  while (ifdOffset > 0 && ifdOffset + 2 <= bytes.length && !visited.has(ifdOffset) && frames.length < 100) {
    visited.add(ifdOffset);
    const numEntries = view.getUint16(ifdOffset, isLE);
    let width = 0;
    let height = 0;
    let bitsPerSample = [8];
    let compression = 1;
    let photometric = 2;
    let stripOffsets: number[] = [];
    let samplesPerPixel = 1;
    let rowsPerStrip = 0;
    let stripByteCounts: number[] = [];
    let predictor = 1;
    let colorMap: number[] = [];

    for (let e = 0; e < numEntries; e++) {
      const entryOff = ifdOffset + 2 + e * 12;
      if (entryOff + 12 > bytes.length) break;
      const tag = view.getUint16(entryOff, isLE);
      const type = view.getUint16(entryOff + 2, isLE);
      const count = view.getUint32(entryOff + 4, isLE);
      const vals = readValues(type, count, entryOff + 8);

      if (tag === 256) width = vals[0] || 0;
      else if (tag === 257) height = vals[0] || 0;
      else if (tag === 258) bitsPerSample = vals.length > 0 ? vals : [8];
      else if (tag === 259) compression = vals[0] || 1;
      else if (tag === 262) photometric = vals[0] ?? 2;
      else if (tag === 273) stripOffsets = vals;
      else if (tag === 277) samplesPerPixel = vals[0] || 1;
      else if (tag === 278) rowsPerStrip = vals[0] || height;
      else if (tag === 279) stripByteCounts = vals;
      else if (tag === 317) predictor = vals[0] || 1;
      else if (tag === 320) colorMap = vals;
    }

    const nextOffPos = ifdOffset + 2 + numEntries * 12;
    ifdOffset = nextOffPos + 4 <= bytes.length ? view.getUint32(nextOffPos, isLE) : 0;

    if (width <= 0 || height <= 0 || stripOffsets.length === 0) continue;
    if (rowsPerStrip <= 0 || rowsPerStrip > height) rowsPerStrip = height;

    const bps = bitsPerSample[0] || 8;
    const rowByteSize = bps === 1 ? Math.ceil((width * samplesPerPixel) / 8) : width * samplesPerPixel;
    const rawPixels = new Uint8Array(rowByteSize * height);
    let destRow = 0;

    for (let s = 0; s < stripOffsets.length && destRow < height; s++) {
      const sOff = stripOffsets[s]!;
      const stripRows = Math.min(rowsPerStrip, height - destRow);
      const expectedStripBytes = stripRows * rowByteSize;
      const sLen = stripByteCounts[s] || Math.min(expectedStripBytes, bytes.length - sOff);
      if (sOff >= bytes.length) break;
      const slice = bytes.subarray(sOff, Math.min(bytes.length, sOff + sLen));

      let decoded: Uint8Array;
      if (compression === 1) {
        decoded = slice;
      } else if (compression === 32773) {
        decoded = decodePackBits(slice, expectedStripBytes);
      } else if (compression === 5) {
        decoded = decodeTiffLzw(slice, expectedStripBytes);
      } else {
        throw new Error(`Unsupported TIFF compression scheme (${compression}). Supported: Uncompressed, PackBits, LZW.`);
      }

      // Undo Horizontal Differencing Predictor (Tag 317 = 2)
      if (predictor === 2 && bps === 8) {
        decoded = new Uint8Array(decoded);
        for (let r = 0; r < stripRows; r++) {
          const rStart = r * rowByteSize;
          for (let x = samplesPerPixel; x < rowByteSize; x++) {
            decoded[rStart + x] = (decoded[rStart + x]! + decoded[rStart + x - samplesPerPixel]!) & 0xff;
          }
        }
      }

      const take = Math.min(decoded.length, rawPixels.length - destRow * rowByteSize);
      rawPixels.set(decoded.subarray(0, take), destRow * rowByteSize);
      destRow += stripRows;
    }

    // Convert decoded pixels to RGBA
    const rgba = new Uint8ClampedArray(width * height * 4);
    if (bps === 1) {
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const byteVal = rawPixels[y * rowByteSize + (x >> 3)]!;
          const bit = (byteVal >> (7 - (x & 7))) & 1;
          const v = photometric === 0 ? (bit ? 0 : 255) : bit ? 255 : 0;
          const o = (y * width + x) * 4;
          rgba[o] = v;
          rgba[o + 1] = v;
          rgba[o + 2] = v;
          rgba[o + 3] = 255;
        }
      }
    } else if (photometric === 3 && colorMap.length >= 768) {
      // Palette color (16-bit RGB entries)
      const nColors = colorMap.length / 3;
      for (let i = 0; i < width * height; i++) {
        const idx = rawPixels[i] || 0;
        const o = i * 4;
        rgba[o] = (colorMap[idx] || 0) >> 8;
        rgba[o + 1] = (colorMap[nColors + idx] || 0) >> 8;
        rgba[o + 2] = (colorMap[nColors * 2 + idx] || 0) >> 8;
        rgba[o + 3] = 255;
      }
    } else if (samplesPerPixel >= 3) {
      for (let i = 0; i < width * height; i++) {
        const s = i * samplesPerPixel;
        const o = i * 4;
        rgba[o] = rawPixels[s] || 0;
        rgba[o + 1] = rawPixels[s + 1] || 0;
        rgba[o + 2] = rawPixels[s + 2] || 0;
        rgba[o + 3] = samplesPerPixel >= 4 ? (rawPixels[s + 3] ?? 255) : 255;
      }
    } else {
      // 8-bit grayscale (0 = WhiteIsZero, 1 = BlackIsZero)
      for (let i = 0; i < width * height; i++) {
        const raw = rawPixels[i] || 0;
        const v = photometric === 0 ? 255 - raw : raw;
        const o = i * 4;
        rgba[o] = v;
        rgba[o + 1] = v;
        rgba[o + 2] = v;
        rgba[o + 3] = 255;
      }
    }

    frames.push({ width, height, rgba });
  }

  return frames;
}

/** Minimal pure-TS uncompressed PNG encoder for RGBA frames (works in both Browser and Node!) */
export function encodeRgbaToPngBytes(width: number, height: number, rgba: Uint8ClampedArray): Uint8Array {
  // In browser, canvas.toDataURL produces compressed PNG cleanly
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const imgData = ctx.createImageData(width, height);
      imgData.data.set(rgba);
      ctx.putImageData(imgData, 0, 0);
      const dataUrl = canvas.toDataURL("image/png");
      const b64 = dataUrl.split(",")[1] || "";
      const bin = atob(b64);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
  }

  // Headless / Node fallback: valid stored-DEFLATE zlib PNG encoder
  const crcTable = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[i] = c >>> 0;
  }
  const crc32 = (data: Uint8Array) => {
    let crc = 0xffffffff;
    for (let i = 0; i < data.length; i++) crc = crcTable[(crc ^ data[i]!) & 0xff]! ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  };
  const adler32 = (data: Uint8Array) => {
    let a = 1;
    let b = 0;
    for (let i = 0; i < data.length; i++) {
      a = (a + data[i]!) % 65521;
      b = (b + a) % 65521;
    }
    return ((b << 16) | a) >>> 0;
  };

  const makeChunk = (type: string, payload: Uint8Array): Uint8Array => {
    const out = new Uint8Array(12 + payload.length);
    const dv = new DataView(out.buffer);
    dv.setUint32(0, payload.length, false);
    for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
    out.set(payload, 8);
    dv.setUint32(8 + payload.length, crc32(out.subarray(4, 8 + payload.length)), false);
    return out;
  };

  // Raw scanlines with filter byte 0
  const rowLen = width * 4;
  const raw = new Uint8Array(height * (1 + rowLen));
  for (let y = 0; y < height; y++) {
    const dst = y * (1 + rowLen);
    raw[dst] = 0;
    raw.set(rgba.subarray(y * rowLen, (y + 1) * rowLen), dst + 1);
  }

  // Wrap raw scanlines in uncompressed zlib (deflate stored blocks, max 65535 bytes/block)
  const blockCount = Math.max(1, Math.ceil(raw.length / 65535));
  const zlibBuf = new Uint8Array(2 + raw.length + blockCount * 5 + 4);
  zlibBuf[0] = 0x78;
  zlibBuf[1] = 0x01;
  let zPos = 2;
  let rPos = 0;
  for (let b = 0; b < blockCount; b++) {
    const len = Math.min(65535, raw.length - rPos);
    const isFinal = b === blockCount - 1 ? 1 : 0;
    zlibBuf[zPos++] = isFinal;
    zlibBuf[zPos++] = len & 0xff;
    zlibBuf[zPos++] = (len >> 8) & 0xff;
    const nlen = ~len & 0xffff;
    zlibBuf[zPos++] = nlen & 0xff;
    zlibBuf[zPos++] = (nlen >> 8) & 0xff;
    zlibBuf.set(raw.subarray(rPos, rPos + len), zPos);
    zPos += len;
    rPos += len;
  }
  new DataView(zlibBuf.buffer).setUint32(zPos, adler32(raw), false);

  const ihdr = new Uint8Array(13);
  const idv = new DataView(ihdr.buffer);
  idv.setUint32(0, width, false);
  idv.setUint32(4, height, false);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const c1 = makeChunk("IHDR", ihdr);
  const c2 = makeChunk("IDAT", zlibBuf);
  const c3 = makeChunk("IEND", new Uint8Array(0));
  const total = new Uint8Array(sig.length + c1.length + c2.length + c3.length);
  let p = 0;
  for (const part of [sig, c1, c2, c3]) {
    total.set(part, p);
    p += part.length;
  }
  return total;
}

/** Parse SVG dimensions from width/height/viewBox and ensure explicit pixel dimensions for crisp canvas rendering */
function prepareSvgForRaster(svgRaw: string): { normalizedSvg: string; width: number; height: number } {
  // Strip any executable script tags safely
  const clean = svgRaw.replace(/<script[\s\S]*?<\/script>/gi, "");
  let width = 800;
  let height = 600;

  const vbMatch = clean.match(/viewBox\s*=\s*["']\s*([-\d.]+)[\s,]+([-\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*["']/i);
  const wMatch = clean.match(/<svg[^>]*\bwidth\s*=\s*["']\s*([\d.]+)(px|pt|mm|cm|in)?\s*["']/i);
  const hMatch = clean.match(/<svg[^>]*\bheight\s*=\s*["']\s*([\d.]+)(px|pt|mm|cm|in)?\s*["']/i);

  const unitScale = (unit?: string) =>
    unit === "pt" ? 1.333 : unit === "mm" ? 3.779 : unit === "cm" ? 37.795 : unit === "in" ? 96 : 1;

  if (wMatch && hMatch) {
    width = Math.max(32, Math.round(parseFloat(wMatch[1]!) * unitScale(wMatch[2])));
    height = Math.max(32, Math.round(parseFloat(hMatch[1]!) * unitScale(hMatch[2])));
  } else if (vbMatch) {
    width = Math.max(32, Math.round(parseFloat(vbMatch[3]!)));
    height = Math.max(32, Math.round(parseFloat(vbMatch[4]!)));
  }

  // Ensure <svg> has xmlns and explicit width/height so browser Image renders at full crisp size
  const normalizedSvg = clean.replace(/<svg\b([^>]*)>/i, (_full, attrs: string) => {
    let nextAttrs = attrs;
    if (!/xmlns\s*=/i.test(nextAttrs)) nextAttrs += ` xmlns="http://www.w3.org/2000/svg"`;
    if (!/\bwidth\s*=/i.test(nextAttrs)) nextAttrs += ` width="${width}"`;
    if (!/\bheight\s*=/i.test(nextAttrs)) nextAttrs += ` height="${height}"`;
    return `<svg${nextAttrs}>`;
  });

  return { normalizedSvg, width, height };
}

async function rasterizeBlobViaCanvas(
  blob: Blob,
  forcedSize?: { width: number; height: number; scale?: number }
): Promise<Uint8Array | null> {
  if (typeof document === "undefined") return null;

  // Try createImageBitmap first for WebP/HEIC/PNG/JPG
  if (!forcedSize && typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(blob);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, bitmap.width);
      canvas.height = Math.max(1, bitmap.height);
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(bitmap, 0, 0);
        bitmap.close();
        const dataUrl = canvas.toDataURL("image/png");
        const bin = atob(dataUrl.split(",")[1] || "");
        const out = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
        return out;
      }
      bitmap.close();
    } catch {
      // Fall through to Image() element
    }
  }

  const url = URL.createObjectURL(blob);
  try {
    return await new Promise<Uint8Array | null>((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const scale = forcedSize?.scale ?? 1;
          const w = Math.max(1, Math.min(3600, Math.round((forcedSize?.width || img.naturalWidth || img.width || 800) * scale)));
          const h = Math.max(1, Math.min(3600, Math.round((forcedSize?.height || img.naturalHeight || img.height || 600) * scale)));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (!ctx) return resolve(null);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL("image/png");
          const bin = atob(dataUrl.split(",")[1] || "");
          const out = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
          resolve(out);
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Convert one or more image files (PNG, WebP, HEIC/HEIF, SVG, Multi-Page TIFF, JPG, BMP)
 * into a clean, accurately sized multi-page PDF.
 */
export async function convertMultiFormatImagesToPdf(
  files: { buffer: ArrayBuffer; name: string; type: string }[],
  baseName: string,
  options: ToPdfOptions = {}
): Promise<ToPdfConversionResult> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(toWinAnsiSafe(baseName));
  pdfDoc.setCreator("bg.tools Image-to-PDF Converter");

  const pageSize = options.pageSize || "a4";
  const orientation = options.orientation || "auto";
  const margin = options.marginPt ?? (pageSize === "fit" ? 0 : 28);
  let totalEmbedded = 0;

  const appendEmbeddedImagePage = async (imgBytes: Uint8Array, kind: "png" | "jpeg") => {
    const emb = kind === "png" ? await pdfDoc.embedPng(imgBytes) : await pdfDoc.embedJpg(imgBytes);
    const iw = emb.width;
    const ih = emb.height;

    let pageW = iw;
    let pageH = ih;
    if (pageSize !== "fit") {
      const effectiveOrient =
        orientation === "auto" ? (iw > ih * 1.05 ? "landscape" : "portrait") : orientation;
      [pageW, pageH] = resolvePageDimensions(pageSize, effectiveOrient);
    }

    const availW = Math.max(32, pageW - margin * 2);
    const availH = Math.max(32, pageH - margin * 2);
    const scale = pageSize === "fit" ? 1 : Math.min(availW / Math.max(1, iw), availH / Math.max(1, ih));
    const drawW = iw * scale;
    const drawH = ih * scale;
    const drawX = (pageW - drawW) / 2;
    const drawY = (pageH - drawH) / 2;

    const page = pdfDoc.addPage([pageW, pageH]);
    page.drawRectangle({ x: 0, y: 0, width: pageW, height: pageH, color: rgb(1, 1, 1) });
    page.drawImage(emb, { x: drawX, y: drawY, width: drawW, height: drawH });
    totalEmbedded++;
  };

  for (const file of files) {
    const lower = file.name.toLowerCase();
    const u8 = new Uint8Array(file.buffer);
    const isTiff =
      lower.endsWith(".tif") ||
      lower.endsWith(".tiff") ||
      file.type.includes("tiff") ||
      (u8.length >= 4 && ((u8[0] === 0x49 && u8[1] === 0x49 && u8[2] === 42) || (u8[0] === 0x4d && u8[1] === 0x4d && u8[3] === 42)));
    const isSvg =
      lower.endsWith(".svg") ||
      file.type.includes("svg") ||
      new TextDecoder().decode(u8.subarray(0, 256)).includes("<svg");
    const isHeic =
      lower.endsWith(".heic") ||
      lower.endsWith(".heif") ||
      file.type.includes("heic") ||
      file.type.includes("heif");
    const isPng =
      lower.endsWith(".png") ||
      file.type.includes("png") ||
      (u8.length >= 4 && u8[0] === 0x89 && u8[1] === 0x50 && u8[2] === 0x4e && u8[3] === 0x47);
    const isJpeg =
      lower.endsWith(".jpg") ||
      lower.endsWith(".jpeg") ||
      file.type.includes("jpeg") ||
      (u8.length >= 3 && u8[0] === 0xff && u8[1] === 0xd8 && u8[2] === 0xff);

    // 1. Multi-Page TIFF (Pure TS decoder)
    if (isTiff) {
      const frames = decodeMultiPageTiff(file.buffer);
      if (frames.length === 0) {
        throw new Error(`Could not decode any pages from TIFF "${file.name}".`);
      }
      for (const frame of frames) {
        const pngBytes = encodeRgbaToPngBytes(frame.width, frame.height, frame.rgba);
        await appendEmbeddedImagePage(pngBytes, "png");
      }
      continue;
    }

    // 2. SVG Vector Graphic
    if (isSvg) {
      const svgRaw = new TextDecoder("utf-8").decode(u8);
      const { normalizedSvg, width, height } = prepareSvgForRaster(svgRaw);
      const svgBlob = new Blob([normalizedSvg], { type: "image/svg+xml;charset=utf-8" });
      const pngBytes = await rasterizeBlobViaCanvas(svgBlob, { width, height, scale: 2.5 });
      if (pngBytes) {
        await appendEmbeddedImagePage(pngBytes, "png");
      } else {
        // Headless fallback: render SVG dimensions & <text> elements directly as vector PDF page
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const pw = Math.max(200, Math.min(1200, width * 0.75));
        const ph = Math.max(200, Math.min(1200, height * 0.75));
        const p = pdfDoc.addPage([pw, ph]);
        p.drawRectangle({ x: 0, y: 0, width: pw, height: ph, color: rgb(1, 1, 1) });
        const textMatches = Array.from(normalizedSvg.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/gi));
        let ty = ph - 48;
        for (const m of textMatches.slice(0, 60)) {
          const cleanTxt = toWinAnsiSafe(m[1]!.replace(/<[^>]+>/g, "").trim());
          if (!cleanTxt) continue;
          p.drawText(cleanTxt.slice(0, 120), { x: 36, y: ty, size: 12, font, color: rgb(0.1, 0.1, 0.1) });
          ty -= 18;
          if (ty < 32) break;
        }
        totalEmbedded++;
      }
      continue;
    }

    // 3. Direct PNG / JPEG (with canvas fallback for non-baseline PNG/JPG)
    if (isPng || isJpeg) {
      try {
        await appendEmbeddedImagePage(u8, isPng ? "png" : "jpeg");
        continue;
      } catch {
        const blob = new Blob([u8 as unknown as BlobPart], { type: isPng ? "image/png" : "image/jpeg" });
        const pngBytes = await rasterizeBlobViaCanvas(blob);
        if (pngBytes) {
          await appendEmbeddedImagePage(pngBytes, "png");
          continue;
        }
      }
    }

    // 4. HEIC / HEIF (Universal libheif WASM via heic-to/csp -> native codec -> embedded preview fallback)
    if (isHeic) {
      const heicBlob = new Blob([u8 as unknown as BlobPart], { type: file.type || "image/heic" });

      // Tier 1: Universal client-side HEVC/HEIC decoder (works in Chrome, Firefox, Edge, Safari)
      if (typeof window !== "undefined") {
        try {
          const { heicTo } = await import("heic-to/csp");
          const decodedBlob = await heicTo({
            blob: heicBlob,
            type: "image/jpeg",
            quality: 0.94,
          });
          const jpgBytes = new Uint8Array(await decodedBlob.arrayBuffer());
          if (jpgBytes.length > 100) {
            await appendEmbeddedImagePage(jpgBytes, "jpeg");
            continue;
          }
        } catch (heicErr) {
          console.warn("heic-to/csp JPEG decode failed, trying PNG fallback:", heicErr);
          try {
            const { heicTo } = await import("heic-to/csp");
            const pngBlob = await heicTo({
              blob: heicBlob,
              type: "image/png",
            });
            const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
            if (pngBytes.length > 100) {
              await appendEmbeddedImagePage(pngBytes, "png");
              continue;
            }
          } catch (heicPngErr) {
            console.warn("heic-to/csp PNG decode failed, falling back to native/embedded:", heicPngErr);
          }
        }
      }

      // Tier 2: Native OS/browser HEIF codec (Safari / macOS / iOS / Edge HEIF)
      const nativePng = await rasterizeBlobViaCanvas(heicBlob);
      if (nativePng) {
        await appendEmbeddedImagePage(nativePng, "png");
        continue;
      }

      // Tier 3: Embedded JPEG/PNG preview asset stored inside HEIF container
      const embeddedImgs = extractEmbeddedImagesFromBinary(u8, 4);
      if (embeddedImgs.length > 0) {
        embeddedImgs.sort((a, b) => b.data.length - a.data.length);
        await appendEmbeddedImagePage(embeddedImgs[0]!.data, embeddedImgs[0]!.kind);
        continue;
      }

      throw new Error(
        `Could not decode HEIC image "${file.name}". Please ensure it is a valid, non-corrupted HEIC/HEIF photo.`
      );
    }

    // 5. WebP / BMP / GIF / other browser-decodable raster formats
    const genericBlob = new Blob([u8 as unknown as BlobPart], {
      type: file.type || (lower.endsWith(".webp") ? "image/webp" : "image/png"),
    });
    const rasterPng = await rasterizeBlobViaCanvas(genericBlob);
    if (rasterPng) {
      await appendEmbeddedImagePage(rasterPng, "png");
      continue;
    }

    throw new Error(`Unable to decode image "${file.name}". Please ensure it is a valid image file.`);
  }

  if (pdfDoc.getPageCount() === 0) {
    throw new Error("No valid image pages could be converted to PDF.");
  }

  const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
  return {
    pdfBytes,
    fileName: `${baseName}.pdf`,
    pageCount: pdfDoc.getPageCount(),
    stats: {
      imagesEmbedded: totalEmbedded,
      sourceFormat: files.length > 1 ? `${files.length} Images` : files[0]?.name.split(".").pop()?.toUpperCase() || "Image",
    },
  };
}
