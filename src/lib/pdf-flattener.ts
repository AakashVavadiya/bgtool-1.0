// Advanced PDF Flattening & Interactive Element Audit Engine
// Supports:
// 1. Live Inspection Audit (AcroForm fields + breakdown, markup annotations, clickable links, OCG layers, JS/OpenActions, page-level bounding boxes)
// 2. Smart Vector Flatten (bakes form fields + annotation /AP appearance streams into permanent vector page content, keeps body text crisp & searchable)
// 3. Full Visual Flatten (150/200/300 DPI high-resolution burn-in into 100% uneditable flat pages)
// 4. Granular controls: preserve clickable hyperlinks, merge OCG layers, strip JS/actions, sanitize metadata, custom page range
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFRef,
  PDFStream,
  PDFString,
  PDFHexString,
  StandardFonts,
  concatTransformationMatrix,
  drawObject,
  popGraphicsState,
  pushGraphicsState,
  rgb,
} from "pdf-lib";
import { parseLayoutPageRange } from "./pdf-layout-engines";
import { renderPdfPage } from "./pdf-preview";

export type FlattenMode = "vector" | "visual";
export type FlattenVisualDpi = 150 | 200 | 300;

export interface FlattenPdfOptions {
  mode: FlattenMode;
  flattenFormFields: boolean;
  flattenAnnotations: boolean;
  preserveLinks: boolean;
  mergeOcgLayers: boolean;
  stripJavaScript: boolean;
  sanitizeMetadata: boolean;
  /** Visual mode only: DPI (150 | 200 | 300) */
  visualDpi: FlattenVisualDpi;
  /** Visual mode only: JPEG quality 60..100 */
  visualQuality: number;
  /** Optional custom page range (e.g. "1-3, 5"). Blank = all pages */
  pageRangeStr: string;
}

export const DEFAULT_FLATTEN_PDF_OPTIONS: FlattenPdfOptions = {
  mode: "vector",
  flattenFormFields: true,
  flattenAnnotations: true,
  preserveLinks: true,
  mergeOcgLayers: true,
  stripJavaScript: true,
  sanitizeMetadata: false,
  visualDpi: 200,
  visualQuality: 92,
  pageRangeStr: "",
};

export interface FlattenDetectedElement {
  id: string;
  page: number; // 1-indexed
  kind: "form" | "annotation" | "link";
  subtype: string;
  label: string;
  xPct: number; // 0..100 from left
  yPct: number; // 0..100 from top
  wPct: number; // 0..100
  hPct: number; // 0..100
}

export interface FlattenAuditReport {
  pageCount: number;
  formFieldCount: number;
  formBreakdown: {
    text: number;
    checkbox: number;
    dropdown: number;
    radio: number;
    signature: number;
    other: number;
  };
  annotationCount: number;
  linkCount: number;
  ocgLayerCount: number;
  scriptCount: number;
  hasXfa: boolean;
  pageElements: FlattenDetectedElement[];
}

export interface FlattenPdfResult {
  pdfBytes: Uint8Array;
  pageCount: number;
  flattenedPagesCount: number;
  summary: {
    mode: FlattenMode;
    formsFlattened: number;
    annotationsFlattened: number;
    linksPreserved: number;
    ocgLayersMerged: number;
    scriptsStripped: number;
  };
}

function getNumericRect(annotDict: PDFDict, context: PDFDocument["context"]): [number, number, number, number] | null {
  const rectRaw = annotDict.get(PDFName.of("Rect"));
  const rectObj = rectRaw instanceof PDFRef ? context.lookup(rectRaw) : rectRaw;
  if (!(rectObj instanceof PDFArray) || rectObj.size() < 4) return null;
  const nums: number[] = [];
  for (let i = 0; i < 4; i++) {
    const el = rectObj.lookup(i);
    if (el instanceof PDFNumber) nums.push(el.asNumber());
    else return null;
  }
  const x1 = Math.min(nums[0]!, nums[2]!);
  const y1 = Math.min(nums[1]!, nums[3]!);
  const x2 = Math.max(nums[0]!, nums[2]!);
  const y2 = Math.max(nums[1]!, nums[3]!);
  return [x1, y1, x2, y2];
}

