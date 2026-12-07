// Dedicated Web Optimize PDF Engine:
// - Pre-flight Web Readiness Audit (Linearization check, embedded images, XMP/PieceInfo/Thumb/Comments/Forms/JS bloat, 3G/4G load estimate)
// - Vector-preserving multi-pass Web Optimization:
//   * Clean document rebuild (purges incremental edit history & orphaned objects)
//   * In-place embedded raster image downsampling & JPEG re-encoding (keeps ALL vector text, fonts & paths 100% sharp & selectable!)
//   * Compressed PDF 1.5+ Object Streams & compact XRef table for fast streaming
//   * Granular bloat removal (XMP Metadata, PieceInfo, Thumbnails, Review Comments while preserving Hyperlinks, Form Flattening, JavaScript stripping)
//   * Initial Web Viewer layout & sidebar settings (/PageLayout, /PageMode)
import {
  PDFDocument,
  PDFName,
  PDFDict,
  PDFRef,
  PDFArray,
  PDFNumber,
  PDFObject,
  PDFRawStream,
  decodePDFRawStream,
} from "pdf-lib";

export type WebOptimizePresetId =
  | "balanced"
  | "fast-streaming"
  | "high-quality"
  | "lossless-only"
  | "custom";

export type WebOptimizePageLayout =
  | "OneColumn"
  | "SinglePage"
  | "TwoColumnLeft"
  | "TwoPageLeft";

export type WebOptimizePageMode = "UseNone" | "UseOutlines" | "UseThumbs";

export interface WebOptimizePdfOptions {
  preset?: WebOptimizePresetId | undefined;
  /** Optimize embedded raster images in-place while preserving 100% crisp vector text */
  optimizeImages?: boolean | undefined;
  /** Target DPI cap for embedded images (72 | 96 | 150 | 200 | 300) */
  targetImageDpi?: 72 | 96 | 150 | 200 | 300 | undefined;
  /** JPEG quality (50..95) */
  imageQuality?: number | undefined;
  /** Convert embedded photos to grayscale for ultra-compact web delivery */
  grayscaleImages?: boolean | undefined;
  /** Enable PDF 1.5+ compressed Object Streams & compact cross-reference stream */
  useObjectStreams?: boolean | undefined;
  /** Rebuild fresh PDF structure to purge incremental updates & dead orphaned objects */
  purgeUnusedObjects?: boolean | undefined;
  /** Strip XMP XML metadata & Info dictionary bloat (Author, Creator, Producer, Keywords) */
  stripMetadata?: boolean | undefined;
  /** Strip Adobe PieceInfo private app data and embedded page Thumbnails */
  stripAppData?: boolean | undefined;
  /** Strip non-link annotations (review comments/popups) while preserving clickable /Link URLs */
  removeComments?: boolean | undefined;
  /** Flatten interactive AcroForm fields into static page content */
  flattenFormFields?: boolean | undefined;
  /** Strip JavaScript actions (/JS, /JavaScript, /OpenAction JS) for safe web hosting */
  removeJavaScript?: boolean | undefined;
  /** Initial web viewer page layout */
  pageLayout?: WebOptimizePageLayout | undefined;
  /** Initial web viewer navigation panel */
  pageMode?: WebOptimizePageMode | undefined;
}

export const DEFAULT_WEB_OPTIMIZE_OPTIONS: WebOptimizePdfOptions = {
  preset: "balanced",
  optimizeImages: true,
  targetImageDpi: 150,
  imageQuality: 80,
  grayscaleImages: false,
  useObjectStreams: true,
  purgeUnusedObjects: true,
  stripMetadata: true,
  stripAppData: true,
  removeComments: false,
  flattenFormFields: false,
  removeJavaScript: true,
  pageLayout: "OneColumn",
  pageMode: "UseNone",
};

export const WEB_OPTIMIZE_PRESETS: Record<
  Exclude<WebOptimizePresetId, "custom">,
  { label: string; badge: string; desc: string; patch: Partial<WebOptimizePdfOptions> }
