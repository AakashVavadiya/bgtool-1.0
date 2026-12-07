// Vector PDF Annotation Types & Export Engine (pdf-lib)
// Supports Highlight, Underline, Strikethrough, Squiggly, Sticky Note (with PDF /Annot popup),
// Free Text, Line, Arrow, Rectangle, Ellipse, Callout, Freehand Ink, Stamp, and Image.
import { PDFDocument, StandardFonts, rgb, degrees, PDFName, PDFString, PDFArray } from "pdf-lib";
import { toWinAnsiSafe } from "./to-pdf-converters/pdf-layout-builder";

export type PdfAnnotationTool =
  | "select"
  | "highlight"
  | "underline"
  | "strikethrough"
  | "squiggly"
  | "note"
  | "text"
  | "line"
  | "arrow"
  | "rect"
  | "ellipse"
  | "callout"
  | "freehand"
  | "stamp"
  | "image"
  | "eraser";

export type PdfAnnotationKind = Exclude<PdfAnnotationTool, "select" | "eraser">;

export interface PdfAnnotationPoint {
  xPercent: number; // 0..100 from left of page
  yPercent: number; // 0..100 from top of page
}

export interface PdfAnnotationItem {
  id: string;
  pageNumber: number; // 1-indexed
  kind: PdfAnnotationKind;
  xPercent: number; // 0..100
  yPercent: number; // 0..100
  widthPercent: number; // 0..100
  heightPercent: number; // 0..100
  /** For line / arrow endpoints (0..100) */
  x2Percent?: number | undefined;
  y2Percent?: number | undefined;
  /** For freehand ink strokes */
  points?: PdfAnnotationPoint[] | undefined;
  /** Text content (for text, note, callout, stamp, or comment attached to any annotation) */
  text?: string | undefined;
  comment?: string | undefined;
  author?: string | undefined;
  createdAt?: string | undefined;
  color: string; // hex e.g. "#facc15"
  fillColor?: string | undefined;
  strokeWidth: number; // 1..12 px visual reference
  opacity: number; // 0.1..1
  fontSize?: number | undefined; // pt
  imageDataUrl?: string | undefined;
  rotation?: number | undefined; // deg (used for stamps)
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = (hex || "#ff5500").replace(/^#/, "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return [
    Number.isFinite(r) ? r / 255 : 1,
    Number.isFinite(g) ? g / 255 : 0.33,
    Number.isFinite(b) ? b / 255 : 0,
  ];
}

function dataUrlToUint8(dataUrl: string): { bytes: Uint8Array; isPng: boolean } {
  const isPng = dataUrl.toLowerCase().includes("image/png");
  const b64 = dataUrl.split(",")[1] || "";
  if (typeof atob === "function") {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return { bytes: out, isPng };
  }
  return { bytes: new Uint8Array(Buffer.from(b64, "base64")), isPng };
}

