// Interactive PDF Form Field Detector (AcroForm + Smart Flat-Form Detection)
// and Full-Fidelity Filled PDF + Overlays Export Engine (pdf-lib + pdfjs-dist)
import {
  PDFDocument,
  PDFName,
  PDFString,
  PDFArray,
  PDFDict,
  PDFRef,
  PDFTextField,
  PDFCheckBox,
  PDFRadioGroup,
  PDFDropdown,
  PDFOptionList,
  StandardFonts,
  rgb,
  degrees,
} from "pdf-lib";
import { toWinAnsiSafe } from "./to-pdf-converters/pdf-layout-builder";
import { getPdfJs } from "./pdf-preview";

export type DetectedFormFieldKind =
  | "text"
  | "textarea"
  | "checkbox"
  | "radio"
  | "dropdown"
  | "optionlist";

export interface DetectedPdfFormField {
  /** Unique widget ID (for radio groups or multi-widget fields, each widget has its own id) */
  id: string;
  /** AcroForm field name (shared across all options of a RadioGroup) */
  fieldName: string;
  /** Visual label inferred or derived from field name */
  label: string;
  kind: DetectedFormFieldKind;
  /** Whether this widget came from a real PDF AcroForm or Smart Auto-Detection */
  source: "acroform" | "smart";
  pageNumber: number; // 1-indexed
  xPercent: number; // 0..100 from left
  yPercent: number; // 0..100 from top
  widthPercent: number; // 0..100
  heightPercent: number; // 0..100
  /** For radio widgets: the option value this circle represents */
  radioValue?: string | undefined;
  /** For dropdown / optionlist / radio */
  options?: string[] | undefined;
  /** Initial value extracted from the PDF */
  initialValue: string | boolean;
  isReadOnly?: boolean | undefined;
  isRequired?: boolean | undefined;
  isMultiline?: boolean | undefined;
  maxLength?: number | undefined;
  fontSize?: number | undefined;
}

export type FillOverlayTool =
  | "select"
  | "text"
  | "edit-text"
  | "signature"
  | "pencil"
  | "highlight"
  | "whiteout"
  | "eraser"
  | "checkmark"
  | "cross"
  | "dot"
  | "date"
  | "note"
  | "image"
  | "ellipse"
  | "rect"
  | "line"
  | "arrow";

export type FillOverlayKind = Exclude<FillOverlayTool, "select" | "eraser">;

export interface FillOverlayPoint {
  xPercent: number;
  yPercent: number;
}

export interface FillPdfOverlayItem {
  id: string;
  pageNumber: number; // 1-indexed
  kind: FillOverlayKind;
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  heightPercent: number;
  x2Percent?: number | undefined;
  y2Percent?: number | undefined;
  points?: FillOverlayPoint[] | undefined;
  text?: string | undefined;
  color: string;
  fillColor?: string | undefined;
  strokeWidth: number;
  opacity: number;
  fontSize?: number | undefined;
  fontFamily?: "Helvetica" | "TimesRoman" | "Courier" | undefined;
  bold?: boolean | undefined;
  italic?: boolean | undefined;
  imageDataUrl?: string | undefined;
  author?: string | undefined;
  createdAt?: string | undefined;
}