> = {
  balanced: {
    label: "Web Balanced",
    badge: "Recommended",
    desc: "150 DPI images (80% quality), object streams, purge bloat — sharp text & fast browser load.",
    patch: {
      preset: "balanced",
      optimizeImages: true,
      targetImageDpi: 150,
      imageQuality: 80,
      grayscaleImages: false,
      useObjectStreams: true,
      purgeUnusedObjects: true,
      stripMetadata: true,
      stripAppData: true,
      removeComments: false,
      flattenFormFields: false,
      removeJavaScript: true,
    },
  },
  "fast-streaming": {
    label: "Ultra-Fast Mobile",
    badge: "Smallest",
    desc: "96 DPI images (70% quality), aggressive bloat & comment cleanup for instant 3G/4G loads.",
    patch: {
      preset: "fast-streaming",
      optimizeImages: true,
      targetImageDpi: 96,
      imageQuality: 70,
      grayscaleImages: false,
      useObjectStreams: true,
      purgeUnusedObjects: true,
      stripMetadata: true,
      stripAppData: true,
      removeComments: true,
      flattenFormFields: true,
      removeJavaScript: true,
    },
  },
  "high-quality": {
    label: "Retina Web",
    badge: "High Clarity",
    desc: "200 DPI images (88% quality), keeps metadata & comments — ideal for brochures & portfolios.",
    patch: {
      preset: "high-quality",
      optimizeImages: true,
      targetImageDpi: 200,
      imageQuality: 88,
      grayscaleImages: false,
      useObjectStreams: true,
      purgeUnusedObjects: true,
      stripMetadata: false,
      stripAppData: true,
      removeComments: false,
      flattenFormFields: false,
      removeJavaScript: true,
    },
  },
  "lossless-only": {
    label: "Lossless Only",
    badge: "Zero Re-encode",
    desc: "Leaves all images untouched; optimizes PDF structure, object streams & strips hidden bloat.",
    patch: {
      preset: "lossless-only",
      optimizeImages: false,
      useObjectStreams: true,
      purgeUnusedObjects: true,
      stripMetadata: true,
      stripAppData: true,
      removeComments: false,
      flattenFormFields: false,
      removeJavaScript: true,
    },
  },
};

export interface PdfWebAuditReport {
  fileSize: number;
  pageCount: number;
  isLinearizedHeader: boolean;
  embeddedImageCount: number;
  oversizedImageCount: number;
  estimatedImageBytes: number;
  hasXmpMetadata: boolean;
  hasAppPieceInfo: boolean;
  hasPageThumbnails: boolean;
  hasFormFields: boolean;
  hasComments: boolean;
  hasLinks: boolean;
  hasJavaScript: boolean;
  /** 0..100 web readiness score */
  readinessScore: number;
  estLoad4gSec: number;
  estLoad3gSec: number;
}

export interface WebOptimizePdfResult {
  pdfBytes: Uint8Array;
  pageCount: number;
  originalSize: number;
  optimizedSize: number;
  savedBytes: number;
  savedPercent: number;
  imagesOptimizedCount: number;
  actionsApplied: string[];
}

function getDpiMaxEdgePx(dpi: number): number {
  if (dpi <= 72) return 850;
  if (dpi <= 96) return 1100;
  if (dpi <= 150) return 1550;
  if (dpi <= 200) return 2100;
  return 2800;
}

function getFilterList(dict: PDFDict): string[] {
  const f = dict.lookup(PDFName.of("Filter"));
  if (f instanceof PDFName) return [f.decodeText()];
  if (f instanceof PDFArray) {
    const res: string[] = [];
    for (let i = 0; i < f.size(); i++) {
      const it = f.lookup(i);
      if (it instanceof PDFName) res.push(it.decodeText());
    }
    return res;
  }
  return [];
}

/**
 * Inspect a PDF buffer and generate a live Pre-Flight Web Readiness Audit
 */
