// Interactive Change PDF Page Size Studio: Live scaled sheet preview, 3-column Pages/PDFs rails,
// paper presets, custom dimensions (mm/cm/in/pt), orientation, fit mode, margins, alignment, and bulk multi-PDF support.
import { ThemedSelect } from "@/components/ui/ThemedSelect";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Loader2,
  FilePlus,
  FileText,
  Layers,
  X,
  Check,
  Plus,
  ArrowRight,
  ArrowLeftRight,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import {
  PDF_PAGE_SIZE_PRESETS,
  pointsToUnitValue,
  resolveTargetPageSizePoints,
  unitValueToPoints,
  type PdfPageAlignment,
  type PdfPageFitMode,
  type PdfPageOrientation,
  type PdfPageSizeOptions,
  type PdfPageSizePresetId,
  type PdfPageSizeUnit,
} from "@/lib/pdf-engine";
import { renderPdfPage } from "@/lib/pdf-preview";

export interface PageSizePdfWorkspaceProps {
  files?: Array<{
    id: string;
    name: string;
    size: number;
    buffer?: ArrayBuffer | undefined;
    pageCount?: number | undefined;
    thumbnailUrl?: string | undefined;
    isLoadingThumb?: boolean | undefined;
  }> | undefined;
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
  pageSizeOptions: PdfPageSizeOptions;
  setPageSizeOptions: React.Dispatch<React.SetStateAction<PdfPageSizeOptions>>;
  pageSizeCurrentPage: number;
  setPageSizeCurrentPage: React.Dispatch<React.SetStateAction<number>>;
  pageSizeCustomPagesStr: string;
  setPageSizeCustomPagesStr: React.Dispatch<React.SetStateAction<string>>;
}

function fmtDim(pt: number, unit: PdfPageSizeUnit): string {
  const v = pointsToUnitValue(pt, unit);
  return unit === "pt" ? `${Math.round(v)}` : `${Number(v.toFixed(1))}`;
}

function detectMatchingPresetName(wPt: number, hPt: number): string | null {
  const shortS = Math.min(wPt, hPt);
  const longS = Math.max(wPt, hPt);
  for (const p of PDF_PAGE_SIZE_PRESETS) {
    if (Math.abs(p.widthPt - shortS) <= 4 && Math.abs(p.heightPt - longS) <= 4) {
      return p.label;
    }
  }
  return null;
}

