// Publication-grade PDF typesetter using pdf-lib for documents, spreadsheets, presentations, and vector drawings.
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import type { ToPdfOptions } from "./types";

/**
 * Safely map Unicode characters to WinAnsi-encodable equivalents so pdf-lib StandardFonts
 * never throw on smart quotes, em-dashes, bullets, currency symbols, or accented text.
 */
export function toWinAnsiSafe(input: string): string {
  const replaced = String(input || "")
    .replace(/\u00a0/g, " ")
    .replace(/[\u2018\u2019\u201A]/g, "'")
    .replace(/[\u201C\u201D\u201E]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[\u2022\u25CF\u25AA\u25E6]/g, "•")
    .replace(/\u2192/g, "->")
    .replace(/\u2190/g, "<-")
    .replace(/\u2264/g, "<=")
    .replace(/\u2265/g, ">=")
    .replace(/\u2260/g, "!=")
    .replace(/\u00d7/g, "x")
    .replace(/\u20b9/g, "Rs.")
    .replace(/\u20ac/g, "EUR")
    .replace(/[\r\t]/g, " ")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");

  let out = "";
  for (let i = 0; i < replaced.length; i++) {
    const code = replaced.charCodeAt(i);
    if ((code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff) || code === 0x0a) {
      out += replaced[i];
    } else if (code === 0x2022) {
      out += "•";
    } else {
      // Try NFD decomposition (strips diacritics cleanly to base Latin char)
      const base = replaced[i]!.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      if (base && base.charCodeAt(0) >= 0x20 && base.charCodeAt(0) <= 0x7e) {
        out += base[0];
      } else {
        out += " ";
      }
    }
  }
  return out;
}

export function resolvePageDimensions(
  pageSize: "a4" | "letter" | "fit" = "a4",
  orientation: "portrait" | "landscape" | "auto" = "portrait"
): [number, number] {
  const base: [number, number] =
    pageSize === "letter" ? [612, 792] : [595.28, 841.89];
  if (orientation === "landscape") return [base[1], base[0]];
  return base;
}

export type DocBlock =
  | { type: "title"; text: string; subtitle?: string }
  | { type: "heading1"; text: string }
  | { type: "heading2"; text: string }
  | { type: "heading3"; text: string }
  | { type: "paragraph"; text: string; bold?: boolean; italic?: boolean }
  | { type: "list-item"; text: string; bullet?: string }
  | { type: "quote"; text: string }
  | { type: "code"; text: string }
  | { type: "table"; rows: string[][] }
  | { type: "image"; bytes: Uint8Array; kind: "png" | "jpeg"; caption?: string }
  | { type: "hr" }
  | { type: "page-break" };

function wrapTextLines(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const safe = toWinAnsiSafe(text);
  const paragraphs = safe.split("\n");
  const allLines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      allLines.push("");
      continue;
    }
    const words = para.split(/\s+/);
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      let width = 0;
      try {
        width = font.widthOfTextAtSize(candidate, fontSize);
      } catch {
        width = candidate.length * fontSize * 0.55;
      }
      if (width <= maxWidth) {
        current = candidate;
      } else {
        if (current) allLines.push(current);
        // Break overly long single tokens
        let rem = word;
        while (rem.length > 1) {
          let rw = 0;
          try {
            rw = font.widthOfTextAtSize(rem, fontSize);
          } catch {
            rw = rem.length * fontSize * 0.55;
          }
          if (rw <= maxWidth) break;
          const approxChars = Math.max(4, Math.floor((maxWidth / Math.max(1, rw)) * rem.length));
          allLines.push(rem.slice(0, approxChars));
          rem = rem.slice(approxChars);
        }
        current = rem;
      }
    }
    if (current) allLines.push(current);
  }

  return allLines;
}

/**
 * Build a cleanly paginated, publication-grade PDF from structured document blocks.
 */
