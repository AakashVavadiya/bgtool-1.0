import { ThemedSelect } from "@/components/ui/ThemedSelect";
import React, { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Upload,
  Loader2,
  Type,
  Image as ImageIcon,
  Grid,
  Crosshair,
  Trash2,
  Eye,
  FilePlus,
  FileText,
  X,
  Layers,
  Check,
  Plus,
} from "lucide-react";
import type { WatermarkFontFamily, WatermarkPosition } from "@/lib/pdf-engine";
import { renderPdfPage } from "@/lib/pdf-preview";
import { CustomColorPicker } from "@/components/pdf-workspace/CustomColorPicker";

export interface WatermarkPdfWorkspaceProps {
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
  wmMode: "text" | "image";
  setWmMode: React.Dispatch<React.SetStateAction<"text" | "image">>;
  wmText: string;
  setWmText: React.Dispatch<React.SetStateAction<string>>;
  wmImageDataUrl: string;
  setWmImageDataUrl: React.Dispatch<React.SetStateAction<string>>;
  wmImageScale: number;
  setWmImageScale: React.Dispatch<React.SetStateAction<number>>;
  wmAngle: number;
  setWmAngle: React.Dispatch<React.SetStateAction<number>>;
  wmOpacity: number;
  setWmOpacity: React.Dispatch<React.SetStateAction<number>>;
  wmSize: number;
  setWmSize: React.Dispatch<React.SetStateAction<number>>;
  wmColor: string;
  setWmColor: React.Dispatch<React.SetStateAction<string>>;
  wmFontFamily: WatermarkFontFamily;
  setWmFontFamily: React.Dispatch<React.SetStateAction<WatermarkFontFamily>>;
  wmPosition: WatermarkPosition;
  setWmPosition: React.Dispatch<React.SetStateAction<WatermarkPosition>>;
  wmTileSpacing: number;
  setWmTileSpacing: React.Dispatch<React.SetStateAction<number>>;
  wmMargin: number;
  setWmMargin: React.Dispatch<React.SetStateAction<number>>;
  wmPageRange: "all" | "odd" | "even" | "custom";
  setWmPageRange: React.Dispatch<React.SetStateAction<"all" | "odd" | "even" | "custom">>;
  wmCustomPagesStr: string;
  setWmCustomPagesStr: React.Dispatch<React.SetStateAction<string>>;
  wmPageNumber: number;
  setWmPageNumber: React.Dispatch<React.SetStateAction<number>>;
  wmPageImageUrl: string | null;
  wmPageDimensions: { width: number; height: number };
  wmIsLoadingPage: boolean;
  wmZoom: number;
  setWmZoom: React.Dispatch<React.SetStateAction<number>>;
}

function getCssFontStyle(family: WatermarkFontFamily): { fontFamily: string; fontWeight: number } {
  switch (family) {
    case "Helvetica":
      return { fontFamily: "Helvetica, Arial, sans-serif", fontWeight: 400 };
    case "Times-Bold":
      return { fontFamily: "'Times New Roman', Times, serif", fontWeight: 700 };
    case "Times-Roman":
      return { fontFamily: "'Times New Roman', Times, serif", fontWeight: 400 };
    case "Courier-Bold":
      return { fontFamily: "'Courier New', Courier, monospace", fontWeight: 700 };
    case "Courier":
      return { fontFamily: "'Courier New', Courier, monospace", fontWeight: 400 };
    case "Helvetica-Bold":
    default:
      return { fontFamily: "Helvetica, Arial, sans-serif", fontWeight: 700 };
  }
}

function isPageIncludedInRange(
  pageNum: number,
  pageRange: "all" | "odd" | "even" | "custom",
  customStr: string,
  totalPages: number
): boolean {
  if (pageRange === "all") return true;
  if (pageRange === "odd") return pageNum % 2 !== 0;
  if (pageRange === "even") return pageNum % 2 === 0;
  if (!customStr.trim()) return true;

  const parts = customStr.split(",").map((s) => s.trim()).filter(Boolean);
  for (const part of parts) {
    if (part.includes("-")) {
      const [a, b] = part.split("-").map((n) => parseInt(n.trim(), 10));
      const start = Math.max(1, isNaN(a!) ? 1 : a!);
      const end = Math.min(totalPages, isNaN(b!) ? totalPages : b!);
      if (pageNum >= start && pageNum <= end) return true;
    } else {
      const n = parseInt(part, 10);
      if (!isNaN(n) && n === pageNum) return true;
    }
  }
  return false;
}

