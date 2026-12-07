// Interactive Compare PDFs Studio:
// Left Panel: Dual Document A vs B slot bar (Swap A<->B, Upload Doc B), 4 live view modes (Side-by-Side, Visual Diff Overlay, Swipe Curtain Slider, Inline Word Text Diff), Prev/Next Diff jumper & color-coded page strip.
// Right Panel: Live Overall Similarity & Change Metrics, Mode selector (Text+Visual / Text / Visual), Ignore Case/Whitespace/Punctuation, Visual Sensitivity (Low/Medium/High), Page Range filter, and PDF Report export options.
import React, { useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Download,
  FileDiff,
  FilePlus,
  FileSpreadsheet,
  FileText,
  GitCompare,
  Layers,
  Loader2,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  SplitSquareHorizontal,
  Upload,
} from "lucide-react";
import {
  buildComparisonCsv,
  buildComparisonTextReport,
  DEFAULT_COMPARE_OPTIONS,
  type CompareMode,
  type ComparePdfOptions,
  type PdfComparisonResult,
  type VisualDiffSensitivity,
} from "@/lib/pdf-compare";

export interface ComparePdfsWorkspaceProps {
  files: Array<{
    id: string;
    name: string;
    size: number;
    buffer: ArrayBuffer;
    pageCount?: number | undefined;
  }>;
  setFiles: React.Dispatch<React.SetStateAction<any[]>>;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  compareOptions: ComparePdfOptions;
  setCompareOptions: React.Dispatch<React.SetStateAction<ComparePdfOptions>>;
  compareRangeStr: string;
  setCompareRangeStr: React.Dispatch<React.SetStateAction<string>>;
  compareResult: PdfComparisonResult | null;
  isComparingPdfs: boolean;
  compareProgress: { percent: number; status: string } | null;
  onRerunCompare: () => void;
}

type CompareViewTab = "side-by-side" | "visual-diff" | "swipe" | "text-diff";

/**
 * LEFT WIDE COMPARISON STAGE
 */
