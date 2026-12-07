import React, { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Loader2,
  Crop,
  RotateCcw,
  Maximize2,
  Move,
  FilePlus,
  FileText,
  Layers,
  X,
  Check,
  Plus,
} from "lucide-react";
import type { CropPdfArea } from "@/lib/pdf-engine";
import { renderPdfPage } from "@/lib/pdf-preview";

type DragHandle = "move" | "draw" | "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";

export interface CropPdfWorkspaceProps {
  files?: Array<{
    id: string;
    name: string;
    size: number;
    buffer?: ArrayBuffer | undefined;
    pageCount?: number | undefined;
    thumbnailUrl?: string | undefined;
    isLoadingThumb?: boolean | undefined;
  }> | undefined;
  setFiles?: React.Dispatch<React.SetStateAction<any[]>> | undefined;
  activeFileIndex?: number | undefined;
  setActiveFileIndex?: React.Dispatch<React.SetStateAction<number>> | undefined;
  removeFile?: ((idx: number) => void) | undefined;
  activeFile: {
    id?: string | undefined;
    name: string;
    buffer?: ArrayBuffer | undefined;
    pageCount?: number | undefined;
    thumbnailUrl?: string | undefined;
  } | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  cropPageNumber: number;
  setCropPageNumber: React.Dispatch<React.SetStateAction<number>>;
  cropPageImageUrl: string | null;
  cropPageDimensions: { width: number; height: number };
  cropIsLoadingPage: boolean;
  cropZoom: number;
  setCropZoom: React.Dispatch<React.SetStateAction<number>>;
  cropScope: "all" | "current" | "custom";
  setCropScope: React.Dispatch<React.SetStateAction<"all" | "current" | "custom">>;
  cropBatchMode?: "all-pdfs" | "per-pdf" | "current-pdf" | undefined;
  setCropBatchMode?: React.Dispatch<React.SetStateAction<"all-pdfs" | "per-pdf" | "current-pdf">> | undefined;
  cropAreasByFile?: Record<string, CropPdfArea> | undefined;
  cropCustomPagesStr: string;
  setCropCustomPagesStr: React.Dispatch<React.SetStateAction<string>>;
  cropArea: CropPdfArea;
  setCropArea: React.Dispatch<React.SetStateAction<CropPdfArea>>;
}

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

function round1(val: number) {
  return Math.round(val * 10) / 10;
}