export async function buildPdfFromDocBlocks(
  blocks: DocBlock[],
  title: string,
  options: ToPdfOptions = {}
): Promise<{ pdfBytes: Uint8Array; pageCount: number; imagesEmbedded: number }> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(toWinAnsiSafe(title));
  pdfDoc.setCreator("bg.tools Document-to-PDF Engine");
  pdfDoc.setProducer("bg.tools PDF Suite");

  const family = options.fontFamily || "Helvetica";
  const regularFont = await pdfDoc.embedFont(
    family === "TimesRoman"
      ? StandardFonts.TimesRoman
      : family === "Courier"
        ? StandardFonts.Courier
        : StandardFonts.Helvetica
  );
  const boldFont = await pdfDoc.embedFont(
    family === "TimesRoman"
      ? StandardFonts.TimesRomanBold
      : family === "Courier"
        ? StandardFonts.CourierBold
        : StandardFonts.HelveticaBold
  );
  const italicFont = await pdfDoc.embedFont(
    family === "TimesRoman"
      ? StandardFonts.TimesRomanItalic
      : family === "Courier"
        ? StandardFonts.CourierOblique
        : StandardFonts.HelveticaOblique
  );
  const monoFont = await pdfDoc.embedFont(StandardFonts.Courier);

  const [pageW, pageH] = resolvePageDimensions(
    options.pageSize || "a4",
    options.orientation === "landscape" ? "landscape" : "portrait"
  );
  const margin = Math.max(28, Math.min(84, options.marginPt ?? 50));
  const contentW = pageW - margin * 2;
  const baseFontSize = Math.max(8, Math.min(18, options.fontSize ?? 11));
  const includePageNumbers = options.includePageNumbers ?? true;

  const pages: PDFPage[] = [];
  let page = pdfDoc.addPage([pageW, pageH]);
  pages.push(page);
  let y = pageH - margin;
  let imagesEmbedded = 0;

  const newPage = () => {
    page = pdfDoc.addPage([pageW, pageH]);
    pages.push(page);
    y = pageH - margin;
  };

  const ensureSpace = (needed: number) => {
    if (y - needed < margin + 18) {
      newPage();
    }
  };

  for (const block of blocks) {
    if (block.type === "page-break") {
      if (y < pageH - margin - 20) newPage();
      continue;
    }

    if (block.type === "hr") {
      ensureSpace(16);
      y -= 6;
      page.drawLine({
        start: { x: margin, y },
        end: { x: pageW - margin, y },
        thickness: 0.75,
        color: rgb(0.82, 0.84, 0.86),
      });
      y -= 10;
      continue;
    }

    if (block.type === "title") {
      const titleSize = baseFontSize + 9;
      const lines = wrapTextLines(block.text, boldFont, titleSize, contentW);
      ensureSpace(lines.length * (titleSize * 1.3) + 32);
      for (const ln of lines) {
        page.drawText(ln, { x: margin, y: y - titleSize, size: titleSize, font: boldFont, color: rgb(0.06, 0.08, 0.12) });
        y -= titleSize * 1.3;
      }
      if (block.subtitle) {
        const subLines = wrapTextLines(block.subtitle, italicFont, baseFontSize, contentW);
        for (const sl of subLines) {
          page.drawText(sl, { x: margin, y: y - baseFontSize, size: baseFontSize, font: italicFont, color: rgb(0.4, 0.44, 0.5) });
          y -= baseFontSize * 1.35;
        }
      }
      y -= 4;
      page.drawLine({
        start: { x: margin, y },
        end: { x: margin + Math.min(120, contentW), y },
        thickness: 2,
        color: rgb(1, 0.33, 0),
      });
      y -= 14;
      continue;
    }

    if (block.type === "heading1" || block.type === "heading2" || block.type === "heading3") {
      const sz =
        block.type === "heading1"
          ? baseFontSize + 6
          : block.type === "heading2"
            ? baseFontSize + 3.5
            : baseFontSize + 1.5;
      const lines = wrapTextLines(block.text, boldFont, sz, contentW);
      y -= block.type === "heading1" ? 10 : 6;
      ensureSpace(lines.length * sz * 1.35 + 14);
      for (const ln of lines) {
        page.drawText(ln, { x: margin, y: y - sz, size: sz, font: boldFont, color: rgb(0.08, 0.1, 0.15) });
        y -= sz * 1.32;
      }
      y -= 4;
      continue;
    }

    if (block.type === "list-item") {
      const bullet = toWinAnsiSafe(block.bullet || "•");
      const indent = 16;
      const lines = wrapTextLines(block.text, regularFont, baseFontSize, contentW - indent);
      const lineH = baseFontSize * 1.42;
      for (let i = 0; i < lines.length; i++) {
        ensureSpace(lineH);
        if (i === 0) {
          page.drawText(bullet, {
            x: margin + 4,
            y: y - baseFontSize,
            size: baseFontSize,
            font: boldFont,
            color: rgb(1, 0.33, 0),
          });
        }
        page.drawText(lines[i]!, {
          x: margin + indent,
          y: y - baseFontSize,
          size: baseFontSize,
          font: regularFont,
          color: rgb(0.12, 0.15, 0.2),
        });
        y -= lineH;
      }
      y -= 2;
      continue;
    }

    if (block.type === "quote") {
      const lines = wrapTextLines(block.text, italicFont, baseFontSize, contentW - 20);
      const lineH = baseFontSize * 1.42;
      const blockH = lines.length * lineH + 8;
      ensureSpace(Math.min(blockH, pageH - margin * 2));
      const startY = y;
      y -= 4;
      for (const ln of lines) {
        ensureSpace(lineH);
        page.drawText(ln, {
          x: margin + 14,
          y: y - baseFontSize,
          size: baseFontSize,
          font: italicFont,
          color: rgb(0.32, 0.36, 0.42),
        });
        y -= lineH;
      }
      page.drawLine({
        start: { x: margin + 4, y: startY - 2 },
        end: { x: margin + 4, y: Math.max(margin, y + 2) },
        thickness: 2.5,
        color: rgb(1, 0.33, 0),
      });
      y -= 8;
      continue;
    }

    if (block.type === "code") {
      const codeSize = Math.max(8, baseFontSize - 1.5);
      const lineH = codeSize * 1.38;
      const rawLines = toWinAnsiSafe(block.text).split("\n");
      const wrapped: string[] = [];
      for (const rl of rawLines) {
        const maxChars = Math.max(30, Math.floor((contentW - 20) / (codeSize * 0.6)));
        if (rl.length <= maxChars) {
          wrapped.push(rl);
        } else {
          for (let pos = 0; pos < rl.length; pos += maxChars) {
            wrapped.push(rl.slice(pos, pos + maxChars));
          }
        }
      }
      y -= 4;
      for (const wl of wrapped) {
        ensureSpace(lineH + 4);
        page.drawRectangle({
          x: margin,
          y: y - lineH - 2,
          width: contentW,
          height: lineH + 2,
          color: rgb(0.96, 0.96, 0.97),
        });
        page.drawText(wl, {
          x: margin + 8,
          y: y - codeSize - 1,
          size: codeSize,
          font: monoFont,
          color: rgb(0.14, 0.16, 0.2),
        });
        y -= lineH;
      }
      y -= 10;
      continue;
    }

    if (block.type === "table") {
      if (block.rows.length === 0) continue;
      const maxCols = Math.max(1, ...block.rows.map((r) => r.length));
      const colW = contentW / maxCols;
      const cellSize = Math.max(8, baseFontSize - 1.5);
      const padX = 5;
      const padY = 4;

      y -= 4;
      for (let rIdx = 0; rIdx < block.rows.length; rIdx++) {
        const row = block.rows[rIdx]!;
        const isHeader = rIdx === 0 && block.rows.length > 1;
        const cellFont = isHeader ? boldFont : regularFont;
        const cellWrapped = Array.from({ length: maxCols }, (_, c) =>
          wrapTextLines(row[c] || "", cellFont, cellSize, Math.max(24, colW - padX * 2)).slice(0, 6)
        );
        const maxLines = Math.max(1, ...cellWrapped.map((l) => l.length));
        const rowH = maxLines * (cellSize * 1.32) + padY * 2;

        ensureSpace(rowH + 4);

        const rowTop = y;
        if (isHeader) {
          page.drawRectangle({
            x: margin,
            y: rowTop - rowH,
            width: contentW,
            height: rowH,
            color: rgb(0.12, 0.14, 0.18),
          });
        } else if (rIdx % 2 === 0) {
          page.drawRectangle({
            x: margin,
            y: rowTop - rowH,
            width: contentW,
            height: rowH,
            color: rgb(0.97, 0.97, 0.98),
          });
        }

        for (let c = 0; c < maxCols; c++) {
          const cx = margin + c * colW;
          page.drawRectangle({
            x: cx,
            y: rowTop - rowH,
            width: colW,
            height: rowH,
            borderColor: rgb(0.84, 0.86, 0.89),
            borderWidth: 0.5,
          });
          const lines = cellWrapped[c]!;
          let ty = rowTop - padY - cellSize;
          for (const ln of lines) {
            page.drawText(ln, {
              x: cx + padX,
              y: ty,
              size: cellSize,
              font: cellFont,
              color: isHeader ? rgb(1, 1, 1) : rgb(0.12, 0.15, 0.2),
            });
            ty -= cellSize * 1.32;
          }
        }
        y -= rowH;
      }
      y -= 10;
      continue;
    }

    if (block.type === "image") {
      try {
        let embedded: PDFImage;
        if (block.kind === "png") {
          embedded = await pdfDoc.embedPng(block.bytes);
        } else {
          embedded = await pdfDoc.embedJpg(block.bytes);
        }
        const maxImgW = contentW;
        const maxImgH = Math.min(360, pageH - margin * 2 - 40);
        const scale = Math.min(maxImgW / Math.max(1, embedded.width), maxImgH / Math.max(1, embedded.height), 1);
        const drawW = embedded.width * scale;
        const drawH = embedded.height * scale;
        ensureSpace(drawH + 22);
        const drawX = margin + (contentW - drawW) / 2;
        page.drawImage(embedded, { x: drawX, y: y - drawH, width: drawW, height: drawH });
        y -= drawH + 10;
        imagesEmbedded++;
        if (block.caption) {
          const cap = toWinAnsiSafe(block.caption).slice(0, 120);
          page.drawText(cap, {
            x: margin,
            y: y - 9,
            size: 9,
            font: italicFont,
            color: rgb(0.45, 0.48, 0.54),
          });
          y -= 14;
        }
      } catch {
        // Skip corrupt embedded media cleanly
      }
      continue;
    }

    // Default paragraph
    const pFont = block.bold ? boldFont : block.italic ? italicFont : regularFont;
    const lines = wrapTextLines(block.text, pFont, baseFontSize, contentW);
    const lineH = baseFontSize * 1.45;
    for (const ln of lines) {
      ensureSpace(lineH);
      if (ln) {
        page.drawText(ln, {
          x: margin,
          y: y - baseFontSize,
          size: baseFontSize,
          font: pFont,
          color: rgb(0.12, 0.15, 0.2),
        });
      }
      y -= lineH;
    }
    y -= 6;
  }

  // Page numbers footer
  if (includePageNumbers) {
    const total = pages.length;
    for (let i = 0; i < total; i++) {
      const p = pages[i]!;
      const label = `Page ${i + 1} of ${total}`;
      const lw = regularFont.widthOfTextAtSize(label, 8.5);
      p.drawText(label, {
        x: (pageW - lw) / 2,
        y: Math.max(16, margin * 0.45),
        size: 8.5,
        font: regularFont,
        color: rgb(0.5, 0.53, 0.58),
      });
    }
  }

  const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
  return { pdfBytes, pageCount: pages.length, imagesEmbedded };
}