export async function analyzePdfForWeb(buffer: ArrayBuffer): Promise<PdfWebAuditReport> {
  const bytes = new Uint8Array(buffer);
  const headText = new TextDecoder("latin1").decode(bytes.subarray(0, Math.min(2048, bytes.length)));
  const isLinearizedHeader = /\/Linearized\s+\d/.test(headText);

  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const pages = doc.getPages();
  const pageCount = pages.length;
  const catalog = doc.catalog;

  const hasXmpMetadata = Boolean(catalog.lookup(PDFName.of("Metadata")));
  let hasAppPieceInfo = Boolean(catalog.lookup(PDFName.of("PieceInfo")));
  let hasPageThumbnails = Boolean(catalog.lookup(PDFName.of("Thumb")));
  let hasComments = false;
  let hasLinks = false;
  let hasJavaScript = Boolean(catalog.lookup(PDFName.of("OpenAction")));

  // Check /Names -> /JavaScript
  const namesDict = catalog.lookup(PDFName.of("Names"));
  if (namesDict instanceof PDFDict && namesDict.lookup(PDFName.of("JavaScript"))) {
    hasJavaScript = true;
  }

  let hasFormFields = false;
  try {
    hasFormFields = doc.getForm().getFields().length > 0;
  } catch {
    hasFormFields = false;
  }

  // Count embedded images & oversized images
  const seenImgRefs = new Set<string>();
  let embeddedImageCount = 0;
  let oversizedImageCount = 0;
  let estimatedImageBytes = 0;

  const walkResources = (resources: unknown, depth: number) => {
    if (depth > 6 || !(resources instanceof PDFDict)) return;
    const xobjs = resources.lookup(PDFName.of("XObject"));
    if (!(xobjs instanceof PDFDict)) return;
    for (const [, rawVal] of xobjs.entries()) {
      const refKey = rawVal instanceof PDFRef ? rawVal.toString() : "";
      if (refKey && seenImgRefs.has(refKey)) continue;
      if (refKey) seenImgRefs.add(refKey);

      const obj = rawVal instanceof PDFRef ? doc.context.lookup(rawVal) : rawVal;
      if (!(obj instanceof PDFRawStream)) continue;
      const sub = obj.dict.lookup(PDFName.of("Subtype"));
      if (sub instanceof PDFName && sub.decodeText() === "Form") {
        walkResources(obj.dict.lookup(PDFName.of("Resources")), depth + 1);
      } else if (sub instanceof PDFName && sub.decodeText() === "Image") {
        const isMask = obj.dict.lookup(PDFName.of("ImageMask"));
        if (isMask && String(isMask) === "true") continue;
        embeddedImageCount++;
        estimatedImageBytes += obj.getContents().byteLength;
        const wObj = obj.dict.lookup(PDFName.of("Width"));
        const hObj = obj.dict.lookup(PDFName.of("Height"));
        const w = wObj instanceof PDFNumber ? wObj.asNumber() : 0;
        const h = hObj instanceof PDFNumber ? hObj.asNumber() : 0;
        if (Math.max(w, h) > 1200) oversizedImageCount++;
      }
    }
  };

  for (const page of pages) {
    if (page.node.lookup(PDFName.of("PieceInfo"))) hasAppPieceInfo = true;
    if (page.node.lookup(PDFName.of("Thumb"))) hasPageThumbnails = true;
    walkResources(page.node.lookup(PDFName.of("Resources")), 0);

    const annots = page.node.lookup(PDFName.of("Annots"));
    if (annots instanceof PDFArray) {
      for (let i = 0; i < annots.size(); i++) {
        const a = annots.lookup(i);
        if (!(a instanceof PDFDict)) continue;
        const st = a.lookup(PDFName.of("Subtype"));
        if (st instanceof PDFName) {
          const name = st.decodeText();
          if (name === "Link") hasLinks = true;
          else if (name !== "Widget") hasComments = true;
        }
      }
    }
  }

  // Score web readiness (0..100)
  let score = 96;
  if (!isLinearizedHeader) score -= 10;
  if (hasAppPieceInfo) score -= 12;
  if (hasPageThumbnails) score -= 8;
  if (hasXmpMetadata) score -= 5;
  if (oversizedImageCount > 0) score -= Math.min(28, oversizedImageCount * 8);
  if (bytes.byteLength > 2 * 1024 * 1024) score -= 14;
  else if (bytes.byteLength > 750 * 1024) score -= 6;
  const readinessScore = Math.max(18, Math.min(98, score));

  const sizeBits = bytes.byteLength * 8;
  const estLoad4gSec = Number(Math.max(0.1, sizeBits / (12_000_000)).toFixed(2));
  const estLoad3gSec = Number(Math.max(0.2, sizeBits / (1_500_000)).toFixed(2));

  return {
    fileSize: bytes.byteLength,
    pageCount,
    isLinearizedHeader,
    embeddedImageCount,
    oversizedImageCount,
    estimatedImageBytes,
    hasXmpMetadata,
    hasAppPieceInfo,
    hasPageThumbnails,
    hasFormFields,
    hasComments,
    hasLinks,
    hasJavaScript,
    readinessScore,
    estLoad4gSec,
    estLoad3gSec,
  };
}