export function CropPdfPreviewPanel({
  files = [],
  setFiles,
  activeFileIndex = 0,
  setActiveFileIndex,
  removeFile,
  activeFile,
  fileInputRef,
  cropPageNumber,
  setCropPageNumber,
  cropPageImageUrl,
  cropPageDimensions,
  cropIsLoadingPage,
  cropZoom,
  setCropZoom,
  cropArea,
  setCropArea,
}: CropPdfWorkspaceProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({ width: 480, height: 520 });
  const [pageThumbs, setPageThumbs] = useState<Record<number, string>>({});
  const [activeHandle, setActiveHandle] = useState<DragHandle | null>(null);
  const dragOriginRef = useRef<{
    clientX: number;
    clientY: number;
    startArea: CropPdfArea;
    drawStartX: number;
    drawStartY: number;
  } | null>(null);

  const totalPages = activeFile?.pageCount || 1;
  const MIN_SIZE = 5; // minimum 5% width/height

  // Render quick vertical page thumbnails for the left Pages rail
  useEffect(() => {
    if (!activeFile?.buffer) {
      setPageThumbs({});
      return;
    }
    let cancelled = false;
    setPageThumbs(activeFile.thumbnailUrl ? { 1: activeFile.thumbnailUrl } : {});

    const loadPageThumbs = async () => {
      const limit = Math.min(totalPages, 40);
      for (let p = 1; p <= limit; p++) {
        if (cancelled) break;
        if (p === 1 && activeFile.thumbnailUrl) continue;
        try {
          const res = await renderPdfPage(activeFile.buffer!, p, 0.35);
          if (cancelled) break;
          setPageThumbs((prev) => ({ ...prev, [p]: res.dataUrl }));
        } catch {
          // continue rendering remaining pages
        }
      }
    };
    loadPageThumbs();
    return () => {
      cancelled = true;
    };
  }, [activeFile?.id, totalPages]);

  // Measure center stage so 100% zoom always fits the full page cleanly
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateStage = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 60 && rect.height > 60) {
        setStageSize({ width: rect.width, height: rect.height });
      }
    };
    updateStage();
    const ro = new ResizeObserver(updateStage);
    ro.observe(el);
    return () => ro.disconnect();
  }, [cropPageImageUrl, files.length, totalPages]);

  const pageAspect = Math.max(100, cropPageDimensions.width) / Math.max(100, cropPageDimensions.height);
  const fitWidthPx = Math.min(Math.max(180, stageSize.width - 28), Math.max(260, stageSize.height - 28) * pageAspect);
  const targetPageWidthPx = Math.max(160, Math.round(fitWidthPx * (cropZoom / 100)));

  const beginDrag = (e: React.PointerEvent<HTMLDivElement>, handle: DragHandle) => {
    if (!containerRef.current) return;
    e.stopPropagation();
    e.preventDefault();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}

    const rect = containerRef.current.getBoundingClientRect();
    const clickXPct = clamp(((e.clientX - rect.left) / Math.max(1, rect.width)) * 100, 0, 100);
    const clickYPct = clamp(((e.clientY - rect.top) / Math.max(1, rect.height)) * 100, 0, 100);

    setActiveHandle(handle);
    dragOriginRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startArea: { ...cropArea },
      drawStartX: clickXPct,
      drawStartY: clickYPct,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activeHandle || !dragOriginRef.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const origin = dragOriginRef.current;
    const dxPct = ((e.clientX - origin.clientX) / rect.width) * 100;
    const dyPct = ((e.clientY - origin.clientY) / rect.height) * 100;
    const s = origin.startArea;

    if (activeHandle === "move") {
      const nextX = clamp(s.xPercent + dxPct, 0, 100 - s.widthPercent);
      const nextY = clamp(s.yPercent + dyPct, 0, 100 - s.heightPercent);
      setCropArea({
        ...s,
        xPercent: round1(nextX),
        yPercent: round1(nextY),
      });
      return;
    }

    if (activeHandle === "draw") {
      const curX = clamp(((e.clientX - rect.left) / rect.width) * 100, 0, 100);
      const curY = clamp(((e.clientY - rect.top) / rect.height) * 100, 0, 100);
      const x0 = Math.min(origin.drawStartX, curX);
      const y0 = Math.min(origin.drawStartY, curY);
      const w = Math.max(MIN_SIZE, Math.abs(curX - origin.drawStartX));
      const h = Math.max(MIN_SIZE, Math.abs(curY - origin.drawStartY));
      setCropArea({
        xPercent: round1(clamp(x0, 0, 100 - MIN_SIZE)),
        yPercent: round1(clamp(y0, 0, 100 - MIN_SIZE)),
        widthPercent: round1(Math.min(w, 100 - x0)),
        heightPercent: round1(Math.min(h, 100 - y0)),
      });
      return;
    }

    let left = s.xPercent;
    let top = s.yPercent;
    let right = s.xPercent + s.widthPercent;
    let bottom = s.yPercent + s.heightPercent;

    if (activeHandle.includes("w")) {
      left = clamp(s.xPercent + dxPct, 0, right - MIN_SIZE);
    }
    if (activeHandle.includes("e")) {
      right = clamp(s.xPercent + s.widthPercent + dxPct, left + MIN_SIZE, 100);
    }
    if (activeHandle.includes("n")) {
      top = clamp(s.yPercent + dyPct, 0, bottom - MIN_SIZE);
    }
    if (activeHandle.includes("s")) {
      bottom = clamp(s.yPercent + s.heightPercent + dyPct, top + MIN_SIZE, 100);
    }

    setCropArea({
      xPercent: round1(left),
      yPercent: round1(top),
      widthPercent: round1(right - left),
      heightPercent: round1(bottom - top),
    });
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activeHandle) return;
    setActiveHandle(null);
    dragOriginRef.current = null;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
  };

  const croppedWmm = Math.round((cropPageDimensions.width * (cropArea.widthPercent / 100) * 25.4) / 72);
  const croppedHmm = Math.round((cropPageDimensions.height * (cropArea.heightPercent / 100) * 25.4) / 72);

  return (
    <>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3.5">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5500] inline-block animate-pulse" />
            <h3 className="font-display font-extrabold uppercase text-xs sm:text-sm tracking-wider text-foreground">
              CROP AREA SELECTOR — FULL PAGE VIEW
            </h3>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#ff5500]/15 text-[#ff5500] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
              <Layers className="h-3 w-3" />
              <span>
                {files.length} {files.length === 1 ? "PDF Selected" : "PDFs Selected"}
              </span>
            </span>
          </div>
          <p className="text-[10px] text-muted-foreground pl-4.5 truncate max-w-md">
            {activeFile?.name ? `${activeFile.name} • ` : ""}Page {cropPageNumber} of {totalPages} • Drag handles or draw directly on page
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Page Switcher */}
          {totalPages > 1 && (
            <div className="flex items-center rounded-xl bg-secondary/80 border border-border p-1">
              <button
                type="button"
                disabled={cropPageNumber <= 1}
                onClick={() => setCropPageNumber((p) => Math.max(1, p - 1))}
                className="rounded-lg p-1 text-muted-foreground hover:text-foreground hover:bg-background disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
                title="Previous Page"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 text-xs font-mono font-bold text-foreground select-none">
                {cropPageNumber} / {totalPages}
              </span>
              <button
                type="button"
                disabled={cropPageNumber >= totalPages}
                onClick={() => setCropPageNumber((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg p-1 text-muted-foreground hover:text-foreground hover:bg-background disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
                title="Next Page"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Zoom Controls */}
          <div className="hidden sm:flex items-center rounded-xl bg-secondary/80 border border-border p-1 gap-1">
            <button
              type="button"
              onClick={() => setCropZoom((z) => Math.max(60, z - 15))}
              className="rounded-lg p-1 text-muted-foreground hover:text-foreground hover:bg-background cursor-pointer transition-colors"
              title="Zoom Out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setCropZoom(100)}
              className="text-[11px] font-mono font-bold px-1.5 py-0.5 rounded-md hover:bg-background text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
              title="Reset to Fit Screen"
            >
              {cropZoom === 100 ? "Fit" : `${cropZoom}%`}
            </button>
            <button
              type="button"
              onClick={() => setCropZoom((z) => Math.min(200, z + 15))}
              className="rounded-lg p-1 text-muted-foreground hover:text-foreground hover:bg-background cursor-pointer transition-colors"
              title="Zoom In"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Reset Selection */}
          <button
            type="button"
            onClick={() => setCropArea({ xPercent: 0, yPercent: 0, widthPercent: 100, heightPercent: 100 })}
            className="inline-flex items-center gap-1 rounded-full border border-border bg-card hover:bg-secondary px-2.5 py-1 text-xs font-bold text-foreground cursor-pointer transition-all"
            title="Reset to Full Page"
          >
            <RotateCcw className="h-3 w-3 text-[#ff5500]" />
            <span>Reset</span>
          </button>

          {/* Add More PDFs for Bulk Crop */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#ff5500] hover:bg-[#e64d00] px-3 py-1.5 text-xs font-extrabold text-white shadow-xs cursor-pointer transition-all"
            title="Select one or more additional PDFs for bulk cropping"
          >
            <FilePlus className="h-3.5 w-3.5" />
            <span>Add PDFs</span>
          </button>
        </div>
      </div>

      {/* Live Coordinates Hint Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#ff5500]/10 border border-[#ff5500]/25 text-[11px] font-medium text-foreground">
        <div className="flex items-center gap-1.5">
          <Crop className="h-3.5 w-3.5 shrink-0 text-[#ff5500]" />
          <span>Drag corners/edges to resize, drag inside to move, or drag outside to draw a new area.</span>
        </div>
        <span className="font-mono text-[10px] font-bold text-[#ff5500] bg-background/80 px-2 py-0.5 rounded-md border border-[#ff5500]/20">
          {Math.round(cropArea.widthPercent)}% × {Math.round(cropArea.heightPercent)}% (~{croppedWmm} × {croppedHmm} mm)
        </span>
      </div>

      {/* 3-Column Studio Stage: LEFT Vertical Pages Rail | CENTER Full-Page Crop Selector | RIGHT Vertical Selected PDFs Rail */}
      <div className="w-full rounded-2xl border border-border bg-slate-900/5 dark:bg-slate-950/60 shadow-inner overflow-hidden flex flex-col sm:flex-row h-[500px] lg:h-[550px] xl:h-[590px] select-none">
        {/* LEFT VERTICAL RAIL: PAGES OF ACTIVE PDF */}
        <div className="sm:w-[94px] shrink-0 border-b sm:border-b-0 sm:border-r border-border bg-card/80 flex sm:flex-col overflow-hidden">
          <div className="px-2 py-2 border-b border-border/80 flex items-center justify-between sm:justify-center gap-1 shrink-0 bg-secondary/40">
            <span className="text-[9px] font-black uppercase tracking-wider text-foreground">
              Pages ({totalPages})
            </span>
          </div>
          <div className="flex sm:flex-col gap-2 p-2 overflow-x-auto sm:overflow-x-hidden sm:overflow-y-auto custom-scrollbar flex-1">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
              const isCurrent = pageNum === cropPageNumber;
              const thumb = pageThumbs[pageNum];

              return (
                <button
                  key={`crop-left-page-${pageNum}`}
                  type="button"
                  onClick={() => setCropPageNumber(pageNum)}
                  className={`group relative w-[64px] sm:w-full rounded-xl border-2 p-1 flex flex-col gap-1 shrink-0 cursor-pointer transition-all ${
                    isCurrent
                      ? "border-[#ff5500] bg-[#ff5500]/10 shadow-xs ring-2 ring-[#ff5500]/20"
                      : "border-border/80 bg-card hover:border-foreground/35"
                  }`}
                  title={`View Page ${pageNum}`}
                >
                  <div className="relative w-full aspect-[1/1.32] bg-white rounded-md overflow-hidden flex items-center justify-center p-0.5 border border-border/60">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={`Page ${pageNum}`}
                        className="w-full h-full object-contain pointer-events-none select-none"
                        draggable={false}
                      />
                    ) : (
                      <Loader2 className="h-3 w-3 animate-spin text-[#ff5500]" />
                    )}
                    <span
                      className={`absolute bottom-0.5 right-0.5 rounded px-1 py-0.2 text-[8px] font-mono font-bold ${
                        isCurrent ? "bg-[#ff5500] text-white" : "bg-foreground/80 text-background"
                      }`}
                    >
                      {pageNum}
                    </span>
                  </div>
                  <span
                    className={`text-[9px] font-bold text-center leading-none ${
                      isCurrent ? "text-[#ff5500]" : "text-muted-foreground"
                    }`}
                  >
                    Page {pageNum}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* CENTER STAGE: FULL-PAGE INTERACTIVE CROP AREA SELECTOR */}
        <div
          ref={stageRef}
          className="flex-1 min-w-0 min-h-0 overflow-auto custom-scrollbar p-3.5 flex items-center justify-center relative"
        >
          {cropIsLoadingPage ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <Loader2 className="h-8 w-8 text-[#ff5500] animate-spin" />
              <span className="text-xs font-bold text-muted-foreground">
                Rendering Full Page {cropPageNumber}...
              </span>
            </div>
          ) : cropPageImageUrl ? (
            <div
              ref={containerRef}
              onPointerDown={(e) => beginDrag(e, "draw")}
              onPointerMove={handlePointerMove}
              onPointerUp={endDrag}
              style={{
                width: `${targetPageWidthPx}px`,
                touchAction: "none",
              }}
              className="relative bg-white rounded-md shadow-xl border border-slate-300/80 dark:border-slate-700 overflow-hidden cursor-crosshair shrink-0 my-auto"
            >
              {/* Rendered PDF Page Image */}
              <img
                src={cropPageImageUrl}
                alt={`PDF Page ${cropPageNumber}`}
                className="w-full h-auto block pointer-events-none select-none"
                draggable={false}
              />

              {/* 4-Part Darkened Mask Outside the Crop Selection */}
              <div
                style={{ left: 0, top: 0, width: "100%", height: `${cropArea.yPercent}%` }}
                className="absolute bg-black/55 pointer-events-none z-10"
              />
              <div
                style={{
                  left: 0,
                  top: `${cropArea.yPercent + cropArea.heightPercent}%`,
                  width: "100%",
                  height: `${Math.max(0, 100 - cropArea.yPercent - cropArea.heightPercent)}%`,
                }}
                className="absolute bg-black/55 pointer-events-none z-10"
              />
              <div
                style={{
                  left: 0,
                  top: `${cropArea.yPercent}%`,
                  width: `${cropArea.xPercent}%`,
                  height: `${cropArea.heightPercent}%`,
                }}
                className="absolute bg-black/55 pointer-events-none z-10"
              />
              <div
                style={{
                  left: `${cropArea.xPercent + cropArea.widthPercent}%`,
                  top: `${cropArea.yPercent}%`,
                  width: `${Math.max(0, 100 - cropArea.xPercent - cropArea.widthPercent)}%`,
                  height: `${cropArea.heightPercent}%`,
                }}
                className="absolute bg-black/55 pointer-events-none z-10"
              />

              {/* Active Selected Crop Box */}
              <div
                style={{
                  left: `${cropArea.xPercent}%`,
                  top: `${cropArea.yPercent}%`,
                  width: `${cropArea.widthPercent}%`,
                  height: `${cropArea.heightPercent}%`,
                }}
                onPointerDown={(e) => beginDrag(e, "move")}
                onPointerMove={handlePointerMove}
                onPointerUp={endDrag}
                className="absolute z-20 border-2 border-[#ff5500] cursor-move shadow-[0_0_0_1px_rgba(255,255,255,0.65)]"
              >
                {/* Rule-of-Thirds Guide Grid */}
                <div className="absolute inset-0 pointer-events-none">
                  <div className="absolute left-1/3 top-0 bottom-0 border-l border-dashed border-white/60" />
                  <div className="absolute left-2/3 top-0 bottom-0 border-l border-dashed border-white/60" />
                  <div className="absolute top-1/3 left-0 right-0 border-t border-dashed border-white/60" />
                  <div className="absolute top-2/3 left-0 right-0 border-t border-dashed border-white/60" />
                </div>

                {/* Live Dimensions Pill */}
                <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#ff5500] text-white text-[10px] font-black tracking-wide shadow-md pointer-events-none flex items-center gap-1 whitespace-nowrap">
                  <Move className="h-2.5 w-2.5" />
                  <span>
                    {croppedWmm} × {croppedHmm} mm
                  </span>
                </div>

                {/* 4 Corner Handles */}
                <div
                  onPointerDown={(e) => beginDrag(e, "nw")}
                  onPointerMove={handlePointerMove}
                  onPointerUp={endDrag}
                  className="absolute -top-2 -left-2 w-4 h-4 rounded-sm bg-white border-2 border-[#ff5500] shadow-md cursor-nwse-resize hover:scale-125 transition-transform z-30"
                />
                <div
                  onPointerDown={(e) => beginDrag(e, "ne")}
                  onPointerMove={handlePointerMove}
                  onPointerUp={endDrag}
                  className="absolute -top-2 -right-2 w-4 h-4 rounded-sm bg-white border-2 border-[#ff5500] shadow-md cursor-nesw-resize hover:scale-125 transition-transform z-30"
                />
                <div
                  onPointerDown={(e) => beginDrag(e, "sw")}
                  onPointerMove={handlePointerMove}
                  onPointerUp={endDrag}
                  className="absolute -bottom-2 -left-2 w-4 h-4 rounded-sm bg-white border-2 border-[#ff5500] shadow-md cursor-nesw-resize hover:scale-125 transition-transform z-30"
                />
                <div
                  onPointerDown={(e) => beginDrag(e, "se")}
                  onPointerMove={handlePointerMove}
                  onPointerUp={endDrag}
                  className="absolute -bottom-2 -right-2 w-4 h-4 rounded-sm bg-white border-2 border-[#ff5500] shadow-md cursor-nwse-resize hover:scale-125 transition-transform z-30"
                />

                {/* 4 Edge Handles */}
                <div
                  onPointerDown={(e) => beginDrag(e, "n")}
                  onPointerMove={handlePointerMove}
                  onPointerUp={endDrag}
                  className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-8 h-3 rounded-full bg-[#ff5500] border border-white shadow-sm cursor-ns-resize hover:scale-110 transition-transform z-30"
                />
                <div
                  onPointerDown={(e) => beginDrag(e, "s")}
                  onPointerMove={handlePointerMove}
                  onPointerUp={endDrag}
                  className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-8 h-3 rounded-full bg-[#ff5500] border border-white shadow-sm cursor-ns-resize hover:scale-110 transition-transform z-30"
                />
                <div
                  onPointerDown={(e) => beginDrag(e, "w")}
                  onPointerMove={handlePointerMove}
                  onPointerUp={endDrag}
                  className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-3 h-8 rounded-full bg-[#ff5500] border border-white shadow-sm cursor-ew-resize hover:scale-110 transition-transform z-30"
                />
                <div
                  onPointerDown={(e) => beginDrag(e, "e")}
                  onPointerMove={handlePointerMove}
                  onPointerUp={endDrag}
                  className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-3 h-8 rounded-full bg-[#ff5500] border border-white shadow-sm cursor-ew-resize hover:scale-110 transition-transform z-30"
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground text-xs font-bold">
              No page preview available.
            </div>
          )}
        </div>

        {/* RIGHT VERTICAL RAIL: SELECTED PDFs BATCH GRID */}
        <div className="sm:w-[100px] shrink-0 border-t sm:border-t-0 sm:border-l border-border bg-card/80 flex sm:flex-col overflow-hidden">
          <div className="px-2 py-2 border-b border-border/80 flex items-center justify-between gap-1 shrink-0 bg-secondary/40">
            <span className="text-[9px] font-black uppercase tracking-wider text-foreground">
              PDFs ({files.length})
            </span>
            {files.length > 0 && setFiles && (
              <button
                type="button"
                onClick={() => setFiles([])}
                className="text-[9px] font-extrabold text-red-500 hover:underline cursor-pointer"
                title="Clear all PDFs"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex sm:flex-col gap-2 p-2 overflow-x-auto sm:overflow-x-hidden sm:overflow-y-auto custom-scrollbar flex-1">
            {files.map((item, idx) => {
              const isActive = idx === activeFileIndex;
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (setActiveFileIndex) setActiveFileIndex(idx);
                    setCropPageNumber(1);
                  }}
                  className={`group relative w-[70px] sm:w-full rounded-xl border-2 p-1 flex flex-col gap-1 cursor-pointer transition-all shrink-0 ${
                    isActive
                      ? "border-[#ff5500] bg-[#ff5500]/10 shadow-xs ring-2 ring-[#ff5500]/20"
                      : "border-border/80 bg-card hover:border-foreground/35"
                  }`}
                  title={`${item.name} (${item.pageCount || 1}p · ${(item.size / 1024).toFixed(0)} KB)`}
                >
                  {/* Thumbnail Box */}
                  <div className="relative w-full aspect-[1/1.25] bg-white rounded-md overflow-hidden flex items-center justify-center p-0.5 border border-border/60">
                    {item.thumbnailUrl ? (
                      <img
                        src={item.thumbnailUrl}
                        alt={item.name}
                        className="w-full h-full object-contain pointer-events-none select-none"
                        draggable={false}
                      />
                    ) : (
                      <div className="flex items-center justify-center text-muted-foreground">
                        {item.isLoadingThumb ? (
                          <Loader2 className="h-3 w-3 animate-spin text-[#ff5500]" />
                        ) : (
                          <FileText className="h-4 w-4 text-[#ff5500]/70" />
                        )}
                      </div>
                    )}

                    {/* Index Badge */}
                    <span
                      className={`absolute top-0.5 left-0.5 flex h-3.5 px-1 items-center justify-center rounded text-[8px] font-mono font-bold ${
                        isActive ? "bg-[#ff5500] text-white" : "bg-foreground/80 text-background"
                      }`}
                    >
                      #{idx + 1}
                    </span>

                    {/* Remove Button */}
                    {removeFile && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeFile(idx);
                        }}
                        className="absolute top-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-white/95 text-slate-600 hover:bg-red-500 hover:text-white border border-slate-200 transition-colors cursor-pointer z-10"
                        title={`Remove ${item.name}`}
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    )}

                    {/* Active Checkmark */}
                    {isActive && (
                      <span className="absolute bottom-0.5 right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#ff5500] text-white shadow-xs">
                        <Check className="h-2 w-2 stroke-[3]" />
                      </span>
                    )}
                  </div>

                  {/* Compact Filename + Page Count */}
                  <div className="text-center">
                    <p className="truncate text-[9px] font-bold text-foreground leading-tight">
                      {item.name}
                    </p>
                    <p className="text-[8px] font-mono text-muted-foreground leading-tight">
                      {item.pageCount || 1}p
                    </p>
                  </div>
                </div>
              );
            })}

            {/* + Add PDF Card */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-[70px] sm:w-full py-2.5 px-1.5 rounded-xl border-2 border-dashed border-border hover:border-[#ff5500] bg-card/50 hover:bg-[#ff5500]/5 flex flex-col items-center justify-center gap-1 text-muted-foreground hover:text-[#ff5500] transition-all cursor-pointer shrink-0"
              title="Add more PDFs to crop in bulk"
            >
              <div className="h-5 w-5 rounded-full bg-[#ff5500]/10 text-[#ff5500] flex items-center justify-center">
                <Plus className="h-3 w-3 stroke-[2.5]" />
              </div>
              <span className="text-[9px] font-extrabold">Add PDF</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

export function CropPdfSettingsPanel({
  files = [],
  activeFile,
  cropPageNumber,
  cropPageDimensions,
  cropScope,
  setCropScope,
  cropBatchMode = "all-pdfs",
  setCropBatchMode,
  cropCustomPagesStr,
  setCropCustomPagesStr,
  cropArea,
  setCropArea,
}: CropPdfWorkspaceProps) {
  const totalPages = activeFile?.pageCount || 1;
  const maxBatchPages = Math.max(totalPages, ...files.map((f) => f.pageCount || 1));
  const croppedWmm = Math.round((cropPageDimensions.width * (cropArea.widthPercent / 100) * 25.4) / 72);
  const croppedHmm = Math.round((cropPageDimensions.height * (cropArea.heightPercent / 100) * 25.4) / 72);
  const origWmm = Math.round((cropPageDimensions.width * 25.4) / 72);
  const origHmm = Math.round((cropPageDimensions.height * 25.4) / 72);

  const presets: Array<{ label: string; area: CropPdfArea }> = [
    { label: "Trim 5% Margins", area: { xPercent: 5, yPercent: 5, widthPercent: 90, heightPercent: 90 } },
    { label: "Trim 10% Margins", area: { xPercent: 10, yPercent: 10, widthPercent: 80, heightPercent: 80 } },
    { label: "Top Half", area: { xPercent: 0, yPercent: 0, widthPercent: 100, heightPercent: 50 } },
    { label: "Bottom Half", area: { xPercent: 0, yPercent: 50, widthPercent: 100, heightPercent: 50 } },
    { label: "Left Half", area: { xPercent: 0, yPercent: 0, widthPercent: 50, heightPercent: 100 } },
    { label: "Right Half", area: { xPercent: 50, yPercent: 0, widthPercent: 50, heightPercent: 100 } },
    { label: "Center Focus", area: { xPercent: 15, yPercent: 15, widthPercent: 70, heightPercent: 70 } },
    { label: "Full Page", area: { xPercent: 0, yPercent: 0, widthPercent: 100, heightPercent: 100 } },
  ];

  const updateEdge = (key: "left" | "top" | "right" | "bottom", value: number) => {
    const v = clamp(isNaN(value) ? 0 : value, 0, 90);
    setCropArea((prev) => {
      let left = prev.xPercent;
      let top = prev.yPercent;
      let right = 100 - (prev.xPercent + prev.widthPercent);
      let bottom = 100 - (prev.yPercent + prev.heightPercent);

      if (key === "left") left = Math.min(v, 95 - right);
      if (key === "right") right = Math.min(v, 95 - left);
      if (key === "top") top = Math.min(v, 95 - bottom);
      if (key === "bottom") bottom = Math.min(v, 95 - top);

      return {
        xPercent: round1(left),
        yPercent: round1(top),
        widthPercent: round1(Math.max(5, 100 - left - right)),
        heightPercent: round1(Math.max(5, 100 - top - bottom)),
      };
    });
  };

  const marginRight = round1(Math.max(0, 100 - cropArea.xPercent - cropArea.widthPercent));
  const marginBottom = round1(Math.max(0, 100 - cropArea.yPercent - cropArea.heightPercent));

  return (
    <div className="space-y-3.5 max-h-[470px] lg:max-h-[520px] xl:max-h-[560px] overflow-y-auto custom-scrollbar pr-1">
      {/* Dimensions Summary Card */}
      <div className="rounded-2xl border border-[#ff5500]/25 bg-[#ff5500]/5 p-3.5 flex items-center justify-between gap-2">
        <div className="space-y-0.5">
          <span className="text-[10px] font-black uppercase tracking-wider text-[#ff5500] block">
            Marked Crop Dimensions
          </span>
          <div className="text-sm font-mono font-extrabold text-foreground">
            {croppedWmm} × {croppedHmm} mm
          </div>
          <span className="text-[10px] text-muted-foreground">
            Original: {origWmm} × {origHmm} mm ({Math.round(cropArea.widthPercent)}% × {Math.round(cropArea.heightPercent)}%)
          </span>
        </div>
        <div className="h-10 w-10 rounded-xl bg-[#ff5500]/15 text-[#ff5500] flex items-center justify-center shrink-0">
          <Maximize2 className="h-5 w-5" />
        </div>
      </div>

      {/* BULK PDF SCOPE (Shown when multiple PDFs are uploaded) */}
      {files.length > 1 && setCropBatchMode && (
        <div className="rounded-2xl border border-[#ff5500]/25 bg-secondary/35 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-extrabold uppercase tracking-wide text-foreground flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-[#ff5500]" />
              <span>Apply Crop To PDFs:</span>
            </label>
            <span className="text-[10px] font-mono font-bold text-[#ff5500]">{files.length} PDFs</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: "all-pdfs", label: `Crop All PDFs (${files.length})` },
              { id: "per-pdf", label: "Per-PDF Area" },
              { id: "current-pdf", label: "Current PDF" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCropBatchMode(opt.id as "all-pdfs" | "per-pdf" | "current-pdf")}
                className={`rounded-xl border py-2 px-1.5 text-[11px] font-bold transition-all cursor-pointer leading-tight ${
                  cropBatchMode === opt.id
                    ? "border-[#ff5500] bg-[#ff5500] text-white shadow-xs"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="text-[10px] text-muted-foreground leading-snug">
            {cropBatchMode === "all-pdfs"
              ? `Applies this exact crop area to all ${files.length} PDFs and downloads a single ZIP.`
              : cropBatchMode === "per-pdf"
                ? "Click each PDF in the right rail to set its own unique crop box; all PDFs export as ZIP."
                : `Crops only "${activeFile?.name || "Current PDF"}" and downloads it as a single PDF.`}
          </p>
        </div>
      )}

      {/* APPLY CROP TO PAGES (Shown when any PDF has multiple pages) */}
      {maxBatchPages > 1 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-extrabold uppercase tracking-wide text-muted-foreground block">
              Apply Crop To Pages:
            </label>
            <span className="text-[10px] font-mono font-bold text-muted-foreground">
              {files.length > 1 ? `up to ${maxBatchPages} pages` : `${totalPages} pages`}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: "all", label: "Crop All Pages" },
              { id: "current", label: `Page ${cropPageNumber} Only` },
              { id: "custom", label: "Custom Pages" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCropScope(opt.id as "all" | "current" | "custom")}
                className={`rounded-xl border py-2 px-1.5 text-[11px] font-bold transition-all cursor-pointer ${
                  cropScope === opt.id
                    ? "border-[#ff5500] bg-[#ff5500] text-white shadow-xs"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {cropScope === "custom" && (
            <div className="pt-1 space-y-1">
              <input
                type="text"
                value={cropCustomPagesStr}
                onChange={(e) => setCropCustomPagesStr(e.target.value)}
                placeholder={`e.g. 1-3, 5 (max ${maxBatchPages})`}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-mono font-bold focus:outline-none focus:border-[#ff5500]"
              />
            </div>
          )}
        </div>
      )}

      {/* Quick Crop Presets */}
      <div className="space-y-2">
        <label className="text-xs font-extrabold uppercase tracking-wide text-muted-foreground block">
          Quick Area Presets:
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          {presets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => setCropArea(preset.area)}
              className="rounded-xl border border-border bg-card hover:border-[#ff5500]/60 hover:bg-[#ff5500]/5 py-2 px-2.5 text-[11px] font-bold text-foreground text-left transition-all cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Precision Margins (%) */}
      <div className="space-y-2 rounded-2xl border border-border bg-secondary/30 p-3.5">
        <span className="text-[11px] font-extrabold uppercase tracking-wide text-muted-foreground block">
          Crop Margins (% from page edges)
        </span>
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-[10px] font-bold text-muted-foreground block mb-1">Top (%)</label>
            <input
              type="number"
              min={0}
              max={90}
              step={1}
              value={Math.round(cropArea.yPercent)}
              onChange={(e) => updateEdge("top", parseFloat(e.target.value))}
              className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-mono font-bold focus:outline-none focus:border-[#ff5500]"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-muted-foreground block mb-1">Bottom (%)</label>
            <input
              type="number"
              min={0}
              max={90}
              step={1}
              value={Math.round(marginBottom)}
              onChange={(e) => updateEdge("bottom", parseFloat(e.target.value))}
              className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-mono font-bold focus:outline-none focus:border-[#ff5500]"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-muted-foreground block mb-1">Left (%)</label>
            <input
              type="number"
              min={0}
              max={90}
              step={1}
              value={Math.round(cropArea.xPercent)}
              onChange={(e) => updateEdge("left", parseFloat(e.target.value))}
              className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-mono font-bold focus:outline-none focus:border-[#ff5500]"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-muted-foreground block mb-1">Right (%)</label>
            <input
              type="number"
              min={0}
              max={90}
              step={1}
              value={Math.round(marginRight)}
              onChange={(e) => updateEdge("right", parseFloat(e.target.value))}
              className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-mono font-bold focus:outline-none focus:border-[#ff5500]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
