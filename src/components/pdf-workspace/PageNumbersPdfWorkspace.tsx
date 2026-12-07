// Interactive Add Page Numbers to PDF Studio:
// Full-page high-DPI live preview (plus Full-Screen Page View lightbox), clickable 9-zone placement,
// Pages thumbnail rail showing live number preview per page, and full typography/margin/range/badge settings.
import { ThemedSelect } from "@/components/ui/ThemedSelect";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Loader2,
  Maximize2,
  X,
  Upload,
  RotateCcw,
  BookOpen,
  Hash,
  Type,
  SlidersHorizontal,
  Layers,
  Check,
  EyeOff,
  ArrowRight,
  PanelRightClose,
  PanelRightOpen,
} from "lucide-react";
import {
  formatPageNumberLabel,
  resolveEffectivePageNumberPosition,
  shouldNumberPdfPage,
  type PdfPageNumberBgStyle,
  type PdfPageNumberFontFamily,
  type PdfPageNumberOptions,
  type PdfPageNumberPosition,
  type PdfPageNumberStyle,
} from "@/lib/pdf-engine";
import { renderPdfPage } from "@/lib/pdf-preview";

export interface PageNumbersPdfWorkspaceProps {
  files?: Array<{
    id: string;
    name: string;
    size: number;
    buffer?: ArrayBuffer | undefined;
    pageCount?: number | undefined;
    thumbnailUrl?: string | undefined;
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
  pageNumberOptions: PdfPageNumberOptions;
  setPageNumberOptions: React.Dispatch<React.SetStateAction<PdfPageNumberOptions>>;
  pageNumberCurrentPage: number;
  setPageNumberCurrentPage: React.Dispatch<React.SetStateAction<number>>;
  pageNumberCustomPagesStr: string;
  setPageNumberCustomPagesStr: React.Dispatch<React.SetStateAction<string>>;
  handleProcess?: (() => void) | undefined;
  processing?: boolean | undefined;
}

export const DEFAULT_PAGE_NUMBER_OPTIONS: PdfPageNumberOptions = {
  position: "bottom_center",
  format: "Page {n} of {total}",
  startPage: 1,
  numberStyle: "arabic",
  skipFirstPage: false,
  mirrorFacingPages: false,
  scope: "all",
  customPages: [],
  fontFamily: "Helvetica",
  fontSize: 11,
  color: "#111827",
  opacity: 1,
  marginX: 32,
  marginY: 28,
  bgStyle: "none",
};

const POSITION_GRID: Array<{ id: PdfPageNumberPosition; label: string; short: string }> = [
  { id: "top_left", label: "Top Left", short: "TL" },
  { id: "top_center", label: "Top Center", short: "TC" },
  { id: "top_right", label: "Top Right", short: "TR" },
  { id: "middle_left", label: "Middle Left", short: "ML" },
  { id: "middle_center", label: "Middle Center", short: "MC" },
  { id: "middle_right", label: "Middle Right", short: "MR" },
  { id: "bottom_left", label: "Bottom Left", short: "BL" },
  { id: "bottom_center", label: "Bottom Center", short: "BC" },
  { id: "bottom_right", label: "Bottom Right", short: "BR" },
];

const FORMAT_PRESETS = [
  { value: "Page {n} of {total}", preview: "Page 1 of 10" },
  { value: "{n}", preview: "1, 2, 3" },
  { value: "- {n} -", preview: "- 1 -" },
  { value: "Page {n}", preview: "Page 1" },
  { value: "{n} / {total}", preview: "1 / 10" },
  { value: "({n})", preview: "(1)" },
];

const NUMBER_STYLES: Array<{ id: PdfPageNumberStyle; label: string }> = [
  { id: "arabic", label: "1, 2, 3" },
  { id: "padded", label: "01, 02" },
  { id: "roman_upper", label: "I, II, III" },
  { id: "roman_lower", label: "i, ii, iii" },
  { id: "alpha_upper", label: "A, B, C" },
  { id: "alpha_lower", label: "a, b, c" },
];

const COLOR_SWATCHES = [
  { hex: "#111827", label: "Black" },
  { hex: "#475569", label: "Slate" },
  { hex: "#ff5500", label: "Brand Orange" },
  { hex: "#1d4ed8", label: "Royal Blue" },
  { hex: "#dc2626", label: "Crimson" },
  { hex: "#16a34a", label: "Emerald" },
];

function parseRangeStringLocal(rangeStr: string, totalPages: number): number[] {
  const result = new Set<number>();
  if (!rangeStr || !rangeStr.trim()) return [];
  const parts = rangeStr.split(",").map((s) => s.trim()).filter(Boolean);
  for (const part of parts) {
    if (part.includes("-")) {
      const [sRaw, eRaw] = part.split("-").map((s) => parseInt(s.trim(), 10));
      const start = Math.max(1, Number.isFinite(sRaw) ? sRaw! : 1);
      const end = Math.min(totalPages, Number.isFinite(eRaw) ? eRaw! : totalPages);
      for (let p = start; p <= end; p++) result.add(p);
    } else {
      const p = parseInt(part, 10);
      if (Number.isFinite(p) && p >= 1 && p <= totalPages) result.add(p);
    }
  }
  return Array.from(result).sort((a, b) => a - b);
}

function getCssFontStyle(family?: PdfPageNumberFontFamily): React.CSSProperties {
  switch (family) {
    case "Helvetica-Bold":
      return { fontFamily: "Helvetica, Arial, sans-serif", fontWeight: 700 };
    case "Times-Roman":
      return { fontFamily: "Georgia, 'Times New Roman', serif", fontWeight: 400 };
    case "Times-Bold":
      return { fontFamily: "Georgia, 'Times New Roman', serif", fontWeight: 700 };
    case "Courier":
      return { fontFamily: "'Courier New', Courier, monospace", fontWeight: 400 };
    case "Courier-Bold":
      return { fontFamily: "'Courier New', Courier, monospace", fontWeight: 700 };
    default:
      return { fontFamily: "Helvetica, Arial, sans-serif", fontWeight: 400 };
  }
}

/**
 * Reusable Live Page Number Overlay rendered accurately at exact PDF point-to-percentage coordinates
 */
function LivePageNumberOverlay({
  pageNumber,
  totalPages,
  options,
  sourceDimsPt,
  renderedWidthPx,
  interactive = false,
  onSelectPosition,
}: {
  pageNumber: number;
  totalPages: number;
  options: PdfPageNumberOptions;
  sourceDimsPt: { width: number; height: number };
  renderedWidthPx: number;
  interactive?: boolean;
  onSelectPosition?: (pos: PdfPageNumberPosition) => void;
}) {
  const isNumbered = shouldNumberPdfPage(pageNumber, options);
  const label = formatPageNumberLabel(pageNumber, totalPages, options);
  const effectivePos = resolveEffectivePageNumberPosition(pageNumber, options);

  const wPt = Math.max(1, sourceDimsPt.width);
  const hPt = Math.max(1, sourceDimsPt.height);
  const scaleRatio = renderedWidthPx / wPt;

  const marginX = options.marginX ?? 32;
  const marginY = options.marginY ?? 28;
  const fontSizePt = options.fontSize ?? 11;
  const opacity = options.opacity ?? 1;
  const bgStyle: PdfPageNumberBgStyle = options.bgStyle || "none";

  const marginXPct = Math.max(1, Math.min(40, (marginX / wPt) * 100));
  const marginYPct = Math.max(1, Math.min(40, (marginY / hPt) * 100));
  const scaledFontPx = Math.max(8, fontSizePt * scaleRatio);

  const posStyle: React.CSSProperties = {
    position: "absolute",
    opacity,
    fontSize: `${scaledFontPx}px`,
    lineHeight: 1.15,
    whiteSpace: "nowrap",
    pointerEvents: "none",
    ...getCssFontStyle(options.fontFamily),
  };

  // Horizontal anchor
  if (effectivePos.endsWith("_left")) {
    posStyle.left = `${marginXPct}%`;
  } else if (effectivePos.endsWith("_right")) {
    posStyle.right = `${marginXPct}%`;
  } else {
    posStyle.left = "50%";
    posStyle.transform = "translateX(-50%)";
  }

  // Vertical anchor
  if (effectivePos.startsWith("top_")) {
    posStyle.top = `${marginYPct}%`;
  } else if (effectivePos.startsWith("middle_")) {
    posStyle.top = "50%";
    posStyle.transform = posStyle.transform
      ? "translate(-50%, -50%)"
      : "translateY(-50%)";
  } else {
    posStyle.bottom = `${marginYPct}%`;
  }

  const badgeStyle: React.CSSProperties =
    bgStyle === "none"
      ? { color: options.color || "#111827" }
      : bgStyle === "white"
        ? {
            color: options.color || "#111827",
            backgroundColor: "rgba(255,255,255,0.95)",
            border: "1px solid rgba(203,213,225,0.95)",
            padding: `${Math.max(2, scaledFontPx * 0.25)}px ${Math.max(5, scaledFontPx * 0.55)}px`,
            borderRadius: "4px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
          }
        : bgStyle === "dark"
          ? {
              color: "#ffffff",
              backgroundColor: "rgba(15,15,20,0.94)",
              border: "1px solid rgba(45,45,55,0.95)",
              padding: `${Math.max(2, scaledFontPx * 0.25)}px ${Math.max(5, scaledFontPx * 0.55)}px`,
              borderRadius: "4px",
            }
          : {
              color: "#ffffff",
              backgroundColor: "#ff5500",
              border: "1px solid #e04b00",
              padding: `${Math.max(2, scaledFontPx * 0.25)}px ${Math.max(5, scaledFontPx * 0.55)}px`,
              borderRadius: "4px",
            };

  return (
    <div className="absolute inset-0 pointer-events-none select-none">
      {/* Subtle safe margin guide lines */}
      <div
        className="absolute inset-x-0 border-t border-dashed border-[#ff5500]/25"
        style={{ top: `${marginYPct}%` }}
      />
      <div
        className="absolute inset-x-0 border-b border-dashed border-[#ff5500]/25"
        style={{ bottom: `${marginYPct}%` }}
      />

      {/* Interactive 9-zone quick placement targets */}
      {interactive && onSelectPosition && (
        <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-auto">
          {POSITION_GRID.map((zone) => {
            const isSelected = options.position === zone.id;
            return (
              <button
                key={zone.id}
                type="button"
                title={`Click to place page number at ${zone.label}`}
                onClick={() => onSelectPosition(zone.id)}
                className={`group relative cursor-pointer transition-colors ${
                  isSelected ? "bg-[#ff5500]/[0.03]" : "hover:bg-[#ff5500]/[0.05]"
                }`}
              >
                <span className="opacity-0 group-hover:opacity-100 transition-opacity absolute inset-2 flex items-center justify-center rounded-lg border border-dashed border-[#ff5500]/40 text-[10px] font-extrabold text-[#ff5500] bg-white/75 backdrop-blur-2xs">
                  {zone.label}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Live Page Number Render */}
      {isNumbered ? (
        <div style={{ ...posStyle, ...badgeStyle }} className="z-20 transition-all duration-150">
          {label}
        </div>
      ) : (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-1.5 rounded-full bg-black/75 text-white px-3 py-1 text-[10px] font-bold shadow-lg backdrop-blur-xs">
          <EyeOff className="h-3 w-3 text-[#ff5500]" />
          <span>Page {pageNumber} excluded from numbering</span>
        </div>
      )}
    </div>
  );
}

/**
 * LEFT WIDE STUDIO PANEL: Full-Page Live Preview + Pages Thumbnail Rail + Full-Screen View Lightbox
 */
export function PageNumbersPdfPreviewPanel(props: PageNumbersPdfWorkspaceProps) {
  const {
    files = [],
    activeFileIndex = 0,
    setActiveFileIndex,
    removeFile,
    activeFile,
    fileInputRef,
    pageNumberOptions,
    setPageNumberOptions,
    pageNumberCurrentPage,
    setPageNumberCurrentPage,
    pageNumberCustomPagesStr,
    handleProcess,
    processing = false,
  } = props;
  const stageRef = useRef<HTMLDivElement>(null);
  const fsStageRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: 560,
    height: 620,
  });
  const [fsStageSize, setFsStageSize] = useState<{ width: number; height: number }>({
    width: 820,
    height: 760,
  });
  const [pageImageUrl, setPageImageUrl] = useState<string | null>(null);
  const [sourceDimsPt, setSourceDimsPt] = useState<{ width: number; height: number }>({
    width: 595.28,
    height: 841.89,
  });
  const [isLoadingPage, setIsLoadingPage] = useState<boolean>(false);
  const [pageThumbs, setPageThumbs] = useState<Record<number, string>>({});
  const [zoom, setZoom] = useState<number>(100);
  const [isFullscreenPreview, setIsFullscreenPreview] = useState<boolean>(false);
  const [fullscreenZoom, setFullscreenZoom] = useState<number>(100);
  const [showFullscreenSettings, setShowFullscreenSettings] = useState<boolean>(true);

  const totalPages = Math.max(1, activeFile?.pageCount || 1);

  // Merge parsed custom pages into effective options for accurate live preview
  const effectiveOptions = useMemo<PdfPageNumberOptions>(() => {
    if (pageNumberOptions.scope !== "custom") return pageNumberOptions;
    return {
      ...pageNumberOptions,
      customPages: parseRangeStringLocal(pageNumberCustomPagesStr, totalPages),
    };
  }, [pageNumberOptions, pageNumberCustomPagesStr, totalPages]);

  // Observe stage container size for crisp auto-fit full-page display
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 120 && rect.height > 120) {
        setStageSize({ width: rect.width, height: rect.height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Keyboard navigation in Full-Screen Preview Lightbox
  useEffect(() => {
    if (!isFullscreenPreview) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsFullscreenPreview(false);
      else if (e.key === "ArrowLeft") setPageNumberCurrentPage((p) => Math.max(1, p - 1));
      else if (e.key === "ArrowRight") setPageNumberCurrentPage((p) => Math.min(totalPages, p + 1));
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [isFullscreenPreview, totalPages, setPageNumberCurrentPage]);

  // Clamp current page when switching files
  useEffect(() => {
    if (pageNumberCurrentPage > totalPages) {
      setPageNumberCurrentPage(1);
    }
  }, [totalPages, pageNumberCurrentPage, setPageNumberCurrentPage]);

  // Render high-DPI current page
  useEffect(() => {
    if (!activeFile?.buffer) {
      setPageImageUrl(null);
      return;
    }
    let alive = true;
    setIsLoadingPage(true);
    const renderScale = 1.9;
    renderPdfPage(activeFile.buffer, pageNumberCurrentPage, renderScale)
      .then((res) => {
        if (!alive) return;
        setPageImageUrl(res.dataUrl);
        if (res.width > 0 && res.height > 0) {
          setSourceDimsPt({
            width: res.width / renderScale,
            height: res.height / renderScale,
          });
        }
        setIsLoadingPage(false);
      })
      .catch(() => {
        if (alive) setIsLoadingPage(false);
      });
    return () => {
      alive = false;
    };
  }, [activeFile?.id, activeFile?.buffer, pageNumberCurrentPage]);

  // Lazy thumbnails for all pages in the left rail
  useEffect(() => {
    if (!activeFile?.buffer) return;
    let alive = true;
    setPageThumbs({});
    const loadThumbs = async () => {
      const limit = Math.min(totalPages, 35);
      for (let p = 1; p <= limit; p++) {
        if (!alive) return;
        try {
          const res = await renderPdfPage(activeFile.buffer!, p, 0.35);
          if (!alive) return;
          setPageThumbs((prev) => ({ ...prev, [p]: res.dataUrl }));
        } catch {
          // continue
        }
      }
    };
    loadThumbs();
    return () => {
      alive = false;
    };
  }, [activeFile?.id, activeFile?.buffer, totalPages]);

  // Compute exact fit-to-stage full page dimensions
  const aspect = sourceDimsPt.width / Math.max(1, sourceDimsPt.height);
  const availW = Math.max(220, stageSize.width - 40);
  const availH = Math.max(300, stageSize.height - 40);
  let baseW = availW;
  let baseH = baseW / aspect;
  if (baseH > availH) {
    baseH = availH;
    baseW = baseH * aspect;
  }
  const renderedW = Math.round(baseW * (zoom / 100));
  const renderedH = Math.round(baseH * (zoom / 100));

  const currentIsNumbered = shouldNumberPdfPage(pageNumberCurrentPage, effectiveOptions);
  const currentPreviewLabel = formatPageNumberLabel(
    pageNumberCurrentPage,
    totalPages,
    effectiveOptions
  );

  // Observe fullscreen stage container size for crisp auto-fit beside the settings sidebar
  useEffect(() => {
    if (!isFullscreenPreview) return;
    const el = fsStageRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 120 && rect.height > 120) {
        setFsStageSize({ width: rect.width, height: rect.height });
      }
    };
    updateSize();
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 120 && rect.height > 120) {
        setFsStageSize({ width: rect.width, height: rect.height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [isFullscreenPreview, showFullscreenSettings]);

  // Lock background scroll & handle Escape / Arrow navigation while Full Page View is open
  useEffect(() => {
    if (!isFullscreenPreview) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const isEditingInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if (e.key === "Escape") {
        if (isEditingInput) {
          (e.target as HTMLElement).blur();
        } else {
          setIsFullscreenPreview(false);
        }
      } else if (!isEditingInput && e.key === "ArrowLeft") {
        setPageNumberCurrentPage((p) => Math.max(1, p - 1));
      } else if (!isEditingInput && e.key === "ArrowRight") {
        setPageNumberCurrentPage((p) => Math.min(totalPages, p + 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isFullscreenPreview, totalPages, setPageNumberCurrentPage]);

  // Full-Screen Page View dimensions (auto-fits stage beside settings sidebar)
  const fsAvailW = Math.max(260, fsStageSize.width - 64);
  const fsAvailH = Math.max(360, fsStageSize.height - 64);
  let fsBaseW = Math.min(860, fsAvailW);
  let fsBaseH = fsBaseW / aspect;
  if (fsBaseH > fsAvailH) {
    fsBaseH = fsAvailH;
    fsBaseW = fsBaseH * aspect;
  }
  const fsWidth = Math.round(fsBaseW * (fullscreenZoom / 100));
  const fsHeight = Math.round(fsBaseH * (fullscreenZoom / 100));

  return (
    <div className="flex flex-col gap-3">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5500]" />
          <h3 className="font-display font-extrabold uppercase text-xs sm:text-sm tracking-wider text-foreground">
            LIVE PAGE NUMBER PREVIEW
          </h3>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#ff5500]/10 border border-[#ff5500]/30 px-2.5 py-0.5 text-[11px] font-extrabold text-[#ff5500]">
            {currentIsNumbered ? (
              <>
                <Hash className="h-3 w-3" />
                <span>{currentPreviewLabel}</span>
              </>
            ) : (
              <>
                <EyeOff className="h-3 w-3" />
                <span>Page {pageNumberCurrentPage} Skipped</span>
              </>
            )}
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Page Navigation */}
          <div className="flex items-center rounded-xl border border-border bg-secondary/70 p-0.5">
            <button
              type="button"
              disabled={pageNumberCurrentPage <= 1}
              onClick={() => setPageNumberCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
              title="Previous Page"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="px-2 text-[11px] font-mono font-bold text-foreground">
              Page {pageNumberCurrentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={pageNumberCurrentPage >= totalPages}
              onClick={() => setPageNumberCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
              title="Next Page"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Zoom Controls */}
          <div className="flex items-center rounded-xl border border-border bg-secondary/70 p-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(60, z - 15))}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(100)}
              className="px-1.5 text-[11px] font-mono font-bold text-foreground cursor-pointer"
              title="Reset Zoom to Fit"
            >
              {zoom}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(180, z + 15))}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
              title="Zoom In"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Full Page View Button */}
          <button
            type="button"
            onClick={() => {
              setFullscreenZoom(100);
              setShowFullscreenSettings(true);
              setIsFullscreenPreview(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0a0a0a] hover:bg-[#1f1f1f] text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200 px-3 py-1.5 text-xs font-extrabold shadow-xs transition cursor-pointer"
            title="Open Full-Screen Page View with Live Settings"
          >
            <Maximize2 className="h-3.5 w-3.5 text-[#ff5500]" />
            <span>Full Page View</span>
          </button>

          {/* Add / Change PDF */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card hover:bg-secondary px-2.5 py-1.5 text-xs font-bold text-foreground transition cursor-pointer"
            title="Add or change PDF"
          >
            <Upload className="h-3.5 w-3.5 text-[#ff5500]" />
            <span>{files.length > 1 ? "Add PDF" : "Add / Change"}</span>
          </button>
        </div>
      </div>

      {/* Multi-PDF Batch Tabs (when >1 PDF uploaded) */}
      {files.length > 1 && setActiveFileIndex && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {files.map((f, idx) => (
            <div
              key={f.id}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-bold shrink-0 transition ${
                idx === activeFileIndex
                  ? "border-[#ff5500] bg-[#ff5500]/10 text-[#ff5500]"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setActiveFileIndex(idx);
                  setPageNumberCurrentPage(1);
                }}
                className="max-w-[150px] truncate cursor-pointer"
              >
                {f.name}
              </button>
              {removeFile && (
                <button
                  type="button"
                  onClick={() => removeFile(idx)}
                  className="opacity-60 hover:opacity-100 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Main Split: Left Pages Rail + Full-Page Live Canvas */}
      <div className="grid grid-cols-1 md:grid-cols-[128px_1fr] gap-3 min-h-[540px] max-h-[680px]">
        {/* Left Pages Thumbnail Rail with live per-page number badge */}
        <div className="hidden md:flex flex-col rounded-2xl border border-border bg-secondary/35 p-2 overflow-y-auto custom-scrollbar space-y-2.5 max-h-[680px]">
          <div className="flex items-center justify-between px-1 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
            <span>Pages ({totalPages})</span>
            <Layers className="h-3 w-3 text-[#ff5500]" />
          </div>
          {Array.from({ length: Math.min(totalPages, 35) }, (_, i) => i + 1).map((pNum) => {
            const isActive = pNum === pageNumberCurrentPage;
            const numbered = shouldNumberPdfPage(pNum, effectiveOptions);
            const pLabel = formatPageNumberLabel(pNum, totalPages, effectiveOptions);
            return (
              <button
                key={pNum}
                type="button"
                onClick={() => setPageNumberCurrentPage(pNum)}
                className={`w-full rounded-xl border-2 p-1.5 transition-all text-left cursor-pointer ${
                  isActive
                    ? "border-[#ff5500] bg-[#ff5500]/8 shadow-sm"
                    : "border-border/70 bg-card hover:border-foreground/30"
                }`}
              >
                <div className="relative aspect-[1/1.38] w-full rounded-md overflow-hidden bg-white border border-border/60 flex items-center justify-center">
                  {pageThumbs[pNum] ? (
                    <img
                      src={pageThumbs[pNum]}
                      alt={`Page ${pNum}`}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                  )}
                  <span
                    className={`absolute top-1 left-1 rounded px-1 text-[9px] font-black ${
                      isActive ? "bg-[#ff5500] text-white" : "bg-black/70 text-white"
                    }`}
                  >
                    {pNum}
                  </span>
                </div>
                <div
                  className={`mt-1 truncate text-center text-[9px] font-bold ${
                    numbered ? "text-foreground" : "text-muted-foreground line-through opacity-70"
                  }`}
                  title={numbered ? pLabel : "Skipped"}
                >
                  {numbered ? pLabel : "Skipped"}
                </div>
              </button>
            );
          })}
        </div>

        {/* Full-Page Live Interactive Preview Stage */}
        <div
          ref={stageRef}
          className="relative flex items-center justify-center overflow-auto custom-scrollbar rounded-2xl border border-border bg-neutral-100/90 dark:bg-[#0d0d11] p-4 shadow-inner min-h-[540px] max-h-[680px]"
        >
          {isLoadingPage ? (
            <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin text-[#ff5500]" />
              <span className="text-xs font-bold">Rendering Full Page {pageNumberCurrentPage}...</span>
            </div>
          ) : pageImageUrl ? (
            <div
              className="relative bg-white shadow-2xl border border-neutral-300/80 dark:border-neutral-700 shrink-0 transition-all"
              style={{ width: `${renderedW}px`, height: `${renderedH}px` }}
            >
              <img
                src={pageImageUrl}
                alt={`Page ${pageNumberCurrentPage}`}
                draggable={false}
                className="w-full h-full object-fill block select-none pointer-events-none"
              />
              <LivePageNumberOverlay
                pageNumber={pageNumberCurrentPage}
                totalPages={totalPages}
                options={effectiveOptions}
                sourceDimsPt={sourceDimsPt}
                renderedWidthPx={renderedW}
                interactive={true}
                onSelectPosition={(pos) =>
                  setPageNumberOptions((prev) => ({ ...prev, position: pos }))
                }
              />
            </div>
          ) : (
            <div className="text-xs font-bold text-muted-foreground">
              Upload a PDF to preview page numbers in real time.
            </div>
          )}

          {/* Subtle Helper Pill */}
          <div className="pointer-events-none absolute bottom-2.5 right-3 rounded-full bg-black/75 text-white px-2.5 py-1 text-[10px] font-semibold backdrop-blur-xs">
            Click any zone on the page to reposition
          </div>
        </div>
      </div>

      {/* FULL-SCREEN FULL-PAGE STUDIO WITH LIVE SETTINGS SIDEBAR */}
      {isFullscreenPreview &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[99995] flex flex-col bg-background text-foreground">
            {/* Full-Screen Studio Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 border-b border-border bg-card px-4 sm:px-5 py-2.5 shadow-2xs shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="font-display text-sm sm:text-base font-black text-foreground shrink-0">
                  bg<span className="text-[#ff5500]">.</span> Full Page View
                </span>
                {activeFile?.name && (
                  <span className="hidden md:inline-block text-xs text-muted-foreground truncate max-w-[220px]">
                    {activeFile.name}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-full bg-[#ff5500]/10 border border-[#ff5500]/30 px-2.5 py-0.5 text-[11px] font-extrabold text-[#ff5500] shrink-0">
                  {currentIsNumbered ? (
                    <>
                      <Hash className="h-3 w-3" />
                      <span>{currentPreviewLabel}</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3 w-3" />
                      <span>Page {pageNumberCurrentPage} Skipped</span>
                    </>
                  )}
                </span>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                {/* Page Navigation */}
                <div className="flex items-center rounded-xl border border-border bg-secondary/70 p-0.5">
                  <button
                    type="button"
                    disabled={pageNumberCurrentPage <= 1}
                    onClick={() => setPageNumberCurrentPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-card disabled:opacity-30 cursor-pointer"
                    title="Previous Page"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="px-2 text-xs font-mono font-bold text-foreground">
                    Page {pageNumberCurrentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={pageNumberCurrentPage >= totalPages}
                    onClick={() => setPageNumberCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-card disabled:opacity-30 cursor-pointer"
                    title="Next Page"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                {/* Zoom Controls */}
                <div className="flex items-center rounded-xl border border-border bg-secondary/70 p-0.5">
                  <button
                    type="button"
                    onClick={() => setFullscreenZoom((z) => Math.max(50, z - 15))}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-card cursor-pointer"
                    title="Zoom Out"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setFullscreenZoom(100)}
                    className="px-2 text-xs font-mono font-bold text-foreground cursor-pointer"
                    title="Reset Zoom to Fit"
                  >
                    {fullscreenZoom}%
                  </button>
                  <button
                    type="button"
                    onClick={() => setFullscreenZoom((z) => Math.min(200, z + 15))}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-card cursor-pointer"
                    title="Zoom In"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                </div>

                {/* Toggle Settings Panel */}
                <button
                  type="button"
                  onClick={() => setShowFullscreenSettings((s) => !s)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                    showFullscreenSettings
                      ? "border-[#ff5500] bg-[#ff5500]/10 text-[#ff5500]"
                      : "border-border bg-card text-foreground hover:bg-secondary"
                  }`}
                  title={showFullscreenSettings ? "Hide Settings Panel" : "Show Settings Panel"}
                >
                  {showFullscreenSettings ? (
                    <PanelRightClose className="h-4 w-4" />
                  ) : (
                    <PanelRightOpen className="h-4 w-4" />
                  )}
                  <span className="hidden sm:inline">Settings</span>
                </button>

                {/* Close Full Page View */}
                <button
                  type="button"
                  onClick={() => setIsFullscreenPreview(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0a0a0a] hover:bg-[#222] text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200 px-3 py-1.5 text-xs font-extrabold transition cursor-pointer"
                  title="Close Full Page View (ESC)"
                >
                  <X className="h-4 w-4" />
                  <span>Close</span>
                </button>
              </div>
            </div>

            {/* Full-Screen 3-Pane Body: Left Pages Rail + Center Live Canvas + Right Settings Panel */}
            <div className="relative flex-1 min-h-0 flex overflow-hidden">
              {/* Left Pages Thumbnail Rail (Desktop xl+) */}
              <aside className="hidden xl:flex w-[148px] shrink-0 flex-col border-r border-border bg-card/80 p-2.5 overflow-y-auto custom-scrollbar space-y-2.5">
                <div className="flex items-center justify-between px-1 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  <span>Pages ({totalPages})</span>
                  <Layers className="h-3 w-3 text-[#ff5500]" />
                </div>
                {Array.from({ length: Math.min(totalPages, 40) }, (_, i) => i + 1).map((pNum) => {
                  const isActive = pNum === pageNumberCurrentPage;
                  const numbered = shouldNumberPdfPage(pNum, effectiveOptions);
                  const pLabel = formatPageNumberLabel(pNum, totalPages, effectiveOptions);
                  return (
                    <button
                      key={pNum}
                      type="button"
                      onClick={() => setPageNumberCurrentPage(pNum)}
                      className={`w-full rounded-xl border-2 p-1.5 transition-all text-left cursor-pointer ${
                        isActive
                          ? "border-[#ff5500] bg-[#ff5500]/8 shadow-sm"
                          : "border-border/70 bg-card hover:border-foreground/30"
                      }`}
                    >
                      <div className="relative aspect-[1/1.38] w-full rounded-md overflow-hidden bg-white border border-border/60 flex items-center justify-center">
                        {pageThumbs[pNum] ? (
                          <img
                            src={pageThumbs[pNum]}
                            alt={`Page ${pNum}`}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                        )}
                        <span
                          className={`absolute top-1 left-1 rounded px-1 text-[9px] font-black ${
                            isActive ? "bg-[#ff5500] text-white" : "bg-black/70 text-white"
                          }`}
                        >
                          {pNum}
                        </span>
                      </div>
                      <div
                        className={`mt-1 truncate text-center text-[9px] font-bold ${
                          numbered
                            ? "text-foreground"
                            : "text-muted-foreground line-through opacity-70"
                        }`}
                        title={numbered ? pLabel : "Skipped"}
                      >
                        {numbered ? pLabel : "Skipped"}
                      </div>
                    </button>
                  );
                })}
              </aside>

              {/* Center Scrollable Full-Page Live Stage */}
              <div
                ref={fsStageRef}
                className="relative flex-1 min-w-0 overflow-auto custom-scrollbar bg-neutral-100/95 dark:bg-[#0d0d11] p-6 sm:p-8 flex justify-center items-start"
              >
                {isLoadingPage ? (
                  <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground my-auto">
                    <Loader2 className="h-8 w-8 animate-spin text-[#ff5500]" />
                    <span className="text-xs font-bold">
                      Rendering Full Page {pageNumberCurrentPage}...
                    </span>
                  </div>
                ) : pageImageUrl ? (
                  <div
                    className="relative bg-white shadow-2xl border border-neutral-300/80 dark:border-neutral-700 shrink-0 transition-all"
                    style={{ width: `${fsWidth}px`, height: `${fsHeight}px` }}
                  >
                    <img
                      src={pageImageUrl}
                      alt={`Full Page ${pageNumberCurrentPage}`}
                      draggable={false}
                      className="w-full h-full object-fill block select-none pointer-events-none"
                    />
                    <LivePageNumberOverlay
                      pageNumber={pageNumberCurrentPage}
                      totalPages={totalPages}
                      options={effectiveOptions}
                      sourceDimsPt={sourceDimsPt}
                      renderedWidthPx={fsWidth}
                      interactive={true}
                      onSelectPosition={(pos) =>
                        setPageNumberOptions((prev) => ({ ...prev, position: pos }))
                      }
                    />
                  </div>
                ) : (
                  <Loader2 className="h-8 w-8 animate-spin text-[#ff5500] my-24" />
                )}

                <div className="pointer-events-none fixed bottom-4 left-4 xl:left-[164px] rounded-full bg-black/75 text-white px-3 py-1 text-[11px] font-semibold backdrop-blur-xs shadow-md">
                  Click any zone on the page to reposition
                </div>
              </div>

              {/* Right Settings Panel (Docked on Desktop lg+, Drawer Overlay on Mobile/Tablet) */}
              {showFullscreenSettings && (
                <>
                  <div
                    onClick={() => setShowFullscreenSettings(false)}
                    className="lg:hidden fixed inset-0 top-[53px] z-20 bg-black/45 backdrop-blur-[1px]"
                  />
                  <aside className="fixed lg:static right-0 top-[53px] bottom-0 z-30 w-[92vw] max-w-[390px] lg:w-[380px] xl:w-[400px] shrink-0 border-l border-border bg-card text-foreground flex flex-col overflow-hidden shadow-2xl lg:shadow-none">
                    <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3 shrink-0">
                      <div>
                        <h4 className="font-display text-sm font-extrabold text-foreground">
                          Add Page Numbers Settings
                        </h4>
                        <p className="text-[11px] text-muted-foreground">
                          Changes update live on the full page preview.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowFullscreenSettings(false)}
                        className="lg:hidden p-1.5 rounded-lg border border-border bg-secondary/60 text-muted-foreground hover:text-foreground cursor-pointer"
                        title="Hide Settings"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-4">
                      <PageNumbersPdfSettingsPanel {...props} isFullscreen={true} />
                    </div>

                    {handleProcess && (
                      <div className="border-t border-border bg-card/95 p-3.5 shrink-0">
                        <button
                          type="button"
                          disabled={processing || !activeFile}
                          onClick={() => {
                            setIsFullscreenPreview(false);
                            handleProcess();
                          }}
                          className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#ff5500] hover:bg-[#e04b00] disabled:opacity-50 text-white px-4 py-3 text-xs sm:text-sm font-extrabold shadow-md transition cursor-pointer"
                        >
                          {processing ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              <span>Applying Page Numbers...</span>
                            </>
                          ) : (
                            <>
                              <span>Process with Add Page Numbers</span>
                              <ArrowRight className="h-4 w-4" />
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </aside>
                </>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

/**
 * RIGHT SETTINGS PANEL: Position Grid, Mirror Facing Pages, Format/Template, Style, Range, Typography, Pill Badge, Margins
 */
export function PageNumbersPdfSettingsPanel({
  activeFile,
  pageNumberOptions,
  setPageNumberOptions,
  pageNumberCustomPagesStr,
  setPageNumberCustomPagesStr,
  isFullscreen = false,
}: PageNumbersPdfWorkspaceProps & { isFullscreen?: boolean | undefined }) {
  const totalPages = Math.max(1, activeFile?.pageCount || 1);

  const patch = (next: Partial<PdfPageNumberOptions>) => {
    setPageNumberOptions((prev) => ({ ...prev, ...next }));
  };

  return (
    <div
      className={
        isFullscreen
          ? "space-y-4"
          : "space-y-5 max-h-[640px] overflow-y-auto custom-scrollbar pr-1"
      }
    >
      {/* Header + Reset */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-muted-foreground">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>Page Number Settings</span>
        </div>
        <button
          type="button"
          onClick={() => {
            setPageNumberOptions({ ...DEFAULT_PAGE_NUMBER_OPTIONS });
            setPageNumberCustomPagesStr("");
          }}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground hover:text-[#ff5500] transition cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* 1. POSITION 3x3 GRID + FACING PAGES */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-xs font-extrabold text-foreground">Position on Page</label>
          <span className="text-[10px] font-bold text-[#ff5500] uppercase">
            {(pageNumberOptions.position || "bottom_center").replace("_", " ")}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {POSITION_GRID.map((pos) => {
            const active = (pageNumberOptions.position || "bottom_center") === pos.id;
            return (
              <button
                key={pos.id}
                type="button"
                onClick={() => patch({ position: pos.id })}
                className={`rounded-xl border py-2 px-2 text-[11px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                  active
                    ? "border-[#ff5500] bg-[#ff5500] text-white shadow-sm"
                    : "border-border bg-card text-muted-foreground hover:text-foreground hover:border-foreground/30"
                }`}
              >
                {active && <Check className="h-3 w-3 stroke-[3]" />}
                <span>{pos.label}</span>
              </button>
            );
          })}
        </div>

        {/* Facing Pages Mirror Toggle */}
        <label className="flex items-center justify-between gap-2 pt-1 cursor-pointer">
          <div className="flex items-center gap-2">
            <BookOpen className="h-3.5 w-3.5 text-[#ff5500]" />
            <div>
              <div className="text-xs font-bold text-foreground">Mirror on Facing Pages</div>
              <div className="text-[10px] text-muted-foreground">
                Alternates Left/Right on even pages for book binding
              </div>
            </div>
          </div>
          <input
            type="checkbox"
            checked={Boolean(pageNumberOptions.mirrorFacingPages)}
            onChange={(e) => patch({ mirrorFacingPages: e.target.checked })}
            className="h-4 w-4 accent-[#ff5500] rounded cursor-pointer"
          />
        </label>
      </div>

      {/* 2. FORMAT & NUMBERING STYLE */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-3">
        <label className="text-xs font-extrabold text-foreground block">
          Page Number Format
        </label>

        <div className="grid grid-cols-3 gap-1.5">
          {FORMAT_PRESETS.map((preset) => {
            const active = (pageNumberOptions.format || "Page {n} of {total}") === preset.value;
            return (
              <button
                key={preset.value}
                type="button"
                onClick={() => patch({ format: preset.value })}
                className={`rounded-xl border px-2 py-2 text-[11px] font-bold transition cursor-pointer truncate ${
                  active
                    ? "border-[#ff5500] bg-[#ff5500]/10 text-[#ff5500]"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                {preset.preview}
              </button>
            );
          })}
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground">
            <span>Custom Template</span>
            <span>Use {"{n}"} and {"{total}"}</span>
          </div>
          <input
            type="text"
            value={pageNumberOptions.format ?? "Page {n} of {total}"}
            onChange={(e) => patch({ format: e.target.value })}
            placeholder="e.g. Page {n} of {total}"
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-foreground outline-none focus:border-[#ff5500]"
          />
        </div>

        {/* Numbering Style */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold text-muted-foreground block">
            Numbering Style
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {NUMBER_STYLES.map((st) => {
              const active = (pageNumberOptions.numberStyle || "arabic") === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => patch({ numberStyle: st.id })}
                  className={`rounded-xl border py-1.5 px-2 text-[11px] font-bold transition cursor-pointer ${
                    active
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {st.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. STARTING NUMBER, COVER SKIP & PAGE SCOPE */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-extrabold text-foreground">Start Numbering At</div>
            <div className="text-[10px] text-muted-foreground">First numbered page value</div>
          </div>
          <div className="flex items-center rounded-xl border border-border bg-background overflow-hidden">
            <button
              type="button"
              onClick={() =>
                patch({ startPage: Math.max(0, (pageNumberOptions.startPage ?? 1) - 1) })
              }
              className="px-2.5 py-1.5 text-xs font-black hover:bg-secondary cursor-pointer"
            >
              -
            </button>
            <input
              type="number"
              min={0}
              max={9999}
              value={pageNumberOptions.startPage ?? 1}
              onChange={(e) =>
                patch({ startPage: Math.max(0, parseInt(e.target.value || "1", 10) || 0) })
              }
              className="w-12 text-center text-xs font-mono font-bold bg-transparent outline-none"
            />
            <button
              type="button"
              onClick={() => patch({ startPage: (pageNumberOptions.startPage ?? 1) + 1 })}
              className="px-2.5 py-1.5 text-xs font-black hover:bg-secondary cursor-pointer"
            >
              +
            </button>
          </div>
        </div>

        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <div>
            <div className="text-xs font-bold text-foreground">Skip First Page (Cover)</div>
            <div className="text-[10px] text-muted-foreground">
              Keep cover page clean; start numbering on page 2
            </div>
          </div>
          <input
            type="checkbox"
            checked={Boolean(pageNumberOptions.skipFirstPage)}
            onChange={(e) => patch({ skipFirstPage: e.target.checked })}
            className="h-4 w-4 accent-[#ff5500] rounded cursor-pointer"
          />
        </label>

        <div className="space-y-1.5">
          <label className="text-[11px] font-bold text-muted-foreground block">Apply To Pages</label>
          <div className="grid grid-cols-4 gap-1">
            {(
              [
                { id: "all", label: "All" },
                { id: "odd", label: "Odd" },
                { id: "even", label: "Even" },
                { id: "custom", label: "Custom" },
              ] as const
            ).map((sc) => {
              const active = (pageNumberOptions.scope || "all") === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => patch({ scope: sc.id })}
                  className={`rounded-xl border py-1.5 text-[11px] font-bold transition cursor-pointer ${
                    active
                      ? "border-[#ff5500] bg-[#ff5500] text-white"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {sc.label}
                </button>
              );
            })}
          </div>
          {pageNumberOptions.scope === "custom" && (
            <input
              type="text"
              value={pageNumberCustomPagesStr}
              onChange={(e) => setPageNumberCustomPagesStr(e.target.value)}
              placeholder={`e.g. 2-${Math.max(2, totalPages)} or 1, 3-5`}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-mono font-bold text-foreground outline-none focus:border-[#ff5500]"
            />
          )}
        </div>
      </div>

      {/* 4. TYPOGRAPHY, COLOR & BACKGROUND PILL */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
          <Type className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>Typography &amp; Style</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-muted-foreground block">Font Family</label>
            <ThemedSelect
              value={pageNumberOptions.fontFamily || "Helvetica"}
              onChange={(e) =>
                patch({ fontFamily: e.target.value as PdfPageNumberFontFamily })
              }
              className="w-full rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-bold text-foreground outline-none focus:border-[#ff5500]"
            >
              <option value="Helvetica">Helvetica</option>
              <option value="Helvetica-Bold">Helvetica Bold</option>
              <option value="Times-Roman">Times Serif</option>
              <option value="Times-Bold">Times Bold</option>
              <option value="Courier">Courier Mono</option>
              <option value="Courier-Bold">Courier Bold</option>
            </ThemedSelect>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground">
              <span>Font Size</span>
              <span className="font-mono text-foreground">{pageNumberOptions.fontSize ?? 11} pt</span>
            </div>
            <input
              type="range"
              min={8}
              max={36}
              step={1}
              value={pageNumberOptions.fontSize ?? 11}
              onChange={(e) => patch({ fontSize: Number(e.target.value) })}
              className="w-full accent-[#ff5500] mt-2"
            />
          </div>
        </div>

        {/* Text Color + Custom Picker */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground">
            <span>Text Color</span>
            <span className="font-mono uppercase">{pageNumberOptions.color || "#111827"}</span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {COLOR_SWATCHES.map((sw) => {
              const active =
                (pageNumberOptions.color || "#111827").toLowerCase() === sw.hex.toLowerCase();
              return (
                <button
                  key={sw.hex}
                  type="button"
                  title={sw.label}
                  onClick={() => patch({ color: sw.hex })}
                  className={`h-6 w-6 rounded-full border-2 transition cursor-pointer ${
                    active ? "scale-115 border-[#ff5500] ring-2 ring-[#ff5500]/30" : "border-border"
                  }`}
                  style={{ backgroundColor: sw.hex }}
                />
              );
            })}
            <input
              type="color"
              value={pageNumberOptions.color || "#111827"}
              onChange={(e) => patch({ color: e.target.value })}
              title="Custom color"
              className="h-6 w-8 rounded-lg border border-border bg-transparent cursor-pointer"
            />
          </div>
        </div>

        {/* Opacity */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground">
            <span>Opacity</span>
            <span className="font-mono text-foreground">
              {Math.round((pageNumberOptions.opacity ?? 1) * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={20}
            max={100}
            step={5}
            value={Math.round((pageNumberOptions.opacity ?? 1) * 100)}
            onChange={(e) => patch({ opacity: Number(e.target.value) / 100 })}
            className="w-full accent-[#ff5500]"
          />
        </div>

        {/* Background Pill Badge */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-muted-foreground block">
            Background Badge Style
          </label>
          <div className="grid grid-cols-4 gap-1">
            {(
              [
                { id: "none", label: "None" },
                { id: "white", label: "White Pill" },
                { id: "dark", label: "Black Pill" },
                { id: "orange", label: "Orange Pill" },
              ] as Array<{ id: PdfPageNumberBgStyle; label: string }>
            ).map((bg) => {
              const active = (pageNumberOptions.bgStyle || "none") === bg.id;
              return (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => patch({ bgStyle: bg.id })}
                  className={`rounded-xl border py-1.5 px-1 text-[10px] font-bold transition cursor-pointer ${
                    active
                      ? "border-[#ff5500] bg-[#ff5500]/10 text-[#ff5500]"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {bg.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 5. MARGINS */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-xs font-extrabold text-foreground">Margins</label>
          <div className="flex items-center gap-1">
            {[
              { label: "Compact", x: 18, y: 16 },
              { label: "Standard", x: 32, y: 28 },
              { label: "Wide", x: 52, y: 46 },
            ].map((m) => (
              <button
                key={m.label}
                type="button"
                onClick={() => patch({ marginX: m.x, marginY: m.y })}
                className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold transition cursor-pointer ${
                  pageNumberOptions.marginX === m.x && pageNumberOptions.marginY === m.y
                    ? "border-[#ff5500] bg-[#ff5500] text-white"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground">
              <span>Vertical (Top/Bottom)</span>
              <span className="font-mono text-foreground">{pageNumberOptions.marginY ?? 28}pt</span>
            </div>
            <input
              type="range"
              min={8}
              max={120}
              step={2}
              value={pageNumberOptions.marginY ?? 28}
              onChange={(e) => patch({ marginY: Number(e.target.value) })}
              className="w-full accent-[#ff5500]"
            />
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground">
              <span>Horizontal (Left/Right)</span>
              <span className="font-mono text-foreground">{pageNumberOptions.marginX ?? 32}pt</span>
            </div>
            <input
              type="range"
              min={8}
              max={120}
              step={2}
              value={pageNumberOptions.marginX ?? 32}
              onChange={(e) => patch({ marginX: Number(e.target.value) })}
              className="w-full accent-[#ff5500]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