export function ComparePdfsPreviewPanel({
  files = [],
  setFiles,
  fileInputRef,
  compareResult,
  isComparingPdfs,
  compareProgress,
  onRerunCompare,
}: ComparePdfsWorkspaceProps) {
  const [viewTab, setViewTab] = useState<CompareViewTab>("side-by-side");
  const [textDiffView, setTextDiffView] = useState<"changes" | "inline">("changes");
  const [changeKindFilter, setChangeKindFilter] = useState<"all" | "modified" | "added" | "removed">("all");
  const [activePageIdx, setActivePageIdx] = useState<number>(0);
  const [swipePercent, setSwipePercent] = useState<number>(50);
  const [isDraggingSwipe, setIsDraggingSwipe] = useState<boolean>(false);
  const swipeContainerRef = useRef<HTMLDivElement>(null);

  const updateSwipeFromClientX = (clientX: number) => {
    const el = swipeContainerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    setSwipePercent(Math.round(pct * 10) / 10);
  };

  const docA = files[0] || null;
  const docB = files[1] || null;
  const hasBothDocs = Boolean(docA && docB);

  const pages = compareResult?.pages || [];
  const safeIdx = Math.max(0, Math.min(pages.length - 1, activePageIdx));
  const currentDiff = pages[safeIdx] || null;

  const changedIndices = useMemo(
    () =>
      pages
        .map((p, idx) => (p.status !== "identical" ? idx : -1))
        .filter((idx) => idx >= 0),
    [pages]
  );

  const handleSwapDocs = () => {
    if (files.length < 2) return;
    setFiles((prev) => {
      const next = [...prev];
      const tmp = next[0];
      next[0] = next[1];
      next[1] = tmp;
      return next;
    });
  };

  const jumpToDiff = (dir: -1 | 1) => {
    if (changedIndices.length === 0) return;
    if (dir === 1) {
      const next = changedIndices.find((i) => i > safeIdx);
      setActivePageIdx(next !== undefined ? next : changedIndices[0]!);
    } else {
      const prev = [...changedIndices].reverse().find((i) => i < safeIdx);
      setActivePageIdx(prev !== undefined ? prev : changedIndices[changedIndices.length - 1]!);
    }
  };

  return (
    <div className="flex flex-col gap-3.5">
      {/* Dual Document Slot Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-2xl border border-border bg-secondary/25 p-2.5">
        <div className="flex items-center gap-2 min-w-0 rounded-xl border border-red-500/30 bg-card px-3 py-2">
          <span className="rounded-md bg-red-500/15 text-red-600 dark:text-red-400 px-1.5 py-0.5 text-[10px] font-black shrink-0">
            DOC A
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-extrabold text-foreground truncate">
              {docA ? docA.name : "No Original PDF"}
            </div>
            <div className="text-[10px] text-muted-foreground">
              {docA?.pageCount ? `${docA.pageCount} page${docA.pageCount === 1 ? "" : "s"}` : "Original"}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={!hasBothDocs}
          onClick={handleSwapDocs}
          title="Swap Document A & Document B"
          className="mx-auto flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card hover:border-[#ff5500] hover:text-[#ff5500] disabled:opacity-35 transition cursor-pointer shrink-0"
        >
          <ArrowLeftRight className="h-3.5 w-3.5" />
        </button>

        {docB ? (
          <div className="flex items-center gap-2 min-w-0 rounded-xl border border-emerald-500/30 bg-card px-3 py-2">
            <span className="rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.5 text-[10px] font-black shrink-0">
              DOC B
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-extrabold text-foreground truncate">{docB.name}</div>
              <div className="text-[10px] text-muted-foreground">
                {docB.pageCount ? `${docB.pageCount} page${docB.pageCount === 1 ? "" : "s"}` : "Revised"}
              </div>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-[10px] font-bold text-[#ff5500] hover:underline cursor-pointer shrink-0"
            >
              Add/Replace
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#ff5500]/60 bg-[#ff5500]/8 hover:bg-[#ff5500]/15 px-3 py-2.5 text-xs font-extrabold text-[#ff5500] transition cursor-pointer"
          >
            <FilePlus className="h-4 w-4" />
            <span>Upload Revised PDF (Document B)</span>
          </button>
        )}
      </div>

      {/* Waiting for Doc B prompt */}
      {!hasBothDocs ? (
        <div
          onClick={() => fileInputRef.current?.click()}
          className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#ff5500]/50 bg-[#ff5500]/5 hover:bg-[#ff5500]/10 py-20 px-6 text-center space-y-3 cursor-pointer transition"
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#ff5500] text-white shadow-lg">
            <GitCompare className="h-8 w-8" />
          </div>
          <h4 className="text-lg font-extrabold text-foreground">
            Upload Second PDF (Revised Version) to Compare
          </h4>
          <p className="max-w-md text-xs text-muted-foreground">
            Document A (<span className="font-bold text-foreground">{docA?.name}</span>) is loaded.
            Add Document B to highlight every text addition, deletion, and visual layout change side-by-side.
          </p>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#ff5500] text-white px-5 py-2.5 text-xs font-extrabold shadow-md">
            <Upload className="h-3.5 w-3.5" />
            <span>Select Second PDF</span>
          </span>
        </div>
      ) : isComparingPdfs ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-secondary/20 py-24 px-6 text-center space-y-3">
          <Loader2 className="h-9 w-9 animate-spin text-[#ff5500]" />
          <div className="text-sm font-extrabold text-foreground">
            {compareProgress?.status || "Comparing PDF text and layout..."}
          </div>
          <div className="w-64 h-2 rounded-full bg-secondary overflow-hidden">
            <div
              className="h-full bg-[#ff5500] transition-all duration-200"
              style={{ width: `${Math.max(10, compareProgress?.percent ?? 20)}%` }}
            />
          </div>
        </div>
      ) : currentDiff ? (
        <>
          {/* View Mode Tabs + Page/Diff Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
            <div className="inline-flex items-center rounded-xl border border-border bg-secondary/60 p-0.5 flex-wrap">
              {(
                [
                  { id: "side-by-side", label: "Side-by-Side", Icon: Columns2 },
                  { id: "visual-diff", label: "Visual Diff", Icon: Layers },
                  { id: "swipe", label: "Swipe Slider", Icon: SplitSquareHorizontal },
                  { id: "text-diff", label: "Text Diff", Icon: FileText },
                ] as Array<{ id: CompareViewTab; label: string; Icon: any }>
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setViewTab(id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold transition cursor-pointer ${
                    viewTab === id
                      ? "bg-[#ff5500] text-white shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {changedIndices.length > 0 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => jumpToDiff(-1)}
                    className="rounded-lg border border-[#ff5500]/40 bg-[#ff5500]/10 hover:bg-[#ff5500]/20 text-[#ff5500] px-2 py-1 text-[10.5px] font-extrabold cursor-pointer"
                  >
                    ← Prev Diff
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToDiff(1)}
                    className="rounded-lg border border-[#ff5500]/40 bg-[#ff5500]/10 hover:bg-[#ff5500]/20 text-[#ff5500] px-2 py-1 text-[10.5px] font-extrabold cursor-pointer"
                  >
                    Next Diff →
                  </button>
                </div>
              )}

              <div className="flex items-center rounded-xl border border-border bg-secondary/70 p-0.5">
                <button
                  type="button"
                  disabled={safeIdx <= 0}
                  onClick={() => setActivePageIdx((i) => Math.max(0, i - 1))}
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="px-2 text-[11px] font-mono font-bold text-foreground">
                  Page {currentDiff.pageNumber} / {pages.length}
                </span>
                <button
                  type="button"
                  disabled={safeIdx >= pages.length - 1}
                  onClick={() => setActivePageIdx((i) => Math.min(pages.length - 1, i + 1))}
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Color-Coded Page Selector Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {pages.map((p, idx) => {
              const isAct = idx === safeIdx;
              const isIdent = p.status === "identical";
              return (
                <button
                  key={p.pageNumber}
                  type="button"
                  onClick={() => setActivePageIdx(idx)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10.5px] font-bold shrink-0 transition cursor-pointer ${
                    isAct
                      ? "border-[#ff5500] bg-[#ff5500] text-white"
                      : isIdent
                        ? "border-emerald-500/30 bg-emerald-500/8 text-emerald-700 dark:text-emerald-400"
                        : "border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-300"
                  }`}
                >
                  <span>P.{p.pageNumber}</span>
                  {!isIdent && (
                    <span className="text-[9px] font-mono opacity-90">
                      +{p.wordsAdded}/-{p.wordsRemoved}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Per-Page Status Pill */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-secondary/30 px-3 py-1.5 text-xs">
            <div className="flex items-center gap-2">
              {currentDiff.status === "identical" ? (
                <span className="inline-flex items-center gap-1 font-extrabold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Page {currentDiff.pageNumber} is Identical
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 font-extrabold text-[#ff5500]">
                  <FileDiff className="h-3.5 w-3.5" />
                  <span>
                    Page {currentDiff.pageNumber}:{" "}
                    {currentDiff.status === "only-in-a"
                      ? "Only in Original (Removed)"
                      : currentDiff.status === "only-in-b"
                        ? "Only in Revised (Added)"
                        : `${currentDiff.textSimilarityPercent}% text match`}
                  </span>
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 font-mono text-[11px] font-bold">
              <span className="text-emerald-600 dark:text-emerald-400">
                +{currentDiff.wordsAdded} added
              </span>
              <span className="text-red-600 dark:text-red-400">
                -{currentDiff.wordsRemoved} removed
              </span>
              {currentDiff.visualDiffPercent !== null && (
                <span className="text-[#ff5500]">
                  {currentDiff.visualDiffPercent}% visual delta
                </span>
              )}
            </div>
          </div>

          {/* VIEW 1: SIDE-BY-SIDE */}
          {viewTab === "side-by-side" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 rounded-2xl border border-border bg-neutral-100/90 dark:bg-[#0d0d11] p-3.5 max-h-[560px] overflow-auto custom-scrollbar">
              <div className="flex flex-col items-center gap-1.5">
                <span className="rounded-full bg-red-500/15 text-red-600 dark:text-red-400 px-2.5 py-0.5 text-[10px] font-black uppercase">
                  Document A — Original
                </span>
                {currentDiff.imageUrlA ? (
                  <img
                    src={currentDiff.imageUrlA}
                    alt={`Doc A Page ${currentDiff.pageNumber}`}
                    className="w-full h-auto rounded-lg bg-white shadow-lg border border-neutral-300 dark:border-neutral-700"
                  />
                ) : (
                  <div className="w-full aspect-[1/1.35] rounded-lg border-2 border-dashed border-border flex items-center justify-center text-xs font-bold text-muted-foreground">
                    Page not present in Document A
                  </div>
                )}
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <span className="rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-2.5 py-0.5 text-[10px] font-black uppercase">
                  Document B — Revised
                </span>
                {currentDiff.imageUrlB ? (
                  <img
                    src={currentDiff.imageUrlB}
                    alt={`Doc B Page ${currentDiff.pageNumber}`}
                    className="w-full h-auto rounded-lg bg-white shadow-lg border border-neutral-300 dark:border-neutral-700"
                  />
                ) : (
                  <div className="w-full aspect-[1/1.35] rounded-lg border-2 border-dashed border-border flex items-center justify-center text-xs font-bold text-muted-foreground">
                    Page not present in Document B
                  </div>
                )}
              </div>
            </div>
          )}

          {/* VIEW 2: VISUAL DIFF HEATMAP OVERLAY */}
          {viewTab === "visual-diff" && (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-neutral-100/90 dark:bg-[#0d0d11] p-4 max-h-[560px] overflow-auto custom-scrollbar">
              <div className="flex flex-wrap items-center gap-3 text-[10.5px] font-bold">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-600 inline-block" /> Added
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-600 inline-block" /> Removed
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#ff5500] inline-block" /> Modified / Shifted
                </span>
              </div>
              {currentDiff.visualDiffOverlayUrl ? (
                <img
                  src={currentDiff.visualDiffOverlayUrl}
                  alt="Visual Diff Heatmap"
                  className="max-h-[480px] w-auto rounded-lg bg-white shadow-2xl border border-neutral-300 dark:border-neutral-700"
                />
              ) : (
                <div className="py-20 text-xs font-bold text-muted-foreground">
                  Switch comparison mode to "Text + Visual" or "Visual Only" to view pixel diff overlays.
                </div>
              )}
            </div>
          )}

          {/* VIEW 3: INTERACTIVE SWIPE CURTAIN SLIDER (Direct Mouse/Touch Drag + Range Bar) */}
          {viewTab === "swipe" && (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-neutral-100/90 dark:bg-[#0d0d11] p-4">
              {currentDiff.imageUrlA && currentDiff.imageUrlB ? (
                <>
                  <div className="w-full max-w-[560px] flex items-center justify-between text-[10.5px] font-extrabold px-1">
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 text-red-600 dark:text-red-400 px-2.5 py-0.5">
                      ◀ Doc A (Original)
                    </span>
                    <span className="text-muted-foreground font-semibold hidden sm:inline">
                      Drag anywhere on page or slide handle
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-2.5 py-0.5">
                      Doc B (Revised) ▶
                    </span>
                  </div>

                  <div
                    ref={swipeContainerRef}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      setIsDraggingSwipe(true);
                      updateSwipeFromClientX(e.clientX);
                    }}
                    onPointerMove={(e) => {
                      if (!isDraggingSwipe) return;
                      updateSwipeFromClientX(e.clientX);
                    }}
                    onPointerUp={(e) => {
                      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                        e.currentTarget.releasePointerCapture(e.pointerId);
                      }
                      setIsDraggingSwipe(false);
                    }}
                    onPointerCancel={() => setIsDraggingSwipe(false)}
                    className="relative max-w-[560px] w-full overflow-hidden rounded-lg bg-white shadow-2xl border border-neutral-300 dark:border-neutral-700 select-none touch-none cursor-ew-resize"
                  >
                    <img
                      src={currentDiff.imageUrlB}
                      alt="Revised B"
                      draggable={false}
                      className="w-full h-auto block pointer-events-none select-none"
                    />
                    <div
                      className="absolute inset-0 overflow-hidden pointer-events-none"
                      style={{ clipPath: `inset(0 ${100 - swipePercent}% 0 0)` }}
                    >
                      <img
                        src={currentDiff.imageUrlA}
                        alt="Original A"
                        draggable={false}
                        className="w-full h-auto block pointer-events-none select-none"
                      />
                    </div>

                    {/* Vertical Curtain Divider + Crisp Horizontal Handle Pill */}
                    <div
                      className="absolute inset-y-0 w-0.5 bg-[#ff5500] shadow-[0_0_10px_rgba(255,85,0,0.55)] pointer-events-none"
                      style={{ left: `${swipePercent}%` }}
                    >
                      <div
                        className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1 whitespace-nowrap w-max rounded-full bg-[#ff5500] text-white px-2.5 py-1 text-[10px] leading-none font-black tracking-wide shadow-lg ring-2 ring-white transition-transform ${
                          isDraggingSwipe ? "scale-110" : ""
                        }`}
                      >
                        <ChevronLeft className="h-3 w-3 stroke-[3] shrink-0" />
                        <span>A | B</span>
                        <ChevronRight className="h-3 w-3 stroke-[3] shrink-0" />
                      </div>
                    </div>
                  </div>

                  <div className="w-full max-w-[560px] flex items-center gap-2.5">
                    <span className="text-[10px] font-mono font-bold text-red-600 dark:text-red-400 shrink-0">
                      A
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={0.5}
                      value={swipePercent}
                      onChange={(e) => setSwipePercent(Number(e.target.value))}
                      className="flex-1 accent-[#ff5500] cursor-pointer"
                    />
                    <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                      B
                    </span>
                    <span className="text-[10px] font-mono font-bold text-muted-foreground w-9 text-right shrink-0">
                      {Math.round(swipePercent)}%
                    </span>
                  </div>
                </>
              ) : (
                <div className="py-20 text-xs font-bold text-muted-foreground">
                  Both pages must exist in Visual mode to use the Swipe Slider.
                </div>
              )}
            </div>
          )}

          {/* VIEW 4: STRUCTURED CHANGES & INLINE WORD-BY-WORD TEXT DIFF */}
          {viewTab === "text-diff" && (() => {
            const allChanges = currentDiff.changes || [];
            const filteredChanges =
              changeKindFilter === "all"
                ? allChanges
                : allChanges.filter((c) => c.kind === changeKindFilter);
            const modCount = allChanges.filter((c) => c.kind === "modified").length;
            const addCount = allChanges.filter((c) => c.kind === "added").length;
            const remCount = allChanges.filter((c) => c.kind === "removed").length;

            return (
              <div className="rounded-2xl border border-border bg-card overflow-hidden flex flex-col max-h-[560px]">
                {/* Sub-toolbar: Structured Changes vs Full Inline Diff + Kind Filter */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/30 px-3.5 py-2">
                  <div className="inline-flex items-center rounded-lg border border-border bg-card p-0.5 text-[11px] font-extrabold">
                    <button
                      type="button"
                      onClick={() => setTextDiffView("changes")}
                      className={`rounded-md px-2.5 py-1 transition cursor-pointer ${
                        textDiffView === "changes"
                          ? "bg-[#ff5500] text-white"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Changes ({allChanges.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setTextDiffView("inline")}
                      className={`rounded-md px-2.5 py-1 transition cursor-pointer ${
                        textDiffView === "inline"
                          ? "bg-[#ff5500] text-white"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Full Inline Text
                    </button>
                  </div>

                  {textDiffView === "changes" && allChanges.length > 0 && (
                    <div className="flex items-center gap-1 flex-wrap text-[10.5px] font-extrabold">
                      {(
                        [
                          { id: "all", label: `All (${allChanges.length})`, cls: "border-border text-foreground" },
                          { id: "modified", label: `Modified (${modCount})`, cls: "border-[#ff5500]/40 text-[#ff5500]" },
                          { id: "added", label: `Added (${addCount})`, cls: "border-emerald-500/40 text-emerald-600 dark:text-emerald-400" },
                          { id: "removed", label: `Removed (${remCount})`, cls: "border-red-500/40 text-red-600 dark:text-red-400" },
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setChangeKindFilter(f.id)}
                          className={`rounded-md border px-2 py-0.5 transition cursor-pointer ${
                            changeKindFilter === f.id
                              ? "bg-foreground text-background border-foreground"
                              : `bg-card hover:bg-secondary ${f.cls}`
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-4 overflow-y-auto custom-scrollbar leading-relaxed text-sm flex-1">
                  {(currentDiff.segments || []).length === 0 && allChanges.length === 0 ? (
                    <div className="py-12 text-center text-xs text-muted-foreground font-bold">
                      No selectable text or form values extracted on Page {currentDiff.pageNumber}. Use Visual Diff or Side-by-Side view.
                    </div>
                  ) : textDiffView === "changes" ? (
                    filteredChanges.length === 0 ? (
                      <div className="py-10 text-center space-y-1">
                        <CheckCircle2 className="h-6 w-6 text-emerald-500 mx-auto" />
                        <div className="text-xs font-extrabold text-foreground">
                          {allChanges.length === 0
                            ? `No text differences on Page ${currentDiff.pageNumber}`
                            : `No "${changeKindFilter}" items on Page ${currentDiff.pageNumber}`}
                        </div>
                        {allChanges.length === 0 && currentDiff.visualDiffPercent !== null && currentDiff.visualDiffPercent > 0.15 && (
                          <p className="text-[11px] text-muted-foreground">
                            Visual layout delta ({currentDiff.visualDiffPercent}%) detected — switch to Visual Diff to inspect non-text changes.
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {filteredChanges.map((ch, idx) => (
                          <div
                            key={idx}
                            className={`rounded-xl border p-3 space-y-1.5 text-xs ${
                              ch.kind === "modified"
                                ? "border-[#ff5500]/35 bg-[#ff5500]/5"
                                : ch.kind === "added"
                                  ? "border-emerald-500/35 bg-emerald-500/6"
                                  : "border-red-500/35 bg-red-500/6"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                                  ch.kind === "modified"
                                    ? "bg-[#ff5500] text-white"
                                    : ch.kind === "added"
                                      ? "bg-emerald-600 text-white"
                                      : "bg-red-600 text-white"
                                }`}
                              >
                                {ch.kind}
                              </span>
                              <span className="text-[10px] font-mono text-muted-foreground">
                                {ch.lineNumberA && ch.lineNumberB
                                  ? `Line A:${ch.lineNumberA} → B:${ch.lineNumberB}`
                                  : ch.lineNumberA
                                    ? `Line A:${ch.lineNumberA}`
                                    : ch.lineNumberB
                                      ? `Line B:${ch.lineNumberB}`
                                      : ""}
                              </span>
                            </div>

                            {ch.kind === "modified" ? (
                              <div className="space-y-1.5">
                                <div className="leading-relaxed">
                                  {ch.segments.map((seg, si) =>
                                    seg.type === "removed" ? (
                                      <span
                                        key={si}
                                        className="inline rounded bg-red-500/20 text-red-700 dark:text-red-300 line-through px-1 py-0.5 font-bold mr-1"
                                      >
                                        {seg.text}
                                      </span>
                                    ) : seg.type === "added" ? (
                                      <span
                                        key={si}
                                        className="inline rounded bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 px-1 py-0.5 font-bold mr-1"
                                      >
                                        {seg.text}
                                      </span>
                                    ) : (
                                      <span key={si} className="text-foreground/85 mr-1">
                                        {seg.text}
                                      </span>
                                    )
                                  )}
                                </div>
                              </div>
                            ) : ch.kind === "removed" ? (
                              <div className="rounded-lg bg-red-500/12 px-2.5 py-1.5 font-semibold text-red-700 dark:text-red-300 line-through">
                                {ch.textA}
                              </div>
                            ) : (
                              <div className="rounded-lg bg-emerald-500/12 px-2.5 py-1.5 font-semibold text-emerald-800 dark:text-emerald-300">
                                {ch.textB}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )
                  ) : (
                    <div className="space-x-1">
                      {(currentDiff.segments || []).map((seg, idx) =>
                        seg.type === "removed" ? (
                          <span
                            key={idx}
                            className="inline rounded bg-red-500/18 text-red-700 dark:text-red-300 line-through px-1 py-0.5 font-semibold"
                          >
                            {seg.text}
                          </span>
                        ) : seg.type === "added" ? (
                          <span
                            key={idx}
                            className="inline rounded bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 px-1 py-0.5 font-semibold"
                          >
                            {seg.text}
                          </span>
                        ) : (
                          <span key={idx} className="text-foreground/85">
                            {seg.text}
                          </span>
                        )
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-secondary/20 py-16 text-center space-y-2">
          <button
            type="button"
            onClick={onRerunCompare}
            className="inline-flex items-center gap-2 rounded-full bg-[#ff5500] text-white px-5 py-2.5 text-xs font-extrabold cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Run Comparison</span>
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * RIGHT COMPARISON SETTINGS & SUMMARY SIDEBAR
 */
export function ComparePdfsSettingsPanel({
  files = [],
  compareOptions,
  setCompareOptions,
  compareRangeStr,
  setCompareRangeStr,
  compareResult,
  isComparingPdfs,
  onRerunCompare,
}: ComparePdfsWorkspaceProps) {
  const patch = (next: Partial<ComparePdfOptions>) => {
    setCompareOptions((prev) => ({ ...prev, ...next }));
  };

  const triggerTextDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  const docAName = files[0]?.name || "Document_A.pdf";
  const docBName = files[1]?.name || "Document_B.pdf";

  return (
    <div className="space-y-4 max-h-[640px] overflow-y-auto custom-scrollbar pr-1">
      {/* Header + Reset */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-muted-foreground">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>Comparison Settings</span>
        </div>
        <button
          type="button"
          onClick={() => {
            setCompareOptions({ ...DEFAULT_COMPARE_OPTIONS });
            setCompareRangeStr("");
          }}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground hover:text-[#ff5500] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* Live Overall Summary Card */}
      {compareResult && (
        <div className="rounded-2xl border border-[#ff5500]/30 bg-[#ff5500]/6 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-[#ff5500]">
              Comparison Summary
            </span>
            <span className="text-base font-black font-mono text-foreground">
              {compareResult.overallSimilarityPercent}% Match
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className="rounded-xl bg-card border border-border p-2">
              <div className="text-sm font-black text-foreground">
                {compareResult.pagesChangedCount}/{compareResult.totalPagesCompared}
              </div>
              <div className="text-[9.5px] font-bold text-muted-foreground">Pages Diff</div>
            </div>
            <div className="rounded-xl bg-card border border-border p-2">
              <div className="text-sm font-black text-emerald-600 dark:text-emerald-400">
                +{compareResult.totalWordsAdded}
              </div>
              <div className="text-[9.5px] font-bold text-muted-foreground">Added</div>
            </div>
            <div className="rounded-xl bg-card border border-border p-2">
              <div className="text-sm font-black text-red-600 dark:text-red-400">
                -{compareResult.totalWordsRemoved}
              </div>
              <div className="text-[9.5px] font-bold text-muted-foreground">Removed</div>
            </div>
          </div>
        </div>
      )}

      {/* 1. COMPARISON MODE */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2">
        <label className="text-xs font-extrabold text-foreground block">Comparison Mode</label>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { id: "both", label: "Text + Visual" },
              { id: "text", label: "Text Only" },
              { id: "visual", label: "Visual Only" },
            ] as Array<{ id: CompareMode; label: string }>
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => patch({ mode: m.id })}
              className={`rounded-xl border py-2 px-1.5 text-[11px] font-bold transition cursor-pointer ${
                (compareOptions.mode || "both") === m.id
                  ? "border-[#ff5500] bg-[#ff5500] text-white"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* 2. TEXT DIFF FILTERS */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2">
        <div className="text-xs font-extrabold text-foreground">Text Diff Filters</div>
        {(
          [
            { key: "ignoreWhitespace", label: "Ignore Whitespace & Line Breaks" },
            { key: "ignoreCase", label: "Ignore Letter Case (A = a)" },
            { key: "ignorePunctuation", label: "Ignore Punctuation Marks" },
          ] as const
        ).map((item) => (
          <label key={item.key} className="flex items-center justify-between gap-2 cursor-pointer">
            <span className="text-[11.5px] font-bold text-foreground">{item.label}</span>
            <input
              type="checkbox"
              checked={Boolean(compareOptions[item.key])}
              onChange={(e) => patch({ [item.key]: e.target.checked })}
              className="h-4 w-4 accent-[#ff5500] cursor-pointer"
            />
          </label>
        ))}
      </div>

      {/* 3. VISUAL SENSITIVITY & PAGE RANGE */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-3">
        <div className="space-y-1.5">
          <label className="text-xs font-extrabold text-foreground block">
            Visual Diff Sensitivity
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: "low", label: "Low" },
                { id: "medium", label: "Medium" },
                { id: "high", label: "High (Strict)" },
              ] as Array<{ id: VisualDiffSensitivity; label: string }>
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => patch({ visualSensitivity: s.id })}
                className={`rounded-xl border py-1.5 text-[11px] font-bold transition cursor-pointer ${
                  (compareOptions.visualSensitivity || "medium") === s.id
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-bold text-muted-foreground block">
            Specific Pages (Leave blank for all pages)
          </label>
          <input
            type="text"
            value={compareRangeStr}
            onChange={(e) => setCompareRangeStr(e.target.value)}
            placeholder="e.g. 1-5, 8"
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-mono font-bold text-foreground outline-none focus:border-[#ff5500]"
          />
        </div>

        <button
          type="button"
          disabled={isComparingPdfs}
          onClick={onRerunCompare}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#ff5500]/40 bg-[#ff5500]/10 hover:bg-[#ff5500]/20 text-[#ff5500] py-2 text-xs font-extrabold transition cursor-pointer disabled:opacity-40"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isComparingPdfs ? "animate-spin" : ""}`} />
          <span>Re-Run Comparison</span>
        </button>
      </div>

      {/* 4. REPORT EXPORT OPTIONS */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2.5">
        <div className="text-xs font-extrabold text-foreground">PDF Report Contents</div>
        {(
          [
            { key: "includeSummary", label: "Executive Summary & Page Matrix" },
            { key: "includeTextDiffs", label: "Full Added / Removed / Modified Log" },
            { key: "includeVisualSnapshots", label: "Side-by-Side & Visual Diff Snapshots" },
          ] as const
        ).map((item) => (
          <label key={item.key} className="flex items-center justify-between gap-2 cursor-pointer">
            <span className="text-[11.5px] font-bold text-foreground">{item.label}</span>
            <input
              type="checkbox"
              checked={compareOptions[item.key] !== false}
              onChange={(e) => patch({ [item.key]: e.target.checked })}
              className="h-4 w-4 accent-[#ff5500] cursor-pointer"
            />
          </label>
        ))}

        {compareResult && (
          <div className="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-border/70">
            <button
              type="button"
              onClick={() =>
                triggerTextDownload(
                  buildComparisonCsv(docAName, docBName, compareResult),
                  `Comparison_${docAName.replace(/\.[^.]+$/, "")}_vs_${docBName.replace(/\.[^.]+$/, "")}.csv`,
                  "text/csv;charset=utf-8"
                )
              }
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-border bg-card hover:border-[#ff5500] hover:text-[#ff5500] py-1.5 px-2 text-[11px] font-extrabold text-foreground transition cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() =>
                triggerTextDownload(
                  buildComparisonTextReport(docAName, docBName, compareResult),
                  `Comparison_${docAName.replace(/\.[^.]+$/, "")}_vs_${docBName.replace(/\.[^.]+$/, "")}.txt`,
                  "text/plain;charset=utf-8"
                )
              }
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-border bg-card hover:border-[#ff5500] hover:text-[#ff5500] py-1.5 px-2 text-[11px] font-extrabold text-foreground transition cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#ff5500]" />
              <span>Export TXT</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