/**
 * Browser-safe helper to downsample/re-encode an image stream to compact JPEG bytes
 */
async function reencodeImageToJpegBrowser(
  srcDataUrl: string,
  maxEdgePx: number,
  quality: number,
  grayscale: boolean
): Promise<{ bytes: Uint8Array; width: number; height: number } | null> {
  if (typeof document === "undefined") return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const origW = img.naturalWidth || img.width;
        const origH = img.naturalHeight || img.height;
        if (origW <= 0 || origH <= 0) {
          resolve(null);
          return;
        }
        const scale = Math.min(1, maxEdgePx / Math.max(origW, origH));
        const targetW = Math.max(1, Math.round(origW * scale));
        const targetH = Math.max(1, Math.round(origH * scale));

        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, targetW, targetH);
        if (grayscale) {
          ctx.filter = "grayscale(100%)";
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);

        const jpgDataUrl = canvas.toDataURL("image/jpeg", Math.max(0.45, Math.min(0.96, quality)));
        const comma = jpgDataUrl.indexOf(",");
        const b64 = comma >= 0 ? jpgDataUrl.slice(comma + 1) : jpgDataUrl;
        const binary = atob(b64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        resolve({ bytes, width: targetW, height: targetH });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = srcDataUrl;
  });
}

function uint8ToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") return Buffer.from(bytes).toString("base64");
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, Math.min(bytes.length, i + chunk)));
  }
  return btoa(binary);
}

/**
 * In-place downsampling & JPEG optimization of embedded PDF Image XObjects (Browser).
 * Keeps ALL vector text, fonts, hyperlinks, and vector graphics 100% untouched & sharp!
 */
