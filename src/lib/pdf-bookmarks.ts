// Standard ISO 32000-1 PDF Bookmarks (/Outlines) Engine:
// - Import existing PDF bookmarks recursively from /Outlines
// - Auto-detect chapter & section headings via pdfjs-dist font-size analysis
// - Export real hierarchical /Outlines tree (with Unicode titles, /Dest /XYZ, /C colors, /F bold/italic, /PageMode /UseOutlines)
// - Optional clickable Table of Contents (TOC) page with real PDF /Link jump annotations
// - Optional visual studio overlays (text, highlight, draw, shapes, links, notes, stamps, images) & blank page insertion
import {
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFArray,
  PDFDict,
  PDFRef,
  PDFString,
  PDFHexString,
  PDFNull,
  StandardFonts,
  rgb,
  degrees,
} from "pdf-lib";
import { toWinAnsiSafe } from "./to-pdf-converters/pdf-layout-builder";
import { getPdfJs } from "./pdf-preview";

export interface PdfBookmarkItem {
  id: string;
  title: string;
  /** 1-indexed page number in the current document */
  pageNumber: number;
  /** Nesting depth: 0 = Chapter / Top-level, 1 = Section, 2 = Sub-section */
  level: 0 | 1 | 2;
  /** Optional vertical scroll position from top of page (0..100%) */
  yPercent?: number | undefined;
  /** Optional hex color for bookmark label (ISO /C entry) */
  color?: string | undefined;
  bold?: boolean | undefined;
  italic?: boolean | undefined;
  /** Whether children start expanded (true by default) */
  expanded?: boolean | undefined;
}

export type BookmarkStudioTool =
  | "select"
  | "pan"
  | "text"
  | "highlight"
  | "draw"
  | "line"
  | "rect"
  | "image"
  | "stamp"
  | "link"
  | "note";

export type BookmarkOverlayKind = Exclude<BookmarkStudioTool, "select" | "pan">;

export interface BookmarkOverlayItem {
  id: string;
  pageNumber: number; // 1-indexed
  kind: BookmarkOverlayKind;
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  heightPercent: number;
  x2Percent?: number | undefined;
  y2Percent?: number | undefined;
  points?: Array<{ xPercent: number; yPercent: number }> | undefined;
  text?: string | undefined;
  color: string;
  strokeWidth: number;
  opacity: number;
  fontSize?: number | undefined;
  imageDataUrl?: string | undefined;
  /** For kind === "link": either external URL or internal target page number */
  linkUrl?: string | undefined;
  linkTargetPage?: number | undefined;
}

export interface ExportBookmarkedPdfOptions {
  bookmarks: PdfBookmarkItem[];
  overlays?: BookmarkOverlayItem[] | undefined;
  /** Insert a clickable Table of Contents page at the start of the PDF */
  insertTocPage?: boolean | undefined;
  tocTitle?: string | undefined;
  /** Open the Bookmarks sidebar automatically in Adobe Reader / Chrome / Preview */
  openOutlinesOnLoad?: boolean | undefined;
  /** Optional page order (1-indexed original page numbers, 0 = inserted blank page) */
  pageEntries?: Array<{ sourcePage: number; rotationDelta?: number | undefined }> | undefined;
}

