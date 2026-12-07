// Shared PDF text, layout, table, and high-DPI bitmap extraction utilities using pdfjs-dist.
import { getPdfJs } from "@/lib/pdf-preview";
import type { ExtractedBlock, ExtractedLine, ExtractedPdfPage, ExtractedSpan } from "./types";

const textEncoder = new TextEncoder();

export function encodeUtf8(str: string): Uint8Array {
  return textEncoder.encode(str);
}

/** Strip invalid XML 1.0 control characters and escape XML entities */
export function escapeXml(str: string): string {
  return String(str || "")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function escapeHtml(str: string): string {
  return String(str || "")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function sanitizeSheetName(name: string, fallbackIndex: number): string {
  const cleaned = name
    .replace(/[\\/*?:[\]]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 31);
  return cleaned || `Sheet${fallbackIndex}`;
}

/** Convert 0-based column index to Excel column letters (0 -> A, 26 -> AA) */
export function getExcelColumnLetter(colIndex: number): string {
  let n = colIndex + 1;
  let letters = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    letters = String.fromCharCode(65 + rem) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters || "A";
}

/** Detect if a string represents a clean numeric value (e.g., 1,234.56 or -42.5) */
export function parseNumericCell(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 24) return null;
  // Don't coerce leading-zero identifiers like "00123" or phone/date strings
  if (/^0\d+/.test(trimmed)) return null;
  if (/[a-zA-Z/:]/.test(trimmed)) return null;
  const normalized = trimmed.replace(/,/g, "");
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(normalized)) return null;
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

export function dataUrlToBytes(dataUrl: string): Uint8Array {
  const commaIdx = dataUrl.indexOf(",");
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  if (typeof atob === "function") {
    const bin = atob(base64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  return new Uint8Array(Buffer.from(base64, "base64"));
}

export function bytesToBase64(bytes: Uint8Array): string {
  if (typeof btoa === "function") {
    let bin = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }
  return Buffer.from(bytes).toString("base64");
}

export function uint8ToArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

/** Resolve target 1-based page list from total pages and optional filter */
export function resolveTargetPages(totalPages: number, pageNumbers?: number[]): number[] {
  if (!pageNumbers || pageNumbers.length === 0) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const filtered = Array.from(
    new Set(pageNumbers.filter((p) => Number.isInteger(p) && p >= 1 && p <= totalPages))
  ).sort((a, b) => a - b);
  return filtered.length > 0 ? filtered : Array.from({ length: totalPages }, (_, i) => i + 1);
}

/** Cluster X positions across lines into clean spreadsheet columns */
export function buildPageSpreadsheetGrid(lines: ExtractedLine[]): string[][] {
  if (lines.length === 0) return [];

  // Collect span start X positions across all lines
  const segmentsPerLine: { x: number; text: string }[][] = [];
  const allXs: number[] = [];

  for (const line of lines) {
    const segs: { x: number; text: string }[] = [];
    let currentX = 0;
    let currentText = "";
    let prevRight = -1;

    for (const sp of line.spans) {
      const txt = sp.text.replace(/\s+/g, " ");
      if (!txt.trim()) continue;
      const gapThreshold = Math.max(10, sp.fontSize * 1.15);
      if (prevRight >= 0 && sp.x - prevRight > gapThreshold) {
        if (currentText.trim()) {
          segs.push({ x: currentX, text: currentText.trim() });
          allXs.push(currentX);
        }
        currentX = sp.x;
        currentText = txt.trimStart();
      } else {
        if (!currentText) {
          currentX = sp.x;
          currentText = txt.trimStart();
        } else {
          const needsSpace =
            prevRight >= 0 &&
            sp.x - prevRight > Math.max(1.5, sp.fontSize * 0.18) &&
            !currentText.endsWith(" ") &&
            !txt.startsWith(" ");
          currentText += (needsSpace ? " " : "") + txt;
        }
      }
      prevRight = sp.x + Math.max(sp.width, txt.length * sp.fontSize * 0.45);
    }

    if (currentText.trim()) {
      segs.push({ x: currentX, text: currentText.trim() });
      allXs.push(currentX);
    }
    if (segs.length > 0) {
      segmentsPerLine.push(segs);
    }
  }

  if (segmentsPerLine.length === 0) return [];

  // Cluster column anchor X-positions using 1D agglomerative clustering
  allXs.sort((a, b) => a - b);
  const colTolerance = 18; // points
  const colAnchors: number[] = [];
  for (const x of allXs) {
    const last = colAnchors[colAnchors.length - 1];
    if (last === undefined || x - last > colTolerance) {
      colAnchors.push(x);
    }
  }

  // Cap overly fragmented columns to 20 max
  const anchors = colAnchors.length <= 20 ? colAnchors : colAnchors.slice(0, 20);

  const grid: string[][] = [];
  for (const segs of segmentsPerLine) {
    const row = new Array<string>(anchors.length).fill("");
    for (const seg of segs) {
      let bestCol = 0;
      let bestDist = Infinity;
      for (let c = 0; c < anchors.length; c++) {
        const d = Math.abs(seg.x - anchors[c]!);
        if (d < bestDist) {
          bestDist = d;
          bestCol = c;
        }
      }
      row[bestCol] = row[bestCol] ? `${row[bestCol]} ${seg.text}` : seg.text;
    }
    // Trim trailing empty cells per row
    while (row.length > 1 && !row[row.length - 1]) row.pop();
    if (row.some((cell) => cell.trim().length > 0)) {
      grid.push(row);
    }
  }

  return grid;
}

/** Convert extracted lines into structured semantic blocks (headings, paragraphs, lists, tables) */
function linesToSemanticBlocks(lines: ExtractedLine[], medianFontSize: number): ExtractedBlock[] {
  const blocks: ExtractedBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i]!;
    const trimmed = line.text.trim();
    if (!trimmed) {
      i++;
      continue;
    }

    // Check for consecutive multi-column lines -> table block
    if (line.cells.length >= 2) {
      const tableRows: string[][] = [line.cells];
      let j = i + 1;
      while (j < lines.length) {
        const next = lines[j]!;
        const yGap = next.y - lines[j - 1]!.y;
        if (next.cells.length >= 2 && yGap < Math.max(28, medianFontSize * 2.8)) {
          tableRows.push(next.cells);
          j++;
        } else {
          break;
        }
      }
      if (tableRows.length >= 2) {
        // Normalize column count
        const maxCols = Math.max(...tableRows.map((r) => r.length));
        const normalized = tableRows.map((r) => {
          const copy = [...r];
          while (copy.length < maxCols) copy.push("");
          return copy;
        });
        blocks.push({
          kind: "table",
          text: normalized.map((r) => r.join(" | ")).join("\n"),
          fontSize: medianFontSize,
          rows: normalized,
        });
        i = j;
        continue;
      }
    }

    // Bullet / numbered list detection
    if (/^([•●▪◦‣–—\-*]|\d{1,3}[.)]|[a-zA-Z][.)])\s+/.test(trimmed)) {
      blocks.push({
        kind: "list-item",
        text: trimmed.replace(/^([•●▪◦‣–—\-*])\s+/, ""),
        fontSize: line.fontSize,
        isBold: line.isBold,
        isItalic: line.isItalic,
      });
      i++;
      continue;
    }

    // Heading detection by font size ratio or short bold standalone line
    const sizeRatio = line.fontSize / Math.max(8, medianFontSize);
    if (sizeRatio >= 1.45 && trimmed.length <= 160) {
      blocks.push({
        kind: "heading1",
        text: trimmed,
        fontSize: line.fontSize,
        isBold: true,
      });
      i++;
      continue;
    }
    if ((sizeRatio >= 1.2 || (line.isBold && trimmed.length <= 95 && sizeRatio >= 1.02)) && trimmed.length <= 140) {
      blocks.push({
        kind: "heading2",
        text: trimmed,
        fontSize: line.fontSize,
        isBold: true,
      });
      i++;
      continue;
    }

    // Merge consecutive body lines that belong to the same paragraph
    let paraText = trimmed;
    let lastLine = line;
    let j = i + 1;
    while (j < lines.length) {
      const next = lines[j]!;
      const nextTrimmed = next.text.trim();
      if (!nextTrimmed) break;
      const yGap = next.y - lastLine.y;
      const nextRatio = next.fontSize / Math.max(8, medianFontSize);
      const isNextHeading = nextRatio >= 1.2 || (next.isBold && nextTrimmed.length <= 80 && !line.isBold);
      const isNextList = /^([•●▪◦‣–—\-*]|\d{1,3}[.)])\s+/.test(nextTrimmed);
      const isNextTable = next.cells.length >= 2 && lines[j + 1] && lines[j + 1]!.cells.length >= 2;
      const largeParagraphBreak = yGap > Math.max(18, lastLine.fontSize * 1.65);

      if (isNextHeading || isNextList || isNextTable || largeParagraphBreak) {
        break;
      }

      if (paraText.endsWith("-") && !paraText.endsWith(" -")) {
        paraText = paraText.slice(0, -1) + nextTrimmed;
      } else {
        paraText += " " + nextTrimmed;
      }
      lastLine = next;
      j++;
    }

    blocks.push({
      kind: "paragraph",
      text: paraText,
      fontSize: line.fontSize,
      isBold: line.isBold,
      isItalic: line.isItalic,
    });
    i = j;
  }

  return blocks;
}

/**
 * Extract structured text, lines, headings, tables, and geometry from a PDF via pdfjs-dist.
 */
export async function extractPdfStructuredPages(
  buffer: ArrayBuffer,
  pageNumbers?: number[]
): Promise<{ pages: ExtractedPdfPage[]; totalPages: number }> {
  const pdfjs = await getPdfJs();
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(buffer.slice(0)),
    useSystemFonts: true,
    cMapUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version || "6.3.289"}/cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version || "6.3.289"}/standard_fonts/`,
  });

  const pdfDoc = await loadingTask.promise;
  const totalPages = Math.max(1, pdfDoc.numPages || 1);
  const targets = resolveTargetPages(totalPages, pageNumbers);
  const pages: ExtractedPdfPage[] = [];

  try {
    for (const p of targets) {
      const page = await pdfDoc.getPage(p);
      const viewport = page.getViewport({ scale: 1.0 });
      const widthPt = viewport.width || 595.28;
      const heightPt = viewport.height || 841.89;

      const textContent = await page.getTextContent();
      const stylesMap: Record<string, { fontFamily?: string }> = (textContent as any).styles || {};
      const spans: ExtractedSpan[] = [];

      for (const rawItem of textContent.items as any[]) {
        if (!rawItem || typeof rawItem.str !== "string") continue;
        const str = rawItem.str.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");
        if (!str.trim()) continue;

        const tx = rawItem.transform || [1, 0, 0, 1, 0, 0];
        const fontSize = Math.max(6, Math.hypot(tx[0] || 0, tx[1] || 0) || Math.abs(tx[3] || 11));
        const x = Number.isFinite(tx[4]) ? tx[4] : 0;
        const pdfY = Number.isFinite(tx[5]) ? tx[5] : 0;
        const topDownY = Math.max(0, heightPt - pdfY);
        const fontNameRaw = String(rawItem.fontName || "");
        const styleInfo = stylesMap[fontNameRaw];
        const combinedFont = `${fontNameRaw} ${styleInfo?.fontFamily || ""}`.toLowerCase();
        const isBold = /bold|black|heavy|demi|semibold|medi/i.test(combinedFont);
        const isItalic = /italic|oblique|slant/i.test(combinedFont);

        spans.push({
          text: str,
          x,
          y: topDownY,
          width: typeof rawItem.width === "number" && rawItem.width > 0 ? rawItem.width : str.length * fontSize * 0.5,
          height: typeof rawItem.height === "number" && rawItem.height > 0 ? rawItem.height : fontSize,
          fontSize,
          fontName: styleInfo?.fontFamily || fontNameRaw || "Helvetica",
          isBold,
          isItalic,
        });
      }

      // Compute median font size for heading heuristics
      const sizes = spans.map((s) => s.fontSize).sort((a, b) => a - b);
      const medianFontSize = sizes.length > 0 ? sizes[Math.floor(sizes.length / 2)]! : 11;

      // Group spans into horizontal lines by Y baseline
      spans.sort((a, b) => a.y - b.y || a.x - b.x);
      const rawGroups: ExtractedSpan[][] = [];
      for (const sp of spans) {
        const tol = Math.max(3, sp.fontSize * 0.45);
        let placed = false;
        for (let g = rawGroups.length - 1; g >= Math.max(0, rawGroups.length - 4); g--) {
          const group = rawGroups[g]!;
          if (Math.abs(group[0]!.y - sp.y) <= tol) {
            group.push(sp);
            placed = true;
            break;
          }
        }
        if (!placed) rawGroups.push([sp]);
      }

      const lines: ExtractedLine[] = [];
      for (const group of rawGroups) {
        group.sort((a, b) => a.x - b.x);
        const avgY = group.reduce((sum, s) => sum + s.y, 0) / group.length;
        const maxFont = Math.max(...group.map((s) => s.fontSize));
        const boldChars = group.filter((s) => s.isBold).reduce((sum, s) => sum + s.text.length, 0);
        const italicChars = group.filter((s) => s.isItalic).reduce((sum, s) => sum + s.text.length, 0);
        const totalChars = Math.max(1, group.reduce((sum, s) => sum + s.text.length, 0));

        // Assemble line text & split cells on large horizontal gaps
        let lineText = "";
        const cells: string[] = [];
        let currentCell = "";
        let prevRight = -1;

        for (const sp of group) {
          const gap = prevRight >= 0 ? sp.x - prevRight : 0;
          const cellGapThreshold = Math.max(14, sp.fontSize * 1.4);
          const spaceThreshold = Math.max(1.5, sp.fontSize * 0.2);

          if (prevRight >= 0 && gap > cellGapThreshold) {
            if (currentCell.trim()) cells.push(currentCell.trim());
            currentCell = sp.text.trimStart();
            lineText += "   " + sp.text.trimStart();
          } else {
            const addSpace =
              prevRight >= 0 &&
              gap > spaceThreshold &&
              !lineText.endsWith(" ") &&
              !sp.text.startsWith(" ");
            lineText += (addSpace ? " " : "") + sp.text;
            currentCell += (addSpace && currentCell ? " " : "") + sp.text;
          }
          prevRight = sp.x + sp.width;
        }
        if (currentCell.trim()) cells.push(currentCell.trim());

        const cleanLine = lineText.replace(/\s+/g, " ").trim();
        if (!cleanLine) continue;

        lines.push({
          y: avgY,
          x: group[0]!.x,
          fontSize: maxFont,
          isBold: boldChars / totalChars >= 0.55,
          isItalic: italicChars / totalChars >= 0.55,
          text: cleanLine,
          spans: group,
          cells,
        });
      }

      lines.sort((a, b) => a.y - b.y);
      const blocks = linesToSemanticBlocks(lines, medianFontSize);
      const tableRows = buildPageSpreadsheetGrid(lines);
      const plainText = lines.map((l) => l.text).join("\n");

      pages.push({
        pageNumber: p,
        widthPt,
        heightPt,
        medianFontSize,
        lines,
        blocks,
        tableRows,
        plainText,
        hasText: plainText.trim().length > 0,
      });
    }
  } finally {
    await (pdfDoc as any).destroy?.().catch?.(() => {});
  }

  return { pages, totalPages };
}

export interface RenderedPdfPageBitmap {
  pageNumber: number;
  widthPx: number;
  heightPx: number;
  widthPt: number;
  heightPt: number;
  dataUrl: string;
  bytes: Uint8Array;
  rgba?: Uint8ClampedArray | undefined;
}

/**
 * Render selected PDF pages to crisp PNG, JPEG, or raw RGBA pixel buffers at a chosen DPI.
 */
export async function renderPdfPagesToBitmaps(
  buffer: ArrayBuffer,
  options: {
    dpi?: number | undefined;
    format?: "png" | "jpeg" | undefined;
    quality?: number | undefined;
    transparentBg?: boolean | undefined;
    includeRgba?: boolean | undefined;
    pageNumbers?: number[] | undefined;
  } = {}
): Promise<{ rendered: RenderedPdfPageBitmap[]; totalPages: number }> {
  const dpi = options.dpi || 150;
  const format = options.format || "png";
  const quality = options.quality ?? 0.92;
  const transparentBg = Boolean(options.transparentBg && format === "png");
  const scale = Math.max(0.75, Math.min(4.2, dpi / 72));

  const pdfjs = await getPdfJs();
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(buffer.slice(0)),
    useSystemFonts: true,
    cMapUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version || "6.3.289"}/cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version || "6.3.289"}/standard_fonts/`,
  });

  const pdfDoc = await loadingTask.promise;
  const totalPages = Math.max(1, pdfDoc.numPages || 1);
  const targets = resolveTargetPages(totalPages, options.pageNumbers);
  const rendered: RenderedPdfPageBitmap[] = [];

  try {
    for (const p of targets) {
      const page = await pdfDoc.getPage(p);
      const vp1x = page.getViewport({ scale: 1.0 });
      const vp = page.getViewport({ scale });

      // Cap extreme canvas dimensions to prevent browser OOM while keeping ultra-crisp output
      const maxDim = 4096;
      const clampFactor = Math.min(1, maxDim / Math.max(vp.width, vp.height, 1));
      const finalVp = clampFactor < 1 ? page.getViewport({ scale: scale * clampFactor }) : vp;

      const canvas = document.createElement("canvas");
      canvas.width = Math.max(10, Math.round(finalVp.width));
      canvas.height = Math.max(10, Math.round(finalVp.height));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D context unavailable for PDF page rendering.");

      if (transparentBg) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      } else {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      await page.render({
        canvasContext: ctx,
        viewport: finalVp,
        background: transparentBg ? "rgba(0,0,0,0)" : "#ffffff",
      } as any).promise;

      const mime = format === "jpeg" ? "image/jpeg" : "image/png";
      const dataUrl = format === "jpeg" ? canvas.toDataURL(mime, quality) : canvas.toDataURL(mime);
      const bytes = dataUrlToBytes(dataUrl);
      const rgba = options.includeRgba
        ? new Uint8ClampedArray(ctx.getImageData(0, 0, canvas.width, canvas.height).data)
        : undefined;

      rendered.push({
        pageNumber: p,
        widthPx: canvas.width,
        heightPx: canvas.height,
        widthPt: vp1x.width || 595.28,
        heightPt: vp1x.height || 841.89,
        dataUrl,
        bytes,
        rgba,
      });
    }
  } finally {
    await (pdfDoc as any).destroy?.().catch?.(() => {});
  }

  return { rendered, totalPages };
}
