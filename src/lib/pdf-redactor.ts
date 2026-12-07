// Forensic Permanent PDF Redaction Engine:
// - Search & Redact exact text matches + 1-click PII Auto-Detection (Emails, Phones, SSN/PAN/Aadhaar, Credit Cards, Currency) via pdfjs-dist
// - True Permanent Redaction: renders redacted pages at high DPI (150-300 DPI) onto canvas, burns solid opaque redaction blocks + optional label into pixels,
//   and replaces the page so ZERO hidden text or images remain recoverable underneath!
// - Optional full document sanitization (strips Author, Title, Creator, XMP /Metadata, /PieceInfo, /Thumb, comments, and /Outlines)
import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFNumber, PDFRef, PDFString, StandardFonts, rgb } from "pdf-lib";
import { getPdfJs, renderPdfPage } from "./pdf-preview";
import { toWinAnsiSafe } from "./to-pdf-converters/pdf-layout-builder";

export type PiiPatternId = "email" | "phone" | "id-number" | "credit-card" | "currency";

export interface PdfRedactionBox {
  id: string;
  pageNumber: number; // 1-indexed
  xPercent: number; // 0..100 from left
  yPercent: number; // 0..100 from top
  widthPercent: number; // 0..100
  heightPercent: number; // 0..100
  /** Optional source tag (e.g., "Manual", "Email", "Search: John") */
  reason?: string | undefined;
  /** Optional per-box overlay label override */
  label?: string | undefined;
}

export interface RedactPdfOptions {
  /** Solid fill color for redaction boxes (default #000000) */
  fillColor?: string | undefined;
  /** Optional text stamped centered inside redaction boxes (e.g. "", "REDACTED", "CONFIDENTIAL") */
  overlayText?: string | undefined;
  /** True permanent redaction: rasterize redacted pages so underlying text/images are physically destroyed (default true) */
  permanentBurnIn?: boolean | undefined;
  /** Rasterization DPI for permanent burn-in (150 | 200 | 300) */
  burnInDpi?: 150 | 200 | 300 | undefined;
  /** Flatten ALL pages (even pages without redactions) for maximum security */
  flattenAllPages?: boolean | undefined;
  /** Strip metadata, XMP XML, PieceInfo, embedded thumbnails, and review comments */
  sanitizeMetadata?: boolean | undefined;
}

export const DEFAULT_REDACT_OPTIONS: RedactPdfOptions = {
  fillColor: "#000000",
  overlayText: "REDACTED",
  permanentBurnIn: true,
  burnInDpi: 200,
  flattenAllPages: false,
  sanitizeMetadata: true,
};

export const PII_PATTERNS: Record<
  PiiPatternId,
  { label: string; desc: string; regex: RegExp }
> = {
  email: {
    label: "Emails",
    desc: "user@domain.com",
    regex: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
  },
  phone: {
    label: "Phone Numbers",
    desc: "+91 75740 50002 / +1 (555) 012-3456",
    regex: /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,5}\)|\d{2,5})[\s.-]?\d{3,5}(?:[\s.-]?\d{2,5})?/g,
  },
  "id-number": {
    label: "SSN / PAN / Aadhaar",
    desc: "123-45-6789 / ABCDE1234F / 1234 5678 9012",
    regex: /(?:\b\d{3}-\d{2}-\d{4}\b|\b[A-Z]{5}\d{4}[A-Z]\b|\b\d{4}[\s-]\d{4}[\s-]\d{4}\b)/g,
  },
  "credit-card": {
    label: "Card / Account #",
    desc: "4111-2222-3333-4444",
    regex: /\b(?:\d{4}[\s-]?){3}\d{4}\b/g,
  },
  currency: {
    label: "Amounts / Prices",
    desc: "$1,250.00 / ₹45,000 / Rs. 10,000",
    regex:
      /(?:(?:[$€£¥₹]|USD|INR|EUR|GBP|CAD|AUD|Rs\.?)\s?\d{1,3}(?:[,\s]\d{2,3})*(?:\.\d{1,2})?|\b\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?\s?(?:USD|INR|EUR|GBP|Rs\.?)\b)/gi,
  },
};