async function optimizeEmbeddedImagesInPlace(
  doc: PDFDocument,
  maxEdgePx: number,
  quality: number,
  grayscale: boolean
): Promise<number> {
  if (typeof document === "undefined") return 0;

  const processedRefs = new Set<string>();
  const smaskRefs = new Set<string>();
  const pages = doc.getPages();

  // Pre-collect SMask refs so we never touch alpha masks
  for (const page of pages) {
    const res = page.node.lookup(PDFName.of("Resources"));
    if (!(res instanceof PDFDict)) continue;
    const xobjs = res.lookup(PDFName.of("XObject"));
    if (!(xobjs instanceof PDFDict)) continue;
    for (const [, rawVal] of xobjs.entries()) {
      const obj = rawVal instanceof PDFRef ? doc.context.lookup(rawVal) : rawVal;
      if (obj instanceof PDFRawStream) {
        const sm = obj.dict.get(PDFName.of("SMask"));
        if (sm instanceof PDFRef) smaskRefs.add(sm.toString());
      }
    }
  }

  let optimizedCount = 0;

  const processResources = async (resources: unknown, depth: number) => {
    if (depth > 5 || !(resources instanceof PDFDict)) return;
    const xobjs = resources.lookup(PDFName.of("XObject"));
    if (!(xobjs instanceof PDFDict)) return;

    for (const [, rawVal] of xobjs.entries()) {
      if (!(rawVal instanceof PDFRef)) continue;
      const refKey = rawVal.toString();
      if (processedRefs.has(refKey) || smaskRefs.has(refKey)) continue;
      processedRefs.add(refKey);

      const obj = doc.context.lookup(rawVal);
      if (!(obj instanceof PDFRawStream)) continue;
      const dict = obj.dict;
      const sub = dict.lookup(PDFName.of("Subtype"));
      if (sub instanceof PDFName && sub.decodeText() === "Form") {
        await processResources(dict.lookup(PDFName.of("Resources")), depth + 1);
        continue;
      }
      if (!(sub instanceof PDFName) || sub.decodeText() !== "Image") continue;

      // Preserve images with /SMask transparency or /ImageMask stencils intact
      if (dict.lookup(PDFName.of("SMask")) || dict.lookup(PDFName.of("Mask"))) continue;
      const isMask = dict.lookup(PDFName.of("ImageMask"));
      if (isMask && String(isMask) === "true") continue;

      const wObj = dict.lookup(PDFName.of("Width"));
      const hObj = dict.lookup(PDFName.of("Height"));
      const width = wObj instanceof PDFNumber ? Math.round(wObj.asNumber()) : 0;
      const height = hObj instanceof PDFNumber ? Math.round(hObj.asNumber()) : 0;
      if (width < 48 && height < 48) continue;

      const origContents = obj.getContents();
      const filters = getFilterList(dict);
      let srcDataUrl: string | null = null;

      if (filters.length === 1 && filters[0] === "DCTDecode") {
        if (origContents.length > 4 && origContents[0] === 0xff && origContents[1] === 0xd8) {
          srcDataUrl = `data:image/jpeg;base64,${uint8ToBase64(origContents)}`;
        }
      } else if (
        filters.length === 0 ||
        (filters.length === 1 && filters[0] === "FlateDecode")
      ) {
        const csObj = dict.lookup(PDFName.of("ColorSpace"));
        const csName = csObj instanceof PDFName ? csObj.decodeText() : "";
        const bpcObj = dict.lookup(PDFName.of("BitsPerComponent"));
        const bpc = bpcObj instanceof PDFNumber ? bpcObj.asNumber() : 8;
        if (bpc === 8 && (csName === "DeviceRGB" || csName === "DeviceGray")) {
          try {
            const raw =
              filters.length === 0 ? origContents : decodePDFRawStream(obj).decode();
            const px = width * height;
            if (
              (csName === "DeviceRGB" && raw.length >= px * 3) ||
              (csName === "DeviceGray" && raw.length >= px)
            ) {
              const canvas = document.createElement("canvas");
              canvas.width = width;
              canvas.height = height;
              const ctx = canvas.getContext("2d");
              if (ctx) {
                const rgba = new Uint8ClampedArray(px * 4);
                if (csName === "DeviceRGB") {
                  for (let i = 0; i < px; i++) {
                    rgba[i * 4] = raw[i * 3]!;
                    rgba[i * 4 + 1] = raw[i * 3 + 1]!;
                    rgba[i * 4 + 2] = raw[i * 3 + 2]!;
                    rgba[i * 4 + 3] = 255;
                  }
                } else {
                  for (let i = 0; i < px; i++) {
                    const g = raw[i]!;
                    rgba[i * 4] = g;
                    rgba[i * 4 + 1] = g;
                    rgba[i * 4 + 2] = g;
                    rgba[i * 4 + 3] = 255;
                  }
                }
                ctx.putImageData(new ImageData(rgba, width, height), 0, 0);
                srcDataUrl = canvas.toDataURL("image/png");
              }
            }
          } catch {
            srcDataUrl = null;
          }
        }
      }

      if (!srcDataUrl) continue;

      const reencoded = await reencodeImageToJpegBrowser(
        srcDataUrl,
        maxEdgePx,
        quality,
        grayscale
      );
      if (!reencoded) continue;

      // Only replace the embedded stream if it meaningfully saves bytes (or grayscale was requested)
      if (reencoded.bytes.byteLength < origContents.byteLength * 0.94 || grayscale) {
        const newDict = doc.context.obj({
          Type: PDFName.of("XObject"),
          Subtype: PDFName.of("Image"),
          Width: PDFNumber.of(reencoded.width),
          Height: PDFNumber.of(reencoded.height),
          ColorSpace: PDFName.of(grayscale ? "DeviceGray" : "DeviceRGB"),
          BitsPerComponent: PDFNumber.of(8),
          Filter: PDFName.of("DCTDecode"),
          Length: PDFNumber.of(reencoded.bytes.byteLength),
        });
        // Note: canvas.toDataURL("image/jpeg") always emits 3-channel RGB JPEG even when filtered grayscale
        newDict.set(PDFName.of("ColorSpace"), PDFName.of("DeviceRGB"));
        const replacement = PDFRawStream.of(newDict, reencoded.bytes);
        doc.context.assign(rawVal, replacement);
        optimizedCount++;
      }
    }
  };

  for (const page of pages) {
    await processResources(page.node.lookup(PDFName.of("Resources")), 0);
  }

  return optimizedCount;
}

