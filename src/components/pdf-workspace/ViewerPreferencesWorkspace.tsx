// Interactive Set PDF Viewer Preferences Studio:
// - Live PDF Reader Window Simulator reacting in real time to /PageLayout, /PageMode, /OpenAction,
//   /HideToolbar, /HideMenubar, /HideWindowUI, /DisplayDocTitle, /Direction (L2R/R2L), and zoom mode.
// - Complete ISO 32000-1 settings panel with 1-click presets, initial view, UI flags & print dialog defaults.
import React, { useEffect, useMemo, useState } from "react";
import {
  Bookmark,
  BookOpen,
  FilePlus,
  FileText,
  Layers,
  Loader2,
  Maximize2,
  Monitor,
  Paperclip,
  Printer,
  RotateCcw,
  Settings2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { renderPdfPage } from "@/lib/pdf-preview";
import { ThemedSelect } from "@/components/ui/ThemedSelect";
import {
  DEFAULT_VIEWER_PREFERENCES,
  VIEWER_PREFERENCES_PRESETS,
  type InspectedViewerPreferences,
  type PdfDuplexMode,
  type PdfInitialZoomMode,
  type PdfNonFullScreenMode,
  type PdfPageLayout,
  type PdfPageMode,
  type PdfPrintScaling,
  type PdfReadingDirection,
  type PdfViewerPreferencesOptions,
} from "@/lib/pdf-viewer-preferences";

interface UploadedPdfLite {
  id: string;
  name: string;
  size: number;
  buffer: ArrayBuffer;
  pageCount?: number | undefined;
}

export interface ViewerPreferencesStudioProps {
  files: UploadedPdfLite[];
  setFiles: React.Dispatch<React.SetStateAction<any[]>>;
  activeFile: UploadedPdfLite | null;
  activeFileIndex: number;
  setActiveFileIndex: React.Dispatch<React.SetStateAction<number>>;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  viewerPrefs: PdfViewerPreferencesOptions;
  setViewerPrefs: React.Dispatch<React.SetStateAction<PdfViewerPreferencesOptions>>;
  inspectedViewerPrefs: InspectedViewerPreferences | null;
  isInspectingViewerPrefs: boolean;
}

export function ViewerPreferencesPreviewPanel({
  files = [],
  setFiles,
  activeFile,
  activeFileIndex,
  setActiveFileIndex,
  fileInputRef,
  viewerPrefs,
  inspectedViewerPrefs,
  isInspectingViewerPrefs,
}: ViewerPreferencesStudioProps) {
  const totalPages = Math.max(1, activeFile?.pageCount || inspectedViewerPrefs?.pageCount || 1);
  const safeInitPage = Math.max(1, Math.min(totalPages, viewerPrefs.initialPage || 1));

  const [renderedPages, setRenderedPages] = useState<Record<number, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  // Determine which pages should be rendered in the simulated reader window
  const isTwoPageLayout =
    viewerPrefs.pageLayout === "TwoPageLeft" ||
    viewerPrefs.pageLayout === "TwoColumnLeft" ||
    viewerPrefs.pageLayout === "TwoPageRight" ||
    viewerPrefs.pageLayout === "TwoColumnRight";
  const isCoverSpread =
    viewerPrefs.pageLayout === "TwoPageRight" || viewerPrefs.pageLayout === "TwoColumnRight";
  const isContinuous =
    viewerPrefs.pageLayout === "OneColumn" ||
    viewerPrefs.pageLayout === "TwoColumnLeft" ||
    viewerPrefs.pageLayout === "TwoColumnRight";

  const pagesToRender = useMemo(() => {
    const set = new Set<number>();
    set.add(safeInitPage);
    if (safeInitPage + 1 <= totalPages) set.add(safeInitPage + 1);
    if (safeInitPage + 2 <= totalPages) set.add(safeInitPage + 2);
    // Also render first 4 thumbnails if UseThumbs sidebar is active
    if (viewerPrefs.pageMode === "UseThumbs") {
      for (let p = 1; p <= Math.min(4, totalPages); p++) set.add(p);
    }
    return Array.from(set).sort((a, b) => a - b);
  }, [safeInitPage, totalPages, viewerPrefs.pageMode]);

  useEffect(() => {
    setRenderedPages({});
  }, [activeFile?.id]);

  const pagesKey = pagesToRender.join(",");
  useEffect(() => {
    if (!activeFile?.buffer) return;
    let alive = true;
    const missing = pagesToRender.filter((p) => !renderedPages[p]);
    if (missing.length === 0) return;

    setIsLoading(true);
    (async () => {
      for (const p of missing) {
        if (!alive) break;
        try {
          const res = await renderPdfPage(activeFile.buffer, p, 1.0);
          if (alive) setRenderedPages((prev) => ({ ...prev, [p]: res.dataUrl }));
        } catch {
          // ignore
        }
      }
      if (alive) setIsLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [activeFile?.id, activeFile?.buffer, pagesKey]);

  const isFullscreen = viewerPrefs.pageMode === "FullScreen";
  const showMenuBar = !isFullscreen && !viewerPrefs.hideMenubar;
  const showToolbar = !isFullscreen && !viewerPrefs.hideToolbar;
  const showSidebar =
    !isFullscreen &&
    !viewerPrefs.hideWindowUI &&
    viewerPrefs.pageMode !== "UseNone";

  const displayTitleText =
    viewerPrefs.displayDocTitle && viewerPrefs.documentTitle.trim()
      ? viewerPrefs.documentTitle.trim()
      : activeFile?.name || "document.pdf";

  const zoomLabel =
    viewerPrefs.zoomMode === "fit-page"
      ? "Fit Page"
      : viewerPrefs.zoomMode === "fit-width"
        ? "Fit Width"
        : viewerPrefs.zoomMode === "fit-height"
          ? "Fit Height"
          : viewerPrefs.zoomMode === "actual-size"
            ? "100%"
            : viewerPrefs.zoomMode === "custom"
              ? `${viewerPrefs.customZoomPercent}%`
              : "Auto";

  // Simulated page display width inside reader viewport based on zoomMode
  const simPageWClass =
    viewerPrefs.zoomMode === "fit-width"
      ? isTwoPageLayout
        ? "w-[47%]"
        : "w-[88%]"
      : viewerPrefs.zoomMode === "custom"
        ? viewerPrefs.customZoomPercent >= 140
          ? isTwoPageLayout
            ? "w-[48%]"
            : "w-[94%]"
          : viewerPrefs.customZoomPercent <= 70
            ? isTwoPageLayout
              ? "w-[30%]"
              : "w-[45%]"
            : isTwoPageLayout
              ? "w-[42%]"
              : "w-[68%]"
        : isTwoPageLayout
          ? "w-[42%]"
          : "w-[62%]";

  // Compute displayed spread pages honoring cover page + R2L reading order
  const viewportPages = useMemo(() => {
    if (!isTwoPageLayout) {
      return isContinuous && safeInitPage + 1 <= totalPages
        ? [safeInitPage, safeInitPage + 1]
        : [safeInitPage];
    }
    if (isCoverSpread && safeInitPage === 1) {
      return [1]; // Cover sits alone on opening page
    }
    const pair = [safeInitPage];
    if (safeInitPage + 1 <= totalPages) pair.push(safeInitPage + 1);
    return viewerPrefs.direction === "R2L" ? [...pair].reverse() : pair;
  }, [isTwoPageLayout, isContinuous, isCoverSpread, safeInitPage, totalPages, viewerPrefs.direction]);

  // Active ISO flags for summary pills
  const activeFlags = [
    viewerPrefs.hideToolbar && "HideToolbar",
    viewerPrefs.hideMenubar && "HideMenubar",
    viewerPrefs.hideWindowUI && "HideWindowUI",
    viewerPrefs.fitWindow && "FitWindow",
    viewerPrefs.centerWindow && "CenterWindow",
    viewerPrefs.displayDocTitle && "DisplayDocTitle",
    viewerPrefs.pickTrayByPDFSize && "PickTrayByPDFSize",
  ].filter(Boolean) as string[];

  return (
    <div className="flex flex-col gap-3">
      {/* Multi-PDF File Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-secondary/25 p-2">
        <div className="flex items-center gap-1.5 overflow-x-auto flex-1 min-w-0 py-0.5">
          {files.map((f, idx) => {
            const active = idx === activeFileIndex;
            return (
              <div
                key={f.id}
                onClick={() => setActiveFileIndex(idx)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer shrink-0 max-w-[200px] ${
                  active
                    ? "border-[#ff5500] bg-[#ff5500]/12 text-[#ff5500]"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                <FileText className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{f.name}</span>
                {files.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setFiles((prev) => {
                        const next = prev.filter((_, i) => i !== idx);
                        if (activeFileIndex >= next.length) {
                          setActiveFileIndex(Math.max(0, next.length - 1));
                        }
                        return next;
                      });
                    }}
                    className="p-0.5 rounded hover:bg-destructive/15 hover:text-destructive cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1 rounded-xl border border-border bg-card hover:border-[#ff5500] hover:text-[#ff5500] px-2.5 py-1.5 text-[11px] font-extrabold text-foreground transition cursor-pointer shrink-0"
        >
          <FilePlus className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>Add PDFs</span>
        </button>
      </div>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5500]" />
          <h3 className="font-display font-extrabold uppercase text-xs tracking-wider text-foreground">
            LIVE INITIAL-VIEW READER SIMULATOR
          </h3>
          <span className="rounded-full bg-[#ff5500]/12 border border-[#ff5500]/30 px-2 py-0.5 text-[10px] font-extrabold text-[#ff5500]">
            Opens on P.{safeInitPage} • {zoomLabel}
          </span>
        </div>

        <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-muted-foreground">
          <Monitor className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>
            {isInspectingViewerPrefs
              ? "Inspecting catalog..."
              : inspectedViewerPrefs?.hasExistingPreferences
                ? "Loaded Existing Prefs"
                : "ISO 32000-1 Standard"}
          </span>
        </span>
      </div>

      {/* SIMULATED PDF READER WINDOW */}
      <div
        className={`rounded-2xl border overflow-hidden shadow-xl transition-all ${
          isFullscreen
            ? "border-[#ff5500] bg-neutral-950"
            : "border-border bg-neutral-200/80 dark:bg-[#0d0d11]"
        }`}
      >
        {/* 1. Simulated OS Window Title Bar */}
        {!isFullscreen ? (
          <div className="flex items-center justify-between gap-2 bg-card border-b border-border px-3 py-2">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-400/90" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400/90" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/90" />
            </div>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[11px] font-extrabold text-foreground truncate max-w-[260px]">
                {displayTitleText}
              </span>
              {viewerPrefs.displayDocTitle && (
                <span className="rounded bg-[#ff5500]/12 px-1.5 py-0.2 text-[9px] font-black text-[#ff5500] shrink-0">
                  DOC TITLE
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 text-[9.5px] font-mono text-muted-foreground">
              {viewerPrefs.centerWindow && (
                <span className="rounded bg-secondary px-1.5 py-0.5 font-bold">Centered</span>
              )}
              {viewerPrefs.fitWindow && (
                <span className="rounded bg-secondary px-1.5 py-0.5 font-bold">FitWin</span>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 bg-[#ff5500] text-white px-3 py-1.5 text-[10.5px] font-extrabold">
            <span className="inline-flex items-center gap-1.5">
              <Maximize2 className="h-3 w-3" />
              FULLSCREEN PRESENTATION MODE — {displayTitleText}
            </span>
            <span className="font-mono opacity-90">ESC → {viewerPrefs.nonFullScreenPageMode}</span>
          </div>
        )}

        {/* 2. Simulated Application Menu Bar */}
        {showMenuBar && (
          <div className="flex items-center gap-3.5 bg-secondary/70 border-b border-border px-3 py-1 text-[10px] font-bold text-muted-foreground select-none">
            <span>File</span>
            <span>Edit</span>
            <span>View</span>
            <span>Document</span>
            <span>Window</span>
            <span>Help</span>
          </div>
        )}

        {/* 3. Simulated Reader Toolbar */}
        {showToolbar && (
          <div className="flex items-center justify-between gap-2 bg-card/90 border-b border-border px-3 py-1.5 text-[10px] font-mono text-muted-foreground select-none">
            <div className="flex items-center gap-2">
              <span className="rounded-md border border-border bg-background px-2 py-0.5 font-bold text-foreground">
                Page {safeInitPage} / {totalPages}
              </span>
              <span className="rounded-md border border-border bg-background px-2 py-0.5 font-bold text-[#ff5500]">
                {zoomLabel}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-secondary px-1.5 py-0.5 font-bold">
                {viewerPrefs.pageLayout}
              </span>
              <span className="rounded-md bg-secondary px-1.5 py-0.5 font-bold">
                {viewerPrefs.direction}
              </span>
              <Printer className="h-3.5 w-3.5 text-muted-foreground" />
            </div>
          </div>
        )}

        {/* 4. Simulated Reader Body (Optional Navigation Panel + Page Viewport) */}
        <div className="flex min-h-[385px] max-h-[460px] overflow-hidden">
          {/* Dynamic Navigation Sidebar */}
          {showSidebar && (
            <div className="w-[122px] shrink-0 border-r border-border bg-card/95 p-2 overflow-y-auto space-y-2 hidden sm:block">
              <div className="flex items-center gap-1.5 text-[9.5px] font-black uppercase tracking-wider text-[#ff5500] border-b border-border pb-1.5">
                {viewerPrefs.pageMode === "UseOutlines" ? (
                  <>
                    <Bookmark className="h-3 w-3" /> Bookmarks
                  </>
                ) : viewerPrefs.pageMode === "UseThumbs" ? (
                  <>
                    <BookOpen className="h-3 w-3" /> Thumbnails
                  </>
                ) : viewerPrefs.pageMode === "UseOC" ? (
                  <>
                    <Layers className="h-3 w-3" /> Layers
                  </>
                ) : (
                  <>
                    <Paperclip className="h-3 w-3" /> Attachments
                  </>
                )}
              </div>

              {viewerPrefs.pageMode === "UseThumbs" ? (
                <div className="space-y-1.5">
                  {Array.from({ length: Math.min(4, totalPages) }, (_, i) => i + 1).map((p) => (
                    <div
                      key={p}
                      className={`rounded-lg border p-1 bg-background ${
                        p === safeInitPage ? "border-[#ff5500] ring-1 ring-[#ff5500]" : "border-border"
                      }`}
                    >
                      <div className="aspect-[3/4] w-full bg-white rounded overflow-hidden flex items-center justify-center">
                        {renderedPages[p] ? (
                          <img src={renderedPages[p]} alt={`P.${p}`} className="w-full h-full object-contain" />
                        ) : (
                          <span className="text-[9px] text-muted-foreground">{p}</span>
                        )}
                      </div>
                      <div className="text-center text-[9px] font-mono font-bold text-muted-foreground mt-0.5">
                        P.{p}
                      </div>
                    </div>
                  ))}
                </div>
              ) : viewerPrefs.pageMode === "UseOutlines" ? (
                <div className="space-y-1.5 text-[10px] font-semibold text-muted-foreground">
                  <div className="rounded bg-[#ff5500]/10 text-[#ff5500] px-1.5 py-1 font-bold">
                    1. Cover / Intro
                  </div>
                  <div className="px-1.5 py-0.5">2. Main Content</div>
                  <div className="pl-3 py-0.5 text-[9.5px] opacity-75">• Section 2.1</div>
                  <div className="px-1.5 py-0.5">3. Summary</div>
                </div>
              ) : viewerPrefs.pageMode === "UseOC" ? (
                <div className="space-y-1.5 text-[10px] font-semibold text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-sm bg-[#ff5500]" />
                    <span>Base Artwork</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-sm bg-emerald-500" />
                    <span>Annotations</span>
                  </div>
                </div>
              ) : (
                <div className="text-[10px] text-muted-foreground py-2">
                  Embedded files panel opens automatically.
                </div>
              )}
            </div>
          )}

          {/* Simulated Page Stage */}
          <div
            className={`flex-1 p-5 flex items-center justify-center ${
              viewerPrefs.hideWindowUI ? "overflow-hidden" : "overflow-auto"
            }`}
          >
            {isLoading && !renderedPages[safeInitPage] ? (
              <div className="flex flex-col items-center gap-2 text-muted-foreground">
                <Loader2 className="h-6 w-6 animate-spin text-[#ff5500]" />
                <span className="text-xs font-bold">Rendering Initial View...</span>
              </div>
            ) : (
              <div
                className={`w-full flex items-center justify-center ${
                  isTwoPageLayout ? "flex-row gap-3" : "flex-col gap-3"
                }`}
              >
                {viewportPages.map((pNum) => (
                  <div
                    key={pNum}
                    className={`relative bg-white shadow-2xl border border-neutral-300 dark:border-neutral-700 overflow-hidden transition-all ${simPageWClass}`}
                  >
                    {renderedPages[pNum] ? (
                      <img
                        src={renderedPages[pNum]}
                        alt={`Page ${pNum}`}
                        draggable={false}
                        className="w-full h-auto block select-none"
                      />
                    ) : (
                      <div className="h-[260px] flex items-center justify-center text-xs text-muted-foreground">
                        Page {pNum}
                      </div>
                    )}
                    <span className="absolute bottom-1.5 right-1.5 rounded bg-black/75 text-white px-1.5 py-0.5 text-[9px] font-mono font-bold">
                      P.{pNum}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Live PDF Catalog Dictionary Pill Strip */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3 space-y-1.5">
        <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-muted-foreground">
          <span>Catalog Entries to Write (ISO 32000-1)</span>
          <span className="font-mono text-[#ff5500]">
            Print: {viewerPrefs.printScaling}
            {viewerPrefs.duplex !== "Default" ? ` • ${viewerPrefs.duplex}` : ""}
            {viewerPrefs.numCopies > 1 ? ` • ${viewerPrefs.numCopies}×` : ""}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <span className="rounded-lg border border-border bg-card px-2 py-0.5 text-[10px] font-mono font-bold text-foreground">
            /PageLayout /{viewerPrefs.pageLayout}
          </span>
          <span className="rounded-lg border border-border bg-card px-2 py-0.5 text-[10px] font-mono font-bold text-foreground">
            /PageMode /{viewerPrefs.pageMode}
          </span>
          <span className="rounded-lg border border-border bg-card px-2 py-0.5 text-[10px] font-mono font-bold text-foreground">
            /Direction /{viewerPrefs.direction}
          </span>
          {viewerPrefs.zoomMode !== "default" && (
            <span className="rounded-lg border border-[#ff5500]/30 bg-[#ff5500]/10 px-2 py-0.5 text-[10px] font-mono font-bold text-[#ff5500]">
              /OpenAction P.{safeInitPage} ({zoomLabel})
            </span>
          )}
          {activeFlags.map((flag) => (
            <span
              key={flag}
              className="rounded-lg border border-border bg-card px-2 py-0.5 text-[10px] font-mono font-bold text-muted-foreground"
            >
              /{flag} true
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ViewerPreferencesSettingsPanel({
  activeFile,
  viewerPrefs,
  setViewerPrefs,
  inspectedViewerPrefs,
}: ViewerPreferencesStudioProps) {
  const totalPages = Math.max(1, activeFile?.pageCount || inspectedViewerPrefs?.pageCount || 1);
  const patch = (next: Partial<PdfViewerPreferencesOptions>) =>
    setViewerPrefs((prev) => ({ ...prev, ...next }));

  return (
    <div className="space-y-3.5 max-h-[660px] overflow-y-auto custom-scrollbar pr-1">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-muted-foreground">
          <Settings2 className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>Viewer Preferences</span>
        </div>
        <button
          type="button"
          onClick={() =>
            setViewerPrefs({
              ...DEFAULT_VIEWER_PREFERENCES,
              documentTitle: inspectedViewerPrefs?.existingTitle || "",
            })
          }
          className="inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground hover:text-[#ff5500] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* 1. QUICK PRESETS */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3 space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
          <Sparkles className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>1-Click Initial View Presets</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {VIEWER_PREFERENCES_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => patch(preset.patch)}
              className="rounded-xl border border-border bg-card hover:border-[#ff5500] hover:bg-[#ff5500]/5 p-2 text-left transition cursor-pointer"
            >
              <div className="text-[11px] font-extrabold text-foreground">{preset.label}</div>
              <div className="text-[9.5px] text-muted-foreground leading-tight mt-0.5">{preset.sub}</div>
            </button>
          ))}
        </div>
      </div>

      {/* 2. INITIAL VIEW & MAGNIFICATION */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3 space-y-2.5">
        <span className="text-xs font-extrabold text-foreground block">Initial View &amp; Layout</span>

        <div className="space-y-1">
          <label className="text-[10.5px] font-bold text-muted-foreground block">
            Navigation Panel (/PageMode)
          </label>
          <ThemedSelect
            value={viewerPrefs.pageMode}
            onChange={(e) => patch({ pageMode: e.target.value as PdfPageMode })}
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-foreground"
          >
            <option value="UseNone">Page Only (No Sidebar)</option>
            <option value="UseOutlines">Bookmarks Panel &amp; Page</option>
            <option value="UseThumbs">Pages Thumbnail Panel &amp; Page</option>
            <option value="FullScreen">Fullscreen Presentation Mode</option>
            <option value="UseOC">Layers (OCG) Panel &amp; Page</option>
            <option value="UseAttachments">Attachments Panel &amp; Page</option>
          </ThemedSelect>
        </div>

        {viewerPrefs.pageMode === "FullScreen" && (
          <div className="space-y-1">
            <label className="text-[10.5px] font-bold text-muted-foreground block">
              Panel After Exiting Fullscreen
            </label>
            <ThemedSelect
              value={viewerPrefs.nonFullScreenPageMode}
              onChange={(e) =>
                patch({ nonFullScreenPageMode: e.target.value as PdfNonFullScreenMode })
              }
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-foreground"
            >
              <option value="UseNone">Page Only</option>
              <option value="UseOutlines">Bookmarks Panel</option>
              <option value="UseThumbs">Thumbnails Panel</option>
              <option value="UseOC">Layers Panel</option>
            </ThemedSelect>
          </div>
        )}

        <div className="space-y-1">
          <label className="text-[10.5px] font-bold text-muted-foreground block">
            Page Layout (/PageLayout)
          </label>
          <ThemedSelect
            value={viewerPrefs.pageLayout}
            onChange={(e) => patch({ pageLayout: e.target.value as PdfPageLayout })}
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-foreground"
          >
            <option value="SinglePage">Single Page</option>
            <option value="OneColumn">Single Page Continuous</option>
            <option value="TwoPageLeft">Two-Up (Facing Spread)</option>
            <option value="TwoColumnLeft">Two-Up Continuous</option>
            <option value="TwoPageRight">Two-Up Cover Page (Book Spread)</option>
            <option value="TwoColumnRight">Two-Up Continuous (Cover Page)</option>
          </ThemedSelect>
        </div>

        <div className="grid grid-cols-12 gap-2">
          <div className="col-span-8 space-y-1">
            <label className="text-[10.5px] font-bold text-muted-foreground block">
              Default Zoom (/OpenAction)
            </label>
            <ThemedSelect
              value={viewerPrefs.zoomMode}
              onChange={(e) => patch({ zoomMode: e.target.value as PdfInitialZoomMode })}
              className="w-full rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-bold text-foreground"
            >
              <option value="default">Reader Default</option>
              <option value="fit-page">Fit Page</option>
              <option value="fit-width">Fit Width</option>
              <option value="fit-height">Fit Height</option>
              <option value="actual-size">Actual Size (100%)</option>
              <option value="custom">Custom Zoom %</option>
            </ThemedSelect>
          </div>
          <div className="col-span-4 space-y-1">
            <label className="text-[10.5px] font-bold text-muted-foreground block">Open Page</label>
            <input
              type="number"
              min={1}
              max={totalPages}
              value={viewerPrefs.initialPage}
              onChange={(e) =>
                patch({
                  initialPage: Math.max(1, Math.min(totalPages, Number(e.target.value) || 1)),
                })
              }
              className="w-full rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-mono font-bold text-foreground outline-none focus:border-[#ff5500]"
            />
          </div>
        </div>

        {viewerPrefs.zoomMode === "custom" && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10.5px] font-bold">
              <span className="text-muted-foreground">Custom Initial Magnification</span>
              <span className="font-mono text-[#ff5500]">{viewerPrefs.customZoomPercent}%</span>
            </div>
            <input
              type="range"
              min={25}
              max={400}
              step={5}
              value={viewerPrefs.customZoomPercent}
              onChange={(e) => patch({ customZoomPercent: Number(e.target.value) })}
              className="w-full accent-[#ff5500]"
            />
          </div>
        )}

        <div className="space-y-1">
          <label className="text-[10.5px] font-bold text-muted-foreground block">
            Reading Direction (Binding)
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: "L2R", label: "Left → Right (Standard)" },
                { id: "R2L", label: "Right → Left (RTL / Manga)" },
              ] as Array<{ id: PdfReadingDirection; label: string }>
            ).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => patch({ direction: d.id })}
                className={`rounded-xl border py-1.5 text-[10.5px] font-bold transition cursor-pointer ${
                  viewerPrefs.direction === d.id
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3. WINDOW & INTERFACE VISIBILITY */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3 space-y-2">
        <span className="text-xs font-extrabold text-foreground block">Window &amp; UI Controls</span>

        {(
          [
            {
              key: "displayDocTitle",
              title: "Display Document Title",
              sub: "Show metadata title instead of filename in window bar",
            },
            {
              key: "hideToolbar",
              title: "Hide Reader Toolbar",
              sub: "Conceals zoom, save & annotation toolbars on open",
            },
            {
              key: "hideMenubar",
              title: "Hide Menu Bar",
              sub: "Hides File / Edit / View top application menu",
            },
            {
              key: "hideWindowUI",
              title: "Hide Window UI & Scrollbars",
              sub: "Clean frameless canvas without scrollbars",
            },
            {
              key: "fitWindow",
              title: "Resize Window to First Page",
              sub: "Auto-fits reader window to page dimensions",
            },
            {
              key: "centerWindow",
              title: "Center Window on Screen",
              sub: "Positions reader centered on desktop display",
            },
          ] as const
        ).map((item) => (
          <label key={item.key} className="flex items-center justify-between gap-2 cursor-pointer">
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-foreground">{item.title}</div>
              <div className="text-[9.5px] text-muted-foreground">{item.sub}</div>
            </div>
            <input
              type="checkbox"
              checked={viewerPrefs[item.key]}
              onChange={(e) => patch({ [item.key]: e.target.checked })}
              className="h-4 w-4 accent-[#ff5500] cursor-pointer shrink-0"
            />
          </label>
        ))}

        {viewerPrefs.displayDocTitle && (
          <div className="pt-1 space-y-1">
            <label className="text-[10px] font-bold text-muted-foreground block">
              Window Bar Document Title (Optional)
            </label>
            <input
              type="text"
              value={viewerPrefs.documentTitle}
              onChange={(e) => patch({ documentTitle: e.target.value })}
              placeholder={activeFile?.name.replace(/\.pdf$/i, "") || "Enter document title"}
              className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-bold text-foreground outline-none focus:border-[#ff5500]"
            />
          </div>
        )}
      </div>

      {/* 4. PRINT DIALOG DEFAULTS */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
          <Printer className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>Print Dialog Defaults</span>
        </div>

        <div className="grid grid-cols-12 gap-2">
          <div className="col-span-7 space-y-1">
            <label className="text-[10.5px] font-bold text-muted-foreground block">Print Scaling</label>
            <ThemedSelect
              value={viewerPrefs.printScaling}
              onChange={(e) => patch({ printScaling: e.target.value as PdfPrintScaling })}
              className="w-full rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-bold text-foreground"
            >
              <option value="AppDefault">App Default</option>
              <option value="None">None (Actual 100%)</option>
            </ThemedSelect>
          </div>
          <div className="col-span-5 space-y-1">
            <label className="text-[10.5px] font-bold text-muted-foreground block">Copies</label>
            <input
              type="number"
              min={1}
              max={99}
              value={viewerPrefs.numCopies}
              onChange={(e) =>
                patch({ numCopies: Math.max(1, Math.min(99, Number(e.target.value) || 1)) })
              }
              className="w-full rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-mono font-bold text-foreground outline-none focus:border-[#ff5500]"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[10.5px] font-bold text-muted-foreground block">Duplex Mode</label>
          <ThemedSelect
            value={viewerPrefs.duplex}
            onChange={(e) => patch({ duplex: e.target.value as PdfDuplexMode })}
            className="w-full rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-bold text-foreground"
          >
            <option value="Default">Printer Default</option>
            <option value="Simplex">Simplex (Single-Sided)</option>
            <option value="DuplexFlipLongEdge">Duplex — Flip Long Edge (Book)</option>
            <option value="DuplexFlipShortEdge">Duplex — Flip Short Edge (Notepad)</option>
          </ThemedSelect>
        </div>

        <label className="flex items-center justify-between gap-2 cursor-pointer pt-0.5">
          <div>
            <div className="text-[11px] font-bold text-foreground">Pick Paper Tray by PDF Size</div>
            <div className="text-[9.5px] text-muted-foreground">Auto-selects printer tray per page dimensions</div>
          </div>
          <input
            type="checkbox"
            checked={viewerPrefs.pickTrayByPDFSize}
            onChange={(e) => patch({ pickTrayByPDFSize: e.target.checked })}
            className="h-4 w-4 accent-[#ff5500] cursor-pointer shrink-0"
          />
        </label>
      </div>
    </div>
  );
}