function hexToRgbTuple(hex?: string): [number, number, number] {
  const clean = (hex || "#111827").replace(/^#/, "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [0.07, 0.09, 0.15];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function rgbTupleToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v * 255)))
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function dataUrlToBytes(dataUrl: string): { bytes: Uint8Array; isPng: boolean } {
  const isPng = /data:image\/png/i.test(dataUrl);
  const commaIdx = dataUrl.indexOf(",");
  const b64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const binary =
    typeof atob === "function" ? atob(b64) : Buffer.from(b64, "base64").toString("binary");
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return { bytes, isPng };
}

function decodeOutlineTitle(raw: unknown): string {
  try {
    if (raw instanceof PDFHexString || raw instanceof PDFString) {
      return raw.decodeText().trim();
    }
  } catch {
    // fallback
  }
  return "";
}

/**
 * Import existing PDF bookmarks (/Outlines) recursively from any PDF buffer.
 */
export async function extractPdfBookmarks(buffer: ArrayBuffer): Promise<{
  bookmarks: PdfBookmarkItem[];
  pageCount: number;
}> {
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const pages = doc.getPages();
  const pageCount = pages.length;

  const pageRefToNum = new Map<string, number>();
  pages.forEach((p, idx) => pageRefToNum.set(p.ref.toString(), idx + 1));

  const outlinesObj = doc.catalog.lookup(PDFName.of("Outlines"));
  if (!(outlinesObj instanceof PDFDict)) {
    return { bookmarks: [], pageCount };
  }

  const results: PdfBookmarkItem[] = [];
  const visited = new Set<string>();
  let seq = 1;

  const resolveDestLocation = (dict: PDFDict): { pageNumber: number; yPercent?: number | undefined } => {
    const extractFromDest = (dest: unknown): { pageNumber: number; yPercent?: number | undefined } | null => {
      if (dest instanceof PDFArray && dest.size() > 0) {
        let pageNumber: number | null = null;
        const first = dest.get(0);
        if (first instanceof PDFRef) {
          const num = pageRefToNum.get(first.toString());
          if (num) pageNumber = num;
        } else if (first instanceof PDFNumber) {
          pageNumber = Math.max(1, Math.min(pageCount, first.asNumber() + 1));
        }

        if (pageNumber !== null) {
          let yPercent: number | undefined;
          const destType = dest.size() > 1 ? dest.lookup(1) : undefined;
          const pageObj = pages[pageNumber - 1];
          if (pageObj && destType instanceof PDFName) {
            const typeName = destType.decodeText();
            let topObj: unknown;
            if (typeName === "XYZ" && dest.size() >= 4) {
              topObj = dest.lookup(3);
            } else if ((typeName === "FitH" || typeName === "FitBH") && dest.size() >= 3) {
              topObj = dest.lookup(2);
            }
            if (topObj instanceof PDFNumber) {
              const box = pageObj.getCropBox();
              const bh = Math.max(1, box.height);
              const pct = ((box.y + bh - topObj.asNumber()) / bh) * 100;
              if (Number.isFinite(pct)) {
                yPercent = Math.max(0, Math.min(98, Math.round(pct)));
              }
            }
          }
          return { pageNumber, yPercent };
        }
      }
      return null;
    };

    const directDest = dict.lookup(PDFName.of("Dest"));
    const directLoc = extractFromDest(directDest);
    if (directLoc) return directLoc;

    const action = dict.lookup(PDFName.of("A"));
    if (action instanceof PDFDict) {
      const d = action.lookup(PDFName.of("D"));
      const actLoc = extractFromDest(d);
      if (actLoc) return actLoc;
    }

    return { pageNumber: 1 };
  };

  const walk = (firstRef: unknown, depth: number) => {
    let currRef = firstRef;
    let safety = 0;
    while (currRef instanceof PDFRef && safety < 1500) {
      safety++;
      const key = currRef.toString();
      if (visited.has(key)) break;
      visited.add(key);

      const node = doc.context.lookup(currRef);
      if (!(node instanceof PDFDict)) break;

      const title = decodeOutlineTitle(node.lookup(PDFName.of("Title")));
      const { pageNumber, yPercent } = resolveDestLocation(node);

      let color: string | undefined;
      const cArr = node.lookup(PDFName.of("C"));
      if (cArr instanceof PDFArray && cArr.size() >= 3) {
        const r = cArr.lookup(0);
        const g = cArr.lookup(1);
        const b = cArr.lookup(2);
        if (r instanceof PDFNumber && g instanceof PDFNumber && b instanceof PDFNumber) {
          color = rgbTupleToHex(r.asNumber(), g.asNumber(), b.asNumber());
        }
      }

      let bold = false;
      let italic = false;
      const fVal = node.lookup(PDFName.of("F"));
      if (fVal instanceof PDFNumber) {
        const bits = fVal.asNumber();
        italic = (bits & 1) !== 0;
        bold = (bits & 2) !== 0;
      }

      if (title) {
        results.push({
          id: `bm-imp-${seq++}`,
          title,
          pageNumber,
          level: Math.min(2, Math.max(0, depth)) as 0 | 1 | 2,
          yPercent,
          color,
          bold,
          italic,
          expanded: true,
        });
      }

      const childFirst = node.get(PDFName.of("First"));
      if (childFirst instanceof PDFRef) {
        walk(childFirst, depth + 1);
      }

      currRef = node.get(PDFName.of("Next"));
    }
  };

  const rootFirst = outlinesObj.get(PDFName.of("First"));
  if (rootFirst instanceof PDFRef) {
    walk(rootFirst, 0);
  }

  return { bookmarks: results, pageCount };
}

/**
 * Auto-detect likely chapter & section headings across pages using pdfjs-dist typography size analysis.
 */
export async function autoDetectPdfHeadings(buffer: ArrayBuffer): Promise<PdfBookmarkItem[]> {
  const pdfjs = await getPdfJs();
  const doc = await pdfjs.getDocument({
    data: new Uint8Array(buffer.slice(0)),
    useSystemFonts: true,
    cMapUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version || "6.3.289"}/cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version || "6.3.289"}/standard_fonts/`,
  }).promise;

  interface CandidateLine {
    pageNumber: number;
    text: string;
    fontSize: number;
    yPercent: number;
  }

  const allSizes: number[] = [];
  const candidates: CandidateLine[] = [];
  const maxPages = Math.min(doc.numPages, 60);

  for (let p = 1; p <= maxPages; p++) {
    const page = await doc.getPage(p);
    const vp = page.getViewport({ scale: 1.0 });
    const ph = Math.max(1, vp.height);
    const tc = await page.getTextContent();

    // Group items onto horizontal lines
    const lineBuckets = new Map<number, { texts: string[]; maxFont: number; yPct: number }>();

    for (const raw of tc.items as any[]) {
      if (!raw || typeof raw.str !== "string" || !raw.str.trim()) continue;
      const tx = raw.transform;
      if (!Array.isArray(tx) || tx.length < 6) continue;
      const fontSize = Math.max(6, Math.hypot(tx[2], tx[3]) || Math.hypot(tx[0], tx[1]) || 11);
      allSizes.push(Math.round(fontSize * 2) / 2);

      const yKey = Math.round(tx[5] / 4) * 4;
      const yPct = Math.max(0, Math.min(100, ((ph - tx[5]) / ph) * 100));
      const existing = lineBuckets.get(yKey);
      if (existing) {
        existing.texts.push(raw.str.trim());
        existing.maxFont = Math.max(existing.maxFont, fontSize);
      } else {
        lineBuckets.set(yKey, { texts: [raw.str.trim()], maxFont: fontSize, yPct });
      }
    }

    const sortedLines = Array.from(lineBuckets.entries()).sort((a, b) => b[0] - a[0]);
    for (const [, line] of sortedLines) {
      const text = line.texts.join(" ").replace(/\s+/g, " ").trim();
      if (text.length < 3 || text.length > 90) continue;
      if (/^[\d\s./-]+$/.test(text)) continue; // skip bare page numbers / dates
      candidates.push({
        pageNumber: p,
        text,
        fontSize: line.maxFont,
        yPercent: line.yPct,
      });
    }
  }

  if (allSizes.length === 0) return [];
  allSizes.sort((a, b) => a - b);
  const medianSize = allSizes[Math.floor(allSizes.length * 0.5)] || 11;
  const h1Threshold = medianSize * 1.38;
  const h2Threshold = medianSize * 1.18;

  const detected: PdfBookmarkItem[] = [];
  const seenKeys = new Set<string>();
  let idx = 1;

  for (const c of candidates) {
    const looksLikeHeading =
      c.fontSize >= h2Threshold ||
      /^(chapter|section|part|appendix)\s+[\dIVXA-Z]/i.test(c.text) ||
      /^\d+(\.\d+)?\s+[A-Z][A-Za-z]/.test(c.text);

    if (!looksLikeHeading) continue;
    const dedupeKey = `${c.pageNumber}:${c.text.toLowerCase()}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    const level: 0 | 1 =
      c.fontSize >= h1Threshold || /^(chapter|part|appendix)\s+/i.test(c.text) ? 0 : 1;

    detected.push({
      id: `bm-auto-${idx++}`,
      title: c.text,
      pageNumber: c.pageNumber,
      level,
      yPercent: Math.round(c.yPercent),
      bold: level === 0,
      expanded: true,
    });
    if (detected.length >= 60) break;
  }

  // Fallback: if document has uniform font size, create clean per-page starter bookmarks
  if (detected.length === 0) {
    for (let p = 1; p <= Math.min(doc.numPages, 20); p++) {
      const firstLine = candidates.find((c) => c.pageNumber === p);
      detected.push({
        id: `bm-auto-${idx++}`,
        title: firstLine ? firstLine.text.slice(0, 60) : `Page ${p}`,
        pageNumber: p,
        level: 0,
        yPercent: 0,
        bold: true,
        expanded: true,
      });
    }
  }

  return detected;
}

interface TreeNode {
  item: PdfBookmarkItem;
  children: TreeNode[];
}

function buildBookmarkTree(flat: PdfBookmarkItem[]): TreeNode[] {
  const roots: TreeNode[] = [];
  const stack: TreeNode[] = [];

  for (const item of flat) {
    const node: TreeNode = { item, children: [] };
    while (stack.length > 0 && stack[stack.length - 1]!.item.level >= item.level) {
      stack.pop();
    }
    if (stack.length === 0) {
      roots.push(node);
    } else {
      stack[stack.length - 1]!.children.push(node);
    }
    stack.push(node);
  }
  return roots;
}

/**
 * Write real ISO 32000-1 /Outlines tree onto a PDFDocument, optionally inserting a clickable TOC page
 * and burning visual studio overlays.
 */
export async function exportBookmarkedPdf(
  buffer: ArrayBuffer,
  options: ExportBookmarkedPdfOptions
): Promise<{ pdfBytes: Uint8Array; pageCount: number; bookmarkCount: number }> {
  const {
    bookmarks,
    overlays = [],
    insertTocPage = false,
    tocTitle = "Table of Contents",
    openOutlinesOnLoad = true,
    pageEntries,
  } = options;

  const srcDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  let doc: PDFDocument;

  // Rebuild page list if pageEntries were customized (blank pages added, rotated, or deleted)
  const srcTotal = srcDoc.getPageCount();
  const isDefaultPages =
    !pageEntries ||
    (pageEntries.length === srcTotal &&
      pageEntries.every((e, i) => e.sourcePage === i + 1 && !e.rotationDelta));

  if (isDefaultPages) {
    doc = srcDoc;
  } else {
    doc = await PDFDocument.create();
    const firstPage = srcDoc.getPage(0);
    const defaultSize = firstPage ? firstPage.getSize() : { width: 595.28, height: 841.89 };
    for (const entry of pageEntries!) {
      if (entry.sourcePage === 0) {
        const blank = doc.addPage([defaultSize.width, defaultSize.height]);
        if (entry.rotationDelta) blank.setRotation(degrees(entry.rotationDelta % 360));
      } else {
        const idx = entry.sourcePage - 1;
        if (idx < 0 || idx >= srcTotal) continue;
        const [copied] = await doc.copyPages(srcDoc, [idx]);
        if (!copied) continue;
        if (entry.rotationDelta) {
          const cur = copied.getRotation().angle;
          copied.setRotation(degrees((cur + entry.rotationDelta) % 360));
        }
        doc.addPage(copied);
      }
    }
  }

  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  // 1. Burn any visual overlays onto document pages BEFORE inserting TOC page
  const preTocPages = doc.getPages();
  for (const ov of overlays) {
    const pIdx = ov.pageNumber - 1;
    if (!Number.isFinite(pIdx) || pIdx < 0 || pIdx >= preTocPages.length) continue;
    const page = preTocPages[pIdx]!;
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
    const strokePt = Math.max(0.8, Math.min(12, (ov.strokeWidth || 2) * (bw / 620)));
    const opacity = Math.max(0.1, Math.min(1, ov.opacity ?? 1));
    const x = px(ov.xPercent);
    const w = Math.max(2, pw(ov.widthPercent));
    const h = Math.max(2, ph(ov.heightPercent));
    const yBottom = py(ov.yPercent + ov.heightPercent);
    const yTop = py(ov.yPercent);

    if (ov.kind === "highlight") {
      page.drawRectangle({ x, y: yBottom, width: w, height: h, color: pdfColor, opacity: Math.min(0.5, opacity) });
    } else if (ov.kind === "text" && ov.text?.trim()) {
      const fSize = Math.max(8, Math.min(48, (ov.fontSize || 13) * (bw / 620)));
      page.drawText(toWinAnsiSafe(ov.text.trim()), {
        x: x + 1,
        y: yTop - fSize,
        size: fSize,
        font: fontRegular,
        color: pdfColor,
        opacity,
      });
    } else if (ov.kind === "draw" && ov.points && ov.points.length > 1) {
      for (let i = 1; i < ov.points.length; i++) {
        const p0 = ov.points[i - 1]!;
        const p1 = ov.points[i]!;
        page.drawLine({
          start: { x: px(p0.xPercent), y: py(p0.yPercent) },
          end: { x: px(p1.xPercent), y: py(p1.yPercent) },
          thickness: strokePt,
          color: pdfColor,
          opacity,
        });
      }
    } else if (ov.kind === "line") {
      page.drawLine({
        start: { x: px(ov.xPercent), y: py(ov.yPercent) },
        end: { x: px(ov.x2Percent ?? ov.xPercent + ov.widthPercent), y: py(ov.y2Percent ?? ov.yPercent + ov.heightPercent) },
        thickness: strokePt,
        color: pdfColor,
        opacity,
      });
    } else if (ov.kind === "rect") {
      page.drawRectangle({
        x,
        y: yBottom,
        width: w,
        height: h,
        borderColor: pdfColor,
        borderWidth: strokePt,
        borderOpacity: opacity,
      });
    } else if (ov.kind === "stamp" && ov.text?.trim()) {
      const fSize = Math.max(10, Math.min(24, h * 0.52));
      const safe = toWinAnsiSafe(ov.text.trim().toUpperCase());
      page.drawRectangle({
        x,
        y: yBottom,
        width: w,
        height: h,
        borderColor: pdfColor,
        borderWidth: Math.max(1.5, strokePt),
        borderOpacity: opacity,
      });
      const tw = fontBold.widthOfTextAtSize(safe, fSize);
      page.drawText(safe, {
        x: x + Math.max(4, (w - tw) / 2),
        y: yBottom + (h - fSize) / 2 + 2,
        size: fSize,
        font: fontBold,
        color: pdfColor,
        opacity,
      });
    } else if (ov.kind === "note") {
      const pinSize = Math.max(14, Math.min(20, bw * 0.03));
      const pinY = yTop - pinSize;
      page.drawRectangle({
        x,
        y: pinY,
        width: pinSize,
        height: pinSize,
        color: pdfColor,
        borderColor: rgb(1, 1, 1),
        borderWidth: 1.2,
      });
      try {
        const annotRef = doc.context.register(
          doc.context.obj({
            Type: PDFName.of("Annot"),
            Subtype: PDFName.of("Text"),
            Rect: [x, pinY, x + pinSize, pinY + pinSize],
            Contents: PDFString.of(toWinAnsiSafe(ov.text || "Note")),
            T: PDFString.of("bg.tools"),
            Name: PDFName.of("Comment"),
            C: [cr, cg, cb],
          })
        );
        const existing = page.node.lookup(PDFName.of("Annots"));
        if (existing instanceof PDFArray) existing.push(annotRef);
        else page.node.set(PDFName.of("Annots"), doc.context.obj([annotRef]));
      } catch {
        // ignore
      }
    } else if (ov.kind === "link") {
      // Draw subtle underline + real PDF /Link annotation (internal page jump or external URI)
      page.drawRectangle({
        x,
        y: yBottom,
        width: w,
        height: h,
        borderColor: rgb(1, 0.333, 0),
        borderWidth: 0.75,
        borderOpacity: 0.55,
      });
      try {
        let linkDictObj: Record<string, any> = {
          Type: PDFName.of("Annot"),
          Subtype: PDFName.of("Link"),
          Rect: [x, yBottom, x + w, yBottom + h],
          Border: [0, 0, 0],
        };
        if (ov.linkUrl && /^https?:\/\//i.test(ov.linkUrl.trim())) {
          linkDictObj["A"] = doc.context.obj({
            Type: PDFName.of("Action"),
            S: PDFName.of("URI"),
            URI: PDFString.of(ov.linkUrl.trim()),
          });
        } else {
          const targetIdx = Math.max(0, Math.min(preTocPages.length - 1, (ov.linkTargetPage || 1) - 1));
          const targetPage = preTocPages[targetIdx]!;
          linkDictObj["Dest"] = doc.context.obj([targetPage.ref, PDFName.of("Fit")]);
        }
        const linkRef = doc.context.register(doc.context.obj(linkDictObj));
        const existing = page.node.lookup(PDFName.of("Annots"));
        if (existing instanceof PDFArray) existing.push(linkRef);
        else page.node.set(PDFName.of("Annots"), doc.context.obj([linkRef]));
      } catch {
        // ignore
      }
    } else if (ov.kind === "image" && ov.imageDataUrl) {
      try {
        const { bytes, isPng } = dataUrlToBytes(ov.imageDataUrl);
        const img = isPng ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
        page.drawImage(img, { x, y: yBottom, width: w, height: h, opacity });
      } catch {
        // ignore
      }
    }
  }

  // 2. Optionally insert clickable Table of Contents page at page 1 (shifts bookmark targets by +1)
  let pageOffset = 0;
  const validBookmarks = bookmarks.filter((b) => b.title.trim().length > 0);

  if (insertTocPage && validBookmarks.length > 0) {
    const firstSize = doc.getPage(0)?.getSize() || { width: 595.28, height: 841.89 };
    const tocPage = doc.insertPage(0, [firstSize.width, firstSize.height]);
    pageOffset = 1;

    const tw = firstSize.width;
    const th = firstSize.height;
    const marginX = 52;
    let cursorY = th - 64;

    // Header Accent Bar + Title
    tocPage.drawRectangle({
      x: marginX,
      y: cursorY + 24,
      width: 48,
      height: 4,
      color: rgb(1, 0.333, 0),
    });
    tocPage.drawText(toWinAnsiSafe(tocTitle || "Table of Contents"), {
      x: marginX,
      y: cursorY - 4,
      size: 22,
      font: fontBold,
      color: rgb(0.06, 0.06, 0.08),
    });
    cursorY -= 32;
    tocPage.drawLine({
      start: { x: marginX, y: cursorY },
      end: { x: tw - marginX, y: cursorY },
      thickness: 1,
      color: rgb(0.86, 0.88, 0.92),
    });
    cursorY -= 26;

    const allPagesNow = doc.getPages();
    const tocLinkRefs: PDFRef[] = [];

    for (const bm of validBookmarks) {
      if (cursorY < 56) break;
      const targetPageNum = Math.max(1, Math.min(allPagesNow.length, bm.pageNumber + pageOffset));
      const targetPage = allPagesNow[targetPageNum - 1]!;
      const indent = bm.level * 18;
      const isTop = bm.level === 0;
      const font = isTop || bm.bold ? fontBold : fontRegular;
      const fontSize = isTop ? 12 : bm.level === 1 ? 10.5 : 9.5;
      const [cr, cg, cb] = bm.color ? hexToRgbTuple(bm.color) : isTop ? [0.06, 0.06, 0.08] : [0.25, 0.28, 0.34];

      const labelText = toWinAnsiSafe(bm.title.trim()).slice(0, 78);
      const pageNumText = String(targetPageNum);
      const numWidth = fontBold.widthOfTextAtSize(pageNumText, fontSize);
      const labelWidth = font.widthOfTextAtSize(labelText, fontSize);
      const rowX = marginX + indent;
      const numX = tw - marginX - numWidth;

      tocPage.drawText(labelText, {
        x: rowX,
        y: cursorY,
        size: fontSize,
        font,
        color: rgb(cr, cg, cb),
      });

      // Dotted leader between title and page number
      const leaderStart = rowX + labelWidth + 8;
      const leaderEnd = numX - 8;
      if (leaderEnd > leaderStart + 10) {
        const dotWidth = fontRegular.widthOfTextAtSize(". ", 9);
        const dotCount = Math.floor((leaderEnd - leaderStart) / Math.max(3, dotWidth));
        if (dotCount > 1) {
          tocPage.drawText(". ".repeat(Math.min(dotCount, 80)), {
            x: leaderStart,
            y: cursorY,
            size: 9,
            font: fontRegular,
            color: rgb(0.7, 0.72, 0.76),
          });
        }
      }

      tocPage.drawText(pageNumText, {
        x: numX,
        y: cursorY,
        size: fontSize,
        font: fontBold,
        color: rgb(1, 0.333, 0),
      });

      // Clickable /Link annotation across the entire TOC row (jumps to exact bookmarked line!)
      const targetBox = targetPage.getCropBox();
      const targetYPct = bm.yPercent ?? 0;
      const targetYTopPt = Math.round(targetBox.y + targetBox.height - (targetYPct / 100) * targetBox.height);
      const linkRef = doc.context.register(
        doc.context.obj({
          Type: PDFName.of("Annot"),
          Subtype: PDFName.of("Link"),
          Rect: [rowX - 4, cursorY - 4, tw - marginX + 4, cursorY + fontSize + 4],
          Border: [0, 0, 0],
          Dest: [targetPage.ref, PDFName.of("XYZ"), PDFNull, PDFNumber.of(targetYTopPt), PDFNull],
        })
      );
      tocLinkRefs.push(linkRef);

      cursorY -= isTop ? 22 : 18;
    }

    if (tocLinkRefs.length > 0) {
      tocPage.node.set(PDFName.of("Annots"), doc.context.obj(tocLinkRefs));
    }
  }

  // 3. Build standard ISO 32000-1 /Outlines hierarchical linked-list tree
  const finalPages = doc.getPages();
  const totalFinalPages = finalPages.length;

  // Remove any stale /Outlines before writing fresh tree
  doc.catalog.delete(PDFName.of("Outlines"));

  if (validBookmarks.length > 0) {
    const outlinesList: PdfBookmarkItem[] = insertTocPage
      ? [
          {
            id: "bm-toc-root",
            title: tocTitle || "Table of Contents",
            pageNumber: 1,
            level: 0,
            bold: true,
            color: "#ff5500",
            expanded: true,
          },
          ...validBookmarks.map((b) => ({
            ...b,
            pageNumber: Math.max(1, Math.min(totalFinalPages, b.pageNumber + pageOffset)),
          })),
        ]
      : validBookmarks.map((b) => ({
          ...b,
          pageNumber: Math.max(1, Math.min(totalFinalPages, b.pageNumber)),
        }));

    const tree = buildBookmarkTree(outlinesList);
    const outlinesDict = doc.context.obj({
      Type: PDFName.of("Outlines"),
    });
    const outlinesRef = doc.context.register(outlinesDict);

    const buildLevel = (
      nodes: TreeNode[],
      parentRef: PDFRef
    ): { firstRef: PDFRef; lastRef: PDFRef; visibleCount: number } => {
      const refs: PDFRef[] = [];
      const dicts: PDFDict[] = [];
      let totalVisible = 0;

      for (const node of nodes) {
        const targetIdx = Math.max(0, Math.min(totalFinalPages - 1, node.item.pageNumber - 1));
        const targetPage = finalPages[targetIdx]!;
        const box = targetPage.getCropBox();
        const yPct = node.item.yPercent ?? 0;
        const yTopPt = Math.round(box.y + box.height - (yPct / 100) * box.height);

        const itemDict = doc.context.obj({
          Title: PDFHexString.fromText(node.item.title.trim()),
          Parent: parentRef,
          Dest: [targetPage.ref, PDFName.of("XYZ"), PDFNull, PDFNumber.of(yTopPt), PDFNull],
        });

        // Optional ISO /C RGB color
        if (node.item.color) {
          const [r, g, b] = hexToRgbTuple(node.item.color);
          itemDict.set(PDFName.of("C"), doc.context.obj([r, g, b]));
        }

        // Optional ISO /F font style bitmask (1 = italic, 2 = bold)
        const flags = (node.item.italic ? 1 : 0) | (node.item.bold ? 2 : 0);
        if (flags > 0) {
          itemDict.set(PDFName.of("F"), PDFNumber.of(flags));
        }

        const itemRef = doc.context.register(itemDict);
        refs.push(itemRef);
        dicts.push(itemDict);
        totalVisible += 1;

        if (node.children.length > 0) {
          const childInfo = buildLevel(node.children, itemRef);
          itemDict.set(PDFName.of("First"), childInfo.firstRef);
          itemDict.set(PDFName.of("Last"), childInfo.lastRef);
          const isOpen = node.item.expanded !== false;
          itemDict.set(
            PDFName.of("Count"),
            PDFNumber.of(isOpen ? childInfo.visibleCount : -childInfo.visibleCount)
          );
          if (isOpen) {
            totalVisible += childInfo.visibleCount;
          }
        }
      }

      // Wire doubly-linked /Prev and /Next sibling pointers
      for (let i = 0; i < dicts.length; i++) {
        if (i > 0) dicts[i]!.set(PDFName.of("Prev"), refs[i - 1]!);
        if (i < dicts.length - 1) dicts[i]!.set(PDFName.of("Next"), refs[i + 1]!);
      }

      return {
        firstRef: refs[0]!,
        lastRef: refs[refs.length - 1]!,
        visibleCount: totalVisible,
      };
    };

    const topLevel = buildLevel(tree, outlinesRef);
    outlinesDict.set(PDFName.of("First"), topLevel.firstRef);
    outlinesDict.set(PDFName.of("Last"), topLevel.lastRef);
    outlinesDict.set(PDFName.of("Count"), PDFNumber.of(topLevel.visibleCount));

    doc.catalog.set(PDFName.of("Outlines"), outlinesRef);
    if (openOutlinesOnLoad) {
      doc.catalog.set(PDFName.of("PageMode"), PDFName.of("UseOutlines"));
    }
  }

  const pdfBytes = await doc.save({ useObjectStreams: false });
  return {
    pdfBytes,
    pageCount: doc.getPageCount(),
    bookmarkCount: validBookmarks.length,
  };
}