function readPdfText(val: unknown): string {
  if (val instanceof PDFString || val instanceof PDFHexString) {
    try {
      return val.decodeText().trim();
    } catch {
      return "";
    }
  }
  return "";
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const comma = dataUrl.indexOf(",");
  const b64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  if (typeof Buffer !== "undefined") return new Uint8Array(Buffer.from(b64, "base64"));
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

/**
 * Inspects a PDF buffer to report all interactive form fields, annotations, links,
 * OCG layers, JavaScript triggers, and per-page overlay bounding boxes.
 */
export async function inspectPdfForFlattening(buffer: ArrayBuffer): Promise<FlattenAuditReport> {
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const pageCount = doc.getPageCount();

  const formBreakdown = {
    text: 0,
    checkbox: 0,
    dropdown: 0,
    radio: 0,
    signature: 0,
    other: 0,
  };

  let formFieldCount = 0;
  let hasXfa = false;

  try {
    const acroRaw = doc.catalog.get(PDFName.of("AcroForm"));
    const acroDict = acroRaw instanceof PDFRef ? doc.context.lookup(acroRaw) : acroRaw;
    if (acroDict instanceof PDFDict && acroDict.get(PDFName.of("XFA"))) {
      hasXfa = true;
    }

    const form = doc.getForm();
    const fields = form.getFields();
    formFieldCount = fields.length;
    for (const f of fields) {
      const ctor = f.constructor?.name || "";
      if (ctor.includes("TextField")) formBreakdown.text++;
      else if (ctor.includes("CheckBox")) formBreakdown.checkbox++;
      else if (ctor.includes("Dropdown") || ctor.includes("OptionList")) formBreakdown.dropdown++;
      else if (ctor.includes("RadioGroup")) formBreakdown.radio++;
      else if (ctor.includes("Signature")) formBreakdown.signature++;
      else formBreakdown.other++;
    }
  } catch {
    // No AcroForm
  }

  // OCG Optional Content Layers
  let ocgLayerCount = 0;
  try {
    const ocPropsRaw = doc.catalog.get(PDFName.of("OCProperties"));
    const ocProps = ocPropsRaw instanceof PDFRef ? doc.context.lookup(ocPropsRaw) : ocPropsRaw;
    if (ocProps instanceof PDFDict) {
      const ocgsRaw = ocProps.get(PDFName.of("OCGs"));
      const ocgs = ocgsRaw instanceof PDFRef ? doc.context.lookup(ocgsRaw) : ocgsRaw;
      if (ocgs instanceof PDFArray) ocgLayerCount = ocgs.size();
    }
  } catch {
    // ignore
  }

  // JavaScript / Actions audit
  let scriptCount = 0;
  try {
    if (doc.catalog.get(PDFName.of("OpenAction"))) scriptCount++;
    if (doc.catalog.get(PDFName.of("AA"))) scriptCount++;
    const namesRaw = doc.catalog.get(PDFName.of("Names"));
    const namesDict = namesRaw instanceof PDFRef ? doc.context.lookup(namesRaw) : namesRaw;
    if (namesDict instanceof PDFDict && namesDict.get(PDFName.of("JavaScript"))) {
      scriptCount++;
    }
  } catch {
    // ignore
  }

  let annotationCount = 0;
  let linkCount = 0;
  const pageElements: FlattenDetectedElement[] = [];

  for (let p = 0; p < pageCount; p++) {
    const page = doc.getPage(p);
    if (!page) continue;
    const { width: pw, height: ph } = page.getSize();
    if (page.node.get(PDFName.of("AA"))) scriptCount++;

    const annotsRaw = page.node.get(PDFName.of("Annots"));
    const annots = annotsRaw instanceof PDFRef ? doc.context.lookup(annotsRaw) : annotsRaw;
    if (!(annots instanceof PDFArray)) continue;

    for (let i = 0; i < annots.size(); i++) {
      const annotObj = annots.lookup(i);
      if (!(annotObj instanceof PDFDict)) continue;
      const subtypeObj = annotObj.get(PDFName.of("Subtype"));
      const subtype = subtypeObj instanceof PDFName ? subtypeObj.decodeText() : "Annotation";
      const rect = getNumericRect(annotObj, doc.context);

      let kind: "form" | "annotation" | "link" = "annotation";
      if (subtype === "Widget") {
        kind = "form";
      } else if (subtype === "Link") {
        kind = "link";
        linkCount++;
      } else {
        kind = "annotation";
        annotationCount++;
      }

      if (rect && pw > 0 && ph > 0) {
        const [x1, y1, x2, y2] = rect;
        const wPct = Math.max(0.8, ((x2 - x1) / pw) * 100);
        const hPct = Math.max(0.8, ((y2 - y1) / ph) * 100);
        const xPct = Math.max(0, Math.min(99, (x1 / pw) * 100));
        const yPct = Math.max(0, Math.min(99, ((ph - y2) / ph) * 100));

        const tName = readPdfText(annotObj.get(PDFName.of("T")));
        const contents = readPdfText(annotObj.get(PDFName.of("Contents")));
        const label =
          tName ||
          (contents ? contents.slice(0, 32) : "") ||
          (kind === "form" ? "Form Field" : kind === "link" ? "Hyperlink" : subtype);

        pageElements.push({
          id: `el-${p + 1}-${i}`,
          page: p + 1,
          kind,
          subtype,
          label,
          xPct,
          yPct,
          wPct: Math.min(100 - xPct, wPct),
          hPct: Math.min(100 - yPct, hPct),
        });
      }
    }
  }

  return {
    pageCount,
    formFieldCount,
    formBreakdown,
    annotationCount,
    linkCount,
    ocgLayerCount,
    scriptCount,
    hasXfa,
    pageElements,
  };
}

/**
 * Bakes non-Widget annotation appearance streams (/AP /N) directly into a page's vector content
 * stream so highlights, stamps, ink drawings, and FreeText comments remain permanently visible
 * after their editable annotation dictionaries are removed.
 */
async function bakePageAnnotationsVector(
  doc: PDFDocument,
  pageIdx: number,
  preserveLinks: boolean
): Promise<{ flattened: number; linksPreserved: number }> {
  const page = doc.getPage(pageIdx);
  if (!page) return { flattened: 0, linksPreserved: 0 };

  const annotsRaw = page.node.get(PDFName.of("Annots"));
  const annots = annotsRaw instanceof PDFRef ? doc.context.lookup(annotsRaw) : annotsRaw;
  if (!(annots instanceof PDFArray) || annots.size() === 0) {
    return { flattened: 0, linksPreserved: 0 };
  }

  const keptRefs: Array<PDFRef | PDFDict> = [];
  let flattened = 0;
  let linksPreserved = 0;
  let fallbackFont: Awaited<ReturnType<PDFDocument["embedFont"]>> | null = null;

  for (let i = 0; i < annots.size(); i++) {
    const rawEntry = annots.get(i);
    const annotObj = annots.lookup(i);
    if (!(annotObj instanceof PDFDict)) continue;

    const subtypeObj = annotObj.get(PDFName.of("Subtype"));
    const subtype = subtypeObj instanceof PDFName ? subtypeObj.decodeText() : "";

    // Widget annotations belong to AcroForm (handled by form.flatten when enabled)
    if (subtype === "Widget") {
      if (rawEntry instanceof PDFRef || rawEntry instanceof PDFDict) keptRefs.push(rawEntry);
      continue;
    }

    // Preserve clickable hyperlinks if requested
    if (subtype === "Link" && preserveLinks) {
      if (rawEntry instanceof PDFRef || rawEntry instanceof PDFDict) keptRefs.push(rawEntry);
      linksPreserved++;
      continue;
    }

    // Attempt to bake the annotation's Normal appearance XObject (/AP /N) into page vector content
    const rect = getNumericRect(annotObj, doc.context);
    let bakedVisual = false;

    if (rect && subtype !== "Link") {
      const [rx1, ry1, rx2, ry2] = rect;
      const rw = Math.max(0.5, rx2 - rx1);
      const rh = Math.max(0.5, ry2 - ry1);

      const apRaw = annotObj.get(PDFName.of("AP"));
      const apDict = apRaw instanceof PDFRef ? doc.context.lookup(apRaw) : apRaw;

      if (apDict instanceof PDFDict) {
        let normalRefOrObj = apDict.get(PDFName.of("N"));
        let normalObj =
          normalRefOrObj instanceof PDFRef ? doc.context.lookup(normalRefOrObj) : normalRefOrObj;

        // Handle appearance sub-dictionary keyed by /AS (appearance state)
        if (normalObj instanceof PDFDict && !(normalObj instanceof PDFStream)) {
          const asName = annotObj.get(PDFName.of("AS"));
          const stateKey = asName instanceof PDFName ? asName : normalObj.keys()[0];
          if (stateKey) {
            normalRefOrObj = normalObj.get(stateKey);
            normalObj =
              normalRefOrObj instanceof PDFRef ? doc.context.lookup(normalRefOrObj) : normalRefOrObj;
          }
        }

        if (normalObj instanceof PDFStream) {
          try {
            const xObjRef =
              normalRefOrObj instanceof PDFRef
                ? normalRefOrObj
                : doc.context.register(normalObj);

            // Compute scale/translate from Form XObject BBox into annotation Rect
            let bx1 = 0;
            let by1 = 0;
            let bw = rw;
            let bh = rh;
            const bboxRaw = normalObj.dict.get(PDFName.of("BBox"));
            const bboxObj = bboxRaw instanceof PDFRef ? doc.context.lookup(bboxRaw) : bboxRaw;
            if (bboxObj instanceof PDFArray && bboxObj.size() >= 4) {
              const b0 = bboxObj.lookup(0);
              const b1 = bboxObj.lookup(1);
              const b2 = bboxObj.lookup(2);
              const b3 = bboxObj.lookup(3);
              if (
                b0 instanceof PDFNumber &&
                b1 instanceof PDFNumber &&
                b2 instanceof PDFNumber &&
                b3 instanceof PDFNumber
              ) {
                bx1 = b0.asNumber();
                by1 = b1.asNumber();
                bw = Math.max(0.5, Math.abs(b2.asNumber() - bx1));
                bh = Math.max(0.5, Math.abs(b3.asNumber() - by1));
              }
            }

            const sx = rw / bw;
            const sy = rh / bh;
            const tx = rx1 - bx1 * sx;
            const ty = ry1 - by1 * sy;

            const xObjName = PDFName.of(`BgFlatAnnot_${pageIdx}_${i}`);
            page.node.setXObject(xObjName, xObjRef);
            page.pushOperators(
              pushGraphicsState(),
              concatTransformationMatrix(sx, 0, 0, sy, tx, ty),
              drawObject(xObjName),
              popGraphicsState()
            );
            bakedVisual = true;
          } catch {
            // Fall through to text fallback if malformed stream
          }
        }
      }

      // Fallback for bare FreeText / Text annotations with no /AP stream
      if (!bakedVisual && (subtype === "FreeText" || subtype === "Stamp")) {
        const contents = readPdfText(annotObj.get(PDFName.of("Contents")));
        if (contents) {
          if (!fallbackFont) {
            fallbackFont = await doc.embedFont(StandardFonts.Helvetica);
          }
          page.drawText(contents.slice(0, 200), {
            x: rx1 + 2,
            y: Math.max(ry1 + 2, ry2 - 12),
            size: 10,
            font: fallbackFont,
            color: rgb(0.12, 0.12, 0.12),
            maxWidth: Math.max(24, rw - 4),
          });
        }
      }
    }

    flattened++;
  }

  if (keptRefs.length === 0) {
    page.node.delete(PDFName.of("Annots"));
  } else {
    const newArr = doc.context.obj(keptRefs);
    page.node.set(PDFName.of("Annots"), newArr);
  }

  return { flattened, linksPreserved };
}

function applyDocumentCleanup(
  doc: PDFDocument,
  opts: FlattenPdfOptions
): { ocgLayersMerged: number; scriptsStripped: number } {
  let ocgLayersMerged = 0;
  let scriptsStripped = 0;

  if (opts.mergeOcgLayers) {
    const ocRaw = doc.catalog.get(PDFName.of("OCProperties"));
    if (ocRaw) {
      const ocObj = ocRaw instanceof PDFRef ? doc.context.lookup(ocRaw) : ocRaw;
      if (ocObj instanceof PDFDict) {
        const ocgsRaw = ocObj.get(PDFName.of("OCGs"));
        const ocgs = ocgsRaw instanceof PDFRef ? doc.context.lookup(ocgsRaw) : ocgsRaw;
        ocgLayersMerged = ocgs instanceof PDFArray ? ocgs.size() : 1;
      } else {
        ocgLayersMerged = 1;
      }
      doc.catalog.delete(PDFName.of("OCProperties"));
    }
  }

  if (opts.stripJavaScript) {
    if (doc.catalog.get(PDFName.of("OpenAction"))) {
      doc.catalog.delete(PDFName.of("OpenAction"));
      scriptsStripped++;
    }
    if (doc.catalog.get(PDFName.of("AA"))) {
      doc.catalog.delete(PDFName.of("AA"));
      scriptsStripped++;
    }
    const namesRaw = doc.catalog.get(PDFName.of("Names"));
    const namesObj = namesRaw instanceof PDFRef ? doc.context.lookup(namesRaw) : namesRaw;
    if (namesObj instanceof PDFDict && namesObj.get(PDFName.of("JavaScript"))) {
      namesObj.delete(PDFName.of("JavaScript"));
      scriptsStripped++;
    }
    for (let i = 0; i < doc.getPageCount(); i++) {
      const pg = doc.getPage(i);
      if (pg?.node.get(PDFName.of("AA"))) {
        pg.node.delete(PDFName.of("AA"));
        scriptsStripped++;
      }
    }
  }

  if (opts.sanitizeMetadata) {
    doc.setTitle("");
    doc.setAuthor("");
    doc.setSubject("");
    doc.setKeywords([]);
    doc.setCreator("");
    doc.setProducer("bg.tools Flatten PDF");
    doc.catalog.delete(PDFName.of("Metadata"));
  }

  return { ocgLayersMerged, scriptsStripped };
}

/**
 * Advanced PDF Flattener supporting Smart Vector Flatten and Full Visual Burn-In Flatten,
 * page ranges, annotation appearance baking, hyperlink preservation, OCG layer merge,
 * JavaScript stripping, and metadata sanitization.
 */
export async function flattenPdfAdvanced(
  buffer: ArrayBuffer,
  options?: Partial<FlattenPdfOptions>,
  onProgress?: (percent: number, status: string) => void
): Promise<FlattenPdfResult> {
  const opts: FlattenPdfOptions = { ...DEFAULT_FLATTEN_PDF_OPTIONS, ...(options || {}) };
  const audit = await inspectPdfForFlattening(buffer);
  const totalPages = audit.pageCount;
  if (totalPages === 0) throw new Error("PDF has no pages.");

  const targetPages = parseLayoutPageRange(opts.pageRangeStr, totalPages);
  const targetSet = new Set(targetPages);
  const isFullDocTarget = targetSet.size === totalPages;

  // =========================================================================
  // MODE 1: FULL VISUAL FLATTEN (High-DPI Burn-In — 100% Uneditable Pages)
  // =========================================================================
  if (opts.mode === "visual") {
    onProgress?.(5, "Preparing form appearances for visual burn-in...");

    // Pre-flatten AcroForm in memory so pdf.js renders 100% of entered values reliably
    let renderSourceBuf = buffer;
    try {
      const prepDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
      const prepForm = prepDoc.getForm();
      try {
        prepForm.updateFieldAppearances();
      } catch {
        // ignore font appearance fallback
      }
      if (opts.flattenFormFields) {
        try {
          prepForm.flatten();
        } catch {
          // ignore
        }
      }
      const prepBytes = await prepDoc.save({ useObjectStreams: true });
      renderSourceBuf = prepBytes.buffer.slice(
        prepBytes.byteOffset,
        prepBytes.byteOffset + prepBytes.byteLength
      ) as ArrayBuffer;
    } catch {
      renderSourceBuf = buffer;
    }

    const origDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
    const outDoc = await PDFDocument.create();
    const scale = Math.max(1.25, (opts.visualDpi || 200) / 72);
    const quality = Math.max(0.55, Math.min(1, (opts.visualQuality || 92) / 100));

    let flattenedPagesCount = 0;

    for (let p = 1; p <= totalPages; p++) {
      onProgress?.(
        Math.round((p / totalPages) * 92),
        `Flattening page ${p} of ${totalPages} (${opts.visualDpi} DPI)...`
      );

      if (!targetSet.has(p) || typeof document === "undefined") {
        const [copied] = await outDoc.copyPages(origDoc, [p - 1]);
        if (copied) outDoc.addPage(copied);
        continue;
      }

      const srcPage = origDoc.getPage(p - 1)!;
      const { width: pw, height: ph } = srcPage.getSize();
      const rendered = await renderPdfPage(renderSourceBuf, p, scale);

      // Re-encode via canvas to JPEG at chosen quality on white background
      const imgEl = await new Promise<HTMLImageElement>((resolve, reject) => {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = () => reject(new Error(`Failed to render page ${p}`));
        im.src = rendered.dataUrl;
      });
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, imgEl.naturalWidth || imgEl.width);
      canvas.height = Math.max(1, imgEl.naturalHeight || imgEl.height);
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas context unavailable.");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(imgEl, 0, 0);

      const jpgBytes = dataUrlToBytes(canvas.toDataURL("image/jpeg", quality));
      const embedded = await outDoc.embedJpg(jpgBytes);
      const outPage = outDoc.addPage([pw, ph]);
      outPage.drawImage(embedded, { x: 0, y: 0, width: pw, height: ph });
      flattenedPagesCount++;
    }

    const { ocgLayersMerged, scriptsStripped } = applyDocumentCleanup(outDoc, opts);
    onProgress?.(98, "Saving flattened PDF...");
    const pdfBytes = await outDoc.save({ useObjectStreams: true });

    return {
      pdfBytes,
      pageCount: outDoc.getPageCount(),
      flattenedPagesCount,
      summary: {
        mode: "visual",
        formsFlattened: audit.formFieldCount,
        annotationsFlattened: audit.annotationCount,
        linksPreserved: 0,
        ocgLayersMerged: Math.max(ocgLayersMerged, audit.ocgLayerCount),
        scriptsStripped: Math.max(scriptsStripped, audit.scriptCount),
      },
    };
  }

  // =========================================================================
  // MODE 2: SMART VECTOR FLATTEN (Preserves Crisp Selectable Body Text!)
  // =========================================================================
  onProgress?.(15, "Baking form fields into vector page streams...");
  const workDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });

  let formsFlattened = 0;
  if (opts.flattenFormFields) {
    try {
      const form = workDoc.getForm();
      formsFlattened = form.getFields().length;
      try {
        form.updateFieldAppearances();
      } catch {
        // Some custom non-Latin fonts may skip appearance regen; existing /AP streams stay intact
      }
      form.flatten();
    } catch {
      // No AcroForm or already flat
    }
  }

  let annotationsFlattened = 0;
  let linksPreserved = 0;

  if (opts.flattenAnnotations) {
    for (let p = 1; p <= totalPages; p++) {
      if (!targetSet.has(p)) continue;
      onProgress?.(
        25 + Math.round((p / totalPages) * 55),
        `Flattening vector annotations on page ${p} of ${totalPages}...`
      );
      const res = await bakePageAnnotationsVector(workDoc, p - 1, opts.preserveLinks);
      annotationsFlattened += res.flattened;
      linksPreserved += res.linksPreserved;
    }
  } else {
    linksPreserved = audit.linkCount;
  }

  let finalDoc = workDoc;

  // If user selected a partial custom page range, keep non-target pages untouched from original
  if (!isFullDocTarget) {
    onProgress?.(85, "Assembling flattened & untouched pages...");
    const origDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
    const assembled = await PDFDocument.create();
    for (let p = 1; p <= totalPages; p++) {
      const src = targetSet.has(p) ? workDoc : origDoc;
      const [copied] = await assembled.copyPages(src, [p - 1]);
      if (copied) assembled.addPage(copied);
    }
    finalDoc = assembled;
  }

  const { ocgLayersMerged, scriptsStripped } = applyDocumentCleanup(finalDoc, opts);
  onProgress?.(96, "Saving optimized flattened PDF...");
  const pdfBytes = await finalDoc.save({ useObjectStreams: true });

  return {
    pdfBytes,
    pageCount: finalDoc.getPageCount(),
    flattenedPagesCount: targetSet.size,
    summary: {
      mode: "vector",
      formsFlattened,
      annotationsFlattened,
      linksPreserved,
      ocgLayersMerged,
      scriptsStripped,
    },
  };
}
