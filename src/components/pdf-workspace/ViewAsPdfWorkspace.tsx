// Universal "View as PDF" Interactive Reader Studio
// Opens ANY file type (PDF, Word, Excel, PowerPoint, Images, Markdown, HTML, CSV, JSON, Text, Code, EPUB, RTF, OpenDocument)
// inside a full-featured in-browser PDF viewer with thumbnails, single/spread/continuous views, zoom, rotate, search, print & download.
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Download,
  ExternalLink,
  FileImage,
  FilePlus,
  FileSpreadsheet,
  FileText,
  Loader2,
  Maximize2,
  Minimize2,
  PanelLeft,
  Printer,
  RotateCw,
  ScrollText,
  Search,
  Sparkles,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { renderPdfPage, getPdfJs } from "@/lib/pdf-preview";

export interface UploadedFileLite {
  id: string;
  name: string;
  size: number;
  buffer: ArrayBuffer;
  pageCount?: number | undefined;
}

export interface ViewAsPdfRenderedEntry {
  pdfBuffer: ArrayBuffer;
  pageCount: number;
  sourceExt: string;
  sourceCategory: "pdf" | "image" | "word" | "excel" | "powerpoint" | "text" | "document";
  sourceLabel: string;
  isConverted: boolean;
  isConverting: boolean;
  error?: string | undefined;
}

export interface ViewAsPdfLayoutOptions {
  pageSize: "a4" | "letter" | "fit";
  orientation: "portrait" | "landscape";
}

export const DEFAULT_VIEW_AS_PDF_LAYOUT: ViewAsPdfLayoutOptions = {
  pageSize: "a4",
  orientation: "portrait",
};

export interface ViewAsPdfStudioProps {
  files: UploadedFileLite[];
  setFiles: React.Dispatch<React.SetStateAction<any[]>>;
  activeFile: UploadedFileLite | null;
  activeFileIndex: number;
  setActiveFileIndex: React.Dispatch<React.SetStateAction<number>>;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  viewAsPdfEntries: Record<string, ViewAsPdfRenderedEntry>;
  viewAsPdfLayout: ViewAsPdfLayoutOptions;
  setViewAsPdfLayout: React.Dispatch<React.SetStateAction<ViewAsPdfLayoutOptions>>;
}

export function detectSourceFormatInfo(fileName: string, mimeType?: string): {
  ext: string;
  category: ViewAsPdfRenderedEntry["sourceCategory"];
  label: string;
} {
  const ext = (fileName.split(".").pop() || "").toLowerCase();
  const mime = (mimeType || "").toLowerCase();
  if (ext === "pdf" || mime === "application/pdf") {
    return { ext: "PDF", category: "pdf", label: "PDF Document" };
  }
  if (
    mime.startsWith("image/") ||
    ["png", "jpg", "jpeg", "jfif", "webp", "gif", "avif", "ico", "heic", "heif", "svg", "tif", "tiff", "bmp"].includes(ext)
  ) {
    return { ext: (ext || "IMG").toUpperCase(), category: "image", label: `${(ext || "Image").toUpperCase()} Image` };
  }
  if (ext === "docx" || ext === "doc" || ext === "odt" || ext === "rtf") {
    return { ext: ext.toUpperCase(), category: "word", label: `${ext.toUpperCase()} Document` };
  }
  if (ext === "xlsx" || ext === "xls" || ext === "csv" || ext === "tsv" || ext === "ods") {
    return { ext: ext.toUpperCase(), category: "excel", label: `${ext.toUpperCase()} Spreadsheet` };
  }
  if (ext === "pptx" || ext === "ppt" || ext === "odp") {
    return { ext: ext.toUpperCase(), category: "powerpoint", label: `${ext.toUpperCase()} Presentation` };
  }
  if (
    ["txt", "md", "markdown", "json", "xml", "html", "htm", "css", "js", "ts", "tsx", "jsx", "py", "sql", "yaml", "yml", "log", "tex", "ini", "sh"].includes(ext)
  ) {
    return { ext: ext.toUpperCase(), category: "text", label: `${ext.toUpperCase()} Text / Code` };
  }
  return {
    ext: (ext || "FILE").toUpperCase(),
    category: "document",
    label: ext ? `${ext.toUpperCase()} File` : "Document File",
  };
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}