/**
 * Build a crisp multi-sheet tabular PDF for Excel (.xlsx / .xls) and LibreOffice Calc (.ods).
 */
export async function buildPdfFromSpreadsheets(
  sheets: { name: string; rows: string[][] }[],
  title: string,
  options: ToPdfOptions = {}
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const maxColsAcross = Math.max(1, ...sheets.flatMap((s) => s.rows.map((r) => r.length)));
  const autoOrient =
    options.orientation && options.orientation !== "auto"
      ? options.orientation
      : maxColsAcross >= 6
        ? "landscape"
        : "portrait";

  const [pageW, pageH] = resolvePageDimensions(options.pageSize || "a4", autoOrient);
  const margin = Math.max(24, Math.min(64, options.marginPt ?? 36));
  const contentW = pageW - margin * 2;

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(toWinAnsiSafe(title));
  pdfDoc.setCreator("bg.tools Spreadsheet-to-PDF Engine");

  const regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pages: PDFPage[] = [];
  const safeSheets = sheets.length > 0 ? sheets : [{ name: "Sheet1", rows: [["(Empty workbook)"]] }];

  for (const sheet of safeSheets) {
    const rows = sheet.rows.length > 0 ? sheet.rows : [["(Empty sheet)"]];
    const totalCols = Math.max(1, ...rows.map((r) => r.length));
    // Split very wide sheets into column bands (max 10 cols per page width) so text stays readable
    const maxColsPerBand = autoOrient === "landscape" ? 10 : 7;

    for (let colStart = 0; colStart < totalCols; colStart += maxColsPerBand) {
      const colEnd = Math.min(totalCols, colStart + maxColsPerBand);
      const bandCols = colEnd - colStart;

      // Compute proportional column widths from content length
      const weights = Array.from({ length: bandCols }, (_, cOff) => {
        const colIdx = colStart + cOff;
        let maxLen = 6;
        for (let r = 0; r < Math.min(rows.length, 60); r++) {
          maxLen = Math.max(maxLen, Math.min(42, (rows[r]?.[colIdx] || "").length));
        }
        return maxLen;
      });
      const totalWeight = weights.reduce((a, b) => a + b, 0) || bandCols;
      const colWidths = weights.map((w) => Math.max(42, (w / totalWeight) * contentW));
      const scaleNorm = contentW / colWidths.reduce((a, b) => a + b, 0);
      for (let i = 0; i < colWidths.length; i++) colWidths[i] = colWidths[i]! * scaleNorm;

      let page = pdfDoc.addPage([pageW, pageH]);
      pages.push(page);
      let y = pageH - margin;

      const drawSheetBanner = (p: PDFPage, curY: number): number => {
        const bandNote = totalCols > maxColsPerBand ? ` (Cols ${colStart + 1}-${colEnd})` : "";
        p.drawText(toWinAnsiSafe(`${sheet.name}${bandNote}`), {
          x: margin,
          y: curY - 14,
          size: 13,
          font: boldFont,
          color: rgb(0.08, 0.1, 0.15),
        });
        p.drawLine({
          start: { x: margin, y: curY - 20 },
          end: { x: pageW - margin, y: curY - 20 },
          thickness: 1.5,
          color: rgb(1, 0.33, 0),
        });
        return curY - 28;
      };

      y = drawSheetBanner(page, y);
      const cellSize = Math.max(7.5, Math.min(10, (options.fontSize ?? 9.5) - (bandCols > 7 ? 1 : 0)));
      const padX = 4;
      const padY = 4;

      for (let rIdx = 0; rIdx < rows.length; rIdx++) {
        const row = rows[rIdx]!;
        const isHeader = rIdx === 0 && rows.length > 1;
        const cFont = isHeader ? boldFont : regularFont;
        const wrappedCells = Array.from({ length: bandCols }, (_, cOff) =>
          wrapTextLines(row[colStart + cOff] || "", cFont, cellSize, Math.max(20, colWidths[cOff]! - padX * 2)).slice(0, 4)
        );
        const maxLines = Math.max(1, ...wrappedCells.map((l) => l.length));
        const rowH = maxLines * (cellSize * 1.3) + padY * 2;

        if (y - rowH < margin + 16) {
          page = pdfDoc.addPage([pageW, pageH]);
          pages.push(page);
          y = drawSheetBanner(page, pageH - margin);
        }

        if (isHeader) {
          page.drawRectangle({
            x: margin,
            y: y - rowH,
            width: contentW,
            height: rowH,
            color: rgb(0.11, 0.13, 0.18),
          });
        } else if (rIdx % 2 === 0) {
          page.drawRectangle({
            x: margin,
            y: y - rowH,
            width: contentW,
            height: rowH,
            color: rgb(0.965, 0.97, 0.98),
          });
        }

        let cx = margin;
        for (let cOff = 0; cOff < bandCols; cOff++) {
          const cw = colWidths[cOff]!;
          page.drawRectangle({
            x: cx,
            y: y - rowH,
            width: cw,
            height: rowH,
            borderColor: rgb(0.84, 0.86, 0.89),
            borderWidth: 0.45,
          });
          let ty = y - padY - cellSize;
          for (const ln of wrappedCells[cOff]!) {
            page.drawText(ln, {
              x: cx + padX,
              y: ty,
              size: cellSize,
              font: cFont,
              color: isHeader ? rgb(1, 1, 1) : rgb(0.12, 0.15, 0.2),
            });
            ty -= cellSize * 1.3;
          }
          cx += cw;
        }
        y -= rowH;
      }
    }
  }

  if (options.includePageNumbers ?? true) {
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i]!;
      const label = `Page ${i + 1} of ${pages.length}`;
      const lw = regularFont.widthOfTextAtSize(label, 8);
      p.drawText(label, {
        x: (pageW - lw) / 2,
        y: 14,
        size: 8,
        font: regularFont,
        color: rgb(0.5, 0.53, 0.58),
      });
    }
  }

  const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
  return { pdfBytes, pageCount: pages.length };
}

