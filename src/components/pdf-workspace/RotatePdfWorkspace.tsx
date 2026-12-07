import React from "react";
import {
  RotateCw,
  RotateCcw,
  RefreshCw,
  Upload,
  Check,
  Loader2,
  Eye,
  FlipVertical2,
} from "lucide-react";

export interface RotatePdfWorkspaceProps {
  activeFile: { name: string; pageCount?: number | undefined; buffer: ArrayBuffer } | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  setPreviewModalItem: (item: any) => void;
  rotatePageThumbs: Record<number, string>;
  rotatePageAngles: Record<number, number>;
  rotateSelectedPages: number[];
  setRotateSelectedPages: React.Dispatch<React.SetStateAction<number[]>>;
  handleRotatePagesByDelta: (pageNums: number[], delta: number) => void;
  handleResetRotatePages: (pageNums?: number[]) => void;
  handleToggleRotatePageSelection: (pageNum: number) => void;
}

function normalizeDeg(deg: number) {
  return ((Math.round(deg) % 360) + 360) % 360;
}

export function RotatePdfGridPanel({
  activeFile,
  fileInputRef,
  setPreviewModalItem,
  rotatePageThumbs,
  rotatePageAngles,
  rotateSelectedPages,
  setRotateSelectedPages,
  handleRotatePagesByDelta,
  handleToggleRotatePageSelection,
}: RotatePdfWorkspaceProps) {
  const totalPages = activeFile?.pageCount || 1;
  const allPages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3.5">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5500] inline-block animate-pulse" />
            <h3 className="font-display font-extrabold uppercase text-xs sm:text-sm tracking-wider text-foreground">
              ALL PAGES GRID — LIVE ROTATION ({totalPages} {totalPages === 1 ? "PAGE" : "PAGES"})
            </h3>
          </div>
          <p className="text-[10px] text-muted-foreground pl-4.5">
            Click cards to select pages, or rotate any page individually with live animation
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 bg-secondary px-2.5 py-1 rounded-xl text-xs font-mono font-bold border border-border">
            <span className="text-[#ff5500] font-extrabold">{rotateSelectedPages.length}</span>
            <span className="text-muted-foreground">/</span>
            <span>{totalPages} selected</span>
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#ff5500] hover:bg-[#e64d00] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-sm hover:scale-105 active:scale-95 transition-all cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 stroke-[2.5]" />
            <span>Change PDF</span>
          </button>

          {activeFile && (
            <button
              type="button"
              onClick={() => setPreviewModalItem(activeFile)}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card hover:bg-secondary px-3 py-1.5 text-xs font-bold text-foreground shadow-xs transition-all cursor-pointer"
              title="Preview Original PDF"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Preview</span>
            </button>
          )}
        </div>
      </div>

      {/* Quick Selection Filter Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setRotateSelectedPages(allPages)}
            className="rounded-full border border-border bg-card hover:bg-secondary px-3 py-1 text-[11px] font-bold text-foreground cursor-pointer transition-colors"
          >
            Select All
          </button>
          <button
            type="button"
            onClick={() => setRotateSelectedPages([])}
            className="rounded-full border border-border bg-card hover:bg-secondary px-3 py-1 text-[11px] font-bold text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
          >
            Deselect All
          </button>
          <button
            type="button"
            onClick={() => setRotateSelectedPages(allPages.filter((p) => p % 2 !== 0))}
            className="rounded-full border border-border bg-card hover:bg-secondary px-3 py-1 text-[11px] font-bold text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
          >
            Odd Pages
          </button>
          <button
            type="button"
            onClick={() => setRotateSelectedPages(allPages.filter((p) => p % 2 === 0))}
            className="rounded-full border border-border bg-card hover:bg-secondary px-3 py-1 text-[11px] font-bold text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
          >
            Even Pages
          </button>
        </div>

        {/* Inline Rotate Selected Quick Buttons */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={rotateSelectedPages.length === 0}
            onClick={() => handleRotatePagesByDelta(rotateSelectedPages, -90)}
            className="inline-flex items-center gap-1 rounded-xl border border-border bg-card hover:border-[#ff5500] hover:text-[#ff5500] px-2.5 py-1 text-[11px] font-bold text-foreground disabled:opacity-40 cursor-pointer transition-all"
            title="Rotate selected pages 90° left"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>-90°</span>
          </button>
          <button
            type="button"
            disabled={rotateSelectedPages.length === 0}
            onClick={() => handleRotatePagesByDelta(rotateSelectedPages, 90)}
            className="inline-flex items-center gap-1 rounded-xl border border-[#ff5500]/40 bg-[#ff5500]/10 hover:bg-[#ff5500] hover:text-white px-2.5 py-1 text-[11px] font-bold text-[#ff5500] disabled:opacity-40 cursor-pointer transition-all"
            title="Rotate selected pages 90° right"
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span>+90°</span>
          </button>
        </div>
      </div>

      {/* All Pages Grid with Live Animated Rotation */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5 max-h-[600px] overflow-y-auto custom-scrollbar pr-1 p-0.5">
        {allPages.map((pageNum) => {
          const isSelected = rotateSelectedPages.includes(pageNum);
          const thumb = rotatePageThumbs[pageNum];
          const visualAngle = rotatePageAngles[pageNum] || 0;
          const normalized = normalizeDeg(visualAngle);
          const isRotated = normalized !== 0;
          const isSideways = normalized === 90 || normalized === 270;

          return (
            <div
              key={`rotate-page-card-${pageNum}`}
              onClick={() => handleToggleRotatePageSelection(pageNum)}
              className={`rounded-2xl border-2 transition-all p-2.5 flex flex-col gap-2 group relative select-none cursor-pointer ${
                isSelected
                  ? "border-[#ff5500] bg-[#ff5500]/5 shadow-md ring-2 ring-[#ff5500]/20"
                  : "border-border/80 bg-card/70 hover:border-foreground/30 shadow-2xs"
              }`}
            >
              {/* Square Stage so 90°/270° rotated pages fit smoothly without clipping */}
              <div className="relative w-full aspect-square bg-slate-100/80 dark:bg-slate-900/70 rounded-xl overflow-hidden flex items-center justify-center p-2.5 border border-border/70 shadow-inner">
                {thumb ? (
                  <img
                    src={thumb}
                    alt={`Page ${pageNum}`}
                    style={{
                      transform: `rotate(${visualAngle}deg) scale(${isSideways ? 0.78 : 0.96})`,
                    }}
                    className="max-w-full max-h-full object-contain rounded bg-white shadow-md ring-1 ring-black/10 select-none pointer-events-none transition-transform duration-300 ease-out will-change-transform"
                    draggable={false}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-muted-foreground gap-1.5 p-1 text-center">
                    <Loader2 className="h-4 w-4 animate-spin text-[#ff5500]" />
                    <span className="text-[9px] font-bold">Rendering...</span>
                  </div>
                )}

                {/* Page Number Badge (Top Left) */}
                <div className="absolute top-1.5 left-1.5 z-10">
                  <span className="flex h-5 px-1.5 items-center justify-center rounded-md bg-foreground/85 text-background text-[10px] font-mono font-bold shadow-xs">
                    p. {pageNum}
                  </span>
                </div>

                {/* Selection Checkbox Badge (Top Right) */}
                <div className="absolute top-1.5 right-1.5 z-10">
                  {isSelected ? (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#ff5500] text-white shadow-sm animate-in zoom-in-50 duration-150">
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                  ) : (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/90 border border-slate-300 group-hover:border-[#ff5500] transition-colors shadow-xs" />
                  )}
                </div>

                {/* Live Angle Badge (Bottom Center when rotated) */}
                {isRotated && (
                  <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 z-10">
                    <span className="px-2 py-0.5 rounded-full bg-[#ff5500] text-white text-[10px] font-mono font-black shadow-md whitespace-nowrap">
                      {normalized}°
                    </span>
                  </div>
                )}
              </div>

              {/* Per-Page Instant Rotation Controls */}
              <div
                className="flex items-center justify-between gap-1 pt-0.5"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => handleRotatePagesByDelta([pageNum], -90)}
                  className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg border border-border bg-background hover:border-[#ff5500] hover:text-[#ff5500] text-[10px] font-bold text-foreground cursor-pointer transition-all active:scale-95"
                  title={`Rotate Page ${pageNum} Left 90°`}
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Left</span>
                </button>
                <span className="text-[10px] font-bold text-muted-foreground px-1">
                  #{pageNum}
                </span>
                <button
                  type="button"
                  onClick={() => handleRotatePagesByDelta([pageNum], 90)}
                  className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg border border-border bg-background hover:border-[#ff5500] hover:text-[#ff5500] text-[10px] font-bold text-foreground cursor-pointer transition-all active:scale-95"
                  title={`Rotate Page ${pageNum} Right 90°`}
                >
                  <span>Right</span>
                  <RotateCw className="h-3 w-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

export function RotatePdfSettingsPanel({
  activeFile,
  rotatePageAngles,
  rotateSelectedPages,
  setRotateSelectedPages,
  handleRotatePagesByDelta,
  handleResetRotatePages,
}: RotatePdfWorkspaceProps) {
  const totalPages = activeFile?.pageCount || 1;
  const allPages = Array.from({ length: totalPages }, (_, i) => i + 1);

  const rotatedPagesList = allPages
    .map((p) => ({ pageNum: p, deg: normalizeDeg(rotatePageAngles[p] || 0) }))
    .filter((item) => item.deg !== 0);

  return (
    <div className="space-y-5">
      {/* Live Selected Scope Summary */}
      <div className="rounded-2xl border border-[#ff5500]/25 bg-[#ff5500]/5 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black uppercase tracking-wider text-[#ff5500]">
            Rotate Selected Pages
          </span>
          <span className="text-xs font-mono font-extrabold text-foreground">
            {rotateSelectedPages.length} / {totalPages} selected
          </span>
        </div>

        {/* Big Live Rotate Buttons for Selected Pages */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={rotateSelectedPages.length === 0}
            onClick={() => handleRotatePagesByDelta(rotateSelectedPages, -90)}
            className="rounded-2xl border-2 border-border bg-card hover:border-[#ff5500] hover:bg-[#ff5500]/10 py-3 px-2 text-xs font-extrabold flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95 disabled:opacity-40"
          >
            <RotateCcw className="h-4 w-4 text-[#ff5500]" />
            <span>90° Left</span>
          </button>
          <button
            type="button"
            disabled={rotateSelectedPages.length === 0}
            onClick={() => handleRotatePagesByDelta(rotateSelectedPages, 90)}
            className="rounded-2xl border-2 border-[#ff5500] bg-[#ff5500] text-white hover:bg-[#e64d00] py-3 px-2 text-xs font-extrabold flex flex-col items-center justify-center gap-1.5 cursor-pointer shadow-sm transition-all active:scale-95 disabled:opacity-40"
          >
            <RotateCw className="h-4 w-4" />
            <span>90° Right</span>
          </button>
          <button
            type="button"
            disabled={rotateSelectedPages.length === 0}
            onClick={() => handleRotatePagesByDelta(rotateSelectedPages, 180)}
            className="rounded-2xl border-2 border-border bg-card hover:border-[#ff5500] hover:bg-[#ff5500]/10 py-3 px-2 text-xs font-extrabold flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95 disabled:opacity-40"
          >
            <FlipVertical2 className="h-4 w-4 text-[#ff5500]" />
            <span>180° Flip</span>
          </button>
        </div>
      </div>

      {/* Rotate ALL Pages Quickly */}
      <div className="space-y-2">
        <label className="text-xs font-extrabold uppercase tracking-wide text-muted-foreground block">
          Quick Rotate All Pages:
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleRotatePagesByDelta(allPages, -90)}
            className="rounded-xl border border-border bg-card hover:bg-secondary py-2.5 px-3 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#ff5500]" />
            <span>All Left (-90°)</span>
          </button>
          <button
            type="button"
            onClick={() => handleRotatePagesByDelta(allPages, 90)}
            className="rounded-xl border border-border bg-card hover:bg-secondary py-2.5 px-3 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95"
          >
            <RotateCw className="h-3.5 w-3.5 text-[#ff5500]" />
            <span>All Right (+90°)</span>
          </button>
        </div>
      </div>

      {/* Quick Selection Helpers */}
      <div className="space-y-2">
        <label className="text-xs font-extrabold uppercase tracking-wide text-muted-foreground block">
          Page Selection Shortcuts:
        </label>
        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => setRotateSelectedPages(allPages)}
            className="rounded-xl border border-border bg-card hover:bg-secondary py-1.5 text-[11px] font-bold cursor-pointer"
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setRotateSelectedPages(allPages.filter((p) => p % 2 !== 0))}
            className="rounded-xl border border-border bg-card hover:bg-secondary py-1.5 text-[11px] font-bold cursor-pointer"
          >
            Odd
          </button>
          <button
            type="button"
            onClick={() => setRotateSelectedPages(allPages.filter((p) => p % 2 === 0))}
            className="rounded-xl border border-border bg-card hover:bg-secondary py-1.5 text-[11px] font-bold cursor-pointer"
          >
            Even
          </button>
          <button
            type="button"
            onClick={() => setRotateSelectedPages([])}
            className="rounded-xl border border-border bg-card hover:bg-secondary py-1.5 text-[11px] font-bold text-muted-foreground cursor-pointer"
          >
            None
          </button>
        </div>
      </div>

      {/* Pending Rotation Status & Reset */}
      <div className="rounded-2xl border border-border bg-secondary/30 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-extrabold uppercase tracking-wide text-muted-foreground">
            Modified Pages ({rotatedPagesList.length})
          </span>
          {rotatedPagesList.length > 0 && (
            <button
              type="button"
              onClick={() => handleResetRotatePages()}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-red-500 hover:underline cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Reset All</span>
            </button>
          )}
        </div>

        {rotatedPagesList.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-1">
            {rotatedPagesList.map(({ pageNum, deg }) => (
              <span
                key={`mod-p-${pageNum}`}
                onClick={() => handleResetRotatePages([pageNum])}
                className="inline-flex items-center gap-1 rounded-lg bg-[#ff5500]/10 text-[#ff5500] border border-[#ff5500]/25 px-2 py-0.5 text-[10px] font-mono font-bold hover:bg-red-500/15 hover:text-red-500 hover:border-red-500/30 cursor-pointer transition-colors"
                title="Click to reset this page back to 0°"
              >
                <span>p.{pageNum}: {deg}°</span>
                <span>×</span>
              </span>
            ))}
          </div>
        ) : (
          <p className="text-[11px] text-muted-foreground">
            No pages rotated yet. Click any rotate button above or directly on a page card to see live animation.
          </p>
        )}
      </div>
    </div>
  );
}