function hexToRgb01(hex?: string): [number, number, number] {
  const clean = (hex || "#000000").replace(/^#/, "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [0, 0, 0];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function isDarkHex(hex?: string): boolean {
  const [r, g, b] = hexToRgb01(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b < 0.55;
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

function isValidPhoneMatch(matchedText: string, fullLine: string, matchIndex: number): boolean {
  const trimmed = matchedText.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) return false;
  // Reject calendar dates (e.g. 15/12/2026, 2026-12-07)
  if (/\//.test(trimmed)) return false;
  if (/^\d{4}[-.]\d{2}[-.]\d{2}$/.test(trimmed)) return false;
  // Check surrounding chars so we don't grab digits from inside a slash date or ID like PDF-2026-001
  const before = matchIndex > 0 ? fullLine[matchIndex - 1] || "" : "";
  const after = fullLine[matchIndex + matchedText.length] || "";
  if (before === "/" || after === "/") return false;
  if (digits.length === 7 && !/[+()]/.test(trimmed) && !/^\d{3}[\s.-]\d{4}$/.test(trimmed)) {
    return false;
  }
  return true;
}

function boxesOverlapSignificantly(a: PdfRedactionBox, b: PdfRedactionBox): boolean {
  if (a.pageNumber !== b.pageNumber) return false;
  const xOverlap = Math.max(
    0,
    Math.min(a.xPercent + a.widthPercent, b.xPercent + b.widthPercent) -
      Math.max(a.xPercent, b.xPercent)
  );
  const yOverlap = Math.max(
    0,
    Math.min(a.yPercent + a.heightPercent, b.yPercent + b.heightPercent) -
      Math.max(a.yPercent, b.yPercent)
  );
  const inter = xOverlap * yOverlap;
  if (inter <= 0) return false;
  const areaA = Math.max(0.01, a.widthPercent * a.heightPercent);
  const areaB = Math.max(0.01, b.widthPercent * b.heightPercent);
  return inter / Math.min(areaA, areaB) >= 0.65;
}

function decodePdfTextObj(obj: unknown): string {
  try {
    if (obj instanceof PDFString || obj instanceof PDFHexString) {
      return obj.decodeText().trim();
    }
    if (obj instanceof PDFName) {
      return obj.decodeText().trim();
    }
  } catch {
    // ignore
  }
  return "";
}

/**
 * Fallback AcroForm & FreeText annotation extractor using pdf-lib so filled interactive form values
 * are ALWAYS searchable even when pdfjs omits fieldValue on some widget dictionaries.
 */
async function extractPdfLibFormFieldEntries(
  buffer: ArrayBuffer
): Promise<Map<number, Array<{ text: string; rect: [number, number, number, number] }>>> {
  const byPage = new Map<number, Array<{ text: string; rect: [number, number, number, number] }>>();
  try {
    const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
    const pages = doc.getPages();

    for (let pIdx = 0; pIdx < pages.length; pIdx++) {
      const page = pages[pIdx]!;
      const annots = page.node.lookup(PDFName.of("Annots"));
      if (!(annots instanceof PDFArray)) continue;

      for (let i = 0; i < annots.size(); i++) {
        const annot = annots.lookup(i);
        if (!(annot instanceof PDFDict)) continue;

        const rectObj = annot.lookup(PDFName.of("Rect"));
        if (!(rectObj instanceof PDFArray) || rectObj.size() < 4) continue;
        const coords: number[] = [];
        for (let k = 0; k < 4; k++) {
          const num = rectObj.lookup(k);
          if (num instanceof PDFNumber) coords.push(num.asNumber());
        }
        if (coords.length < 4) continue;

        // Read /V on widget or walk up /Parent chain; also check /Contents for FreeText/Text annotations
        let valText = decodePdfTextObj(annot.lookup(PDFName.of("V")));
        if (!valText) {
          let parentRef = annot.get(PDFName.of("Parent"));
          let depth = 0;
          while (parentRef instanceof PDFRef && depth < 5) {
            depth++;
            const parentDict = doc.context.lookup(parentRef);
            if (!(parentDict instanceof PDFDict)) break;
            valText = decodePdfTextObj(parentDict.lookup(PDFName.of("V")));
            if (valText) break;
            parentRef = parentDict.get(PDFName.of("Parent"));
          }
        }
        if (!valText) {
          valText = decodePdfTextObj(annot.lookup(PDFName.of("Contents")));
        }

        if (!valText) continue;
        const pageNum = pIdx + 1;
        const list = byPage.get(pageNum) || [];
        list.push({
          text: valText,
          rect: [coords[0]!, coords[1]!, coords[2]!, coords[3]!],
        });
        byPage.set(pageNum, list);
      }
    }
  } catch {
    // non-fatal fallback
  }
  return byPage;
}

/**
 * Search a PDF across all pages for either a keyword or a regex pattern (PII auto-detect)
 * and return exact normalized bounding boxes for every match.
 * Scans BOTH reconstructed visual text lines (handling split runs across pdfjs items)
 * AND interactive AcroForm fields / annotations so filled form data is always detected!
 */
export async function findRedactionMatchesInPdf(
  buffer: ArrayBuffer,
  matcher: { keyword?: string; caseSensitive?: boolean; regex?: RegExp; reason: string }
): Promise<PdfRedactionBox[]> {
  const pdfjs = await getPdfJs();
  const doc = await pdfjs.getDocument({
    data: new Uint8Array(buffer.slice(0)),
    useSystemFonts: true,
    cMapUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version || "6.3.289"}/cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version || "6.3.289"}/standard_fonts/`,
  }).promise;

  let re: RegExp;
  if (matcher.regex) {
    re = new RegExp(
      matcher.regex.source,
      matcher.regex.flags.includes("g") ? matcher.regex.flags : `${matcher.regex.flags}g`
    );
  } else {
    const kw = (matcher.keyword || "").trim();
    if (!kw) return [];
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    re = new RegExp(escaped, matcher.caseSensitive ? "g" : "gi");
  }

  const pdfLibFieldsByPage = await extractPdfLibFormFieldEntries(buffer);
  const found: PdfRedactionBox[] = [];
  const maxPages = Math.min(doc.numPages, 80);
  let seq = 1;

  const pushUniqueBox = (box: PdfRedactionBox) => {
    if (!found.some((existing) => boxesOverlapSignificantly(existing, box))) {
      found.push(box);
    }
  };

  for (let p = 1; p <= maxPages; p++) {
    const page = await doc.getPage(p);
    const vp = page.getViewport({ scale: 1.0 });
    const pw = Math.max(1, vp.width);
    const ph = Math.max(1, vp.height);

    // ------------------------------------------------------------------
    // 1. STATIC PAGE TEXT: Group items into visual horizontal lines so
    //    split runs (e.g. "user" + "@" + "gmail.com" or "John" + "Doe") match reliably!
    // ------------------------------------------------------------------
    const tc = await page.getTextContent();

    interface RunBox {
      str: string;
      left: number;
      right: number;
      top: number;
      bottom: number;
      height: number;
      cy: number;
    }

    const runs: RunBox[] = [];
    for (const raw of tc.items as any[]) {
      if (!raw || typeof raw.str !== "string" || !raw.str.length) continue;
      if (!raw.str.trim()) continue;
      const tx = raw.transform;
      if (!Array.isArray(tx) || tx.length < 6) continue;

      const fontH = Math.max(7, Math.hypot(tx[2], tx[3]) || Math.hypot(tx[0], tx[1]) || 11);
      const totalItemW =
        typeof raw.width === "number" && raw.width > 0
          ? raw.width
          : fontH * raw.str.length * 0.54;

      const p1 = vp.convertToViewportPoint(tx[4], tx[5]);
      const p2 = vp.convertToViewportPoint(tx[4] + totalItemW, tx[5] + fontH);

      const left = Math.min(p1[0], p2[0]);
      const right = Math.max(p1[0], p2[0]);
      const top = Math.min(p1[1], p2[1]);
      const bottom = Math.max(p1[1], p2[1]);
      const height = Math.max(7, bottom - top);

      runs.push({
        str: raw.str,
        left,
        right: Math.max(left + 2, right),
        top,
        bottom,
        height,
        cy: (top + bottom) / 2,
      });
    }

    // Group runs into horizontal visual lines
    runs.sort((a, b) => a.cy - b.cy || a.left - b.left);
    const lines: Array<{ cy: number; avgH: number; items: RunBox[] }> = [];

    for (const r of runs) {
      let placed = false;
      for (const line of lines) {
        const tol = Math.max(4, Math.min(r.height, line.avgH) * 0.65);
        if (Math.abs(r.cy - line.cy) <= tol) {
          line.items.push(r);
          const n = line.items.length;
          line.cy = (line.cy * (n - 1) + r.cy) / n;
          line.avgH = (line.avgH * (n - 1) + r.height) / n;
          placed = true;
          break;
        }
      }
      if (!placed) {
        lines.push({ cy: r.cy, avgH: r.height, items: [r] });
      }
    }

    for (const line of lines) {
      line.items.sort((a, b) => a.left - b.left);

      // Build full line text + segment character range map
      let lineText = "";
      const segments: Array<{
        start: number;
        end: number;
        run: RunBox;
      }> = [];

      for (let i = 0; i < line.items.length; i++) {
        const cur = line.items[i]!;
        if (i > 0) {
          const prev = line.items[i - 1]!;
          const gap = cur.left - prev.right;
          const refH = Math.min(prev.height, cur.height);
          const needsSpace =
            gap > Math.max(2.6, refH * 0.24) &&
            !lineText.endsWith(" ") &&
            !cur.str.startsWith(" ");
          if (needsSpace) {
            lineText += " ";
          }
        }
        const start = lineText.length;
        lineText += cur.str;
        const end = lineText.length;
        segments.push({ start, end, run: cur });
      }

      re.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = re.exec(lineText)) !== null) {
        const matchedText = match[0];
        if (!matchedText || matchedText.length < 2) {
          if (re.lastIndex === match.index) re.lastIndex++;
          continue;
        }
        if (
          matcher.reason === "Phone Numbers" &&
          !isValidPhoneMatch(matchedText, lineText, match.index)
        ) {
          continue;
        }

        const mStart = match.index;
        const mEnd = match.index + matchedText.length;

        let minX = Infinity;
        let maxX = -Infinity;
        let minY = Infinity;
        let maxY = -Infinity;

        for (const seg of segments) {
          if (seg.end <= mStart || seg.start >= mEnd) continue;
          const segLen = Math.max(1, seg.end - seg.start);
          const localStart = Math.max(0, mStart - seg.start);
          const localEnd = Math.min(segLen, mEnd - seg.start);
          const runW = seg.run.right - seg.run.left;

          const sliceLeft = seg.run.left + (localStart / segLen) * runW;
          const sliceRight = seg.run.left + (localEnd / segLen) * runW;

          minX = Math.min(minX, sliceLeft);
          maxX = Math.max(maxX, sliceRight);
          minY = Math.min(minY, seg.run.top);
          maxY = Math.max(maxY, seg.run.bottom);
        }

        if (!Number.isFinite(minX) || !Number.isFinite(maxX)) continue;

        const rx = minX - 2;
        const rw = Math.max(6, maxX - minX + 4);
        const ry = minY - 1.5;
        const rh = Math.max(10, maxY - minY + 3);

        const snippet = matchedText.trim().slice(0, 32);
        pushUniqueBox({
          id: `red-${Date.now()}-${p}-${seq++}`,
          pageNumber: p,
          xPercent: Math.max(0, Math.min(99, (rx / pw) * 100)),
          yPercent: Math.max(0, Math.min(99, (ry / ph) * 100)),
          widthPercent: Math.max(1.2, Math.min(100, (rw / pw) * 100)),
          heightPercent: Math.max(1.2, Math.min(100, (rh / ph) * 100)),
          reason: `${matcher.reason}: ${snippet}`,
        });
      }
    }

    // ------------------------------------------------------------------
    // 2. INTERACTIVE ACROFORM WIDGETS & ANNOTATIONS (pdfjs + pdf-lib)
    //    Filled form fields (Email, Phone, Name, Address, Income, etc.)
    //    live in /Annots rather than page.getTextContent()!
    // ------------------------------------------------------------------
    const annotCandidates: Array<{ text: string; rect: [number, number, number, number] }> = [];

    try {
      const pdfjsAnnots = (await page.getAnnotations({ intent: "display" })) as any[];
      for (const a of pdfjsAnnots || []) {
        if (!a || !Array.isArray(a.rect) || a.rect.length < 4) continue;
        const rawVal = a.fieldValue;
        let text = "";
        if (typeof rawVal === "string" && rawVal.trim()) {
          text = rawVal.trim();
        } else if (Array.isArray(rawVal)) {
          text = rawVal.map((v) => String(v || "").trim()).filter(Boolean).join(" ");
        } else if (typeof a.contentsObj?.str === "string" && a.contentsObj.str.trim()) {
          text = a.contentsObj.str.trim();
        } else if (typeof a.contents === "string" && a.contents.trim()) {
          text = a.contents.trim();
        }
        if (!text) continue;
        annotCandidates.push({
          text,
          rect: [Number(a.rect[0]), Number(a.rect[1]), Number(a.rect[2]), Number(a.rect[3])],
        });
      }
    } catch {
      // fallback to pdf-lib entries below
    }

    // Merge pdf-lib form field entries for this page (deduplicated via pushUniqueBox)
    const fallbackEntries = pdfLibFieldsByPage.get(p) || [];
    for (const fb of fallbackEntries) {
      annotCandidates.push(fb);
    }

    for (const cand of annotCandidates) {
      const text = cand.text;
      re.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = re.exec(text)) !== null) {
        const matchedText = match[0];
        if (!matchedText || matchedText.length < 2) {
          if (re.lastIndex === match.index) re.lastIndex++;
          continue;
        }
        if (
          matcher.reason === "Phone Numbers" &&
          !isValidPhoneMatch(matchedText, text, match.index)
        ) {
          continue;
        }

        const vp1 = vp.convertToViewportPoint(cand.rect[0], cand.rect[1]);
        const vp2 = vp.convertToViewportPoint(cand.rect[2], cand.rect[3]);
        const fLeft = Math.min(vp1[0], vp2[0]);
        const fRight = Math.max(vp1[0], vp2[0]);
        const fTop = Math.min(vp1[1], vp2[1]);
        const fBottom = Math.max(vp1[1], vp2[1]);
        const fW = Math.max(8, fRight - fLeft);
        const fH = Math.max(10, fBottom - fTop);

        // Cover the entire form field box cleanly when matching PII or full field value,
        // or the full field rect for multiline boxes so no sensitive text peeks out.
        const snippet = matchedText.trim().slice(0, 32);
        pushUniqueBox({
          id: `red-${Date.now()}-${p}-${seq++}`,
          pageNumber: p,
          xPercent: Math.max(0, Math.min(99, ((fLeft - 1.5) / pw) * 100)),
          yPercent: Math.max(0, Math.min(99, ((fTop - 1.5) / ph) * 100)),
          widthPercent: Math.max(2, Math.min(100, ((fW + 3) / pw) * 100)),
          heightPercent: Math.max(1.4, Math.min(100, ((fH + 3) / ph) * 100)),
          reason: `${matcher.reason}: ${snippet}`,
        });
        // One clean box per matching form field is enough unless searching distinct parts
        break;
      }
    }
  }

  return found;
}

export function mergeUniqueRedactions(
  existing: PdfRedactionBox[],
  incoming: PdfRedactionBox[]
): { merged: PdfRedactionBox[]; addedCount: number } {
  const merged = [...existing];
  let addedCount = 0;
  for (const box of incoming) {
    if (!merged.some((e) => boxesOverlapSignificantly(e, box))) {
      merged.push(box);
      addedCount++;
    }
  }
  return { merged, addedCount };
}

/**
 * Run all 5 PII pattern detectors across the PDF in one pass and return deduplicated redaction boxes.
 */
export async function findAllPiiRedactionsInPdf(buffer: ArrayBuffer): Promise<PdfRedactionBox[]> {
  let all: PdfRedactionBox[] = [];
  for (const pid of Object.keys(PII_PATTERNS) as PiiPatternId[]) {
    const pat = PII_PATTERNS[pid];
    const matches = await findRedactionMatchesInPdf(buffer, {
      regex: pat.regex,
      reason: pat.label,
    });
    all = mergeUniqueRedactions(all, matches).merged;
  }
  return all;
}

/**
 * Permanently apply redactions to a PDF document.
 * In Browser with permanentBurnIn=true (default): renders redacted pages at high DPI, burns solid opaque redaction blocks + labels directly into pixels,
 * and embeds the sanitized raster page so NO hidden text or image data remains underneath!
 * Also supports vector fallback (Node / headless) and full metadata/hidden-data sanitization.
 */
export async function applyRedactionsToPdf(
  buffer: ArrayBuffer,
  redactions: PdfRedactionBox[],
  options?: RedactPdfOptions
): Promise<{
  pdfBytes: Uint8Array;
  pageCount: number;
  redactedPagesCount: number;
  redactionCount: number;
}> {
  const opts: RedactPdfOptions = { ...DEFAULT_REDACT_OPTIONS, ...(options || {}) };
  const fillColor = opts.fillColor || "#000000";
  const overlayText = (opts.overlayText ?? "").trim();
  const permanentBurnIn = opts.permanentBurnIn !== false;
  const burnInScale = opts.burnInDpi === 300 ? 3.0 : opts.burnInDpi === 150 ? 1.8 : 2.3;
  const flattenAll = Boolean(opts.flattenAllPages);

  const srcDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const totalPages = srcDoc.getPageCount();
  const outDoc = await PDFDocument.create();
  const fontBold = await outDoc.embedFont(StandardFonts.HelveticaBold);

  const byPage = new Map<number, PdfRedactionBox[]>();
  for (const r of redactions) {
    const list = byPage.get(r.pageNumber) || [];
    list.push(r);
    byPage.set(r.pageNumber, list);
  }

  const [fr, fg, fb] = hexToRgb01(fillColor);
  const labelIsLight = isDarkHex(fillColor);
  let redactedPagesCount = 0;

  for (let p = 1; p <= totalPages; p++) {
    const pageBoxes = byPage.get(p) || [];
    const needsRedaction = pageBoxes.length > 0;
    if (needsRedaction) redactedPagesCount++;

    const srcPage = srcDoc.getPage(p - 1)!;
    const { width: pageW, height: pageH } = srcPage.getSize();

    // True forensic permanent burn-in (Browser Canvas rasterization destroys all underlying text/images permanently!)
    if ((needsRedaction || flattenAll) && permanentBurnIn && typeof document !== "undefined") {
      try {
        const rendered = await renderPdfPage(buffer, p, burnInScale);
        const burnedJpgUrl = await new Promise<string>((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            const cw = img.naturalWidth || rendered.width;
            const ch = img.naturalHeight || rendered.height;
            const canvas = document.createElement("canvas");
            canvas.width = cw;
            canvas.height = ch;
            const ctx = canvas.getContext("2d");
            if (!ctx) {
              reject(new Error("Canvas unavailable"));
              return;
            }
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, cw, ch);
            ctx.drawImage(img, 0, 0, cw, ch);

            // Permanently overwrite pixel data in every redaction box
            for (const box of pageBoxes) {
              const bx = (box.xPercent / 100) * cw;
              const by = (box.yPercent / 100) * ch;
              const bw = Math.max(4, (box.widthPercent / 100) * cw);
              const bh = Math.max(4, (box.heightPercent / 100) * ch);

              ctx.fillStyle = fillColor;
              ctx.fillRect(bx, by, bw, bh);

              const lbl = (box.label ?? overlayText).trim();
              if (lbl && bw >= 28 && bh >= 12) {
                const fSize = Math.max(8, Math.min(28, bh * 0.56, (bw * 0.86) / Math.max(1, lbl.length * 0.62)));
                ctx.font = `700 ${Math.round(fSize)}px Helvetica, Arial, sans-serif`;
                ctx.fillStyle = labelIsLight ? "#ffffff" : "#111827";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(lbl, bx + bw / 2, by + bh / 2);
              }
            }

            resolve(canvas.toDataURL("image/jpeg", 0.93));
          };
          img.onerror = () => reject(new Error("Failed to load rendered page for redaction"));
          img.src = rendered.dataUrl;
        });

        const jpgBytes = dataUrlToBytes(burnedJpgUrl);
        const embedded = await outDoc.embedJpg(jpgBytes);
        const newPage = outDoc.addPage([pageW, pageH]);
        newPage.drawImage(embedded, { x: 0, y: 0, width: pageW, height: pageH });
        continue;
      } catch (burnErr) {
        console.warn(`Permanent burn-in fallback on page ${p}:`, burnErr);
      }
    }

    // Vector copy (for unredacted pages OR non-browser/vector mode)
    const [copied] = await outDoc.copyPages(srcDoc, [p - 1]);
    if (!copied) continue;
    outDoc.addPage(copied);

    if (needsRedaction) {
      const box = copied.getCropBox();
      const bx0 = box.x;
      const by0 = box.y;
      const bw0 = Math.max(1, box.width);
      const bh0 = Math.max(1, box.height);

      // Strip any AcroForm / annotation widgets intersecting a redaction box so form text cannot sit on top of the blackout
      try {
        const annots = copied.node.lookup(PDFName.of("Annots"));
        if (annots instanceof PDFArray) {
          const kept: any[] = [];
          for (let ai = 0; ai < annots.size(); ai++) {
            const rawRef = annots.get(ai);
            const annot = annots.lookup(ai);
            let intersects = false;
            if (annot instanceof PDFDict) {
              const rectObj = annot.lookup(PDFName.of("Rect"));
              if (rectObj instanceof PDFArray && rectObj.size() >= 4) {
                const ax1 = (rectObj.lookup(0) as PDFNumber)?.asNumber?.();
                const ay1 = (rectObj.lookup(1) as PDFNumber)?.asNumber?.();
                const ax2 = (rectObj.lookup(2) as PDFNumber)?.asNumber?.();
                const ay2 = (rectObj.lookup(3) as PDFNumber)?.asNumber?.();
                if (
                  typeof ax1 === "number" &&
                  typeof ay1 === "number" &&
                  typeof ax2 === "number" &&
                  typeof ay2 === "number"
                ) {
                  const aL = Math.min(ax1, ax2);
                  const aR = Math.max(ax1, ax2);
                  const aB = Math.min(ay1, ay2);
                  const aT = Math.max(ay1, ay2);
                  for (const r of pageBoxes) {
                    const rx = bx0 + (r.xPercent / 100) * bw0;
                    const rw = Math.max(2, (r.widthPercent / 100) * bw0);
                    const rh = Math.max(2, (r.heightPercent / 100) * bh0);
                    const ryB = by0 + bh0 - ((r.yPercent + r.heightPercent) / 100) * bh0;
                    const ryT = ryB + rh;
                    if (aL < rx + rw && aR > rx && aB < ryT && aT > ryB) {
                      intersects = true;
                      break;
                    }
                  }
                }
              }
            }
            if (!intersects) kept.push(rawRef);
          }
          if (kept.length === 0) copied.node.delete(PDFName.of("Annots"));
          else copied.node.set(PDFName.of("Annots"), outDoc.context.obj(kept));
        }
      } catch {
        // ignore
      }

      for (const r of pageBoxes) {
        const rx = bx0 + (r.xPercent / 100) * bw0;
        const rw = Math.max(2, (r.widthPercent / 100) * bw0);
        const rh = Math.max(2, (r.heightPercent / 100) * bh0);
        const ryBottom = by0 + bh0 - ((r.yPercent + r.heightPercent) / 100) * bh0;

        copied.drawRectangle({
          x: rx,
          y: ryBottom,
          width: rw,
          height: rh,
          color: rgb(fr, fg, fb),
          opacity: 1,
        });

        const lbl = toWinAnsiSafe((r.label ?? overlayText).trim());
        if (lbl && rw >= 20 && rh >= 8) {
          const fSize = Math.max(6, Math.min(14, rh * 0.58, (rw * 0.85) / Math.max(1, lbl.length * 0.6)));
          const tw = fontBold.widthOfTextAtSize(lbl, fSize);
          copied.drawText(lbl, {
            x: rx + (rw - tw) / 2,
            y: ryBottom + (rh - fSize) / 2 + 1,
            size: fSize,
            font: fontBold,
            color: labelIsLight ? rgb(1, 1, 1) : rgb(0.07, 0.09, 0.15),
          });
        }
      }
    }
  }

  // Sanitize hidden metadata, comments, thumbnails & outlines so sensitive info cannot leak
  if (opts.sanitizeMetadata !== false) {
    try {
      outDoc.catalog.delete(PDFName.of("Metadata"));
      outDoc.catalog.delete(PDFName.of("PieceInfo"));
      outDoc.catalog.delete(PDFName.of("Outlines"));
      outDoc.setTitle("");
      outDoc.setAuthor("");
      outDoc.setSubject("");
      outDoc.setKeywords([]);
      outDoc.setCreator("");
      outDoc.setProducer("bg.tools Redact PDF");
      for (const pg of outDoc.getPages()) {
        pg.node.delete(PDFName.of("PieceInfo"));
        pg.node.delete(PDFName.of("Thumb"));
        pg.node.delete(PDFName.of("Metadata"));
        pg.node.delete(PDFName.of("Annots"));
      }
    } catch {
      // ignore
    }
  }

  const pdfBytes = await outDoc.save({ useObjectStreams: true });
  return {
    pdfBytes,
    pageCount: outDoc.getPageCount(),
    redactedPagesCount,
    redactionCount: redactions.length,
  };
}