export function PageSizePdfPreviewPanel({
  files = [],
  activeFileIndex = 0,
  setActiveFileIndex,
  removeFile,
  activeFile,
  fileInputRef,
  pageSizeOptions,
  pageSizeCurrentPage,
  setPageSizeCurrentPage,
}: PageSizePdfWorkspaceProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({ width: 520, height: 520 });
  const [pageImageUrl, setPageImageUrl] = useState<string | null>(null);
  const [sourceDimsPt, setSourceDimsPt] = useState<{ width: number; height: number }>({ width: 595.28, height: 841.89 });
  const [isLoadingPage, setIsLoadingPage] = useState<boolean>(false);
  const [pageThumbs, setPageThumbs] = useState<Record<number, string>>({});
  const [zoom, setZoom] = useState<number>(1);

  const totalPages = activeFile?.pageCount || 1;
  const unit = pageSizeOptions.unit || "mm";

  // Measure center canvas container dynamically for responsive fit-to-stage display
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 80 && rect.height > 80) {
        setStageSize({ width: rect.width, height: rect.height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Render active page image & extract exact 1x PDF point dimensions
  useEffect(() => {
    if (!activeFile?.buffer) {
      setPageImageUrl(null);
      return;
    }
    let cancelled = false;
    setIsLoadingPage(true);

    const safePage = Math.max(1, Math.min(totalPages, pageSizeCurrentPage));
    const renderScale = 1.6;
    renderPdfPage(activeFile.buffer, safePage, renderScale)
      .then((res) => {
        if (cancelled) return;
        setPageImageUrl(res.dataUrl);
        setSourceDimsPt({
          width: Math.max(36, res.width / renderScale),
          height: Math.max(36, res.height / renderScale),
        });
      })
      .catch((err) => {
        if (!cancelled) console.warn("Could not render page size preview:", err);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingPage(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeFile?.buffer, activeFile?.id, pageSizeCurrentPage, totalPages]);

  // Render vertical page thumbnails for the left Pages rail
  useEffect(() => {
    if (!activeFile?.buffer) {
      setPageThumbs({});
      return;
    }
    let cancelled = false;
    setPageThumbs(activeFile.thumbnailUrl ? { 1: activeFile.thumbnailUrl } : {});

    const loadThumbs = async () => {
      const limit = Math.min(totalPages, 40);
      for (let p = 1; p <= limit; p++) {
        if (cancelled) break;
        if (p === 1 && activeFile.thumbnailUrl) continue;
        try {
          const res = await renderPdfPage(activeFile.buffer!, p, 0.35);
          if (cancelled) break;
          setPageThumbs((prev) => ({ ...prev, [p]: res.dataUrl }));
        } catch {
          // ignore individual thumb errors
        }
      }
    };
    loadThumbs();

    return () => {
      cancelled = true;
    };
  }, [activeFile?.id, activeFile?.buffer, activeFile?.thumbnailUrl, totalPages]);

  // Compute exact target paper dimensions & live preview layout geometry (mirrors pdf-engine.ts 1:1)
  const previewGeometry = useMemo(() => {
    const srcW = Math.max(36, sourceDimsPt.width);
    const srcH = Math.max(36, sourceDimsPt.height);
    const [targetW, targetH] = resolveTargetPageSizePoints(pageSizeOptions, srcW, srcH);

    const marginUnit = pageSizeOptions.marginUnit || unit;
    const mTop = Math.min(targetH * 0.42, Math.max(0, unitValueToPoints(pageSizeOptions.marginTop ?? 0, marginUnit)));
    const mRight = Math.min(targetW * 0.42, Math.max(0, unitValueToPoints(pageSizeOptions.marginRight ?? 0, marginUnit)));
    const mBottom = Math.min(targetH * 0.42, Math.max(0, unitValueToPoints(pageSizeOptions.marginBottom ?? 0, marginUnit)));
    const mLeft = Math.min(targetW * 0.42, Math.max(0, unitValueToPoints(pageSizeOptions.marginLeft ?? 0, marginUnit)));

    const innerW = Math.max(12, targetW - mLeft - mRight);
    const innerH = Math.max(12, targetH - mTop - mBottom);

    const fitMode = pageSizeOptions.fitMode || "fit";
    let drawW = srcW;
    let drawH = srcH;
    let scalePct = 100;

    if (fitMode === "fit") {
      const s = Math.min(innerW / srcW, innerH / srcH);
      drawW = srcW * s;
      drawH = srcH * s;
      scalePct = Math.round(s * 100);
    } else if (fitMode === "fill") {
      const s = Math.max(innerW / srcW, innerH / srcH);
      drawW = srcW * s;
      drawH = srcH * s;
      scalePct = Math.round(s * 100);
    } else if (fitMode === "stretch") {
      drawW = innerW;
      drawH = innerH;
      scalePct = Math.round(((innerW / srcW + innerH / srcH) / 2) * 100);
    } else {
      drawW = srcW;
      drawH = srcH;
      scalePct = 100;
    }

    const align = pageSizeOptions.alignment || "center";
    // Visual CSS top-left offsets (in target PDF points)
    let leftPt = mLeft + (innerW - drawW) / 2;
    let topPt = mTop + (innerH - drawH) / 2;

    if (align.endsWith("-left")) leftPt = mLeft;
    else if (align.endsWith("-right")) leftPt = mLeft + innerW - drawW;

    if (align.startsWith("top-")) topPt = mTop;
    else if (align.startsWith("bottom-")) topPt = mTop + innerH - drawH;

    // Fit target paper nicely inside stage container
    const maxStageW = Math.max(200, stageSize.width - 72);
    const maxStageH = Math.max(220, stageSize.height - 64);
    const fitScale = Math.min(maxStageW / targetW, maxStageH / targetH) * zoom;
    const sheetPxW = Math.max(110, Math.round(targetW * fitScale));
    const sheetPxH = Math.max(110, Math.round(targetH * fitScale));

    return {
      srcW,
      srcH,
      targetW,
      targetH,
      sheetPxW,
      sheetPxH,
      scalePct,
      hasMargins: mTop > 0.5 || mRight > 0.5 || mBottom > 0.5 || mLeft > 0.5,
      marginPct: {
        top: (mTop / targetH) * 100,
        right: (mRight / targetW) * 100,
        bottom: (mBottom / targetH) * 100,
        left: (mLeft / targetW) * 100,
      },
      contentPct: {
        left: (leftPt / targetW) * 100,
        top: (topPt / targetH) * 100,
        width: (drawW / targetW) * 100,
        height: (drawH / targetH) * 100,
      },
      srcPresetName: detectMatchingPresetName(srcW, srcH),
      targetPresetName:
        pageSizeOptions.preset && pageSizeOptions.preset !== "custom"
          ? PDF_PAGE_SIZE_PRESETS.find((p) => p.id === pageSizeOptions.preset)?.label || null
          : detectMatchingPresetName(targetW, targetH),
    };
  }, [sourceDimsPt, pageSizeOptions, unit, stageSize, zoom]);

  const showPagesRail = totalPages > 1;
  const showPdfsRail = files.length > 0;

  return (
    <div className="rounded-3xl border border-border/80 bg-card shadow-xl overflow-hidden flex flex-col">
      {/* Studio Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-border/80 bg-secondary/35 px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="h-2 w-2 rounded-full bg-[#ff5500]" />
            <span className="text-[11px] font-black uppercase tracking-wider text-foreground">
              Live Page Size Preview
            </span>
            <span className="rounded-full bg-[#ff5500]/12 border border-[#ff5500]/30 px-2 py-0.5 text-[10px] font-black text-[#ff5500]">
              {files.length} {files.length === 1 ? "PDF" : "PDFs"} SELECTED
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground truncate mt-0.5">
            {activeFile?.name} • Page {pageSizeCurrentPage} of {totalPages}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Page Pager */}
          {totalPages > 1 && (
            <div className="inline-flex items-center rounded-xl border border-border bg-card p-0.5">
              <button
                type="button"
                disabled={pageSizeCurrentPage <= 1}
                onClick={() => setPageSizeCurrentPage((p) => Math.max(1, p - 1))}
                className="rounded-lg p-1 text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                title="Previous page"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="px-2 text-[11px] font-mono font-bold text-foreground">
                {pageSizeCurrentPage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={pageSizeCurrentPage >= totalPages}
                onClick={() => setPageSizeCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg p-1 text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                title="Next page"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Zoom Controls */}
          <div className="inline-flex items-center rounded-xl border border-border bg-card p-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
              className="rounded-lg p-1 text-muted-foreground hover:text-foreground cursor-pointer"
              title="Zoom out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="px-2 text-[10px] font-mono font-bold text-foreground hover:text-[#ff5500] cursor-pointer"
              title="Reset zoom to fit"
            >
              {zoom === 1 ? "FIT" : `${Math.round(zoom * 100)}%`}
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
              className="rounded-lg p-1 text-muted-foreground hover:text-foreground cursor-pointer"
              title="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff5500] hover:bg-[#e04b00] px-3 py-1.5 text-[11px] font-extrabold text-white shadow-sm transition-colors cursor-pointer"
          >
            <FilePlus className="h-3.5 w-3.5" />
            <span>Add PDFs</span>
          </button>
        </div>
      </div>

      {/* Live Before -> After Dimensions Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-background/60 px-4 py-2 text-[11px]">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 font-mono font-semibold text-muted-foreground">
            <span className="text-[10px] font-sans font-bold uppercase tracking-wider text-muted-foreground">Original:</span>
            <span className="text-foreground font-bold">
              {fmtDim(previewGeometry.srcW, unit)} × {fmtDim(previewGeometry.srcH, unit)} {unit}
            </span>
            {previewGeometry.srcPresetName && (
              <span className="text-[10px] text-muted-foreground">({previewGeometry.srcPresetName})</span>
            )}
          </span>

          <ArrowRight className="h-3.5 w-3.5 text-[#ff5500] shrink-0" />

          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#ff5500]/35 bg-[#ff5500]/8 px-2.5 py-1 font-mono font-bold text-foreground">
            <span className="text-[10px] font-sans font-black uppercase tracking-wider text-[#ff5500]">Target:</span>
            <span>
              {fmtDim(previewGeometry.targetW, unit)} × {fmtDim(previewGeometry.targetH, unit)} {unit}
            </span>
            {previewGeometry.targetPresetName && (
              <span className="text-[10px] text-[#ff5500]">({previewGeometry.targetPresetName})</span>
            )}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-md bg-secondary px-2 py-0.5 font-mono text-[10px] font-bold text-foreground">
            Content Scale: {previewGeometry.scalePct}%
          </span>
          <span className="rounded-md bg-secondary px-2 py-0.5 text-[10px] font-bold uppercase text-muted-foreground">
            {previewGeometry.targetW > previewGeometry.targetH ? "Landscape" : "Portrait"}
          </span>
        </div>
      </div>

      {/* 3-Column Studio Body: Left Pages Rail | Center Target Sheet Canvas | Right Selected PDFs Rail */}
      <div className="flex flex-col sm:flex-row min-h-[520px] max-h-[640px] bg-secondary/20">
        {/* Left Vertical Pages Rail */}
        {showPagesRail && (
          <div className="sm:w-[110px] shrink-0 border-b sm:border-b-0 sm:border-r border-border/70 bg-card/85 flex flex-col">
            <div className="px-2.5 py-2 border-b border-border/60 flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                <Layers className="h-3 w-3 text-[#ff5500]" />
                Pages
              </span>
              <span className="text-[10px] font-mono font-bold text-foreground">{totalPages}</span>
            </div>
            <div className="flex sm:flex-col gap-2 p-2 overflow-x-auto sm:overflow-y-auto custom-scrollbar flex-1">
              {Array.from({ length: Math.min(totalPages, 40) }, (_, i) => i + 1).map((pNum) => {
                const isActive = pNum === pageSizeCurrentPage;
                return (
                  <button
                    key={pNum}
                    type="button"
                    onClick={() => setPageSizeCurrentPage(pNum)}
                    className={`group shrink-0 w-[76px] sm:w-full rounded-xl border-2 p-1 text-left transition-all cursor-pointer ${
                      isActive
                        ? "border-[#ff5500] bg-[#ff5500]/5 shadow-sm"
                        : "border-border/70 bg-background hover:border-foreground/30"
                    }`}
                  >
                    <div className="aspect-[3/4] w-full rounded-lg bg-white overflow-hidden border border-border/50 flex items-center justify-center">
                      {pageThumbs[pNum] ? (
                        <img src={pageThumbs[pNum]} alt={`Page ${pNum}`} className="w-full h-full object-contain" />
                      ) : (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                      )}
                    </div>
                    <div className="mt-1 flex items-center justify-between px-0.5">
                      <span className={`text-[10px] font-mono font-bold ${isActive ? "text-[#ff5500]" : "text-muted-foreground"}`}>
                        P.{pNum}
                      </span>
                      {isActive && <span className="h-1.5 w-1.5 rounded-full bg-[#ff5500]" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Center Live Target Paper Canvas */}
        <div
          ref={stageRef}
          className="relative flex-1 overflow-auto flex items-center justify-center p-6 sm:p-8 min-h-[420px]"
          style={{
            backgroundImage:
              "radial-gradient(circle, rgba(148,163,184,0.22) 1px, transparent 1px)",
            backgroundSize: "18px 18px",
          }}
        >
          {isLoadingPage ? (
            <div className="flex flex-col items-center gap-2.5 text-muted-foreground">
              <Loader2 className="h-7 w-7 animate-spin text-[#ff5500]" />
              <span className="text-xs font-bold">Rendering Page {pageSizeCurrentPage}...</span>
            </div>
          ) : (
            <div className="relative inline-flex flex-col items-center">
              {/* Top Width Ruler Label */}
              <div className="mb-2 flex items-center gap-2 text-[10px] font-mono font-bold text-muted-foreground">
                <span className="h-px w-6 bg-border" />
                <span className="rounded-md bg-card border border-border px-2 py-0.5 text-foreground shadow-2xs">
                  {fmtDim(previewGeometry.targetW, unit)} {unit}
                </span>
                <span className="h-px w-6 bg-border" />
              </div>

              <div className="flex items-center">
                {/* Target Paper Sheet */}
                <div
                  className="relative bg-white rounded-xs shadow-2xl ring-1 ring-black/15 dark:ring-white/20 overflow-hidden transition-all duration-200"
                  style={{
                    width: `${previewGeometry.sheetPxW}px`,
                    height: `${previewGeometry.sheetPxH}px`,
                  }}
                >
                  {/* Scaled & Positioned Source PDF Page */}
                  {pageImageUrl ? (
                    <img
                      src={pageImageUrl}
                      alt={`Resized preview of page ${pageSizeCurrentPage}`}
                      draggable={false}
                      className="absolute select-none pointer-events-none transition-all duration-200"
                      style={{
                        left: `${previewGeometry.contentPct.left}%`,
                        top: `${previewGeometry.contentPct.top}%`,
                        width: `${previewGeometry.contentPct.width}%`,
                        height: `${previewGeometry.contentPct.height}%`,
                        objectFit: pageSizeOptions.fitMode === "stretch" ? "fill" : "contain",
                      }}
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">
                      <FileText className="h-8 w-8 opacity-30" />
                    </div>
                  )}

                  {/* Visual Dashed Margin Guides Overlay */}
                  {previewGeometry.hasMargins && (
                    <div
                      className="absolute pointer-events-none border border-dashed border-[#ff5500]/75 bg-[#ff5500]/[0.03] transition-all duration-200"
                      style={{
                        top: `${previewGeometry.marginPct.top}%`,
                        right: `${previewGeometry.marginPct.right}%`,
                        bottom: `${previewGeometry.marginPct.bottom}%`,
                        left: `${previewGeometry.marginPct.left}%`,
                      }}
                    />
                  )}
                </div>

                {/* Right Height Ruler Label */}
                <div className="ml-2.5 hidden sm:flex flex-col items-center gap-1.5 text-[10px] font-mono font-bold text-muted-foreground">
                  <span className="w-px h-5 bg-border" />
                  <span className="rounded-md bg-card border border-border px-1.5 py-0.5 text-foreground shadow-2xs whitespace-nowrap">
                    {fmtDim(previewGeometry.targetH, unit)} {unit}
                  </span>
                  <span className="w-px h-5 bg-border" />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Vertical Selected PDFs Rail */}
        {showPdfsRail && (
          <div className="sm:w-[132px] shrink-0 border-t sm:border-t-0 sm:border-l border-border/70 bg-card/85 flex flex-col">
            <div className="px-2.5 py-2 border-b border-border/60 flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                PDFs
              </span>
              <span className="text-[10px] font-mono font-bold text-[#ff5500]">{files.length}</span>
            </div>
            <div className="flex sm:flex-col gap-2 p-2 overflow-x-auto sm:overflow-y-auto custom-scrollbar flex-1">
              {files.map((item, idx) => {
                const isSel = idx === activeFileIndex;
                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      setActiveFileIndex?.(idx);
                      setPageSizeCurrentPage(1);
                    }}
                    className={`relative group shrink-0 w-[96px] sm:w-full rounded-xl border-2 p-1.5 cursor-pointer transition-all ${
                      isSel
                        ? "border-[#ff5500] bg-[#ff5500]/5 shadow-sm"
                        : "border-border/70 bg-background hover:border-foreground/30"
                    }`}
                  >
                    {removeFile && files.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeFile(idx);
                        }}
                        className="absolute -top-1.5 -right-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-foreground text-background hover:bg-red-500 hover:text-white opacity-0 group-hover:opacity-100 transition-all cursor-pointer shadow-sm"
                        title="Remove PDF"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                    <div className="aspect-[3/4] w-full rounded-lg bg-white overflow-hidden border border-border/50 flex items-center justify-center relative">
                      {item.thumbnailUrl ? (
                        <img src={item.thumbnailUrl} alt={item.name} className="w-full h-full object-contain" />
                      ) : (
                        <FileText className="h-5 w-5 text-muted-foreground/40" />
                      )}
                      {isSel && (
                        <span className="absolute bottom-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#ff5500] text-white shadow-xs">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[10px] font-bold text-foreground truncate" title={item.name}>
                      {item.name}
                    </p>
                    <p className="text-[9px] font-mono text-muted-foreground">
                      {item.pageCount || 1}p
                    </p>
                  </div>
                );
              })}

              {/* Add PDF Card */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="shrink-0 w-[96px] sm:w-full min-h-[92px] rounded-xl border-2 border-dashed border-border hover:border-[#ff5500] hover:bg-[#ff5500]/5 flex flex-col items-center justify-center gap-1 p-2 text-muted-foreground hover:text-[#ff5500] transition-all cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span className="text-[10px] font-extrabold">Add PDF</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const ALIGNMENT_CELLS: { id: PdfPageAlignment; label: string }[] = [
  { id: "top-left", label: "Top Left" },
  { id: "top-center", label: "Top Center" },
  { id: "top-right", label: "Top Right" },
  { id: "middle-left", label: "Middle Left" },
  { id: "center", label: "Center" },
  { id: "middle-right", label: "Middle Right" },
  { id: "bottom-left", label: "Bottom Left" },
  { id: "bottom-center", label: "Bottom Center" },
  { id: "bottom-right", label: "Bottom Right" },
];

export function PageSizePdfSettingsPanel({
  files = [],
  activeFile,
  pageSizeOptions,
  setPageSizeOptions,
  pageSizeCurrentPage,
  pageSizeCustomPagesStr,
  setPageSizeCustomPagesStr,
}: PageSizePdfWorkspaceProps) {
  const [customMarginsExpanded, setCustomMarginsExpanded] = useState(false);

  const preset = pageSizeOptions.preset || "a4";
  const unit: PdfPageSizeUnit = pageSizeOptions.unit || "mm";
  const orientation: PdfPageOrientation = pageSizeOptions.orientation || "auto";
  const fitMode: PdfPageFitMode = pageSizeOptions.fitMode || "fit";
  const alignment: PdfPageAlignment = pageSizeOptions.alignment || "center";
  const scope = pageSizeOptions.scope || "all";
  const totalPages = activeFile?.pageCount || 1;

  const update = (patch: Partial<PdfPageSizeOptions>) =>
    setPageSizeOptions((prev) => ({ ...prev, ...patch }));

  const roundForUnit = (val: number, u: PdfPageSizeUnit) =>
    Number(val.toFixed(u === "pt" ? 0 : 1));

  // Keep displayed Width & Height synced with preset + orientation
  const getDimsForPresetAndOrient = (
    presetId: PdfPageSizePresetId,
    ori: PdfPageOrientation,
    u: PdfPageSizeUnit,
    fallbackW?: number,
    fallbackH?: number
  ): { w: number; h: number } => {
    let rawW = fallbackW ?? 210;
    let rawH = fallbackH ?? 297;
    if (presetId !== "custom") {
      const meta = PDF_PAGE_SIZE_PRESETS.find((p) => p.id === presetId) || PDF_PAGE_SIZE_PRESETS[0]!;
      rawW = pointsToUnitValue(meta.widthPt, u);
      rawH = pointsToUnitValue(meta.heightPt, u);
    }
    const shortS = Math.min(rawW, rawH);
    const longS = Math.max(rawW, rawH);
    if (ori === "landscape") return { w: roundForUnit(longS, u), h: roundForUnit(shortS, u) };
    if (ori === "portrait") return { w: roundForUnit(shortS, u), h: roundForUnit(longS, u) };
    return { w: roundForUnit(rawW, u), h: roundForUnit(rawH, u) };
  };

  const selectPreset = (id: PdfPageSizePresetId) => {
    if (id === "custom") {
      const [wPt, hPt] = resolveTargetPageSizePoints(pageSizeOptions);
      update({
        preset: "custom",
        customWidth: roundForUnit(pointsToUnitValue(wPt, unit), unit),
        customHeight: roundForUnit(pointsToUnitValue(hPt, unit), unit),
      });
      return;
    }
    const { w, h } = getDimsForPresetAndOrient(id, orientation, unit);
    update({
      preset: id,
      customWidth: w,
      customHeight: h,
    });
  };

  const handleOrientationChange = (nextOri: PdfPageOrientation) => {
    const { w, h } = getDimsForPresetAndOrient(
      preset,
      nextOri,
      unit,
      pageSizeOptions.customWidth,
      pageSizeOptions.customHeight
    );
    update({
      orientation: nextOri,
      customWidth: w,
      customHeight: h,
    });
  };

  const handleSwapDimensions = () => {
    const curW = pageSizeOptions.customWidth ?? 210;
    const curH = pageSizeOptions.customHeight ?? 297;
    const nextW = curH;
    const nextH = curW;
    const nextOri: PdfPageOrientation =
      nextW > nextH ? "landscape" : nextW < nextH ? "portrait" : orientation;
    update({
      orientation: nextOri,
      customWidth: nextW,
      customHeight: nextH,
    });
  };

  const handleUnitChange = (nextUnit: PdfPageSizeUnit) => {
    if (nextUnit === unit) return;
    const curWpt = unitValueToPoints(pageSizeOptions.customWidth ?? 210, unit);
    const curHpt = unitValueToPoints(pageSizeOptions.customHeight ?? 297, unit);
    const mUnit = pageSizeOptions.marginUnit || unit;
    const convM = (v?: number) =>
      roundForUnit(pointsToUnitValue(unitValueToPoints(v ?? 0, mUnit), nextUnit), nextUnit);
    update({
      unit: nextUnit,
      marginUnit: nextUnit,
      customWidth: roundForUnit(pointsToUnitValue(curWpt, nextUnit), nextUnit),
      customHeight: roundForUnit(pointsToUnitValue(curHpt, nextUnit), nextUnit),
      marginTop: convM(pageSizeOptions.marginTop),
      marginRight: convM(pageSizeOptions.marginRight),
      marginBottom: convM(pageSizeOptions.marginBottom),
      marginLeft: convM(pageSizeOptions.marginLeft),
    });
  };

  const setUniformMarginMm = (mm: number) => {
    const val = roundForUnit(pointsToUnitValue(unitValueToPoints(mm, "mm"), unit), unit);
    update({
      marginUnit: unit,
      marginTop: val,
      marginRight: val,
      marginBottom: val,
      marginLeft: val,
    });
  };

  const mTop = pageSizeOptions.marginTop ?? 0;
  const mRight = pageSizeOptions.marginRight ?? 0;
  const mBottom = pageSizeOptions.marginBottom ?? 0;
  const mLeft = pageSizeOptions.marginLeft ?? 0;
  const isUniformMargin = mTop === mRight && mTop === mBottom && mTop === mLeft;
  const currentMarginMm = pointsToUnitValue(unitValueToPoints(mTop, pageSizeOptions.marginUnit || unit), "mm");
  const activeAlignLabel = ALIGNMENT_CELLS.find((c) => c.id === alignment)?.label || "Center";

  const QUICK_PRESETS: { id: PdfPageSizePresetId; label: string }[] = [
    { id: "a4", label: "A4" },
    { id: "letter", label: "Letter" },
    { id: "legal", label: "Legal" },
    { id: "a3", label: "A3" },
    { id: "a5", label: "A5" },
    { id: "custom", label: "Custom" },
  ];

  return (
    <div className="space-y-3.5">
      {/* 1. Target Paper Size + Dimensions Card */}
      <div className="rounded-[14px] border border-border/80 bg-secondary/25 p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-black uppercase tracking-wider text-foreground">
            Paper Size
          </label>
          <button
            type="button"
            onClick={() =>
              setPageSizeOptions({
                preset: "a4",
                customWidth: 210,
                customHeight: 297,
                unit: "mm",
                orientation: "auto",
                fitMode: "fit",
                alignment: "center",
                marginTop: 0,
                marginRight: 0,
                marginBottom: 0,
                marginLeft: 0,
                marginUnit: "mm",
                scope: "all",
              })
            }
            className="inline-flex items-center gap-1 text-[10px] font-bold text-muted-foreground hover:text-[#ff5500] cursor-pointer transition-colors"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
        </div>

        {/* All Standard Paper Sizes Dropdown */}
        <ThemedSelect
          value={preset}
          onChange={(e) => selectPreset(e.target.value as PdfPageSizePresetId)}
          className="w-full rounded-[10px] border border-border bg-card px-3 py-2 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-[#ff5500]/25 focus:border-[#ff5500] cursor-pointer"
        >
          {PDF_PAGE_SIZE_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label} — {p.subLabel}
            </option>
          ))}
          <option value="custom">Custom Dimensions (Any W × H)</option>
        </ThemedSelect>

        {/* Quick-Pick Favorite Sizes Row */}
        <div className="grid grid-cols-6 gap-1">
          {QUICK_PRESETS.map((qp) => {
            const active = preset === qp.id;
            return (
              <button
                key={qp.id}
                type="button"
                onClick={() => selectPreset(qp.id)}
                className={`rounded-[8px] border py-1.5 text-[10.5px] font-extrabold text-center transition-all cursor-pointer ${
                  active
                    ? "border-[#ff5500] bg-[#ff5500] text-white shadow-xs"
                    : "border-border bg-card text-foreground hover:border-foreground/30"
                }`}
              >
                {qp.label}
              </button>
            );
          })}
        </div>

        {/* Dimensions & Unit Row (always synced with Orientation) */}
        <div className="pt-2 border-t border-border/60 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold text-muted-foreground">Dimensions</span>
            <div className="inline-flex rounded-[8px] border border-border bg-card p-0.5">
              {(["mm", "cm", "in", "pt"] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => handleUnitChange(u)}
                  className={`rounded-[6px] px-2 py-0.5 text-[10px] font-mono font-bold uppercase cursor-pointer transition-all ${
                    unit === u ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-end gap-1.5">
            <div className="flex-1 space-y-1">
              <label className="text-[10px] font-bold text-muted-foreground block">Width</label>
              <div className="relative">
                <input
                  type="number"
                  min={1}
                  step={unit === "in" ? 0.1 : 1}
                  value={pageSizeOptions.customWidth ?? 210}
                  onChange={(e) => {
                    const nextW = Math.max(1, parseFloat(e.target.value) || 1);
                    const curH = pageSizeOptions.customHeight ?? 297;
                    update({
                      preset: "custom",
                      customWidth: nextW,
                      orientation: nextW > curH ? "landscape" : nextW < curH ? "portrait" : orientation,
                    });
                  }}
                  className="w-full rounded-[10px] border border-border bg-card pl-2.5 pr-8 py-1.5 text-xs font-mono font-bold text-foreground focus:outline-none focus:border-[#ff5500] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono font-semibold text-muted-foreground">
                  {unit}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSwapDimensions}
              className="mb-0.5 flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-[10px] border border-border bg-card text-muted-foreground hover:text-[#ff5500] hover:border-[#ff5500] cursor-pointer transition-colors"
              title="Swap Width & Height"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
            </button>

            <div className="flex-1 space-y-1">
              <label className="text-[10px] font-bold text-muted-foreground block">Height</label>
              <div className="relative">
                <input
                  type="number"
                  min={1}
                  step={unit === "in" ? 0.1 : 1}
                  value={pageSizeOptions.customHeight ?? 297}
                  onChange={(e) => {
                    const nextH = Math.max(1, parseFloat(e.target.value) || 1);
                    const curW = pageSizeOptions.customWidth ?? 210;
                    update({
                      preset: "custom",
                      customHeight: nextH,
                      orientation: curW > nextH ? "landscape" : curW < nextH ? "portrait" : orientation,
                    });
                  }}
                  className="w-full rounded-[10px] border border-border bg-card pl-2.5 pr-8 py-1.5 text-xs font-mono font-bold text-foreground focus:outline-none focus:border-[#ff5500] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono font-semibold text-muted-foreground">
                  {unit}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Orientation (Clean Segmented Bar) */}
      <div className="space-y-1.5">
        <label className="text-[11px] font-black uppercase tracking-wider text-muted-foreground block">
          Orientation
        </label>
        <div className="grid grid-cols-3 gap-1 rounded-[12px] border border-border bg-secondary/40 p-1">
          {(
            [
              { id: "auto", label: "Auto" },
              { id: "portrait", label: "Portrait" },
              { id: "landscape", label: "Landscape" },
            ] as const
          ).map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => handleOrientationChange(o.id)}
              className={`rounded-[9px] py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                orientation === o.id
                  ? "bg-foreground text-background shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Content Scaling Mode (Crisp 2x2 Cards) */}
      <div className="space-y-1.5">
        <label className="text-[11px] font-black uppercase tracking-wider text-muted-foreground block">
          Content Scaling
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              { id: "fit", label: "Scale to Fit", sub: "Keeps ratio, no clip" },
              { id: "fill", label: "Fill / Cover", sub: "Edge-to-edge cover" },
              { id: "keep-size", label: "Keep 100% Size", sub: "Canvas resize only" },
              { id: "stretch", label: "Stretch Exact", sub: "Exact W × H fill" },
            ] as const
          ).map((m) => {
            const active = fitMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => update({ fitMode: m.id })}
                className={`rounded-[10px] border px-2.5 py-2 text-left transition-all cursor-pointer ${
                  active
                    ? "border-[#ff5500] bg-[#ff5500]/10 ring-1 ring-[#ff5500]/25"
                    : "border-border bg-card hover:border-foreground/30"
                }`}
              >
                <div className={`text-[11px] font-extrabold leading-tight ${active ? "text-[#ff5500]" : "text-foreground"}`}>
                  {m.label}
                </div>
                <div className="text-[9.5px] text-muted-foreground leading-tight mt-0.5">{m.sub}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Margins + Compact Fixed-Size 3x3 Alignment Pad */}
      <div className="rounded-[14px] border border-border/80 bg-secondary/25 p-3">
        <div className="flex items-start gap-3">
          {/* Margins Left Column */}
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-black uppercase tracking-wider text-foreground">
                Margins
              </label>
              <button
                type="button"
                onClick={() => setCustomMarginsExpanded((v) => !v)}
                className="inline-flex items-center gap-1 text-[10px] font-bold text-[#ff5500] hover:underline cursor-pointer"
              >
                <SlidersHorizontal className="h-3 w-3" />
                <span>{customMarginsExpanded ? "Uniform" : "Per-Side"}</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-1">
              {[
                { label: "None", mm: 0 },
                { label: "10mm", mm: 10 },
                { label: "15mm", mm: 15 },
                { label: "20mm", mm: 20 },
                { label: "1 in", mm: 25.4 },
              ].map((mp) => {
                const isSelected = isUniformMargin && Math.abs(currentMarginMm - mp.mm) < 0.6;
                return (
                  <button
                    key={mp.label}
                    type="button"
                    onClick={() => setUniformMarginMm(mp.mm)}
                    className={`rounded-[7px] border px-2 py-1 text-[10px] font-extrabold cursor-pointer transition-all ${
                      isSelected
                        ? "border-foreground bg-foreground text-background shadow-2xs"
                        : "border-border bg-card text-foreground hover:border-[#ff5500]"
                    }`}
                  >
                    {mp.label}
                  </button>
                );
              })}
            </div>

            {!customMarginsExpanded ? (
              <div className="space-y-1 pt-0.5">
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="text-muted-foreground">All 4 Sides</span>
                  <span className="font-bold text-foreground">
                    {mTop} {unit}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={unit === "in" ? 2 : unit === "cm" ? 5 : unit === "pt" ? 144 : 50}
                  step={unit === "in" ? 0.1 : unit === "cm" ? 0.2 : 1}
                  value={mTop}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value) || 0;
                    update({
                      marginUnit: unit,
                      marginTop: v,
                      marginRight: v,
                      marginBottom: v,
                      marginLeft: v,
                    });
                  }}
                  className="w-full accent-[#ff5500] cursor-pointer"
                />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                {(
                  [
                    { key: "marginTop", label: "Top" },
                    { key: "marginRight", label: "Right" },
                    { key: "marginBottom", label: "Bottom" },
                    { key: "marginLeft", label: "Left" },
                  ] as const
                ).map((side) => (
                  <div key={side.key} className="space-y-0.5">
                    <label className="text-[9.5px] font-bold text-muted-foreground">{side.label}</label>
                    <input
                      type="number"
                      min={0}
                      step={unit === "in" ? 0.1 : 1}
                      value={pageSizeOptions[side.key] ?? 0}
                      onChange={(e) =>
                        update({
                          marginUnit: unit,
                          [side.key]: Math.max(0, parseFloat(e.target.value) || 0),
                        })
                      }
                      className="w-full rounded-[8px] border border-border bg-card px-2 py-1 text-xs font-mono font-bold text-foreground focus:outline-none focus:border-[#ff5500]"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Fixed-Size Compact 3x3 Alignment Pad */}
          <div className="w-[96px] shrink-0 flex flex-col items-center gap-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              Align
            </span>
            <div className="grid grid-cols-3 gap-1 rounded-[10px] border border-border bg-card p-1.5 w-[92px] h-[92px] shadow-2xs">
              {ALIGNMENT_CELLS.map((cell) => {
                const active = alignment === cell.id;
                return (
                  <button
                    key={cell.id}
                    type="button"
                    title={cell.label}
                    onClick={() => update({ alignment: cell.id })}
                    className={`rounded-[6px] flex items-center justify-center transition-all cursor-pointer ${
                      active
                        ? "bg-[#ff5500] text-white shadow-xs"
                        : "bg-secondary/60 hover:bg-foreground/15 text-muted-foreground"
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-white" : "bg-current"}`} />
                  </button>
                );
              })}
            </div>
            <span className="text-[9.5px] font-bold text-muted-foreground text-center leading-tight">
              {activeAlignLabel}
            </span>
          </div>
        </div>
      </div>

      {/* 5. Page Scope (Multi-Page PDFs) */}
      {totalPages > 1 && (
        <div className="space-y-1.5">
          <label className="text-[11px] font-black uppercase tracking-wider text-muted-foreground block">
            Pages to Resize
          </label>
          <div className="grid grid-cols-3 gap-1 rounded-[12px] border border-border bg-secondary/40 p-1">
            {(
              [
                { id: "all", label: `All (${totalPages})` },
                { id: "current", label: `Page ${pageSizeCurrentPage}` },
                { id: "custom", label: "Custom" },
              ] as const
            ).map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => update({ scope: sc.id })}
                className={`rounded-[9px] py-1.5 text-[11px] font-extrabold transition-all cursor-pointer ${
                  scope === sc.id
                    ? "bg-foreground text-background shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>
          {scope === "custom" && (
            <input
              type="text"
              value={pageSizeCustomPagesStr}
              onChange={(e) => setPageSizeCustomPagesStr(e.target.value)}
              placeholder={`e.g. 1-3, ${totalPages}`}
              className="w-full rounded-[10px] border border-border bg-card px-3 py-1.5 text-xs font-mono font-bold text-foreground focus:outline-none focus:border-[#ff5500]"
            />
          )}
        </div>
      )}

      {files.length > 1 && (
        <div className="rounded-[12px] border border-[#ff5500]/25 bg-[#ff5500]/5 px-3 py-2 text-[11px] font-semibold text-foreground">
          Bulk mode active: all <span className="font-black text-[#ff5500]">{files.length} PDFs</span> will be resized and packaged into a ZIP (plus individual downloads).
        </div>
      )}
    </div>
  );
}