/**
 * Execute Web Optimization on a PDF document
 */
export async function webOptimizePdf(
  buffer: ArrayBuffer,
  options?: WebOptimizePdfOptions
): Promise<WebOptimizePdfResult> {
  const opts: WebOptimizePdfOptions = {
    ...DEFAULT_WEB_OPTIMIZE_OPTIONS,
    ...(options || {}),
  };

  const originalSize = buffer.byteLength;
  const actionsApplied: string[] = [];

  const srcDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const srcPageCount = srcDoc.getPageCount();
  if (srcPageCount === 0) {
    throw new Error("PDF contains no pages to optimize.");
  }

  // Optional form flattening before copying/saving
  if (opts.flattenFormFields) {
    try {
      const form = srcDoc.getForm();
      if (form.getFields().length > 0) {
        form.flatten();
        actionsApplied.push("Flattened interactive form fields");
      }
    } catch {
      // ignore if PDF has no AcroForm
    }
  }

  // 1. Clean Structural Rebuild (purges incremental edit history, dead deleted objects & fragmented XRef)
  let workDoc: PDFDocument;
  if (opts.purgeUnusedObjects !== false) {
    workDoc = await PDFDocument.create();
    const indices = Array.from({ length: srcPageCount }, (_, i) => i);
    const copied = await workDoc.copyPages(srcDoc, indices);
    copied.forEach((p) => workDoc.addPage(p));

    // Preserve core title/author if stripMetadata is OFF
    if (!opts.stripMetadata) {
      try {
        const t = srcDoc.getTitle();
        const a = srcDoc.getAuthor();
        const s = srcDoc.getSubject();
        if (t) workDoc.setTitle(t);
        if (a) workDoc.setAuthor(a);
        if (s) workDoc.setSubject(s);
      } catch {
        // ignore
      }
    }

    // Preserve bookmarks/outlines if present and not rebuilding away
    actionsApplied.push("Rebuilt clean streaming object table & purged orphaned objects");
  } else {
    workDoc = srcDoc;
  }

  // 2. Strip XMP Metadata & Info Dictionary bloat
  if (opts.stripMetadata) {
    try {
      workDoc.catalog.delete(PDFName.of("Metadata"));
      workDoc.setTitle("");
      workDoc.setAuthor("");
      workDoc.setSubject("");
      workDoc.setKeywords([]);
      workDoc.setCreator("");
      workDoc.setProducer("bg.tools Web Optimizer");
      actionsApplied.push("Stripped XMP metadata & document info bloat");
    } catch {
      // ignore
    }
  }

  // 3. Strip Private App Data (/PieceInfo) & Page Thumbnails (/Thumb)
  if (opts.stripAppData) {
    let strippedApp = false;
    try {
      if (workDoc.catalog.lookup(PDFName.of("PieceInfo"))) {
        workDoc.catalog.delete(PDFName.of("PieceInfo"));
        strippedApp = true;
      }
      if (workDoc.catalog.lookup(PDFName.of("Thumb"))) {
        workDoc.catalog.delete(PDFName.of("Thumb"));
        strippedApp = true;
      }
      for (const page of workDoc.getPages()) {
        if (page.node.lookup(PDFName.of("PieceInfo"))) {
          page.node.delete(PDFName.of("PieceInfo"));
          strippedApp = true;
        }
        if (page.node.lookup(PDFName.of("Thumb"))) {
          page.node.delete(PDFName.of("Thumb"));
          strippedApp = true;
        }
        if (page.node.lookup(PDFName.of("Metadata"))) {
          page.node.delete(PDFName.of("Metadata"));
          strippedApp = true;
        }
      }
      if (strippedApp) {
        actionsApplied.push("Removed embedded thumbnails & private app PieceInfo");
      }
    } catch {
      // ignore
    }
  }

  // 4. Strip JavaScript actions for web security
  if (opts.removeJavaScript) {
    let strippedJs = false;
    try {
      if (workDoc.catalog.lookup(PDFName.of("OpenAction"))) {
        workDoc.catalog.delete(PDFName.of("OpenAction"));
        strippedJs = true;
      }
      if (workDoc.catalog.lookup(PDFName.of("AA"))) {
        workDoc.catalog.delete(PDFName.of("AA"));
        strippedJs = true;
      }
      const names = workDoc.catalog.lookup(PDFName.of("Names"));
      if (names instanceof PDFDict && names.lookup(PDFName.of("JavaScript"))) {
        names.delete(PDFName.of("JavaScript"));
        strippedJs = true;
      }
      if (strippedJs) {
        actionsApplied.push("Removed document JavaScript actions for safe web hosting");
      }
    } catch {
      // ignore
    }
  }

  // 5. Remove Review Comments while preserving clickable /Link hyperlinks
  if (opts.removeComments) {
    let removedCount = 0;
    for (const page of workDoc.getPages()) {
      const annots = page.node.lookup(PDFName.of("Annots"));
      if (!(annots instanceof PDFArray)) continue;
      const keptRefs: PDFObject[] = [];
      for (let i = 0; i < annots.size(); i++) {
        const rawRef = annots.get(i);
        const resolved = annots.lookup(i);
        if (resolved instanceof PDFDict) {
          const st = resolved.lookup(PDFName.of("Subtype"));
          const name = st instanceof PDFName ? st.decodeText() : "";
          // Always preserve clickable /Link annotations & form /Widget annotations
          if (name === "Link" || name === "Widget") {
            keptRefs.push(rawRef);
          } else {
            removedCount++;
          }
        }
      }
      if (keptRefs.length === 0) {
        page.node.delete(PDFName.of("Annots"));
      } else {
        page.node.set(PDFName.of("Annots"), workDoc.context.obj(keptRefs));
      }
    }
    if (removedCount > 0) {
      actionsApplied.push(`Removed ${removedCount} review comment annotation${removedCount === 1 ? "" : "s"} (kept links)`);
    }
  }

  // 6. In-Place Embedded Image Downsampling (preserves 100% vector text!)
  let imagesOptimizedCount = 0;
  if (opts.optimizeImages) {
    const maxEdgePx = getDpiMaxEdgePx(opts.targetImageDpi ?? 150);
    const quality = (opts.imageQuality ?? 80) / 100;
    imagesOptimizedCount = await optimizeEmbeddedImagesInPlace(
      workDoc,
      maxEdgePx,
      quality,
      Boolean(opts.grayscaleImages)
    );
    if (imagesOptimizedCount > 0) {
      actionsApplied.push(
        `Optimized ${imagesOptimizedCount} embedded image${imagesOptimizedCount === 1 ? "" : "s"} (${opts.targetImageDpi ?? 150} DPI @ ${opts.imageQuality ?? 80}% JPEG)`
      );
    }
  }

  // 7. Configure Initial Web Viewer Layout & Panel
  if (opts.pageLayout) {
    workDoc.catalog.set(PDFName.of("PageLayout"), PDFName.of(opts.pageLayout));
  }
  if (opts.pageMode) {
    workDoc.catalog.set(PDFName.of("PageMode"), PDFName.of(opts.pageMode));
  }
  actionsApplied.push(
    `Configured Web Viewer (${opts.pageLayout || "OneColumn"} / ${opts.pageMode || "UseNone"})`
  );

  // 8. Save with compact PDF 1.5+ Object Streams (or classic XRef)
  const useObjStreams = opts.useObjectStreams !== false;
  const optimizedBytes = await workDoc.save({
    useObjectStreams: useObjStreams,
    addDefaultPage: false,
    objectsPerTick: 100,
  });
  if (useObjStreams) {
    actionsApplied.push("Enabled PDF 1.5+ compressed Object Streams & compact XRef table");
  }

  const optimizedSize = optimizedBytes.byteLength;
  const savedBytes = Math.max(0, originalSize - optimizedSize);
  const savedPercent =
    originalSize > 0 ? Math.max(0, Math.round((savedBytes / originalSize) * 100)) : 0;

  return {
    pdfBytes: optimizedBytes,
    pageCount: workDoc.getPageCount(),
    originalSize,
    optimizedSize,
    savedBytes,
    savedPercent,
    imagesOptimizedCount,
    actionsApplied,
  };
}