function triggerDownloadPdf(buffer: ArrayBuffer, originalName: string) {
  const baseName = originalName.replace(/\.[^.]+$/, "") || "document";
  const blob = new Blob([buffer], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = originalName.toLowerCase().endsWith(".pdf") ? originalName : `${baseName}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function triggerOpenPdfInNewTab(buffer: ArrayBuffer) {
  const blob = new Blob([buffer], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank", "noopener,noreferrer");
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function triggerPrintPdf(buffer: ArrayBuffer) {
  const blob = new Blob([buffer], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.src = url;
  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      window.open(url, "_blank", "noopener,noreferrer");
    }
    setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      URL.revokeObjectURL(url);
    }, 60_000);
  };
  document.body.appendChild(iframe);
}

type ReaderViewMode = "single" | "spread" | "continuous";

export function ViewAsPdfPreviewPanel({
  files = [],
  setFiles,
  activeFile,
  activeFileIndex,
  setActiveFileIndex,
  fileInputRef,
  viewAsPdfEntries,
}: ViewAsPdfStudioProps) {
  const activeEntry = activeFile ? viewAsPdfEntries[activeFile.id] : undefined;
  const pdfBuffer = activeEntry?.pdfBuffer ?? null;
  const totalPages = Math.max(1, activeEntry?.pageCount || activeFile?.pageCount || 1);

  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState<ReaderViewMode>("single");
  const [zoomPercent, setZoomPercent] = useState(100);
  const [viewRotation, setViewRotation] = useState<0 | 90 | 180 | 270>(0);
  const [showSidebar, setShowSidebar] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Page rendered image cache: pageNum -> dataUrl
  const [renderedPages, setRenderedPages] = useState<Record<number, string>>({});
  const [thumbPages, setThumbPages] = useState<Record<number, string>>({});
  const [isRenderingActive, setIsRenderingActive] = useState(false);

  // Document text search
  const [searchQuery, setSearchQuery] = useState("");
  const [pageTexts, setPageTexts] = useState<Record<number, string>>({});
  const [matchCursor, setMatchCursor] = useState(0);

  const safePage = Math.max(1, Math.min(totalPages, currentPage));
  const lastBufferRef = useRef<ArrayBuffer | null>(null);

  // Reset caches when active PDF buffer changes
  useEffect(() => {
    if (lastBufferRef.current !== pdfBuffer) {
      lastBufferRef.current = pdfBuffer;
      setRenderedPages({});
      setThumbPages({});
      setPageTexts({});
      setCurrentPage(1);
      setMatchCursor(0);
    }
  }, [pdfBuffer]);

  // Extract searchable text across all pages in background
  useEffect(() => {
    if (!pdfBuffer) return;
    let alive = true;
    (async () => {
      try {
        const pdfjs = await getPdfJs();
        const loadingTask = pdfjs.getDocument({ data: pdfBuffer.slice(0) });
        const pdf = await loadingTask.promise;
        const limit = Math.min(pdf.numPages, 60);
        const texts: Record<number, string> = {};
        for (let p = 1; p <= limit; p++) {
          if (!alive) break;
          const pg = await pdf.getPage(p);
          const tc = await pg.getTextContent();
          texts[p] = tc.items
            .map((it: any) => (typeof it?.str === "string" ? it.str : ""))
            .join(" ");
        }
        if (alive) setPageTexts(texts);
        (pdf as unknown as { destroy?: () => void }).destroy?.();
      } catch {
        // ignore search extraction errors
      }
    })();
    return () => {
      alive = false;
    };
  }, [pdfBuffer]);

  const matchingPages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const hits: number[] = [];
    for (let p = 1; p <= totalPages; p++) {
      if ((pageTexts[p] || "").toLowerCase().includes(q)) {
        hits.push(p);
      }
    }
    return hits;
  }, [searchQuery, pageTexts, totalPages]);

  const handleJumpMatch = (delta: 1 | -1) => {
    if (matchingPages.length === 0) return;
    const nextIdx = (matchCursor + delta + matchingPages.length) % matchingPages.length;
    setMatchCursor(nextIdx);
    setCurrentPage(matchingPages[nextIdx]!);
  };

  // Determine pages visible right now
  const visiblePageNums = useMemo(() => {
    if (viewMode === "continuous") {
      const cap = Math.min(totalPages, 25);
      return Array.from({ length: cap }, (_, i) => i + 1);
    }
    if (viewMode === "spread") {
      const list = [safePage];
      if (safePage + 1 <= totalPages) list.push(safePage + 1);
      return list;
    }
    return [safePage];
  }, [viewMode, safePage, totalPages]);

  // Render visible pages at high fidelity
  const renderKey = visiblePageNums.join(",");
  useEffect(() => {
    if (!pdfBuffer) return;
    let alive = true;
    const scale = zoomPercent > 150 ? 1.9 : 1.45;
    const missing = visiblePageNums.filter((p) => !renderedPages[p]);
    if (missing.length === 0) return;

    setIsRenderingActive(true);
    (async () => {
      for (const p of missing) {
        if (!alive) break;
        try {
          const res = await renderPdfPage(pdfBuffer, p, scale);
          if (alive) {
            setRenderedPages((prev) => ({ ...prev, [p]: res.dataUrl }));
          }
        } catch {
          // ignore
        }
      }
      if (alive) setIsRenderingActive(false);
    })();
    return () => {
      alive = false;
    };
  }, [pdfBuffer, renderKey, zoomPercent > 150]);

  // Render sidebar thumbnails progressively (up to 30 pages)
  useEffect(() => {
    if (!pdfBuffer || !showSidebar) return;
    let alive = true;
    const cap = Math.min(totalPages, 30);
    (async () => {
      for (let p = 1; p <= cap; p++) {
        if (!alive) break;
        if (thumbPages[p]) continue;
        try {
          const res = await renderPdfPage(pdfBuffer, p, 0.35);
          if (alive) {
            setThumbPages((prev) => ({ ...prev, [p]: res.dataUrl }));
          }
        } catch {
          // ignore
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [pdfBuffer, showSidebar, totalPages]);

  const handleWheelZoom = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    setZoomPercent((z) => Math.max(50, Math.min(250, z + (e.deltaY < 0 ? 25 : -25))));
  };

  const pageWidthPx = Math.round(((viewMode === "spread" ? 310 : 520) * zoomPercent) / 100);

  const readerBody = (
    <div className={`flex flex-col gap-3 ${isFullscreen ? "h-full" : ""}`}>
      {/* File Switcher Tabs (Supports multiple files of any type!) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-secondary/25 p-2">
        <div className="flex items-center gap-1.5 overflow-x-auto flex-1 min-w-0 py-0.5">
          {files.map((f, idx) => {
            const active = idx === activeFileIndex;
            const entry = viewAsPdfEntries[f.id];
            const fmt = detectSourceFormatInfo(f.name);
            return (
              <div
                key={f.id}
                onClick={() => setActiveFileIndex(idx)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer shrink-0 max-w-[230px] ${
                  active
                    ? "border-[#ff5500] bg-[#ff5500]/12 text-[#ff5500]"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                <span className="rounded bg-foreground/10 px-1 py-0.2 text-[9px] font-mono font-black uppercase shrink-0">
                  {entry?.isConverted ? `${fmt.ext}→PDF` : fmt.ext}
                </span>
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
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff5500] hover:bg-[#e04b00] text-white px-3 py-1.5 text-[11px] font-extrabold shadow-sm transition cursor-pointer shrink-0"
        >
          <FilePlus className="h-3.5 w-3.5" />
          <span>Open Any File</span>
        </button>
      </div>

      {/* Pro PDF Reader Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card px-3 py-2">
        {/* Left: Sidebar toggle + View Modes + Page Nav */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setShowSidebar((s) => !s)}
            title="Toggle Page Thumbnails"
            className={`p-1.5 rounded-xl border transition cursor-pointer ${
              showSidebar
                ? "border-[#ff5500] bg-[#ff5500]/12 text-[#ff5500]"
                : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"
            }`}
          >
            <PanelLeft className="h-3.5 w-3.5" />
          </button>

          <div className="flex items-center rounded-xl border border-border bg-secondary/50 p-0.5">
            {(
              [
                { id: "single", icon: BookOpen, title: "Single Page" },
                { id: "spread", icon: Columns2, title: "2-Page Spread" },
                { id: "continuous", icon: ScrollText, title: "Continuous Scroll" },
              ] as const
            ).map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  title={m.title}
                  onClick={() => setViewMode(m.id)}
                  className={`p-1.5 rounded-lg transition cursor-pointer ${
                    viewMode === m.id
                      ? "bg-[#ff5500] text-white shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              );
            })}
          </div>

          <div className="flex items-center rounded-xl border border-border bg-secondary/50 p-0.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - (viewMode === "spread" ? 2 : 1)))}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="px-2 text-[11px] font-mono font-bold text-foreground">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + (viewMode === "spread" ? 2 : 1)))}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Center: Search in Document */}
        <div className="flex items-center gap-1 rounded-xl border border-border bg-background px-2 py-1 min-w-[160px] max-w-[230px] flex-1">
          <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setMatchCursor(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && matchingPages.length > 0) {
                handleJumpMatch(e.shiftKey ? -1 : 1);
              }
            }}
            placeholder="Search text..."
            className="w-full bg-transparent text-[11px] font-semibold text-foreground placeholder:text-muted-foreground outline-none"
          />
          {searchQuery && (
            <div className="flex items-center gap-0.5 shrink-0">
              <span className="text-[10px] font-mono font-extrabold text-[#ff5500] px-1">
                {matchingPages.length > 0 ? `${matchCursor + 1}/${matchingPages.length}` : "0"}
              </span>
              {matchingPages.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleJumpMatch(1)}
                  title="Next match"
                  className="p-0.5 rounded hover:bg-secondary text-foreground cursor-pointer"
                >
                  <ChevronRight className="h-3 w-3" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="p-0.5 rounded hover:bg-secondary text-muted-foreground cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>

        {/* Right: Zoom, Rotate, Print, Download, Fullscreen */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="flex items-center rounded-xl border border-border bg-secondary/50 p-0.5">
            <button
              type="button"
              disabled={zoomPercent <= 50}
              onClick={() => setZoomPercent((z) => Math.max(50, z - 25))}
              title="Zoom Out"
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoomPercent(100)}
              title="Reset Zoom"
              className="px-1.5 text-[11px] font-mono font-extrabold text-foreground hover:text-[#ff5500] cursor-pointer"
            >
              {zoomPercent}%
            </button>
            <button
              type="button"
              disabled={zoomPercent >= 250}
              onClick={() => setZoomPercent((z) => Math.min(250, z + 25))}
              title="Zoom In"
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setViewRotation((r) => (((r + 90) % 360) as 0 | 90 | 180 | 270))}
            title={`Rotate View (${viewRotation}°)`}
            className="p-1.5 rounded-xl border border-border bg-secondary/40 text-muted-foreground hover:border-[#ff5500] hover:text-[#ff5500] transition cursor-pointer"
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>

          {pdfBuffer && activeFile && (
            <>
              <button
                type="button"
                onClick={() => triggerPrintPdf(pdfBuffer)}
                title="Print PDF"
                className="p-1.5 rounded-xl border border-border bg-secondary/40 text-muted-foreground hover:border-[#ff5500] hover:text-[#ff5500] transition cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => triggerDownloadPdf(pdfBuffer, activeFile.name)}
                title="Download as PDF"
                className="p-1.5 rounded-xl border border-border bg-secondary/40 text-muted-foreground hover:border-[#ff5500] hover:text-[#ff5500] transition cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setIsFullscreen((fs) => !fs)}
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Reader"}
            className="p-1.5 rounded-xl border border-border bg-foreground text-background hover:opacity-90 transition cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Reader Stage: Optional Thumbnails Sidebar + Canvas */}
      <div
        className={`flex rounded-2xl border border-border bg-neutral-100/90 dark:bg-[#0d0d11] overflow-hidden ${
          isFullscreen ? "flex-1 min-h-0" : "min-h-[500px] max-h-[620px]"
        }`}
      >
        {/* Left Thumbnail Rail */}
        {showSidebar && pdfBuffer && (
          <div className="w-[104px] shrink-0 border-r border-border bg-card/80 overflow-y-auto p-2 space-y-2 custom-scrollbar hidden sm:block">
            {Array.from({ length: Math.min(totalPages, 30) }, (_, i) => i + 1).map((pNum) => {
              const isCurrent = pNum === safePage;
              const isMatch = matchingPages.includes(pNum);
              return (
                <button
                  key={pNum}
                  type="button"
                  onClick={() => setCurrentPage(pNum)}
                  className={`w-full rounded-xl border p-1 transition cursor-pointer flex flex-col items-center gap-1 ${
                    isCurrent
                      ? "border-[#ff5500] bg-[#ff5500]/12 ring-1 ring-[#ff5500]"
                      : isMatch
                        ? "border-amber-500 bg-amber-500/10"
                        : "border-border bg-background hover:border-foreground/40"
                  }`}
                >
                  <div className="w-full aspect-[3/4] rounded-lg bg-white overflow-hidden flex items-center justify-center border border-border/50">
                    {thumbPages[pNum] ? (
                      <img
                        src={thumbPages[pNum]}
                        alt={`P.${pNum}`}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <span className="text-[10px] font-mono text-muted-foreground">{pNum}</span>
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-mono font-bold ${
                      isCurrent ? "text-[#ff5500]" : "text-muted-foreground"
                    }`}
                  >
                    P.{pNum}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Scrollable Document Viewport */}
        <div
          onWheel={handleWheelZoom}
          className="flex-1 overflow-auto p-5 flex flex-col items-center gap-4"
        >
          {activeEntry?.isConverting ? (
            <div className="m-auto flex flex-col items-center gap-3 text-center py-12">
              <Loader2 className="h-9 w-9 animate-spin text-[#ff5500]" />
              <div>
                <div className="text-sm font-extrabold text-foreground">
                  Converting {activeEntry.sourceExt} to High-Fidelity PDF...
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  Rendering {activeFile?.name} locally in your browser
                </div>
              </div>
            </div>
          ) : activeEntry?.error ? (
            <div className="m-auto max-w-md rounded-2xl border border-destructive/40 bg-destructive/10 p-5 text-center space-y-2">
              <div className="text-sm font-extrabold text-destructive">
                Could not render "{activeFile?.name}" as PDF
              </div>
              <p className="text-xs text-muted-foreground">{activeEntry.error}</p>
            </div>
          ) : !pdfBuffer || (isRenderingActive && !renderedPages[safePage]) ? (
            <div className="m-auto flex flex-col items-center gap-2 text-muted-foreground py-12">
              <Loader2 className="h-7 w-7 animate-spin text-[#ff5500]" />
              <span className="text-xs font-bold">Rendering Page {safePage}...</span>
            </div>
          ) : (
            <div
              className={
                viewMode === "spread"
                  ? "m-auto grid grid-cols-1 md:grid-cols-2 gap-4 items-start"
                  : "m-auto flex flex-col items-center gap-5"
              }
            >
              {visiblePageNums.map((pNum) => {
                const imgSrc = renderedPages[pNum];
                const isMatch = matchingPages.includes(pNum);
                return (
                  <div
                    key={pNum}
                    className={`relative bg-white shadow-2xl border transition-all overflow-hidden ${
                      isMatch
                        ? "border-[#ff5500] ring-2 ring-[#ff5500]/30"
                        : "border-neutral-300 dark:border-neutral-700"
                    }`}
                    style={{ width: `${pageWidthPx}px` }}
                  >
                    {imgSrc ? (
                      <img
                        src={imgSrc}
                        alt={`Page ${pNum}`}
                        draggable={false}
                        className="w-full h-auto block select-none"
                        style={{
                          transform: viewRotation ? `rotate(${viewRotation}deg)` : undefined,
                        }}
                      />
                    ) : (
                      <div className="flex items-center justify-center h-[420px] text-muted-foreground">
                        <Loader2 className="h-5 w-5 animate-spin text-[#ff5500]" />
                      </div>
                    )}
                    <div className="absolute bottom-2 right-2 rounded-full bg-black/70 text-white px-2 py-0.5 text-[10px] font-mono font-bold">
                      {pNum} / {totalPages}
                    </div>
                    {isMatch && (
                      <div className="absolute top-2 left-2 rounded-full bg-[#ff5500] text-white px-2 py-0.5 text-[10px] font-extrabold shadow">
                        Match Found
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (isFullscreen) {
    return (
      <div className="fixed inset-0 z-[9990] bg-background p-4 sm:p-6 flex flex-col">
        {readerBody}
      </div>
    );
  }

  return readerBody;
}

export function ViewAsPdfSettingsPanel({
  activeFile,
  viewAsPdfEntries,
  viewAsPdfLayout,
  setViewAsPdfLayout,
}: ViewAsPdfStudioProps) {
  const activeEntry = activeFile ? viewAsPdfEntries[activeFile.id] : undefined;
  const fmt = activeFile ? detectSourceFormatInfo(activeFile.name) : null;
  const pdfBuffer = activeEntry?.pdfBuffer ?? null;

  return (
    <div className="space-y-3.5 max-h-[660px] overflow-y-auto custom-scrollbar pr-1">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>Universal PDF Viewer</span>
        </div>
        {activeEntry?.isConverted && (
          <span className="rounded-full bg-[#ff5500]/12 border border-[#ff5500]/30 px-2 py-0.5 text-[9.5px] font-extrabold text-[#ff5500]">
            Auto-Converted to PDF
          </span>
        )}
      </div>

      {/* Document Inspector Card */}
      {activeFile && (
        <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2.5">
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ff5500]/15 text-[#ff5500] shrink-0">
              {fmt?.category === "image" ? (
                <FileImage className="h-4.5 w-4.5" />
              ) : fmt?.category === "excel" ? (
                <FileSpreadsheet className="h-4.5 w-4.5" />
              ) : (
                <FileText className="h-4.5 w-4.5" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-extrabold text-foreground truncate">{activeFile.name}</div>
              <div className="text-[10.5px] text-muted-foreground font-semibold">
                {fmt?.label || "File"} • {formatBytes(activeFile.size)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <div className="rounded-xl border border-border bg-card p-2">
              <div className="text-[9.5px] font-bold uppercase text-muted-foreground">Source Type</div>
              <div className="text-xs font-mono font-black text-foreground mt-0.5">
                {fmt?.ext || "PDF"}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-card p-2">
              <div className="text-[9.5px] font-bold uppercase text-muted-foreground">PDF Pages</div>
              <div className="text-xs font-mono font-black text-[#ff5500] mt-0.5">
                {activeEntry?.isConverting ? "..." : activeEntry?.pageCount || activeFile.pageCount || 1}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Reader Actions */}
      {pdfBuffer && activeFile && (
        <div className="rounded-2xl border border-border bg-secondary/25 p-3 space-y-2">
          <span className="text-xs font-extrabold text-foreground block">Quick Viewer Actions</span>
          <div className="grid grid-cols-1 gap-1.5">
            <button
              type="button"
              onClick={() => triggerDownloadPdf(pdfBuffer, activeFile.name)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#ff5500] hover:bg-[#e04b00] text-white px-3.5 py-2.5 text-xs font-extrabold shadow-sm transition cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download Rendered PDF</span>
            </button>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => triggerPrintPdf(pdfBuffer)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-card hover:border-[#ff5500] hover:text-[#ff5500] px-3 py-2 text-[11px] font-bold text-foreground transition cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print PDF</span>
              </button>
              <button
                type="button"
                onClick={() => triggerOpenPdfInNewTab(pdfBuffer)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-card hover:border-[#ff5500] hover:text-[#ff5500] px-3 py-2 text-[11px] font-bold text-foreground transition cursor-pointer"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Open Tab</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Page Layout Controls for Converted Non-PDF Files */}
      {activeEntry?.isConverted && (
        <div className="rounded-2xl border border-border bg-secondary/25 p-3 space-y-2.5">
          <div>
            <span className="text-xs font-extrabold text-foreground block">PDF Render Page Setup</span>
            <span className="text-[10px] text-muted-foreground">
              Customize how {fmt?.ext} renders into PDF pages
            </span>
          </div>

          <div className="space-y-1">
            <label className="text-[10.5px] font-bold text-muted-foreground block">Page Size</label>
            <div className="grid grid-cols-3 gap-1">
              {(["a4", "letter", "fit"] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setViewAsPdfLayout((prev) => ({ ...prev, pageSize: sz }))}
                  className={`rounded-lg border py-1.5 text-[10.5px] font-extrabold uppercase transition cursor-pointer ${
                    viewAsPdfLayout.pageSize === sz
                      ? "border-[#ff5500] bg-[#ff5500] text-white"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10.5px] font-bold text-muted-foreground block">Orientation</label>
            <div className="grid grid-cols-2 gap-1.5">
              {(["portrait", "landscape"] as const).map((ori) => (
                <button
                  key={ori}
                  type="button"
                  onClick={() => setViewAsPdfLayout((prev) => ({ ...prev, orientation: ori }))}
                  className={`rounded-lg border py-1.5 text-[10.5px] font-extrabold capitalize transition cursor-pointer ${
                    viewAsPdfLayout.orientation === ori
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {ori}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Supported Formats Overview */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3 space-y-2">
        <span className="text-[11px] font-extrabold text-foreground block">
          Supported Formats (All Converted Locally)
        </span>
        <div className="flex flex-wrap gap-1">
          {[
            "PDF",
            "DOCX / DOC",
            "XLSX / CSV",
            "PPTX / PPT",
            "PNG / JPG / WEBP",
            "SVG / HEIC / TIFF",
            "MD / HTML",
            "TXT / JSON / XML",
            "ODT / ODS / ODP",
            "RTF / EPUB / Code",
          ].map((tag) => (
            <span
              key={tag}
              className="rounded-md border border-border bg-card px-1.5 py-0.5 text-[9.5px] font-mono font-bold text-muted-foreground"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