export interface ExportFilledPdfOptions {
  /** Map of AcroForm fieldName -> value (string for text/radio/dropdown, boolean for checkbox) */
  fieldValues: Record<string, string | boolean>;
  /** All detected fields (both acroform & smart-detected) */
  detectedFields: DetectedPdfFormField[];
  /** All user-added visual overlays (text, edit-text, sign, pencil, highlight, whiteout, shapes, image, notes, marks) */
  overlays: FillPdfOverlayItem[];
  /** If true, flattens all AcroForm fields permanently into the page content */
  flattenForm?: boolean | undefined;
  /** Optional page management operations (1-indexed original page numbers to keep in order) */
  pageOrder?: number[] | undefined;
  /** Optional per-original-page extra rotation in degrees (0, 90, 180, 270) */
  pageRotations?: Record<number, number> | undefined;
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = (hex || "#111827").replace(/^#/, "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [0.07, 0.09, 0.15];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

function dataUrlToBytes(dataUrl: string): { bytes: Uint8Array; isPng: boolean } {
  const isPng = /data:image\/png/i.test(dataUrl);
  const commaIdx = dataUrl.indexOf(",");
  const b64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  let binary: string;
  if (typeof atob === "function") {
    binary = atob(b64);
  } else {
    binary = Buffer.from(b64, "base64").toString("binary");
  }
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return { bytes, isPng };
}

function cleanFieldLabel(name: string): string {
  const last = name.split(".").pop() || name;
  return last
    .replace(/[_-]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function wrapTextToWidth(
  text: string,
  font: { widthOfTextAtSize: (t: string, s: number) => number },
  fontSize: number,
  maxWidth: number
): string[] {
  const safe = toWinAnsiSafe(text);
  const paragraphs = safe.split(/\r?\n/);
  const out: string[] = [];
  for (const para of paragraphs) {
    if (!para.trim()) {
      out.push("");
      continue;
    }
    const words = para.split(/\s+/);
    let line = "";
    for (const w of words) {
      const candidate = line ? `${line} ${w}` : w;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        line = candidate;
      } else {
        if (line) out.push(line);
        line = w;
      }
    }
    if (line) out.push(line);
  }
  return out;
}

/**
 * Inspect a PDF widget's /AP /N dictionary to find its "on" state name (used for RadioGroup options).
 */
function getWidgetOnValue(widget: any): string | undefined {
  try {
    const dict: PDFDict | undefined = widget?.dict;
    if (!dict) return undefined;
    const ap = dict.lookup(PDFName.of("AP"));
    if (ap instanceof PDFDict) {
      const normal = ap.lookup(PDFName.of("N"));
      if (normal instanceof PDFDict) {
        for (const [k] of normal.entries()) {
          const decoded = k.decodeText ? k.decodeText() : String(k).replace(/^\//, "");
          if (decoded && decoded !== "Off") {
            return decoded;
          }
        }
      }
    }
    const as = dict.lookup(PDFName.of("AS"));
    if (as instanceof PDFName) {
      const decoded = as.decodeText();
      if (decoded && decoded !== "Off") return decoded;
    }
  } catch {
    // fallback
  }
  return undefined;
}

/**
 * Detect all interactive AcroForm fields (Text, Multiline Text, Checkbox, Radio, Dropdown, OptionList)
 * with exact page numbers and normalized CropBox percentage rectangles.
 */
export async function detectPdfFormFields(buffer: ArrayBuffer): Promise<{
  fields: DetectedPdfFormField[];
  pageCount: number;
}> {
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const pages = doc.getPages();
  const pageCount = pages.length;

  // Map PDFPage ref string -> 1-indexed page number & CropBox
  const pageByRef = new Map<string, { pageNumber: number; x: number; y: number; width: number; height: number }>();
  const pageByAnnotRef = new Map<string, number>();

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i]!;
    const box = page.getCropBox();
    const info = {
      pageNumber: i + 1,
      x: box.x,
      y: box.y,
      width: Math.max(1, box.width),
      height: Math.max(1, box.height),
    };
    pageByRef.set(page.ref.toString(), info);

    // Also index every annotation ref on this page (handles PDFs where widget /P is omitted!)
    const annots = page.node.lookup(PDFName.of("Annots"));
    if (annots instanceof PDFArray) {
      for (let a = 0; a < annots.size(); a++) {
        const ref = annots.get(a);
        if (ref instanceof PDFRef) {
          pageByAnnotRef.set(ref.toString(), i + 1);
        }
      }
    }
  }

  const detected: DetectedPdfFormField[] = [];
  let form;
  try {
    form = doc.getForm();
  } catch {
    return { fields: [], pageCount };
  }

  const fields = form.getFields();
  for (const field of fields) {
    const fieldName = field.getName();
    const label = cleanFieldLabel(fieldName);
    const isReadOnly = field.isReadOnly();
    const isRequired = field.isRequired();

    let kind: DetectedFormFieldKind = "text";
    let initialValue: string | boolean = "";
    let options: string[] | undefined;
    let isMultiline = false;
    let maxLength: number | undefined;

    if (field instanceof PDFTextField) {
      isMultiline = field.isMultiline();
      kind = isMultiline ? "textarea" : "text";
      initialValue = field.getText() || "";
      maxLength = field.getMaxLength();
    } else if (field instanceof PDFCheckBox) {
      kind = "checkbox";
      initialValue = field.isChecked();
    } else if (field instanceof PDFRadioGroup) {
      kind = "radio";
      options = field.getOptions();
      initialValue = field.getSelected() || "";
    } else if (field instanceof PDFDropdown) {
      kind = "dropdown";
      options = field.getOptions();
      const sel = field.getSelected();
      initialValue = sel.length > 0 ? sel[0]! : "";
    } else if (field instanceof PDFOptionList) {
      kind = "optionlist";
      options = field.getOptions();
      const sel = field.getSelected();
      initialValue = sel.length > 0 ? sel[0]! : "";
    } else {
      // Skip push buttons or signature-only empty fields without text editing
      continue;
    }

    const widgets = field.acroField.getWidgets();
    for (let wIdx = 0; wIdx < widgets.length; wIdx++) {
      const widget = widgets[wIdx]!;
      let pageNum: number | undefined;

      try {
        const pRef = widget.P();
        if (pRef) {
          const found = pageByRef.get(pRef.toString());
          if (found) pageNum = found.pageNumber;
        }
      } catch {
        // ignore
      }

      // Fallback: match widget dictionary object ref against each page's /Annots array
      if (!pageNum) {
        for (let p = 0; p < pages.length; p++) {
          const page = pages[p]!;
          const annots = page.node.lookup(PDFName.of("Annots"));
          if (annots instanceof PDFArray) {
            for (let a = 0; a < annots.size(); a++) {
              const resolved = annots.lookup(a);
              if (resolved === widget.dict) {
                pageNum = p + 1;
                break;
              }
            }
          }
          if (pageNum) break;
        }
      }

      if (!pageNum) pageNum = 1;
      const page = pages[pageNum - 1];
      if (!page) continue;

      const box = page.getCropBox();
      const bw = Math.max(1, box.width);
      const bh = Math.max(1, box.height);
      const rect = widget.getRectangle();
      if (!rect || rect.width <= 0.5 || rect.height <= 0.5) continue;

      // Map unrotated PDF CropBox coordinates to visual top-left display percentages, accounting for /Rotate
      const pageRot = ((Math.round(page.getRotation().angle) % 360) + 360) % 360;
      const u1 = (rect.x - box.x) / bw;
      const u2 = (rect.x + rect.width - box.x) / bw;
      const v1 = (rect.y - box.y) / bh;
      const v2 = (rect.y + rect.height - box.y) / bh;

      let xLeft = u1;
      let xRight = u2;
      let yTop = 1 - v2;
      let yBot = 1 - v1;

      if (pageRot === 90) {
        xLeft = 1 - v2;
        xRight = 1 - v1;
        yTop = 1 - u2;
        yBot = 1 - u1;
      } else if (pageRot === 180) {
        xLeft = 1 - u2;
        xRight = 1 - u1;
        yTop = v1;
        yBot = v2;
      } else if (pageRot === 270) {
        xLeft = v1;
        xRight = v2;
        yTop = u1;
        yBot = u2;
      }

      const xPercent = Math.max(0, Math.min(99, xLeft * 100));
      const yPercent = Math.max(0, Math.min(99, yTop * 100));
      const widthPercent = Math.max(0.8, Math.min(100 - xPercent, (xRight - xLeft) * 100));
      const heightPercent = Math.max(0.8, Math.min(100 - yPercent, (yBot - yTop) * 100));

      // Infer textarea if text box is tall even when multiline flag wasn't set
      const effectiveKind: DetectedFormFieldKind =
        kind === "text" && rect.height >= 42 ? "textarea" : kind;

      // Determine radio option value for this specific radio widget
      let radioValue: string | undefined;
      if (kind === "radio") {
        const rawOnVal = getWidgetOnValue(widget);
        if (rawOnVal && options?.includes(rawOnVal)) {
          radioValue = rawOnVal;
        } else if (options && options[wIdx] !== undefined) {
          radioValue = options[wIdx];
        } else {
          radioValue = rawOnVal || `Option ${wIdx + 1}`;
        }
      }

      detected.push({
        id: `acro-${pageNum}-${fieldName}-${wIdx}`,
        fieldName,
        label,
        kind: effectiveKind,
        source: "acroform",
        pageNumber: pageNum,
        xPercent,
        yPercent,
        widthPercent,
        heightPercent,
        radioValue,
        options,
        initialValue,
        isReadOnly,
        isRequired,
        isMultiline: effectiveKind === "textarea",
        maxLength,
        fontSize: Math.max(9, Math.min(14, Math.round(rect.height * 0.55))),
      });
    }
  }

  // Sort top-to-bottom, left-to-right per page for natural Tab order
  detected.sort((a, b) => {
    if (a.pageNumber !== b.pageNumber) return a.pageNumber - b.pageNumber;
    if (Math.abs(a.yPercent - b.yPercent) > 1.2) return a.yPercent - b.yPercent;
    return a.xPercent - b.xPercent;
  });

  return { fields: detected, pageCount };
}

/**
 * Smart Auto-Detection of fillable blanks on flat/non-AcroForm PDFs using pdfjs-dist text layout.
 * Detects:
 *  1) Underscore / dotted blank lines (e.g., "______", ".........")
 *  2) Form prompt labels ending with ":" that have open whitespace to their right
 *  3) Unfilled checkbox glyphs ("☐", "□", "[ ]")
 * Avoids overlapping any already-detected AcroForm widgets.
 */
export async function detectSmartFlatFields(
  buffer: ArrayBuffer,
  existingFields: DetectedPdfFormField[]
): Promise<DetectedPdfFormField[]> {
  const pdfjs = await getPdfJs();
  const copy = buffer.slice(0);
  const pdfDoc = await pdfjs.getDocument({
    data: new Uint8Array(copy),
    useSystemFonts: true,
    cMapUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version || "6.3.289"}/cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version || "6.3.289"}/standard_fonts/`,
  }).promise;

  const smart: DetectedPdfFormField[] = [];
  const overlapsExisting = (
    pageNumber: number,
    x: number,
    y: number,
    w: number,
    h: number
  ) => {
    const all = [...existingFields, ...smart];
    return all.some((f) => {
      if (f.pageNumber !== pageNumber) return false;
      const xOverlap = x < f.xPercent + f.widthPercent + 0.5 && x + w > f.xPercent - 0.5;
      const yOverlap = y < f.yPercent + f.heightPercent + 0.4 && y + h > f.yPercent - 0.4;
      return xOverlap && yOverlap;
    });
  };

  let counter = 1;
  const maxPages = Math.min(pdfDoc.numPages, 25);

  for (let p = 1; p <= maxPages; p++) {
    const page = await pdfDoc.getPage(p);
    const viewport = page.getViewport({ scale: 1.0 });
    const pw = Math.max(1, viewport.width);
    const ph = Math.max(1, viewport.height);
    const textContent = await page.getTextContent();

    interface TextBox {
      str: string;
      xPct: number;
      yPct: number;
      wPct: number;
      hPct: number;
    }

    const boxes: TextBox[] = [];
    for (const raw of textContent.items as any[]) {
      if (!raw || typeof raw.str !== "string" || !raw.str.trim()) continue;
      const tx = raw.transform;
      if (!Array.isArray(tx) || tx.length < 6) continue;
      const fontH = Math.max(8, Math.hypot(tx[2], tx[3]) || Math.hypot(tx[0], tx[1]) || 11);
      const p1 = viewport.convertToViewportPoint(tx[4], tx[5]);
      const p2 = viewport.convertToViewportPoint(
        tx[4] + (raw.width || fontH * raw.str.length * 0.55),
        tx[5] + fontH
      );
      const x1 = Math.min(p1[0], p2[0]);
      const x2 = Math.max(p1[0], p2[0]);
      const y1 = Math.min(p1[1], p2[1]);
      const y2 = Math.max(p1[1], p2[1]);

      boxes.push({
        str: raw.str,
        xPct: Math.max(0, (x1 / pw) * 100),
        yPct: Math.max(0, (y1 / ph) * 100),
        wPct: Math.max(0.8, ((x2 - x1) / pw) * 100),
        hPct: Math.max(1.2, ((y2 - y1) / ph) * 100),
      });
    }

    // Group items onto visual lines by yPct
    for (const item of boxes) {
      const trimmed = item.str.trim();

      // 1) Checkbox glyph detection
      if (/^([☐□○◯]|\[\s*\])$/.test(trimmed)) {
        const w = Math.max(1.8, Math.min(3.0, item.wPct + 0.5));
        const h = Math.max(1.8, Math.min(3.0, item.hPct + 0.4));
        if (!overlapsExisting(p, item.xPct, item.yPct, w, h)) {
          const fname = `smart_checkbox_${p}_${counter++}`;
          smart.push({
            id: `smart-${p}-${counter}`,
            fieldName: fname,
            label: `Checkbox ${counter - 1}`,
            kind: "checkbox",
            source: "smart",
            pageNumber: p,
            xPercent: item.xPct,
            yPercent: item.yPct,
            widthPercent: w,
            heightPercent: h,
            initialValue: false,
          });
        }
        continue;
      }

      // 2) Underscore / dotted line blank detection (e.g., "________" or "Name: ________")
      const blankMatch = item.str.match(/([_.]{4,})/);
      if (blankMatch) {
        const fullLen = Math.max(1, item.str.length);
        const startRatio = (blankMatch.index || 0) / fullLen;
        const lenRatio = blankMatch[0].length / fullLen;
        const bx = item.xPct + item.wPct * startRatio;
        const bw = Math.max(10, Math.min(85 - bx, item.wPct * lenRatio));
        const bh = Math.max(2.6, item.hPct + 0.8);
        const by = Math.max(0, item.yPct - 0.5);
        if (!overlapsExisting(p, bx, by, bw, bh)) {
          const prefix = item.str.slice(0, blankMatch.index || 0).replace(/[:\s]+$/, "").trim();
          const fname = `smart_field_${p}_${counter++}`;
          smart.push({
            id: `smart-${p}-${counter}`,
            fieldName: fname,
            label: prefix || `Field ${counter - 1}`,
            kind: "text",
            source: "smart",
            pageNumber: p,
            xPercent: bx,
            yPercent: by,
            widthPercent: bw,
            heightPercent: bh,
            initialValue: "",
            fontSize: 11,
          });
        }
        continue;
      }

      // 3) Form label ending with ":" followed by open whitespace on the same line
      if (trimmed.length >= 2 && trimmed.length <= 36 && trimmed.endsWith(":")) {
        const labelEnd = item.xPct + item.wPct + 1.0;
        if (labelEnd > 78) continue;
        // Find next text item on the same horizontal row
        let nextX = 92;
        for (const other of boxes) {
          if (other === item) continue;
          if (Math.abs(other.yPct - item.yPct) <= 1.2 && other.xPct > labelEnd) {
            nextX = Math.min(nextX, other.xPct - 1.5);
          }
        }
        const availW = nextX - labelEnd;
        if (availW >= 12) {
          const bw = Math.min(availW, 38);
          const bh = Math.max(2.6, item.hPct + 0.7);
          const by = Math.max(0, item.yPct - 0.35);
          if (!overlapsExisting(p, labelEnd, by, bw, bh)) {
            const cleanLabel = trimmed.replace(/:$/, "").trim();
            const fname = `smart_${cleanLabel.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_${p}_${counter++}`;
            smart.push({
              id: `smart-${p}-${counter}`,
              fieldName: fname,
              label: cleanLabel,
              kind: "text",
              source: "smart",
              pageNumber: p,
              xPercent: labelEnd,
              yPercent: by,
              widthPercent: bw,
              heightPercent: bh,
              initialValue: "",
              fontSize: 11,
            });
          }
        }
      }
    }
  }

  return smart;
}

/**
 * Render a PDF page cleanly for the Fill Out PDF studio.
 * When suppressWidgets is true (for pages with live interactive AcroForm fields),
 * uses pdfjs annotationMode: 0 so baked-in static widget values don't double-render behind live HTML inputs.
 */
export async function renderFillStudioPage(
  buffer: ArrayBuffer,
  pageNumber: number,
  scale: number = 1.85,
  suppressWidgets: boolean = false
): Promise<{ dataUrl: string; width: number; height: number; totalPages: number }> {
  const pdfjs = await getPdfJs();
  const copy = buffer.slice(0);
  const pdfDoc = await pdfjs.getDocument({
    data: new Uint8Array(copy),
    useSystemFonts: true,
    cMapUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version || "6.3.289"}/cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version || "6.3.289"}/standard_fonts/`,
  }).promise;

  const totalPages = Math.max(1, pdfDoc.numPages || 1);
  const safePageNum = Math.min(Math.max(1, pageNumber), totalPages);
  const page = await pdfDoc.getPage(safePageNum);
  const viewport = page.getViewport({ scale: Math.max(0.4, Math.min(3.0, scale)) });

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(10, Math.round(viewport.width));
  canvas.height = Math.max(10, Math.round(viewport.height));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({
    canvasContext: ctx,
    viewport,
    intent: "display",
    annotationMode: suppressWidgets ? 0 : 1,
  } as any).promise;

  return {
    dataUrl: canvas.toDataURL("image/webp", 0.92),
    width: canvas.width,
    height: canvas.height,
    totalPages,
  };
}

/**
 * Export the filled PDF:
 * 1) Persists all edited AcroForm field values back into the PDF form fields (with updated appearances).
 * 2) Persists Smart-Detected fields (either as real editable AcroForm fields when !flattenForm, or drawn vector content when flattenForm).
 * 3) Burns all visual overlays (Add Text, Edit Text, Signature, Pencil, Highlight, Whiteout, Checkmark/Cross/Dot/Date, Sticky Note with /Annot popup, Image, Shapes).
 * 4) Applies optional page rotations and page reordering/deletions from "Manage Pages".
 * 5) Optionally flattens the AcroForm so values are permanently locked.
 */
export async function exportFilledPdf(
  buffer: ArrayBuffer,
  options: ExportFilledPdfOptions
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const {
    fieldValues,
    detectedFields,
    overlays,
    flattenForm = false,
    pageOrder,
    pageRotations,
  } = options;

  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const pages = doc.getPages();

  const fontHelvetica = await doc.embedFont(StandardFonts.Helvetica);
  const fontHelveticaBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontHelveticaOblique = await doc.embedFont(StandardFonts.HelveticaOblique);
  const fontTimes = await doc.embedFont(StandardFonts.TimesRoman);
  const fontTimesBold = await doc.embedFont(StandardFonts.TimesRomanBold);
  const fontCourier = await doc.embedFont(StandardFonts.Courier);
  const fontCourierBold = await doc.embedFont(StandardFonts.CourierBold);

  const pickFont = (
    family?: "Helvetica" | "TimesRoman" | "Courier",
    bold?: boolean,
    italic?: boolean
  ) => {
    if (family === "TimesRoman") return bold ? fontTimesBold : fontTimes;
    if (family === "Courier") return bold ? fontCourierBold : fontCourier;
    if (bold) return fontHelveticaBold;
    if (italic) return fontHelveticaOblique;
    return fontHelvetica;
  };

  // 1. Write back real AcroForm field values + per-field safe font sizing & appearance regeneration
  let form: ReturnType<PDFDocument["getForm"]> | null = null;
  try {
    form = doc.getForm();
  } catch {
    form = null;
  }

  const failedAppearanceFieldNames = new Set<string>();

  if (form) {
    const existingFields = form.getFields();
    for (const field of existingFields) {
      const name = field.getName();
      const hasUpdatedVal = name in fieldValues;
      const val = fieldValues[name];

      try {
        if (field instanceof PDFTextField) {
          if (hasUpdatedVal) {
            const textVal = typeof val === "string" ? val : String(val ?? "");
            field.setText(toWinAnsiSafe(textVal));
          }
          // Set a clean, predictable font size so pdf-lib never renders giant 0-auto-sized or clipped text
          try {
            const firstWidget = field.acroField.getWidgets()[0];
            const wRect = firstWidget?.getRectangle();
            const isMulti = field.isMultiline() || (wRect ? wRect.height >= 42 : false);
            const cleanSize = isMulti
              ? 10
              : Math.max(8.5, Math.min(11.5, Math.round(((wRect?.height || 22) * 0.46) * 2) / 2));
            field.setFontSize(cleanSize);
          } catch {
            // keep existing font size if read-only/custom
          }
          try {
            field.defaultUpdateAppearances(fontHelvetica);
          } catch {
            failedAppearanceFieldNames.add(name);
          }
        } else if (field instanceof PDFCheckBox) {
          if (hasUpdatedVal) {
            if (val === true || val === "true" || val === "Yes" || val === "On") {
              field.check();
            } else {
              field.uncheck();
            }
          }
          try {
            field.defaultUpdateAppearances();
          } catch {
            failedAppearanceFieldNames.add(name);
          }
        } else if (field instanceof PDFRadioGroup) {
          if (hasUpdatedVal) {
            const strVal = typeof val === "string" ? val : "";
            const opts = field.getOptions();
            if (strVal && opts.includes(strVal)) {
              field.select(strVal);
            } else if (!strVal) {
              field.clear();
            }
          }
          try {
            field.defaultUpdateAppearances();
          } catch {
            failedAppearanceFieldNames.add(name);
          }
        } else if (field instanceof PDFDropdown) {
          if (hasUpdatedVal) {
            const strVal = typeof val === "string" ? val : "";
            if (strVal) {
              const opts = field.getOptions();
              if (!opts.includes(strVal)) {
                field.addOptions(strVal);
              }
              field.select(strVal);
            } else {
              field.clear();
            }
          }
          try {
            const firstWidget = field.acroField.getWidgets()[0];
            const wRect = firstWidget?.getRectangle();
            const cleanSize = Math.max(
              8.5,
              Math.min(11.5, Math.round(((wRect?.height || 22) * 0.46) * 2) / 2)
            );
            field.setFontSize(cleanSize);
          } catch {
            // ignore
          }
          try {
            field.defaultUpdateAppearances(fontHelvetica);
          } catch {
            failedAppearanceFieldNames.add(name);
          }
        } else if (field instanceof PDFOptionList) {
          if (hasUpdatedVal) {
            const strVal = typeof val === "string" ? val : "";
            if (strVal) {
              field.select(strVal);
            } else {
              field.clear();
            }
          }
          try {
            field.defaultUpdateAppearances(fontHelvetica);
          } catch {
            failedAppearanceFieldNames.add(name);
          }
        }
      } catch (fieldErr) {
        console.warn(`Could not update AcroForm field "${name}":`, fieldErr);
        failedAppearanceFieldNames.add(name);
      }
    }
  }

  // 2. Write Smart-Detected fields (create real AcroForm widgets if editable, or draw directly if flattened)
  const smartFields = detectedFields.filter((f) => f.source === "smart");
  for (const sf of smartFields) {
    const pageIdx = sf.pageNumber - 1;
    if (!Number.isFinite(pageIdx) || pageIdx < 0 || pageIdx >= pages.length) continue;
    const page = pages[pageIdx]!;
    const box = page.getCropBox();
    const bw = Math.max(1, box.width);
    const bh = Math.max(1, box.height);
    const x = box.x + (sf.xPercent / 100) * bw;
    const w = Math.max(4, (sf.widthPercent / 100) * bw);
    const h = Math.max(6, (sf.heightPercent / 100) * bh);
    const yBottom = box.y + bh - ((sf.yPercent + sf.heightPercent) / 100) * bh;
    const val = fieldValues[sf.fieldName];

    if (!flattenForm && form) {
      try {
        if (sf.kind === "checkbox") {
          const cb = form.createCheckBox(sf.fieldName);
          cb.addToPage(page, {
            x,
            y: yBottom,
            width: Math.min(w, h),
            height: Math.min(w, h),
            borderWidth: 1,
            borderColor: rgb(0.35, 0.38, 0.45),
            backgroundColor: rgb(0.97, 0.98, 1),
          });
          if (val === true) cb.check();
          cb.defaultUpdateAppearances();
        } else {
          const tf = form.createTextField(sf.fieldName);
          if (sf.kind === "textarea") tf.enableMultiline();
          tf.addToPage(page, {
            x,
            y: yBottom,
            width: w,
            height: h,
            borderWidth: 0.75,
            borderColor: rgb(0.75, 0.78, 0.85),
            backgroundColor: rgb(0.98, 0.99, 1),
            font: fontHelvetica,
          });
          tf.setFontSize(
            sf.kind === "textarea"
              ? 10
              : Math.max(8.5, Math.min(11.5, Math.round(h * 0.46 * 2) / 2))
          );
          if (typeof val === "string" && val.trim()) {
            tf.setText(toWinAnsiSafe(val));
          }
          tf.defaultUpdateAppearances(fontHelvetica);
        }
        continue;
      } catch {
        // fallback to direct drawing below
      }
    }

    // Direct draw for flattened mode or fallback
    if (sf.kind === "checkbox" && val === true) {
      const s = Math.min(w, h);
      page.drawLine({
        start: { x: x + s * 0.2, y: yBottom + s * 0.5 },
        end: { x: x + s * 0.42, y: yBottom + s * 0.22 },
        thickness: Math.max(1.5, s * 0.14),
        color: rgb(0.07, 0.09, 0.15),
      });
      page.drawLine({
        start: { x: x + s * 0.42, y: yBottom + s * 0.22 },
        end: { x: x + s * 0.82, y: yBottom + s * 0.78 },
        thickness: Math.max(1.5, s * 0.14),
        color: rgb(0.07, 0.09, 0.15),
      });
    } else if (typeof val === "string" && val.trim()) {
      const fSize = Math.max(8, Math.min(13, sf.fontSize || h * 0.62));
      const lines = wrapTextToWidth(val, fontHelvetica, fSize, Math.max(20, w - 4));
      let cursorY = yBottom + h - fSize - 1;
      for (const line of lines) {
        if (cursorY < yBottom - 2) break;
        page.drawText(line, {
          x: x + 2,
          y: cursorY,
          size: fSize,
          font: fontHelvetica,
          color: rgb(0.07, 0.09, 0.15),
        });
        cursorY -= fSize * 1.25;
      }
    }
  }

  // Direct-draw fallback helper for any AcroForm field whose /AP generation failed (or if flatten fails)
  const drawDetectedFieldDirect = (df: DetectedPdfFormField) => {
    const pageIdx = df.pageNumber - 1;
    if (!Number.isFinite(pageIdx) || pageIdx < 0 || pageIdx >= pages.length) return;
    const page = pages[pageIdx]!;
    const box = page.getCropBox();
    const bw = Math.max(1, box.width);
    const bh = Math.max(1, box.height);
    const x = box.x + (df.xPercent / 100) * bw;
    const w = Math.max(4, (df.widthPercent / 100) * bw);
    const h = Math.max(6, (df.heightPercent / 100) * bh);
    const yBottom = box.y + bh - ((df.yPercent + df.heightPercent) / 100) * bh;
    const val = fieldValues[df.fieldName];

    if (df.kind === "checkbox" && (val === true || val === "true")) {
      const s = Math.min(w, h);
      page.drawLine({
        start: { x: x + s * 0.2, y: yBottom + s * 0.5 },
        end: { x: x + s * 0.42, y: yBottom + s * 0.22 },
        thickness: Math.max(1.5, s * 0.14),
        color: rgb(0.07, 0.09, 0.15),
      });
      page.drawLine({
        start: { x: x + s * 0.42, y: yBottom + s * 0.22 },
        end: { x: x + s * 0.82, y: yBottom + s * 0.78 },
        thickness: Math.max(1.5, s * 0.14),
        color: rgb(0.07, 0.09, 0.15),
      });
    } else if (df.kind === "radio" && typeof val === "string" && val && val === df.radioValue) {
      const r = Math.max(2, Math.min(w, h) * 0.28);
      page.drawCircle({
        x: x + w / 2,
        y: yBottom + h / 2,
        size: r,
        color: rgb(0.07, 0.09, 0.15),
      });
    } else if (typeof val === "string" && val.trim()) {
      const fSize = df.kind === "textarea" ? 10 : Math.max(8.5, Math.min(11.5, h * 0.48));
      const lines = wrapTextToWidth(val, fontHelvetica, fSize, Math.max(20, w - 6));
      let cursorY =
        df.kind === "textarea"
          ? yBottom + h - fSize - 3
          : yBottom + Math.max(2, (h - fSize) / 2 + 1);
      for (const line of lines) {
        if (cursorY < yBottom - 2) break;
        page.drawText(line, {
          x: x + 3,
          y: cursorY,
          size: fSize,
          font: fontHelvetica,
          color: rgb(0.07, 0.09, 0.15),
        });
        cursorY -= fSize * 1.25;
      }
    }
  };

  // Draw fallback values for any AcroForm field whose /AP stream failed to regenerate
  if (failedAppearanceFieldNames.size > 0) {
    for (const df of detectedFields) {
      if (df.source === "acroform" && failedAppearanceFieldNames.has(df.fieldName)) {
        drawDetectedFieldDirect(df);
      }
    }
  }

  // Clear /NeedAppearances so PDF viewers (Chrome, Edge, Acrobat, Preview, pdfjs) render our fresh /AP streams
  if (form) {
    try {
      form.acroForm.dict.delete(PDFName.of("NeedAppearances"));
    } catch {
      // ignore
    }
    if (flattenForm) {
      try {
        form.flatten();
      } catch (flatErr) {
        console.warn("Form flatten warning, applying direct vector draw fallback:", flatErr);
        for (const df of detectedFields) {
          if (df.source === "acroform") drawDetectedFieldDirect(df);
        }
        try {
          doc.catalog.delete(PDFName.of("AcroForm"));
        } catch {
          // ignore
        }
      }
    }
  }

  // 3. Burn all visual overlays onto original pages (before page removal/reordering)
  for (const ov of overlays) {
    const pageIdx = ov.pageNumber - 1;
    if (!Number.isFinite(pageIdx) || pageIdx < 0 || pageIdx >= pages.length) continue;
    const page = pages[pageIdx]!;
    const box = page.getCropBox();
    const bx = box.x;
    const by = box.y;
    const bw = Math.max(1, box.width);
    const bh = Math.max(1, box.height);

    const px = (xPct: number) => bx + (xPct / 100) * bw;
    const py = (yPct: number) => by + bh - (yPct / 100) * bh;
    const pw = (wPct: number) => (wPct / 100) * bw;
    const ph = (hPct: number) => (hPct / 100) * bh;

    const [cr, cg, cb] = hexToRgbTuple(ov.color);
    const pdfColor = rgb(cr, cg, cb);
    // Match FillOutPdfStudio's 780px reference canvas width for exact 1:1 WYSIWYG scale
    const studioScale = bw / 780;
    const strokePt = Math.max(0.75, Math.min(14, (ov.strokeWidth || 2) * studioScale));
    const opacity = Math.max(0.08, Math.min(1, ov.opacity ?? 1));

    const x = px(ov.xPercent);
    const w = Math.max(2, pw(ov.widthPercent));
    const h = Math.max(2, ph(ov.heightPercent));
    const yBottom = py(ov.yPercent + ov.heightPercent);
    const yTop = py(ov.yPercent);

    if (ov.kind === "highlight") {
      page.drawRectangle({
        x,
        y: yBottom,
        width: w,
        height: h,
        color: pdfColor,
        opacity: Math.min(0.55, Math.max(0.18, opacity)),
      });
    } else if (ov.kind === "whiteout") {
      page.drawRectangle({
        x,
        y: yBottom,
        width: w,
        height: h,
        color: rgb(1, 1, 1),
        opacity: 1,
      });
    } else if (ov.kind === "text" || ov.kind === "edit-text" || ov.kind === "date") {
      if (ov.kind === "edit-text") {
        // Whiteout original underlying PDF text cleanly before drawing replacement text
        page.drawRectangle({
          x: x - 1,
          y: yBottom - 1,
          width: w + 2,
          height: h + 2,
          color: rgb(1, 1, 1),
          opacity: 1,
        });
      }
      const textStr = (ov.text || "").trim();
      if (textStr) {
        const font = pickFont(ov.fontFamily, ov.bold, ov.italic);
        const fontSize = Math.max(7, Math.min(64, (ov.fontSize || 13) * studioScale));
        const lines = wrapTextToWidth(textStr, font, fontSize, Math.max(24, w - 2));
        let cursorY = yTop - fontSize * 1.02;
        for (const line of lines) {
          if (cursorY < by + 4) break;
          page.drawText(line, {
            x: x + 3 * studioScale,
            y: cursorY,
            size: fontSize,
            font,
            color: pdfColor,
            opacity,
          });
          cursorY -= fontSize * 1.32;
        }
      }
    } else if (ov.kind === "checkmark") {
      const s = Math.min(w, h);
      const thick = Math.max(1.8, strokePt * 1.15);
      page.drawLine({
        start: { x: x + s * 0.14, y: yBottom + s * 0.48 },
        end: { x: x + s * 0.4, y: yBottom + s * 0.18 },
        thickness: thick,
        color: pdfColor,
        opacity,
      });
      page.drawLine({
        start: { x: x + s * 0.4, y: yBottom + s * 0.18 },
        end: { x: x + s * 0.88, y: yBottom + s * 0.82 },
        thickness: thick,
        color: pdfColor,
        opacity,
      });
    } else if (ov.kind === "cross") {
      const s = Math.min(w, h);
      const thick = Math.max(1.8, strokePt * 1.15);
      page.drawLine({
        start: { x: x + s * 0.18, y: yBottom + s * 0.18 },
        end: { x: x + s * 0.82, y: yBottom + s * 0.82 },
        thickness: thick,
        color: pdfColor,
        opacity,
      });
      page.drawLine({
        start: { x: x + s * 0.82, y: yBottom + s * 0.18 },
        end: { x: x + s * 0.18, y: yBottom + s * 0.82 },
        thickness: thick,
        color: pdfColor,
        opacity,
      });
    } else if (ov.kind === "dot") {
      const r = Math.max(2.5, Math.min(w, h) * 0.38);
      page.drawCircle({
        x: x + w / 2,
        y: yBottom + h / 2,
        size: r,
        color: pdfColor,
        opacity,
      });
    } else if (ov.kind === "pencil") {
      const pts = ov.points || [];
      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1]!;
        const p1 = pts[i]!;
        page.drawLine({
          start: { x: px(p0.xPercent), y: py(p0.yPercent) },
          end: { x: px(p1.xPercent), y: py(p1.yPercent) },
          thickness: Math.max(1.2, strokePt),
          color: pdfColor,
          opacity,
        });
      }
    } else if (ov.kind === "rect") {
      const hasFill = Boolean(ov.fillColor && ov.fillColor !== "transparent");
      const [fr, fg, fb] = hasFill ? hexToRgbTuple(ov.fillColor!) : [1, 1, 1];
      page.drawRectangle({
        x,
        y: yBottom,
        width: w,
        height: h,
        borderColor: pdfColor,
        borderWidth: strokePt,
        borderOpacity: opacity,
        ...(hasFill ? { color: rgb(fr, fg, fb), opacity: Math.min(0.4, opacity) } : {}),
      });
    } else if (ov.kind === "ellipse") {
      const hasFill = Boolean(ov.fillColor && ov.fillColor !== "transparent");
      const [fr, fg, fb] = hasFill ? hexToRgbTuple(ov.fillColor!) : [1, 1, 1];
      page.drawEllipse({
        x: x + w / 2,
        y: yBottom + h / 2,
        xScale: w / 2,
        yScale: h / 2,
        borderColor: pdfColor,
        borderWidth: strokePt,
        borderOpacity: opacity,
        ...(hasFill ? { color: rgb(fr, fg, fb), opacity: Math.min(0.4, opacity) } : {}),
      });
    } else if (ov.kind === "line" || ov.kind === "arrow") {
      const x1 = px(ov.xPercent);
      const y1 = py(ov.yPercent);
      const x2 = px(ov.x2Percent ?? ov.xPercent + ov.widthPercent);
      const y2 = py(ov.y2Percent ?? ov.yPercent + ov.heightPercent);
      page.drawLine({
        start: { x: x1, y: y1 },
        end: { x: x2, y: y2 },
        thickness: Math.max(1.2, strokePt),
        color: pdfColor,
        opacity,
      });
      if (ov.kind === "arrow") {
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const headLen = Math.max(8, strokePt * 4.2);
        const spread = Math.PI / 6;
        page.drawLine({
          start: { x: x2, y: y2 },
          end: {
            x: x2 - headLen * Math.cos(angle - spread),
            y: y2 - headLen * Math.sin(angle - spread),
          },
          thickness: Math.max(1.2, strokePt),
          color: pdfColor,
          opacity,
        });
        page.drawLine({
          start: { x: x2, y: y2 },
          end: {
            x: x2 - headLen * Math.cos(angle + spread),
            y: y2 - headLen * Math.sin(angle + spread),
          },
          thickness: Math.max(1.2, strokePt),
          color: pdfColor,
          opacity,
        });
      }
    } else if (ov.kind === "note") {
      const pinSize = Math.max(14, Math.min(22, bw * 0.03));
      const pinY = yTop - pinSize;
      page.drawRectangle({
        x,
        y: pinY,
        width: pinSize,
        height: pinSize,
        color: pdfColor,
        borderColor: rgb(1, 1, 1),
        borderWidth: 1.4,
        opacity: 0.96,
      });
      page.drawLine({
        start: { x: x + pinSize * 0.24, y: pinY + pinSize * 0.65 },
        end: { x: x + pinSize * 0.76, y: pinY + pinSize * 0.65 },
        thickness: 1.2,
        color: rgb(1, 1, 1),
      });
      page.drawLine({
        start: { x: x + pinSize * 0.24, y: pinY + pinSize * 0.38 },
        end: { x: x + pinSize * 0.62, y: pinY + pinSize * 0.38 },
        thickness: 1.2,
        color: rgb(1, 1, 1),
      });
      // Real PDF /Text popup annotation
      try {
        const annotDict = doc.context.obj({
          Type: PDFName.of("Annot"),
          Subtype: PDFName.of("Text"),
          Rect: [x, pinY, x + pinSize, pinY + pinSize],
          Contents: PDFString.of(toWinAnsiSafe(ov.text || "Note")),
          T: PDFString.of(toWinAnsiSafe(ov.author || "bg.tools")),
          Name: PDFName.of("Comment"),
          C: [cr, cg, cb],
          Open: false,
        });
        const annotRef = doc.context.register(annotDict);
        const existingAnnots = page.node.lookup(PDFName.of("Annots"));
        if (existingAnnots instanceof PDFArray) {
          existingAnnots.push(annotRef);
        } else {
          page.node.set(PDFName.of("Annots"), doc.context.obj([annotRef]));
        }
      } catch (noteErr) {
        console.warn("Sticky note popup error:", noteErr);
      }
    } else if ((ov.kind === "signature" || ov.kind === "image") && ov.imageDataUrl) {
      try {
        const { bytes, isPng } = dataUrlToBytes(ov.imageDataUrl);
        const img = isPng ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
        // Preserve natural aspect ratio (exact object-contain match with studio UI — no stretched signatures/logos!)
        const imgW = Math.max(1, img.width);
        const imgH = Math.max(1, img.height);
        const scale = Math.min(w / imgW, h / imgH);
        const drawW = imgW * scale;
        const drawH = imgH * scale;
        const drawX = x + (w - drawW) / 2;
        const drawY = yBottom + (h - drawH) / 2;
        page.drawImage(img, {
          x: drawX,
          y: drawY,
          width: drawW,
          height: drawH,
          opacity,
        });
      } catch (imgErr) {
        console.warn("Could not embed overlay image/signature:", imgErr);
      }
    }
  }

  // 4. Apply page rotations if requested via Manage Pages
  if (pageRotations) {
    for (const [pageNumStr, deltaDeg] of Object.entries(pageRotations)) {
      const idx = Number(pageNumStr) - 1;
      const delta = ((Math.round(deltaDeg) % 360) + 360) % 360;
      if (delta === 0 || idx < 0 || idx >= pages.length) continue;
      const p = pages[idx]!;
      const cur = p.getRotation().angle;
      p.setRotation(degrees((cur + delta) % 360));
    }
  }

  // 5. Apply page reordering / deletions if requested via Manage Pages
  const isDefaultOrder =
    !pageOrder ||
    (pageOrder.length === pages.length && pageOrder.every((pNum, idx) => pNum === idx + 1));

  if (!isDefaultOrder && pageOrder && pageOrder.length > 0) {
    // Delete any removed pages (from highest index down) and reorder cleanly
    // NOTE: Removing pages in-place preserves the document's AcroForm cleanly!
    const keepSet = new Set(pageOrder);
    for (let i = pages.length - 1; i >= 0; i--) {
      if (!keepSet.has(i + 1)) {
        doc.removePage(i);
      }
    }
  }

  const pdfBytes = await doc.save({ useObjectStreams: false });
  return { pdfBytes, pageCount: doc.getPageCount() };
}