export interface SlidePageData {
  title?: string;
  texts: { text: string; isTitle?: boolean; fontSize?: number; xRatio?: number; yRatio?: number; wRatio?: number }[];
  images?: { bytes: Uint8Array; kind: "png" | "jpeg" }[];
}

/**
 * Build a crisp widescreen/custom aspect-ratio PDF slide deck for PowerPoint (.pptx / .ppt) and Impress (.odp).
 */
export async function buildPdfFromSlides(
  slides: SlidePageData[],
  deckTitle: string,
  slideSizePt: [number, number] = [960, 540]
): Promise<{ pdfBytes: Uint8Array; pageCount: number; imagesEmbedded: number }> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(toWinAnsiSafe(deckTitle));
  pdfDoc.setCreator("bg.tools Presentation-to-PDF Engine");

  const regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const [sw, sh] = slideSizePt;
  const safeSlides = slides.length > 0 ? slides : [{ texts: [{ text: deckTitle || "Presentation", isTitle: true }] }];
  let imagesEmbedded = 0;

  for (let idx = 0; idx < safeSlides.length; idx++) {
    const slide = safeSlides[idx]!;
    const page = pdfDoc.addPage([sw, sh]);

    // Crisp white slide background + subtle top accent bar
    page.drawRectangle({ x: 0, y: 0, width: sw, height: sh, color: rgb(1, 1, 1) });
    page.drawRectangle({ x: 0, y: sh - 6, width: sw, height: 6, color: rgb(1, 0.33, 0) });

    // If slide has full/embedded images, place them cleanly
    const hasImages = slide.images && slide.images.length > 0;
    const hasTexts = slide.texts.length > 0;

    if (hasImages && !hasTexts) {
      // Visual slide: center image cleanly
      const img = slide.images![0]!;
      try {
        const emb = img.kind === "png" ? await pdfDoc.embedPng(img.bytes) : await pdfDoc.embedJpg(img.bytes);
        const scale = Math.min((sw - 40) / Math.max(1, emb.width), (sh - 40) / Math.max(1, emb.height));
        const dw = emb.width * scale;
        const dh = emb.height * scale;
        page.drawImage(emb, { x: (sw - dw) / 2, y: (sh - dh) / 2, width: dw, height: dh });
        imagesEmbedded++;
      } catch {
        // skip
      }
    } else {
      const marginX = Math.max(36, sw * 0.06);
      const maxTextW = hasImages ? sw * 0.56 : sw - marginX * 2;
      let curY = sh - Math.max(46, sh * 0.11);

      for (let tIdx = 0; tIdx < slide.texts.length; tIdx++) {
        const item = slide.texts[tIdx]!;
        const isTitle = item.isTitle ?? tIdx === 0;
        const fSize = Math.max(11, Math.min(34, item.fontSize || (isTitle ? 26 : 15)));
        const font = isTitle ? boldFont : regularFont;
        const lines = wrapTextLines(item.text, font, fSize, maxTextW);

        for (const ln of lines) {
          if (curY - fSize < 34) break;
          page.drawText(ln, {
            x: marginX + (isTitle ? 0 : 12),
            y: curY - fSize,
            size: fSize,
            font,
            color: isTitle ? rgb(0.06, 0.08, 0.12) : rgb(0.18, 0.21, 0.26),
          });
          if (!isTitle && ln === lines[0]) {
            page.drawCircle({
              x: marginX + 4,
              y: curY - fSize * 0.65,
              size: 2.5,
              color: rgb(1, 0.33, 0),
            });
          }
          curY -= fSize * 1.38;
        }
        curY -= isTitle ? 14 : 8;
      }

      if (hasImages) {
        const img = slide.images![0]!;
        try {
          const emb = img.kind === "png" ? await pdfDoc.embedPng(img.bytes) : await pdfDoc.embedJpg(img.bytes);
          const boxW = sw * 0.34;
          const boxH = sh * 0.68;
          const scale = Math.min(boxW / Math.max(1, emb.width), boxH / Math.max(1, emb.height));
          const dw = emb.width * scale;
          const dh = emb.height * scale;
          page.drawImage(emb, {
            x: sw - marginX - dw,
            y: (sh - dh) / 2,
            width: dw,
            height: dh,
          });
          imagesEmbedded++;
        } catch {
          // skip
        }
      }
    }

    // Slide number badge
    const numStr = `${idx + 1} / ${safeSlides.length}`;
    const nw = regularFont.widthOfTextAtSize(numStr, 10);
    page.drawText(numStr, {
      x: sw - nw - 24,
      y: 16,
      size: 10,
      font: regularFont,
      color: rgb(0.5, 0.53, 0.58),
    });
  }

  const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
  return { pdfBytes, pageCount: safeSlides.length, imagesEmbedded };
}
