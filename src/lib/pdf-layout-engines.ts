// Dedicated PDF Layout & Rendering Engines:
// 1. PDF Overlay (vector embedPage compositing: Over/Under, opacity via ExtGState, scale, 9-zone alignment, offsets, rotation, page matching)
// 2. Pages per Sheet / N-Up Imposition (2, 4, 6, 8, 9, 16-up vector imposition with sheet sizes, orientation, flow order, margins, gutters, borders & cut guides)
// 3. Halve PDF Pages (vertical/horizontal vector page slicing with custom split ratio, spine gutter trim, LTR/RTL order, skip first/last cover)
// 4. Rasterize PDF (high-DPI browser canvas flattening to uneditable image-only PDF with Color/Grayscale/B&W modes, JPEG/PNG encoding, DPI 72-300)
import {
  PDFDocument,
  PDFName,
  degrees,
  rgb,
  pushGraphicsState,
  popGraphicsState,
  setGraphicsState,
} from "pdf-lib";
import { renderPdfPage } from "./pdf-preview";

// ============================================================================
// SHARED HELPERS
// ============================================================================

export function parseLayoutPageRange(rangeStr: string, totalPages: number): number[] {
  const clean = rangeStr.trim();
  if (!clean) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const set = new Set<number>();
  for (const part of clean.split(",")) {
    const seg = part.trim();
    if (!seg) continue;
    if (seg.includes("-")) {
      const [aRaw, bRaw] = seg.split("-");
      const a = Math.max(1, Math.min(totalPages, parseInt((aRaw || "").trim(), 10) || 1));
      const b = Math.max(1, Math.min(totalPages, parseInt((bRaw || "").trim(), 10) || totalPages));
      const start = Math.min(a, b);
      const end = Math.max(a, b);
      for (let p = start; p <= end; p++) set.add(p);
    } else {
      const n = parseInt(seg, 10);
      if (n >= 1 && n <= totalPages) set.add(n);
    }
  }
  return Array.from(set).sort((a, b) => a - b);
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

// ============================================================================
// 1. PDF OVERLAY ENGINE
// ============================================================================

export type PdfOverlayLayer = "over" | "under";
export type PdfOverlayPageMode =
  | "repeat-first"
  | "repeat-cycle"
  | "repeat-last"
  | "one-to-one"
  | "odd-only"
  | "even-only"
  | "first-only"
  | "last-only"
  | "explicit-map";
export type PdfOverlayFitMode = "fit" | "fill" | "original";
export type PdfOverlayPositionMode = "align" | "custom";
export type PdfOverlayAlign =
  | "top-left"
  | "top-center"
  | "top-right"
  | "center-left"
  | "center"
  | "center-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

export interface PdfOverlayOptions {
  layer: PdfOverlayLayer;
  pageMode: PdfOverlayPageMode;
  /** Target Base PDF page range (e.g. "1-5, 10-15"). Blank = all base pages. */
  pageRangeStr: string;
  /** Explicit Base->Overlay page map when pageMode === "explicit-map" (e.g. "1:1, 2-5:2, 6:1") */
  explicitMapStr: string;
  /** Legacy alias kept for backward compatibility */
  customPagesStr: string;
  fitMode: PdfOverlayFitMode;
  scalePercent: number; // 10..300
  positionMode: PdfOverlayPositionMode;
  align: PdfOverlayAlign;
  /** Exact X coordinate from left edge in PDF points (used when positionMode === "custom") */
  customXPt: number;
  /** Exact Y coordinate from top edge in PDF points (used when positionMode === "custom") */
  customYPt: number;
  /** Fine horizontal adjustment in PDF points (-300..300) */
  offsetXPt: number;
  /** Fine vertical adjustment in PDF points (-300..300, positive = down) */
  offsetYPt: number;
  rotation: 0 | 90 | 180 | 270;
  opacity: number; // 0.05..1
}

export const DEFAULT_PDF_OVERLAY_OPTIONS: PdfOverlayOptions = {
  layer: "over",
  pageMode: "repeat-first",
  pageRangeStr: "",
  explicitMapStr: "",
  customPagesStr: "",
  fitMode: "fit",
  scalePercent: 100,
  positionMode: "align",
  align: "center",
  customXPt: 40,
  customYPt: 40,
  offsetXPt: 0,
  offsetYPt: 0,
  rotation: 0,
  opacity: 0.85,
};

export type OverlayLayerKind = "pdf" | "image";

export interface OverlayLayerItem {
  id: string;
  name: string;
  kind: OverlayLayerKind;
  mimeType: string;
  buffer: ArrayBuffer;
  pageCount: number;
  visible: boolean;
  previewDataUrl?: string | undefined;
  naturalWidth?: number | undefined;
  naturalHeight?: number | undefined;
  options: PdfOverlayOptions;
}

export function parseExplicitPageMap(
  mapStr: string,
  totalBasePages: number,
  overlayPageCount: number
): Map<number, number> {
  const result = new Map<number, number>();
  const clean = mapStr.trim();
  if (!clean || overlayPageCount <= 0) return result;
  for (const part of clean.split(",")) {
    const seg = part.trim();
    if (!seg) continue;
    const match = /^(.+?)(?::|->|=)(\d+)$/.exec(seg);
    if (!match) continue;
    const baseSpec = match[1]!.trim();
    const ovRaw = parseInt(match[2]!, 10);
    if (!Number.isFinite(ovRaw) || ovRaw < 1) continue;
    const ovPage = Math.max(1, Math.min(overlayPageCount, ovRaw));
    const basePages = parseLayoutPageRange(baseSpec, totalBasePages);
    for (const bp of basePages) {
      result.set(bp, ovPage);
    }
  }
  return result;
}

export function resolveOverlayPageForBasePage(
  basePageNum: number,
  overlayPageCount: number,
  options: PdfOverlayOptions,
  totalBasePages: number
): number | null {
  if (overlayPageCount <= 0) return null;

  // Step 1: Respect explicit target Base PDF page range (e.g. "1-5, 10-15")
  const activeRange = (options.pageRangeStr || options.customPagesStr || "").trim();
  if (activeRange) {
    const targetPages = parseLayoutPageRange(activeRange, totalBasePages);
    if (!targetPages.includes(basePageNum)) return null;
  }

  // Step 2: Resolve which Overlay page maps to this Base page
  switch (options.pageMode) {
    case "first-only":
      return basePageNum === 1 ? 1 : null;
    case "last-only":
      return basePageNum === totalBasePages ? 1 : null;
    case "odd-only":
      return basePageNum % 2 === 1 ? ((Math.floor(basePageNum / 2) % overlayPageCount) + 1) : null;
    case "even-only":
      return basePageNum % 2 === 0 ? (((basePageNum / 2 - 1) % overlayPageCount) + 1) : null;
    case "one-to-one":
      return basePageNum <= overlayPageCount ? basePageNum : null;
    case "repeat-last":
      return Math.min(basePageNum, overlayPageCount);
    case "repeat-cycle":
      return ((basePageNum - 1) % overlayPageCount) + 1;
    case "explicit-map": {
      const map = parseExplicitPageMap(options.explicitMapStr || "", totalBasePages, overlayPageCount);
      return map.get(basePageNum) ?? null;
    }
    case "repeat-first":
    default:
      return 1;
  }
}

export interface ComputedOverlayPlacement {
  leftX: number;
  topY: number;
  bottomY: number;
  boxW: number;
  boxH: number;
  drawW: number;
  drawH: number;
  drawX: number;
  drawY: number;
}

/**
 * Shared exact coordinate geometry used by BOTH live preview AND pdf-lib export.
 * All coordinates are in PDF points (72 pt = 1 inch).
 * topY = distance from TOP edge of base page (UI friendly).
 * bottomY / drawX / drawY = PDF bottom-left coordinate space for pdf-lib.
 */
export function computeOverlayPlacement(
  bw: number,
  bh: number,
  ovNativeW: number,
  ovNativeH: number,
  opts: PdfOverlayOptions
): ComputedOverlayPlacement {
  const safeW = Math.max(1, ovNativeW);
  const safeH = Math.max(1, ovNativeH);
  const scaleFactor = Math.max(0.05, Math.min(4, (opts.scalePercent || 100) / 100));
  const rotRad = ((opts.rotation || 0) * Math.PI) / 180;
  const isRotated90 = opts.rotation === 90 || opts.rotation === 270;
  const effOvW = isRotated90 ? safeH : safeW;
  const effOvH = isRotated90 ? safeW : safeH;

  let drawW = safeW;
  let drawH = safeH;

  if (opts.fitMode === "fill") {
    drawW = (isRotated90 ? bh : bw) * scaleFactor;
    drawH = (isRotated90 ? bw : bh) * scaleFactor;
  } else if (opts.fitMode === "fit") {
    const fitRatio = Math.min(bw / effOvW, bh / effOvH) * scaleFactor;
    drawW = safeW * fitRatio;
    drawH = safeH * fitRatio;
  } else {
    drawW = safeW * scaleFactor;
    drawH = safeH * scaleFactor;
  }

  const boxW = isRotated90 ? drawH : drawW;
  const boxH = isRotated90 ? drawW : drawH;

  let leftX: number;
  let topY: number;

  if (opts.positionMode === "custom") {
    leftX = (opts.customXPt || 0) + (opts.offsetXPt || 0);
    topY = (opts.customYPt || 0) + (opts.offsetYPt || 0);
  } else {
    leftX = (bw - boxW) / 2;
    topY = (bh - boxH) / 2;

    if (opts.align.includes("left")) leftX = 0;
    else if (opts.align.includes("right")) leftX = bw - boxW;

    if (opts.align.includes("top")) topY = 0;
    else if (opts.align.includes("bottom")) topY = bh - boxH;

    leftX += opts.offsetXPt || 0;
    topY += opts.offsetYPt || 0;
  }

  const bottomY = bh - topY - boxH;
  const cx = leftX + boxW / 2;
  const cy = bottomY + boxH / 2;
  const cos = Math.cos(rotRad);
  const sin = Math.sin(rotRad);
  const drawX = cx - (drawW / 2) * cos + (drawH / 2) * sin;
  const drawY = cy - (drawW / 2) * sin - (drawH / 2) * cos;

  return { leftX, topY, bottomY, boxW, boxH, drawW, drawH, drawX, drawY };
}

async function convertImageBufferToPngBytes(buffer: ArrayBuffer, mimeType: string): Promise<Uint8Array> {
  if (typeof document === "undefined") {
    return new Uint8Array(buffer);
  }
  const blob = new Blob([buffer], { type: mimeType || "image/png" });
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Failed to decode image overlay."));
      el.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, img.naturalWidth || img.width);
    canvas.height = Math.max(1, img.naturalHeight || img.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable.");
    ctx.drawImage(img, 0, 0);
    return dataUrlToBytes(canvas.toDataURL("image/png"));
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function overlayMultipleLayers(
  baseBuffer: ArrayBuffer,
  layers: OverlayLayerItem[]
): Promise<{ pdfBytes: Uint8Array; pageCount: number; overlaidPagesCount: number; layersApplied: number }> {
  const baseDoc = await PDFDocument.load(baseBuffer, { ignoreEncryption: true });
  const baseCount = baseDoc.getPageCount();
  if (baseCount === 0) throw new Error("Base PDF has no pages.");

  const visibleLayers = layers.filter((l) => l.visible);
  if (visibleLayers.length === 0) {
    throw new Error("Please add at least one visible PDF or image overlay layer.");
  }

  const outDoc = await PDFDocument.create();

  // Prepare each layer: load PDF doc OR embed PNG/JPG image once
  type PreparedLayer =
    | {
        kind: "pdf";
        layer: OverlayLayerItem;
        opts: PdfOverlayOptions;
        pdfDoc: PDFDocument;
        pageCount: number;
        cache: Map<number, Awaited<ReturnType<PDFDocument["embedPage"]>>>;
        gsName: PDFName | null;
        gsRef: ReturnType<PDFDocument["context"]["register"]> | null;
        opacity: number;
      }
    | {
        kind: "image";
        layer: OverlayLayerItem;
        opts: PdfOverlayOptions;
        embeddedImage: Awaited<ReturnType<PDFDocument["embedPng"]>>;
        pageCount: 1;
        gsName: PDFName | null;
        gsRef: ReturnType<PDFDocument["context"]["register"]> | null;
        opacity: number;
      };

  const prepared: PreparedLayer[] = [];

  for (let idx = 0; idx < visibleLayers.length; idx++) {
    const item = visibleLayers[idx]!;
    const opts: PdfOverlayOptions = { ...DEFAULT_PDF_OVERLAY_OPTIONS, ...item.options };
    const opacity = Math.max(0.05, Math.min(1, opts.opacity ?? 1));
    const needsGs = opacity < 0.999;
    const gsName = needsGs ? PDFName.of(`BgOverlayGS_${idx}`) : null;
    const gsRef = needsGs
      ? outDoc.context.register(
          outDoc.context.obj({
            Type: PDFName.of("ExtGState"),
            ca: opacity,
            CA: opacity,
          })
        )
      : null;

    if (item.kind === "pdf") {
      const pdfDoc = await PDFDocument.load(item.buffer, { ignoreEncryption: true });
      const pc = pdfDoc.getPageCount();
      if (pc === 0) continue;
      prepared.push({
        kind: "pdf",
        layer: item,
        opts,
        pdfDoc,
        pageCount: pc,
        cache: new Map(),
        gsName,
        gsRef,
        opacity,
      });
    } else {
      const bytes = new Uint8Array(item.buffer);
      const isJpeg =
        item.mimeType === "image/jpeg" ||
        item.mimeType === "image/jpg" ||
        (bytes[0] === 0xff && bytes[1] === 0xd8);
      const isPng =
        item.mimeType === "image/png" ||
        (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47);
      let embeddedImage: Awaited<ReturnType<PDFDocument["embedPng"]>>;
      if (isPng) {
        embeddedImage = await outDoc.embedPng(bytes);
      } else if (isJpeg) {
        embeddedImage = await outDoc.embedJpg(bytes);
      } else {
        const pngBytes = await convertImageBufferToPngBytes(item.buffer, item.mimeType);
        embeddedImage = await outDoc.embedPng(pngBytes);
      }
      prepared.push({
        kind: "image",
        layer: item,
        opts,
        embeddedImage,
        pageCount: 1,
        gsName,
        gsRef,
        opacity,
      });
    }
  }

  let overlaidPagesCount = 0;

  for (let p = 1; p <= baseCount; p++) {
    const baseSrcPage = baseDoc.getPage(p - 1)!;
    const { width: bw, height: bh } = baseSrcPage.getSize();

    const activeUnder: Array<{ prep: PreparedLayer; ovPageNum: number }> = [];
    const activeOver: Array<{ prep: PreparedLayer; ovPageNum: number }> = [];

    for (const prep of prepared) {
      const ovPageNum = resolveOverlayPageForBasePage(p, prep.pageCount, prep.opts, baseCount);
      if (!ovPageNum) continue;
      if (prep.opts.layer === "under") {
        activeUnder.push({ prep, ovPageNum });
      } else {
        activeOver.push({ prep, ovPageNum });
      }
    }

    if (activeUnder.length === 0 && activeOver.length === 0) {
      const [copied] = await outDoc.copyPages(baseDoc, [p - 1]);
      if (copied) outDoc.addPage(copied);
      continue;
    }

    overlaidPagesCount++;
    const newPage = outDoc.addPage([bw, bh]);
    const embBase = await outDoc.embedPage(baseSrcPage);

    const drawPrepared = async (entry: { prep: PreparedLayer; ovPageNum: number }) => {
      const { prep, ovPageNum } = entry;
      if (prep.gsName && prep.gsRef) {
        newPage.node.setExtGState(prep.gsName, prep.gsRef);
      }

      if (prep.kind === "pdf") {
        let embOv = prep.cache.get(ovPageNum);
        if (!embOv) {
          embOv = await outDoc.embedPage(prep.pdfDoc.getPage(ovPageNum - 1)!);
          prep.cache.set(ovPageNum, embOv);
        }
        const geom = computeOverlayPlacement(bw, bh, embOv.width, embOv.height, prep.opts);
        if (prep.gsName) {
          newPage.pushOperators(pushGraphicsState(), setGraphicsState(prep.gsName));
        }
        newPage.drawPage(embOv, {
          x: geom.drawX,
          y: geom.drawY,
          width: geom.drawW,
          height: geom.drawH,
          rotate: degrees(prep.opts.rotation || 0),
        });
        if (prep.gsName) {
          newPage.pushOperators(popGraphicsState());
        }
      } else {
        const img = prep.embeddedImage;
        const geom = computeOverlayPlacement(bw, bh, img.width, img.height, prep.opts);
        newPage.drawImage(img, {
          x: geom.drawX,
          y: geom.drawY,
          width: geom.drawW,
          height: geom.drawH,
          rotate: degrees(prep.opts.rotation || 0),
          opacity: prep.opacity,
        });
      }
    };

    for (const entry of activeUnder) {
      await drawPrepared(entry);
    }
    newPage.drawPage(embBase, { x: 0, y: 0, width: bw, height: bh });
    for (const entry of activeOver) {
      await drawPrepared(entry);
    }
  }

  const pdfBytes = await outDoc.save({ useObjectStreams: true });
  return {
    pdfBytes,
    pageCount: outDoc.getPageCount(),
    overlaidPagesCount,
    layersApplied: prepared.length,
  };
}

export async function overlayPdfs(
  baseBuffer: ArrayBuffer,
  overlayBuffer: ArrayBuffer,
  options?: Partial<PdfOverlayOptions>
): Promise<{ pdfBytes: Uint8Array; pageCount: number; overlaidPagesCount: number }> {
  const ovDoc = await PDFDocument.load(overlayBuffer, { ignoreEncryption: true });
  const res = await overlayMultipleLayers(baseBuffer, [
    {
      id: "single-overlay",
      name: "Overlay.pdf",
      kind: "pdf",
      mimeType: "application/pdf",
      buffer: overlayBuffer,
      pageCount: ovDoc.getPageCount(),
      visible: true,
      options: { ...DEFAULT_PDF_OVERLAY_OPTIONS, ...(options || {}) },
    },
  ]);
  return {
    pdfBytes: res.pdfBytes,
    pageCount: res.pageCount,
    overlaidPagesCount: res.overlaidPagesCount,
  };
}

// ============================================================================
// 2. PAGES PER SHEET (N-UP IMPOSITION) ENGINE
// ============================================================================

export type PagesPerSheetCount = 2 | 4 | 6 | 8 | 9 | 16;
export type NUpSheetSize = "A4" | "Letter" | "Legal" | "A3" | "Tabloid" | "Original";
export type NUpOrientation = "auto" | "portrait" | "landscape";
export type NUpFlowOrder = "ltr" | "rtl" | "ttb";

export interface PagesPerSheetOptions {
  pagesPerSheet: PagesPerSheetCount;
  sheetSize: NUpSheetSize;
  orientation: NUpOrientation;
  flowOrder: NUpFlowOrder;
  marginPt: number; // 0..72
  gutterPt: number; // 0..36
  drawBorder: boolean;
  drawCutGuides: boolean;
  pageRangeStr: string;
}

export const DEFAULT_PAGES_PER_SHEET_OPTIONS: PagesPerSheetOptions = {
  pagesPerSheet: 4,
  sheetSize: "A4",
  orientation: "auto",
  flowOrder: "ltr",
  marginPt: 24,
  gutterPt: 12,
  drawBorder: true,
  drawCutGuides: false,
  pageRangeStr: "",
};

const SHEET_DIMS_PT: Record<Exclude<NUpSheetSize, "Original">, [number, number]> = {
  A4: [595.28, 841.89],
  Letter: [612, 792],
  Legal: [612, 1008],
  A3: [841.89, 1190.55],
  Tabloid: [792, 1224],
};

export function resolveNUpGrid(
  nUp: PagesPerSheetCount,
  orientation: NUpOrientation
): { cols: number; rows: number; isLandscape: boolean } {
  const isLandscape =
    orientation === "landscape"
      ? true
      : orientation === "portrait"
        ? false
        : nUp === 2 || nUp === 6 || nUp === 8;

  switch (nUp) {
    case 2:
      return isLandscape ? { cols: 2, rows: 1, isLandscape } : { cols: 1, rows: 2, isLandscape };
    case 4:
      return { cols: 2, rows: 2, isLandscape };
    case 6:
      return isLandscape ? { cols: 3, rows: 2, isLandscape } : { cols: 2, rows: 3, isLandscape };
    case 8:
      return isLandscape ? { cols: 4, rows: 2, isLandscape } : { cols: 2, rows: 4, isLandscape };
    case 9:
      return { cols: 3, rows: 3, isLandscape };
    case 16:
      return { cols: 4, rows: 4, isLandscape };
    default:
      return { cols: 2, rows: 2, isLandscape };
  }
}

export function getNUpSlotCoordinates(
  slotIdx: number,
  cols: number,
  rows: number,
  flowOrder: NUpFlowOrder
): { col: number; row: number } {
  if (flowOrder === "ttb") {
    const col = Math.floor(slotIdx / rows);
    const row = slotIdx % rows;
    return { col, row };
  }
  const row = Math.floor(slotIdx / cols);
  const rawCol = slotIdx % cols;
  const col = flowOrder === "rtl" ? cols - 1 - rawCol : rawCol;
  return { col, row };
}

export async function arrangePagesPerSheet(
  buffer: ArrayBuffer,
  options?: Partial<PagesPerSheetOptions>
): Promise<{ pdfBytes: Uint8Array; pageCount: number; sourcePagesUsed: number }> {
  const opts: PagesPerSheetOptions = { ...DEFAULT_PAGES_PER_SHEET_OPTIONS, ...(options || {}) };
  const srcDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const srcTotal = srcDoc.getPageCount();
  if (srcTotal === 0) throw new Error("PDF has no pages.");

  const targetPages = parseLayoutPageRange(opts.pageRangeStr, srcTotal);
  if (targetPages.length === 0) throw new Error("No pages matched the specified page range.");

  const { cols, rows, isLandscape } = resolveNUpGrid(opts.pagesPerSheet, opts.orientation);
  const perSheet = cols * rows;

  const firstSize = srcDoc.getPage(targetPages[0]! - 1)!.getSize();
  const basePair =
    opts.sheetSize === "Original"
      ? [Math.min(firstSize.width, firstSize.height), Math.max(firstSize.width, firstSize.height)]
      : SHEET_DIMS_PT[opts.sheetSize];

  const sheetW = isLandscape ? Math.max(basePair[0]!, basePair[1]!) : Math.min(basePair[0]!, basePair[1]!);
  const sheetH = isLandscape ? Math.min(basePair[0]!, basePair[1]!) : Math.max(basePair[0]!, basePair[1]!);

  const margin = Math.max(0, Math.min(100, opts.marginPt ?? 24));
  const gutter = Math.max(0, Math.min(60, opts.gutterPt ?? 12));
  const cellW = Math.max(20, (sheetW - margin * 2 - gutter * (cols - 1)) / cols);
  const cellH = Math.max(20, (sheetH - margin * 2 - gutter * (rows - 1)) / rows);

  const outDoc = await PDFDocument.create();

  for (let start = 0; start < targetPages.length; start += perSheet) {
    const chunk = targetPages.slice(start, start + perSheet);
    const sheet = outDoc.addPage([sheetW, sheetH]);

    for (let slot = 0; slot < chunk.length; slot++) {
      const pNum = chunk[slot]!;
      const srcPage = srcDoc.getPage(pNum - 1)!;
      const emb = await outDoc.embedPage(srcPage);
      const { col, row } = getNUpSlotCoordinates(slot, cols, rows, opts.flowOrder);

      const cellLeft = margin + col * (cellW + gutter);
      const cellBottom = sheetH - margin - (row + 1) * cellH - row * gutter;

      const scale = Math.min(cellW / Math.max(1, emb.width), cellH / Math.max(1, emb.height));
      const drawW = emb.width * scale;
      const drawH = emb.height * scale;
      const drawX = cellLeft + (cellW - drawW) / 2;
      const drawY = cellBottom + (cellH - drawH) / 2;

      sheet.drawPage(emb, {
        x: drawX,
        y: drawY,
        width: drawW,
        height: drawH,
      });

      if (opts.drawBorder) {
        sheet.drawRectangle({
          x: drawX,
          y: drawY,
          width: drawW,
          height: drawH,
          borderColor: rgb(0.72, 0.74, 0.78),
          borderWidth: 0.6,
        });
      }
    }

    // Optional cut guides between rows and columns
    if (opts.drawCutGuides) {
      for (let c = 1; c < cols; c++) {
        const gx = margin + c * cellW + (c - 0.5) * gutter;
        sheet.drawLine({
          start: { x: gx, y: margin * 0.4 },
          end: { x: gx, y: sheetH - margin * 0.4 },
          thickness: 0.45,
          color: rgb(0.6, 0.62, 0.68),
          dashArray: [4, 4],
        });
      }
      for (let r = 1; r < rows; r++) {
        const gy = sheetH - margin - r * cellH - (r - 0.5) * gutter;
        sheet.drawLine({
          start: { x: margin * 0.4, y: gy },
          end: { x: sheetW - margin * 0.4, y: gy },
          thickness: 0.45,
          color: rgb(0.6, 0.62, 0.68),
          dashArray: [4, 4],
        });
      }
    }
  }

  const pdfBytes = await outDoc.save({ useObjectStreams: true });
  return {
    pdfBytes,
    pageCount: outDoc.getPageCount(),
    sourcePagesUsed: targetPages.length,
  };
}

// ============================================================================
// 3. HALVE PDF PAGES (BOOK SPREAD / DUAL-PAGE SLICER) ENGINE
// ============================================================================

export type HalveDirection = "vertical" | "horizontal";
export type HalveOrder = "normal" | "reverse";

export interface HalvePdfOptions {
  direction: HalveDirection;
  /** Split line position percentage from left (vertical) or top (horizontal): 20..80 */
  splitRatioPercent: number;
  /** Center spine gutter trim in points (0..40) removed equally from both sides of the cut */
  gutterTrimPt: number;
  /** normal = Left->Right (vertical) or Top->Bottom (horizontal); reverse = Right->Left (RTL) or Bottom->Top */
  order: HalveOrder;
  skipFirstPage: boolean;
  skipLastPage: boolean;
  pageRangeStr: string;
}

export const DEFAULT_HALVE_PDF_OPTIONS: HalvePdfOptions = {
  direction: "vertical",
  splitRatioPercent: 50,
  gutterTrimPt: 0,
  order: "normal",
  skipFirstPage: false,
  skipLastPage: false,
  pageRangeStr: "",
};

export function shouldHalvePage(
  pageNum: number,
  totalPages: number,
  options: HalvePdfOptions
): boolean {
  if (options.skipFirstPage && pageNum === 1) return false;
  if (options.skipLastPage && pageNum === totalPages && totalPages > 1) return false;
  if (options.pageRangeStr.trim()) {
    const set = new Set(parseLayoutPageRange(options.pageRangeStr, totalPages));
    return set.has(pageNum);
  }
  return true;
}

export async function halvePdfPages(
  buffer: ArrayBuffer,
  options?: Partial<HalvePdfOptions>
): Promise<{ pdfBytes: Uint8Array; pageCount: number; halvedSourcePages: number }> {
  const opts: HalvePdfOptions = { ...DEFAULT_HALVE_PDF_OPTIONS, ...(options || {}) };
  const srcDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const totalPages = srcDoc.getPageCount();
  if (totalPages === 0) throw new Error("PDF has no pages.");

  const outDoc = await PDFDocument.create();
  const ratio = Math.max(0.2, Math.min(0.8, (opts.splitRatioPercent || 50) / 100));
  const halfTrim = Math.max(0, Math.min(30, (opts.gutterTrimPt || 0) / 2));

  let halvedSourcePages = 0;

  for (let p = 1; p <= totalPages; p++) {
    const srcPage = srcDoc.getPage(p - 1)!;

    if (!shouldHalvePage(p, totalPages, opts)) {
      const [copied] = await outDoc.copyPages(srcDoc, [p - 1]);
      if (copied) outDoc.addPage(copied);
      continue;
    }

    halvedSourcePages++;
    const crop = srcPage.getCropBox();
    const x0 = crop.x;
    const y0 = crop.y;
    const w = Math.max(4, crop.width);
    const h = Math.max(4, crop.height);

    type SliceRect = { left: number; bottom: number; right: number; top: number };
    let slices: [SliceRect, SliceRect];

    if (opts.direction === "vertical") {
      const splitX = x0 + w * ratio;
      const leftHalf: SliceRect = {
        left: x0,
        bottom: y0,
        right: Math.max(x0 + 4, splitX - halfTrim),
        top: y0 + h,
      };
      const rightHalf: SliceRect = {
        left: Math.min(x0 + w - 4, splitX + halfTrim),
        bottom: y0,
        right: x0 + w,
        top: y0 + h,
      };
      slices = opts.order === "reverse" ? [rightHalf, leftHalf] : [leftHalf, rightHalf];
    } else {
      // Horizontal cut: ratio is measured from TOP of page
      const splitYFromBottom = y0 + h * (1 - ratio);
      const topHalf: SliceRect = {
        left: x0,
        bottom: Math.min(y0 + h - 4, splitYFromBottom + halfTrim),
        right: x0 + w,
        top: y0 + h,
      };
      const bottomHalf: SliceRect = {
        left: x0,
        bottom: y0,
        right: x0 + w,
        top: Math.max(y0 + 4, splitYFromBottom - halfTrim),
      };
      slices = opts.order === "reverse" ? [bottomHalf, topHalf] : [topHalf, bottomHalf];
    }

    // Embed each half with a strict PDF boundingBox clip so every viewer displays ONLY that half cleanly
    for (const s of slices) {
      const sliceW = Math.max(4, s.right - s.left);
      const sliceH = Math.max(4, s.top - s.bottom);
      const embSlice = await outDoc.embedPage(srcPage, {
        left: s.left,
        bottom: s.bottom,
        right: s.right,
        top: s.top,
      });
      const outPage = outDoc.addPage([sliceW, sliceH]);
      outPage.drawPage(embSlice, { x: 0, y: 0, width: sliceW, height: sliceH });
    }
  }

  const pdfBytes = await outDoc.save({ useObjectStreams: true });
  return {
    pdfBytes,
    pageCount: outDoc.getPageCount(),
    halvedSourcePages,
  };
}

// ============================================================================
// 4. RASTERIZE PDF (FLATTEN TO UNEDITABLE IMAGE-ONLY PDF) ENGINE
// ============================================================================

export type RasterizeDpi = 72 | 100 | 150 | 200 | 300;
export type RasterizeColorMode = "color" | "grayscale" | "bw";
export type RasterizeImageFormat = "jpeg" | "png";

export interface RasterizePdfOptions {
  dpi: RasterizeDpi;
  colorMode: RasterizeColorMode;
  imageFormat: RasterizeImageFormat;
  jpegQuality: number; // 50..100
  sanitizeMetadata: boolean;
  pageRangeStr: string;
}

export const DEFAULT_RASTERIZE_PDF_OPTIONS: RasterizePdfOptions = {
  dpi: 150,
  colorMode: "color",
  imageFormat: "jpeg",
  jpegQuality: 88,
  sanitizeMetadata: true,
  pageRangeStr: "",
};

export async function rasterizePdfDocument(
  buffer: ArrayBuffer,
  options?: Partial<RasterizePdfOptions>,
  onProgress?: (percent: number, status: string) => void
): Promise<{ pdfBytes: Uint8Array; pageCount: number; rasterizedPages: number }> {
  const opts: RasterizePdfOptions = { ...DEFAULT_RASTERIZE_PDF_OPTIONS, ...(options || {}) };
  const srcDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const totalPages = srcDoc.getPageCount();
  if (totalPages === 0) throw new Error("PDF has no pages.");

  const targetSet = new Set(parseLayoutPageRange(opts.pageRangeStr, totalPages));
  const outDoc = await PDFDocument.create();
  const scale = Math.max(1, (opts.dpi || 150) / 72);
  const quality = Math.max(0.45, Math.min(1, (opts.jpegQuality || 88) / 100));

  let rasterizedPages = 0;

  for (let p = 1; p <= totalPages; p++) {
    onProgress?.(
      Math.round((p / totalPages) * 95),
      `Rasterizing page ${p} of ${totalPages} at ${opts.dpi} DPI...`
    );

    if (!targetSet.has(p) || typeof document === "undefined") {
      const [copied] = await outDoc.copyPages(srcDoc, [p - 1]);
      if (copied) outDoc.addPage(copied);
      continue;
    }

    const srcPage = srcDoc.getPage(p - 1)!;
    const { width: pageW, height: pageH } = srcPage.getSize();

    const rendered = await renderPdfPage(buffer, p, scale);
    const dataUrl = await new Promise<string>((resolve, reject) => {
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

        if (opts.colorMode === "grayscale" || opts.colorMode === "bw") {
          const imgData = ctx.getImageData(0, 0, cw, ch);
          const d = imgData.data;
          for (let i = 0; i < d.length; i += 4) {
            const lum = Math.round(d[i]! * 0.299 + d[i + 1]! * 0.587 + d[i + 2]! * 0.114);
            const val = opts.colorMode === "bw" ? (lum > 175 ? 255 : 0) : lum;
            d[i] = val;
            d[i + 1] = val;
            d[i + 2] = val;
          }
          ctx.putImageData(imgData, 0, 0);
        }

        if (opts.imageFormat === "png") {
          resolve(canvas.toDataURL("image/png"));
        } else {
          resolve(canvas.toDataURL("image/jpeg", quality));
        }
      };
      img.onerror = () => reject(new Error(`Failed to rasterize page ${p}`));
      img.src = rendered.dataUrl;
    });

    const bytes = dataUrlToBytes(dataUrl);
    const embedded =
      opts.imageFormat === "png" ? await outDoc.embedPng(bytes) : await outDoc.embedJpg(bytes);
    const outPage = outDoc.addPage([pageW, pageH]);
    outPage.drawImage(embedded, { x: 0, y: 0, width: pageW, height: pageH });
    rasterizedPages++;
  }

  if (opts.sanitizeMetadata) {
    try {
      outDoc.setTitle("");
      outDoc.setAuthor("");
      outDoc.setSubject("");
      outDoc.setKeywords([]);
      outDoc.setCreator("");
      outDoc.setProducer("bg.tools Rasterize PDF");
    } catch {
      // ignore
    }
  }

  onProgress?.(100, "Rasterization complete!");
  const pdfBytes = await outDoc.save({ useObjectStreams: true });
  return {
    pdfBytes,
    pageCount: outDoc.getPageCount(),
    rasterizedPages,
  };
}