function wrapLines(text: string, maxCharsPerLine: number): string[] {
  const safe = toWinAnsiSafe(text);
  const out: string[] = [];
  for (const para of safe.split("\n")) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      out.push("");
      continue;
    }
    let line = "";
    for (const w of words) {
      const cand = line ? `${line} ${w}` : w;
      if (cand.length <= maxCharsPerLine) {
        line = cand;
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
 * Permanently apply all studio annotations onto a PDF buffer using crisp vector PDF primitives
 * and native PDF /Text popup annotations for Sticky Notes.
 */
export async function applyAnnotationsToPdf(
  buffer: ArrayBuffer,
  annotations: PdfAnnotationItem[]
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const pages = doc.getPages();
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  for (const ann of annotations) {
    const pageIdx = ann.pageNumber - 1;
    if (!Number.isFinite(pageIdx) || pageIdx < 0 || pageIdx >= pages.length) continue;
    const page = pages[pageIdx]!;
    const box = page.getCropBox();
    const bx = box.x;
    const by = box.y;
    const bw = Math.max(1, box.width);
    const bh = Math.max(1, box.height);

    // Map top-left percentage (0..100) to PDF bottom-left point coordinates
    const px = (xPct: number) => bx + (xPct / 100) * bw;
    const py = (yPct: number) => by + bh - (yPct / 100) * bh;
    const pw = (wPct: number) => (wPct / 100) * bw;
    const ph = (hPct: number) => (hPct / 100) * bh;

    const [cr, cg, cb] = hexToRgbTuple(ann.color);
    const pdfColor = rgb(cr, cg, cb);
    const strokePt = Math.max(0.75, Math.min(14, (ann.strokeWidth || 2) * (bw / 620)));
    const opacity = Math.max(0.08, Math.min(1, ann.opacity ?? 1));

    const x = px(ann.xPercent);
    const w = Math.max(1, pw(ann.widthPercent));
    const h = Math.max(1, ph(ann.heightPercent));
    const yBottom = py(ann.yPercent + ann.heightPercent);
    const yTop = py(ann.yPercent);

    if (ann.kind === "highlight") {
      page.drawRectangle({
        x,
        y: yBottom,
        width: w,
        height: h,
        color: pdfColor,
        opacity: Math.min(0.55, Math.max(0.15, opacity)),
      });
    } else if (ann.kind === "underline") {
      page.drawLine({
        start: { x, y: yBottom + 1 },
        end: { x: x + w, y: yBottom + 1 },
        thickness: Math.max(1.2, strokePt),
        color: pdfColor,
        opacity,
      });
    } else if (ann.kind === "strikethrough") {
      const yMid = yBottom + h / 2;
      page.drawLine({
        start: { x, y: yMid },
        end: { x: x + w, y: yMid },
        thickness: Math.max(1.2, strokePt),
        color: pdfColor,
        opacity,
      });
    } else if (ann.kind === "squiggly") {
      const yBase = yBottom + 2;
      const step = Math.max(3, Math.min(6, bw * 0.007));
      const amp = Math.max(1.5, Math.min(3, strokePt * 0.9));
      let curX = x;
      let up = true;
      while (curX < x + w) {
        const nextX = Math.min(x + w, curX + step);
        page.drawLine({
          start: { x: curX, y: up ? yBase - amp : yBase + amp },
          end: { x: nextX, y: up ? yBase + amp : yBase - amp },
          thickness: Math.max(1, strokePt * 0.8),
          color: pdfColor,
          opacity,
        });
        curX = nextX;
        up = !up;
      }
    } else if (ann.kind === "line" || ann.kind === "arrow") {
      const sx = px(ann.xPercent);
      const sy = py(ann.yPercent);
      const ex = px(ann.x2Percent ?? ann.xPercent + ann.widthPercent);
      const ey = py(ann.y2Percent ?? ann.yPercent + ann.heightPercent);
      page.drawLine({
        start: { x: sx, y: sy },
        end: { x: ex, y: ey },
        thickness: strokePt,
        color: pdfColor,
        opacity,
      });

      if (ann.kind === "arrow") {
        const dx = ex - sx;
        const dy = ey - sy;
        const angle = Math.atan2(dy, dx);
        const headLen = Math.max(8, strokePt * 4.5);
        const spread = Math.PI / 6.5;
        page.drawLine({
          start: { x: ex, y: ey },
          end: { x: ex - headLen * Math.cos(angle - spread), y: ey - headLen * Math.sin(angle - spread) },
          thickness: strokePt,
          color: pdfColor,
          opacity,
        });
        page.drawLine({
          start: { x: ex, y: ey },
          end: { x: ex - headLen * Math.cos(angle + spread), y: ey - headLen * Math.sin(angle + spread) },
          thickness: strokePt,
          color: pdfColor,
          opacity,
        });
      }
    } else if (ann.kind === "rect") {
      const fillTuple = ann.fillColor && ann.fillColor !== "transparent" ? hexToRgbTuple(ann.fillColor) : null;
      page.drawRectangle({
        x,
        y: yBottom,
        width: w,
        height: h,
        borderColor: pdfColor,
        borderWidth: strokePt,
        borderOpacity: opacity,
        ...(fillTuple
          ? { color: rgb(fillTuple[0], fillTuple[1], fillTuple[2]), opacity: Math.min(0.45, opacity) }
          : {}),
      });
    } else if (ann.kind === "ellipse") {
      const fillTuple = ann.fillColor && ann.fillColor !== "transparent" ? hexToRgbTuple(ann.fillColor) : null;
      page.drawEllipse({
        x: x + w / 2,
        y: yBottom + h / 2,
        xScale: Math.max(1, w / 2),
        yScale: Math.max(1, h / 2),
        borderColor: pdfColor,
        borderWidth: strokePt,
        borderOpacity: opacity,
        ...(fillTuple
          ? { color: rgb(fillTuple[0], fillTuple[1], fillTuple[2]), opacity: Math.min(0.45, opacity) }
          : {}),
      });
    } else if (ann.kind === "freehand" && ann.points && ann.points.length >= 2) {
      for (let i = 1; i < ann.points.length; i++) {
        const p0 = ann.points[i - 1]!;
        const p1 = ann.points[i]!;
        page.drawLine({
          start: { x: px(p0.xPercent), y: py(p0.yPercent) },
          end: { x: px(p1.xPercent), y: py(p1.yPercent) },
          thickness: strokePt,
          color: pdfColor,
          opacity,
        });
      }
    } else if (ann.kind === "text") {
      const fSize = Math.max(8, Math.min(48, ann.fontSize || 14));
      const textVal = (ann.text || "").trim();
      if (textVal) {
        const maxChars = Math.max(12, Math.floor(Math.max(w, 100) / (fSize * 0.55)));
        const lines = wrapLines(textVal, maxChars);
        let curY = yTop - fSize;
        for (const ln of lines) {
          page.drawText(ln, {
            x: x + 2,
            y: curY,
            size: fSize,
            font: fontRegular,
            color: pdfColor,
            opacity,
          });
          curY -= fSize * 1.28;
        }
      }
    } else if (ann.kind === "callout") {
      // Draw callout box with crisp white backdrop + colored border + text + leader pointer
      const fSize = Math.max(9, Math.min(24, ann.fontSize || 11));
      page.drawRectangle({
        x,
        y: yBottom,
        width: Math.max(60, w),
        height: Math.max(24, h),
        color: rgb(1, 1, 1),
        opacity: 0.94,
        borderColor: pdfColor,
        borderWidth: Math.max(1.2, strokePt),
      });
      if (ann.x2Percent !== undefined && ann.y2Percent !== undefined) {
        const tx = px(ann.x2Percent);
        const ty = py(ann.y2Percent);
        const anchorX = tx < x ? x : tx > x + w ? x + w : x + w / 2;
        const anchorY = yBottom + h / 2;
        page.drawLine({
          start: { x: anchorX, y: anchorY },
          end: { x: tx, y: ty },
          thickness: Math.max(1.2, strokePt),
          color: pdfColor,
        });
      }
      const textVal = (ann.text || "Callout").trim();
      const maxChars = Math.max(10, Math.floor((Math.max(60, w) - 10) / (fSize * 0.55)));
      const lines = wrapLines(textVal, maxChars);
      let curY = yTop - fSize - 4;
      for (const ln of lines) {
        if (curY < yBottom + 2) break;
        page.drawText(ln, {
          x: x + 6,
          y: curY,
          size: fSize,
          font: fontRegular,
          color: rgb(0.1, 0.12, 0.16),
        });
        curY -= fSize * 1.25;
      }
    } else if (ann.kind === "note") {
      // Draw crisp visual comment pin + embed genuine PDF /Text sticky note popup annotation
      const pinSize = 18;
      page.drawRectangle({
        x,
        y: yTop - pinSize,
        width: pinSize,
        height: pinSize,
        color: pdfColor,
        borderColor: rgb(1, 1, 1),
        borderWidth: 1.2,
        opacity: 0.96,
      });
      page.drawText("!", {
        x: x + 6.5,
        y: yTop - pinSize + 4.5,
        size: 11,
        font: fontBold,
        color: rgb(1, 1, 1),
      });

      const noteBody = toWinAnsiSafe((ann.text || ann.comment || "Comment").trim());
      try {
        const annotDict = doc.context.obj({
          Type: PDFName.of("Annot"),
          Subtype: PDFName.of("Text"),
          Rect: [x, yTop - pinSize, x + pinSize, yTop],
          Contents: PDFString.of(noteBody),
          T: PDFString.of(toWinAnsiSafe(ann.author || "Reviewer")),
          Name: PDFName.of("Comment"),
          C: [cr, cg, cb],
          Open: false,
        });
        const annotRef = doc.context.register(annotDict);
        const existingAnnots = page.node.lookupMaybe(PDFName.of("Annots"), PDFArray);
        if (existingAnnots) {
          existingAnnots.push(annotRef);
        } else {
          const arr = PDFArray.withContext(doc.context);
          arr.push(annotRef);
          page.node.set(PDFName.of("Annots"), arr);
        }
      } catch {
        // Visual pin already rendered safely
      }
    } else if (ann.kind === "stamp") {
      const label = toWinAnsiSafe((ann.text || "APPROVED").toUpperCase());
      const fSize = Math.max(12, Math.min(28, ann.fontSize || 16));
      const textW = fontBold.widthOfTextAtSize(label, fSize);
      const padX = 12;
      const padY = 7;
      const boxW = Math.max(w, textW + padX * 2);
      const boxH = Math.max(h, fSize + padY * 2);
      const rotDeg = ann.rotation ?? -8;

      page.drawRectangle({
        x,
        y: yBottom,
        width: boxW,
        height: boxH,
        borderColor: pdfColor,
        borderWidth: 2.2,
        color: pdfColor,
        opacity: 0.1,
        borderOpacity: opacity,
        rotate: degrees(rotDeg),
      });
      page.drawText(label, {
        x: x + (boxW - textW) / 2,
        y: yBottom + (boxH - fSize * 0.75) / 2,
        size: fSize,
        font: fontBold,
        color: pdfColor,
        opacity,
        rotate: degrees(rotDeg),
      });
    } else if (ann.kind === "image" && ann.imageDataUrl) {
      try {
        const { bytes, isPng } = dataUrlToUint8(ann.imageDataUrl);
        const emb = isPng ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
        page.drawImage(emb, {
          x,
          y: yBottom,
          width: Math.max(16, w),
          height: Math.max(16, h),
          opacity,
        });
      } catch {
        // Ignore unreadable image annotation
      }
    }
  }

  const pdfBytes = await doc.save({ useObjectStreams: true });
  return { pdfBytes, pageCount: pages.length };
}