export function WatermarkPdfPreviewPanel({
  files = [],
  setFiles,
  activeFileIndex = 0,
  setActiveFileIndex,
  removeFile,
  activeFile,
  fileInputRef,
  wmMode,
  wmText,
  wmImageDataUrl,
  wmImageScale,
  wmAngle,
  wmOpacity,
  wmSize,
  wmColor,
  wmFontFamily,
  wmPosition,
  wmTileSpacing,
  wmMargin,
  wmPageRange,
  wmCustomPagesStr,
  wmPageNumber,
  setWmPageNumber,
  wmPageImageUrl,
  wmPageDimensions,
  wmIsLoadingPage,
  wmZoom,
  setWmZoom,
}: WatermarkPdfWorkspaceProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const pageContainerRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({ width: 480, height: 520 });
  const [renderedWidthPx, setRenderedWidthPx] = useState<number>(360);
  const [pageThumbs, setPageThumbs] = useState<Record<number, string>>({});

  const totalPages = activeFile?.pageCount || 1;
  const pageWidthPts = Math.max(100, wmPageDimensions.width || 595);
  const pageHeightPts = Math.max(100, wmPageDimensions.height || 842);

  // Render quick vertical page thumbnails for the left Pages rail
  useEffect(() => {
    if (!activeFile?.buffer) {
      setPageThumbs({});
      return;
    }
    let cancelled = false;
    // Seed page 1 immediately if thumbnailUrl already exists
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

  // Measure center preview stage so 100% zoom always fits the full page cleanly on screen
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
  }, [wmPageImageUrl, files.length, totalPages]);

  const availW = Math.max(180, stageSize.width - 28);
  const availH = Math.max(260, stageSize.height - 28);
  const pageAspect = pageWidthPts / pageHeightPts;
  const fitWidthPx = Math.min(availW, availH * pageAspect);
  const targetPageWidthPx = Math.max(160, Math.round(fitWidthPx * (wmZoom / 100)));

  // Track exact rendered width of the PDF page image so font size & margins match 1:1 with exported PDF
  useEffect(() => {
    const el = pageContainerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 40) setRenderedWidthPx(w);
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, [wmPageImageUrl, targetPageWidthPx]);

  const ptToPx = renderedWidthPx / pageWidthPts;
  const renderedHeightPx = pageHeightPts * ptToPx;
  const liveFontSizePx = Math.max(6, wmSize * ptToPx);
  const liveMarginPx = Math.max(6, wmMargin * ptToPx);
  const fontStyle = getCssFontStyle(wmFontFamily);
  const safeText = (wmText || "CONFIDENTIAL").trim() || "CONFIDENTIAL";

  const isCurrentPageWatermarked = isPageIncludedInRange(
    wmPageNumber,
    wmPageRange,
    wmCustomPagesStr,
    totalPages
  );

  // Compute CSS position coordinates matching pdf-engine.ts
  const getPositionCoords = (): { left: string; top: string } => {
    const marginXPct = Math.min(35, (liveMarginPx / Math.max(1, renderedWidthPx)) * 100 + 8);
    const marginYPct = Math.min(35, (liveMarginPx / Math.max(1, renderedHeightPx)) * 100 + 5);

    switch (wmPosition) {
      case "top-left":
        return { left: `${marginXPct}%`, top: `${marginYPct}%` };
      case "top-center":
        return { left: "50%", top: `${marginYPct}%` };
      case "top-right":
        return { left: `${100 - marginXPct}%`, top: `${marginYPct}%` };
      case "middle-left":
        return { left: `${marginXPct}%`, top: "50%" };
      case "middle-right":
        return { left: `${100 - marginXPct}%`, top: "50%" };
      case "bottom-left":
        return { left: `${marginXPct}%`, top: `${100 - marginYPct}%` };
      case "bottom-center":
        return { left: "50%", top: `${100 - marginYPct}%` };
      case "bottom-right":
        return { left: `${100 - marginXPct}%`, top: `${100 - marginYPct}%` };
      case "center":
      default:
        return { left: "50%", top: "50%" };
    }
  };

  // Compute tiled grid points matching pdf-engine.ts
  const tiledPoints = (() => {
    if (wmPosition !== "tiled") return [];
    const pts: Array<{ leftPx: number; topPx: number }> = [];
    const estItemW =
      wmMode === "image"
        ? pageWidthPts * (wmImageScale / 100)
        : Math.max(60, safeText.length * wmSize * 0.55);
    const estItemH = wmMode === "image" ? estItemW * 0.5 : wmSize;
    const stepX = Math.max(wmTileSpacing, estItemW * 0.85 + 48) * ptToPx;
    const stepY = Math.max(wmTileSpacing * 0.85, estItemH * 1.4 + 48) * ptToPx;

    let rowIdx = 0;
    for (let y = stepY * 0.45; y < renderedHeightPx + stepY * 0.35; y += stepY) {
      const offsetX = rowIdx % 2 === 1 ? stepX * 0.5 : 0;
      for (let x = stepX * 0.4 - offsetX; x < renderedWidthPx + stepX * 0.35; x += stepX) {
        pts.push({ leftPx: x, topPx: y });
      }
      rowIdx++;
    }
    return pts;
  })();

  const renderWatermarkNode = (key?: string, posStyle?: React.CSSProperties) => (
    <div
      key={key}
      style={{
        position: "absolute",
        transform: `translate(-50%, -50%) rotate(${wmAngle}deg)`,
        opacity: wmOpacity / 100,
        pointerEvents: "none",
        userSelect: "none",
        whiteSpace: "nowrap",
        lineHeight: 1,
        ...posStyle,
      }}
    >
      {wmMode === "image" && wmImageDataUrl ? (
        <img
          src={wmImageDataUrl}
          alt="Watermark Preview"
          style={{
            width: `${(wmImageScale / 100) * renderedWidthPx}px`,
            maxWidth: "none",
            height: "auto",
          }}
          className="block select-none pointer-events-none"
          draggable={false}
        />
      ) : (
        <span
          style={{
            fontSize: `${liveFontSizePx}px`,
            color: wmColor,
            fontFamily: fontStyle.fontFamily,
            fontWeight: fontStyle.fontWeight,
          }}
        >
          {safeText}
        </span>
      )}
    </div>
  );

  return (
    <>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3.5">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5500] inline-block animate-pulse" />
            <h3 className="font-display font-extrabold uppercase text-xs sm:text-sm tracking-wider text-foreground">
              LIVE WATERMARK FULL-PAGE PREVIEW
            </h3>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#ff5500]/15 text-[#ff5500] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
              <Layers className="h-3 w-3" />
              <span>
                {files.length} {files.length === 1 ? "PDF Selected" : "PDFs Selected"}
              </span>
            </span>
          </div>
          <p className="text-[10px] text-muted-foreground pl-4.5 truncate max-w-md">
            {activeFile?.name ? `${activeFile.name} • ` : ""}Page {wmPageNumber} of {totalPages} • Updates live as you adjust settings
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Page Switcher */}
          {totalPages > 1 && (
            <div className="flex items-center rounded-xl bg-secondary/80 border border-border p-1">
              <button
                type="button"
                disabled={wmPageNumber <= 1}
                onClick={() => setWmPageNumber((p) => Math.max(1, p - 1))}
                className="rounded-lg p-1 text-muted-foreground hover:text-foreground hover:bg-background disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
                title="Previous Page"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 text-xs font-mono font-bold text-foreground select-none">
                {wmPageNumber} / {totalPages}
              </span>
              <button
                type="button"
                disabled={wmPageNumber >= totalPages}
                onClick={() => setWmPageNumber((p) => Math.min(totalPages, p + 1))}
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
              onClick={() => setWmZoom((z) => Math.max(60, z - 15))}
              className="rounded-lg p-1 text-muted-foreground hover:text-foreground hover:bg-background cursor-pointer transition-colors"
              title="Zoom Out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setWmZoom(100)}
              className="text-[11px] font-mono font-bold px-1.5 py-0.5 rounded-md hover:bg-background text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
              title="Reset to Fit Screen"
            >
              {wmZoom === 100 ? "Fit" : `${wmZoom}%`}
            </button>
            <button
              type="button"
              onClick={() => setWmZoom((z) => Math.min(200, z + 15))}
              className="rounded-lg p-1 text-muted-foreground hover:text-foreground hover:bg-background cursor-pointer transition-colors"
              title="Zoom In"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Add More PDFs for Batch */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#ff5500] hover:bg-[#e64d00] px-3 py-1.5 text-xs font-extrabold text-white shadow-xs cursor-pointer transition-all"
            title="Select one or more additional PDFs for batch watermarking"
          >
            <FilePlus className="h-3.5 w-3.5" />
            <span>Add PDFs</span>
          </button>

          {files.length > 1 && setFiles && (
            <button
              type="button"
              onClick={() => setFiles([])}
              className="text-[11px] font-extrabold text-red-500 hover:underline cursor-pointer"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* 3-Column Studio Stage: LEFT Vertical Pages Grid | CENTER Full-Page Live Preview | RIGHT Vertical Selected PDFs Grid */}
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
              const isCurrent = pageNum === wmPageNumber;
              const isIncluded = isPageIncludedInRange(pageNum, wmPageRange, wmCustomPagesStr, totalPages);
              const thumb = pageThumbs[pageNum];

              return (
                <button
                  key={`wm-left-page-${pageNum}`}
                  type="button"
                  onClick={() => setWmPageNumber(pageNum)}
                  className={`group relative w-[64px] sm:w-full rounded-xl border-2 p-1 flex flex-col gap-1 shrink-0 cursor-pointer transition-all ${
                    isCurrent
                      ? "border-[#ff5500] bg-[#ff5500]/10 shadow-xs ring-2 ring-[#ff5500]/20"
                      : "border-border/80 bg-card hover:border-foreground/35"
                  } ${!isIncluded ? "opacity-50" : ""}`}
                  title={isIncluded ? `View Page ${pageNum}` : `Page ${pageNum} (excluded by range)`}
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

        {/* CENTER STAGE: FULL-PAGE LIVE WATERMARK PREVIEW (FIT TO SCREEN) */}
        <div
          ref={stageRef}
          className="flex-1 min-w-0 min-h-0 overflow-auto custom-scrollbar p-3.5 flex items-center justify-center relative"
        >
          {wmIsLoadingPage ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <Loader2 className="h-8 w-8 text-[#ff5500] animate-spin" />
              <span className="text-xs font-bold text-muted-foreground">
                Rendering Full Page {wmPageNumber}...
              </span>
            </div>
          ) : wmPageImageUrl ? (
            <div
              ref={pageContainerRef}
              style={{
                width: `${targetPageWidthPx}px`,
              }}
              className="relative bg-white rounded-md shadow-xl border border-slate-300/80 dark:border-slate-700 overflow-hidden shrink-0 my-auto"
            >
              {/* Rendered PDF Page Image */}
              <img
                src={wmPageImageUrl}
                alt={`PDF Page ${wmPageNumber}`}
                className="w-full h-auto block pointer-events-none select-none"
                draggable={false}
              />

              {/* Live Watermark Layer */}
              {isCurrentPageWatermarked && (
                <div className="absolute inset-0 overflow-hidden pointer-events-none z-20">
                  {wmPosition === "tiled"
                    ? tiledPoints.map((pt, idx) =>
                        renderWatermarkNode(`wm-tile-${idx}`, {
                          left: `${pt.leftPx}px`,
                          top: `${pt.topPx}px`,
                        })
                      )
                    : renderWatermarkNode("wm-single", getPositionCoords())}
                </div>
              )}

              {/* Subtle Badge if page excluded by range */}
              {!isCurrentPageWatermarked && (
                <div className="absolute top-2 left-1/2 -translate-x-1/2 z-30 rounded-full bg-black/80 text-white px-2.5 py-0.5 text-[10px] font-bold shadow-md whitespace-nowrap">
                  Skipped by page range ({wmPageRange})
                </div>
              )}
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
                    setWmPageNumber(1);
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
              title="Add more PDFs to batch"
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

export function WatermarkPdfSettingsPanel({
  files = [],
  activeFile,
  wmMode,
  setWmMode,
  wmText,
  setWmText,
  wmImageDataUrl,
  setWmImageDataUrl,
  wmImageScale,
  setWmImageScale,
  wmAngle,
  setWmAngle,
  wmOpacity,
  setWmOpacity,
  wmSize,
  setWmSize,
  wmColor,
  setWmColor,
  wmFontFamily,
  setWmFontFamily,
  wmPosition,
  setWmPosition,
  wmTileSpacing,
  setWmTileSpacing,
  wmMargin,
  setWmMargin,
  wmPageRange,
  setWmPageRange,
  wmCustomPagesStr,
  setWmCustomPagesStr,
}: WatermarkPdfWorkspaceProps) {
  const imgInputRef = useRef<HTMLInputElement>(null);
  const totalPages = activeFile?.pageCount || 1;
  const maxBatchPages = Math.max(totalPages, ...files.map((f) => f.pageCount || 1));

  const handleUploadWmImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setWmImageDataUrl(reader.result);
        setWmMode("image");
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const COLOR_SWATCHES = [
    { hex: "#9ca3af", label: "Light Grey" },
    { hex: "#6b7280", label: "Grey" },
    { hex: "#374151", label: "Dark Grey" },
    { hex: "#0f172a", label: "Black" },
    { hex: "#ef4444", label: "Red" },
    { hex: "#ff5500", label: "Orange" },
    { hex: "#2563eb", label: "Blue" },
    { hex: "#059669", label: "Green" },
  ];

  const POSITION_GRID: Array<{ id: WatermarkPosition; label: string }> = [
    { id: "top-left", label: "TL" },
    { id: "top-center", label: "TC" },
    { id: "top-right", label: "TR" },
    { id: "middle-left", label: "ML" },
    { id: "center", label: "C" },
    { id: "middle-right", label: "MR" },
    { id: "bottom-left", label: "BL" },
    { id: "bottom-center", label: "BC" },
    { id: "bottom-right", label: "BR" },
  ];

  return (
    <div className="space-y-3 max-h-[440px] lg:max-h-[490px] xl:max-h-[540px] overflow-y-auto custom-scrollbar pr-1">
      <input
        ref={imgInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/*"
        onChange={handleUploadWmImage}
        className="hidden"
      />

      {/* Batch Notice Banner when multiple PDFs are queued */}
      {files.length > 1 && (
        <div className="rounded-xl border border-[#ff5500]/25 bg-[#ff5500]/5 px-3 py-2 flex items-center justify-between text-[11px]">
          <span className="font-bold text-foreground flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-[#ff5500]" />
            <span>Batch Watermark Active</span>
          </span>
          <span className="font-mono font-bold text-[#ff5500]">
            Applies to all {files.length} PDFs
          </span>
        </div>
      )}

      {/* 1. Watermark Type Tabs: Text vs Image */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-secondary/80 border border-border">
        <button
          type="button"
          onClick={() => setWmMode("text")}
          className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
            wmMode === "text"
              ? "bg-foreground text-background shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Type className="h-3.5 w-3.5" />
          <span>Text Watermark</span>
        </button>
        <button
          type="button"
          onClick={() => setWmMode("image")}
          className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
            wmMode === "image"
              ? "bg-foreground text-background shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <ImageIcon className="h-3.5 w-3.5" />
          <span>Image / Logo</span>
        </button>
      </div>

      {/* 2A. TEXT WATERMARK SETTINGS */}
      {wmMode === "text" ? (
        <div className="space-y-3.5">
          {/* Text Input + Quick Presets */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground block">Watermark Text:</label>
            <input
              type="text"
              value={wmText}
              onChange={(e) => setWmText(e.target.value)}
              placeholder="e.g. CONFIDENTIAL, DRAFT..."
              className="w-full rounded-2xl border border-border bg-background px-4 py-2.5 text-sm font-bold focus:outline-none focus:border-[#ff5500]"
            />
            <div className="flex flex-wrap gap-1 pt-0.5">
              {["CONFIDENTIAL", "DRAFT", "COPY", "APPROVED", "SAMPLE", "DO NOT DISTRIBUTE"].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setWmText(preset)}
                  className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold cursor-pointer transition-colors ${
                    wmText === preset
                      ? "border-[#ff5500] bg-[#ff5500]/10 text-[#ff5500]"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Font Family & Size */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-foreground block">Font Family:</label>
              <ThemedSelect
                value={wmFontFamily}
                onChange={(e) => setWmFontFamily(e.target.value as WatermarkFontFamily)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold focus:outline-none focus:border-[#ff5500]"
              >
                <option value="Helvetica-Bold">Helvetica Bold</option>
                <option value="Helvetica">Helvetica Regular</option>
                <option value="Times-Bold">Times Serif Bold</option>
                <option value="Times-Roman">Times Serif Regular</option>
                <option value="Courier-Bold">Courier Mono Bold</option>
                <option value="Courier">Courier Mono Regular</option>
              </ThemedSelect>
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-foreground">Font Size:</label>
                <span className="text-[11px] font-mono font-bold text-[#ff5500]">{wmSize} pt</span>
              </div>
              <input
                type="range"
                min={12}
                max={140}
                value={wmSize}
                onChange={(e) => setWmSize(Number(e.target.value))}
                className="w-full accent-[#ff5500] cursor-pointer mt-1.5"
              />
            </div>
          </div>

          {/* Color Swatches + Custom Color Picker */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground">Text Color:</span>
              <span className="text-[10px] font-mono uppercase text-muted-foreground">{wmColor}</span>
            </div>
            <CustomColorPicker value={wmColor} onChange={setWmColor} swatches={COLOR_SWATCHES} />
          </div>
        </div>
      ) : (
        /* 2B. IMAGE / LOGO WATERMARK SETTINGS */
        <div className="space-y-3.5">
          {wmImageDataUrl ? (
            <div className="p-3.5 rounded-2xl border border-border bg-white/95 text-center space-y-2">
              <img
                src={wmImageDataUrl}
                alt="Watermark Logo"
                className="max-h-24 mx-auto object-contain"
              />
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => imgInputRef.current?.click()}
                  className="text-xs font-bold text-[#ff5500] hover:underline cursor-pointer"
                >
                  Change Image
                </button>
                <button
                  type="button"
                  onClick={() => setWmImageDataUrl("")}
                  className="inline-flex items-center gap-1 text-xs font-bold text-red-500 hover:underline cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          ) : (
            <div
              onClick={() => imgInputRef.current?.click()}
              className="p-6 rounded-2xl border-2 border-dashed border-border hover:border-[#ff5500] bg-secondary/30 text-center cursor-pointer space-y-1.5 transition-colors"
            >
              <ImageIcon className="h-7 w-7 mx-auto text-[#ff5500]" />
              <p className="text-xs font-bold text-foreground">Click to upload Logo or Stamp Image</p>
              <p className="text-[10px] text-muted-foreground">Transparent PNG, JPG, or WEBP</p>
            </div>
          )}

          {/* Image Scale */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-foreground">Image Size (% of page width):</label>
              <span className="text-[11px] font-mono font-bold text-[#ff5500]">{wmImageScale}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={85}
              value={wmImageScale}
              onChange={(e) => setWmImageScale(Number(e.target.value))}
              className="w-full accent-[#ff5500] cursor-pointer"
            />
          </div>
        </div>
      )}

      {/* 3. APPEARANCE: Opacity & Rotation */}
      <div className="rounded-2xl border border-border bg-secondary/30 p-3.5 space-y-3">
        {/* Opacity */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-foreground">Opacity:</label>
            <span className="text-[11px] font-mono font-bold text-[#ff5500]">{wmOpacity}%</span>
          </div>
          <input
            type="range"
            min={5}
            max={100}
            value={wmOpacity}
            onChange={(e) => setWmOpacity(Number(e.target.value))}
            className="w-full accent-[#ff5500] cursor-pointer"
          />
        </div>

        {/* Rotation Angle */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-foreground">Rotation Angle:</label>
            <span className="text-[11px] font-mono font-bold text-[#ff5500]">{wmAngle}°</span>
          </div>
          <input
            type="range"
            min={-180}
            max={180}
            value={wmAngle}
            onChange={(e) => setWmAngle(Number(e.target.value))}
            className="w-full accent-[#ff5500] cursor-pointer"
          />
          <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
            {[-45, 0, 45, 90, -90].map((deg) => (
              <button
                key={deg}
                type="button"
                onClick={() => setWmAngle(deg)}
                className={`px-2 py-0.5 rounded-lg border text-[10px] font-mono font-bold cursor-pointer transition-colors ${
                  wmAngle === deg
                    ? "border-[#ff5500] bg-[#ff5500] text-white"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                {deg}°
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4. PLACEMENT: Single 9-Point Grid vs Tiled Mosaic */}
      <div className="rounded-2xl border border-border bg-secondary/30 p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wide text-muted-foreground">
            Placement &amp; Layout
          </span>
          <div className="flex items-center rounded-xl bg-background border border-border p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => setWmPosition(wmPosition === "tiled" ? "center" : wmPosition)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-all ${
                wmPosition !== "tiled"
                  ? "bg-[#ff5500] text-white"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Crosshair className="h-3 w-3" />
              <span>Single</span>
            </button>
            <button
              type="button"
              onClick={() => setWmPosition("tiled")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-all ${
                wmPosition === "tiled"
                  ? "bg-[#ff5500] text-white"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Grid className="h-3 w-3" />
              <span>Tiled Mosaic</span>
            </button>
          </div>
        </div>

        {wmPosition !== "tiled" ? (
          <div className="flex items-center gap-4">
            {/* 3x3 Visual Position Picker */}
            <div className="grid grid-cols-3 gap-1.5 w-28 shrink-0 p-1.5 rounded-xl bg-background border border-border">
              {POSITION_GRID.map((cell) => {
                const active = wmPosition === cell.id;
                return (
                  <button
                    key={cell.id}
                    type="button"
                    onClick={() => setWmPosition(cell.id)}
                    title={cell.id.replace("-", " ")}
                    className={`h-7 rounded-md border flex items-center justify-center transition-all cursor-pointer ${
                      active
                        ? "border-[#ff5500] bg-[#ff5500] text-white shadow-xs"
                        : "border-border/80 bg-secondary/60 hover:border-[#ff5500]/60 text-muted-foreground"
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${active ? "bg-white" : "bg-current opacity-50"}`} />
                  </button>
                );
              })}
            </div>

            {/* Edge Margin Slider */}
            <div className="flex-1 space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-foreground">Edge Margin:</label>
                <span className="text-[11px] font-mono font-bold text-[#ff5500]">{wmMargin} pt</span>
              </div>
              <input
                type="range"
                min={16}
                max={140}
                value={wmMargin}
                onChange={(e) => setWmMargin(Number(e.target.value))}
                className="w-full accent-[#ff5500] cursor-pointer"
              />
              <p className="text-[10px] text-muted-foreground capitalize">
                Position: <strong className="text-foreground">{wmPosition.replace("-", " ")}</strong>
              </p>
            </div>
          </div>
        ) : (
          /* Tiled Mosaic Spacing */
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-foreground">Tile Spacing (Density):</label>
              <span className="text-[11px] font-mono font-bold text-[#ff5500]">{wmTileSpacing} pt</span>
            </div>
            <input
              type="range"
              min={110}
              max={380}
              value={wmTileSpacing}
              onChange={(e) => setWmTileSpacing(Number(e.target.value))}
              className="w-full accent-[#ff5500] cursor-pointer"
            />
            <p className="text-[10px] text-muted-foreground">
              Repeats watermark diagonally across the entire page to prevent removal.
            </p>
          </div>
        )}
      </div>

      {/* 5. APPLY TO PAGES (Shown only when any queued PDF has multiple pages) */}
      {maxBatchPages > 1 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-extrabold uppercase tracking-wide text-muted-foreground block">
              Apply Watermark To Pages:
            </label>
            <span className="text-[10px] font-mono font-bold text-muted-foreground">
              {files.length > 1 ? `up to ${maxBatchPages} pages` : `${totalPages} pages`}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {[
              { id: "all", label: "All" },
              { id: "odd", label: "Odd" },
              { id: "even", label: "Even" },
              { id: "custom", label: "Custom" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setWmPageRange(opt.id as "all" | "odd" | "even" | "custom")}
                className={`rounded-xl border py-1.5 text-[11px] font-bold transition-all cursor-pointer ${
                  wmPageRange === opt.id
                    ? "border-[#ff5500] bg-[#ff5500] text-white shadow-xs"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {wmPageRange === "custom" && (
            <div className="pt-1 space-y-1">
              <input
                type="text"
                value={wmCustomPagesStr}
                onChange={(e) => setWmCustomPagesStr(e.target.value)}
                placeholder={`e.g. 1-3, 5 (max ${totalPages})`}
                className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-mono font-bold focus:outline-none focus:border-[#ff5500]"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
