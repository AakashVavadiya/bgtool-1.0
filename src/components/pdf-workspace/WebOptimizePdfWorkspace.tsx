// Dedicated Web Optimize PDF Studio:
// Left Panel: Live Pre-Flight Web Readiness Audit (score, 4G/3G load estimate, embedded image audit, detected bloat badges) + High-DPI Full-Page Preview + Multi-PDF batch tabs.
// Right Panel: Complete Web Optimization Settings (4 Profiles, In-place Image DPI/Quality/Grayscale, Object Streams, Dead Object Purge, Metadata/AppData/Comments/Forms/JS cleanup, Initial Web Viewer Layout & Panel).
import { ThemedSelect } from "@/components/ui/ThemedSelect";
import React, { useEffect, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Gauge,
  Globe,
  Image as ImageIcon,
  Layers,
  Loader2,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Upload,
  X,
  Zap,
} from "lucide-react";
import {
  analyzePdfForWeb,
  DEFAULT_WEB_OPTIMIZE_OPTIONS,
  WEB_OPTIMIZE_PRESETS,
  type PdfWebAuditReport,
  type WebOptimizePageLayout,
  type WebOptimizePageMode,
  type WebOptimizePdfOptions,
  type WebOptimizePresetId,
} from "@/lib/pdf-web-optimizer";
import { renderPdfPage } from "@/lib/pdf-preview";

export interface WebOptimizePdfWorkspaceProps {
  files?: Array<{
    id: string;
    name: string;
    size: number;
    buffer: ArrayBuffer;
    pageCount?: number | undefined;
  }> | undefined;
  activeFileIndex?: number | undefined;
  setActiveFileIndex?: React.Dispatch<React.SetStateAction<number>> | undefined;
  removeFile?: ((idx: number) => void) | undefined;
  activeFile: {
    id?: string | undefined;
    name: string;
    size: number;
    buffer: ArrayBuffer;
    pageCount?: number | undefined;
  } | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  setPreviewModalItem?: (item: any) => void;
  webOptimizeOptions: WebOptimizePdfOptions;
  setWebOptimizeOptions: React.Dispatch<React.SetStateAction<WebOptimizePdfOptions>>;
}

function fmtSize(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const k = 1024;
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
  return `${(bytes / Math.pow(k, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

/**
 * LEFT WIDE PRE-FLIGHT DIAGNOSTIC & PAGE PREVIEW PANEL
 */
export function WebOptimizePdfPreviewPanel({
  files = [],
  activeFileIndex = 0,
  setActiveFileIndex,
  removeFile,
  activeFile,
  fileInputRef,
  setPreviewModalItem,
  webOptimizeOptions,
}: WebOptimizePdfWorkspaceProps) {
  const [audit, setAudit] = useState<PdfWebAuditReport | null>(null);
  const [isAuditing, setIsAuditing] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageImageUrl, setPageImageUrl] = useState<string | null>(null);
  const [isLoadingPage, setIsLoadingPage] = useState<boolean>(false);

  const totalPages = Math.max(1, audit?.pageCount || activeFile?.pageCount || 1);

  // Run Pre-Flight Web Readiness Audit when active file changes
  useEffect(() => {
    if (!activeFile?.buffer) {
      setAudit(null);
      return;
    }
    let alive = true;
    setIsAuditing(true);
    setCurrentPage(1);
    analyzePdfForWeb(activeFile.buffer)
      .then((res) => {
        if (alive) {
          setAudit(res);
          setIsAuditing(false);
        }
      })
      .catch(() => {
        if (alive) setIsAuditing(false);
      });
    return () => {
      alive = false;
    };
  }, [activeFile?.id, activeFile?.buffer]);

  // Render high-DPI current page
  useEffect(() => {
    if (!activeFile?.buffer) {
      setPageImageUrl(null);
      return;
    }
    let alive = true;
    setIsLoadingPage(true);
    renderPdfPage(activeFile.buffer, currentPage, 1.65)
      .then((res) => {
        if (alive) {
          setPageImageUrl(res.dataUrl);
          setIsLoadingPage(false);
        }
      })
      .catch(() => {
        if (alive) setIsLoadingPage(false);
      });
    return () => {
      alive = false;
    };
  }, [activeFile?.id, activeFile?.buffer, currentPage]);

  const scoreColor =
    !audit
      ? "text-[#ff5500]"
      : audit.readinessScore >= 80
        ? "text-emerald-600 dark:text-emerald-400"
        : audit.readinessScore >= 55
          ? "text-amber-600 dark:text-amber-400"
          : "text-red-600 dark:text-red-400";

  return (
    <div className="flex flex-col gap-3.5">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5500]" />
          <h3 className="font-display font-extrabold uppercase text-xs sm:text-sm tracking-wider text-foreground">
            WEB STREAMING PRE-FLIGHT &amp; PREVIEW
          </h3>
          {files.length > 1 && (
            <span className="rounded-full bg-[#ff5500]/12 text-[#ff5500] px-2 py-0.5 text-[10px] font-extrabold">
              {files.length} PDFs Batch
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="flex items-center rounded-xl border border-border bg-secondary/70 p-0.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="px-2 text-[11px] font-mono font-bold text-foreground">
              Page {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {activeFile && setPreviewModalItem && (
            <button
              type="button"
              onClick={() => setPreviewModalItem(activeFile)}
              className="inline-flex items-center gap-1 rounded-xl border border-border bg-card hover:bg-secondary px-2.5 py-1.5 text-xs font-bold text-foreground cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5 text-[#ff5500]" />
              <span>Full Preview</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff5500] hover:bg-[#e04b00] px-3 py-1.5 text-xs font-extrabold text-white shadow-xs transition cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 stroke-[2.5]" />
            <span>{files.length > 1 ? "Add PDF" : "Add / Change"}</span>
          </button>
        </div>
      </div>

      {/* Multi-PDF Batch Tabs */}
      {files.length > 1 && setActiveFileIndex && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {files.map((f, idx) => (
            <div
              key={f.id}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-bold shrink-0 ${
                idx === activeFileIndex
                  ? "border-[#ff5500] bg-[#ff5500]/10 text-[#ff5500]"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveFileIndex(idx)}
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

      {/* Pre-Flight Web Readiness Audit Card */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gauge className="h-4 w-4 text-[#ff5500]" />
            <span className="text-xs font-extrabold uppercase tracking-wider text-foreground">
              Pre-Flight Web Readiness Audit
            </span>
          </div>
          {isAuditing ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#ff5500]" />
              Analyzing PDF structure...
            </span>
          ) : audit ? (
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-muted-foreground">Current Score:</span>
              <span className={`text-sm font-black font-mono ${scoreColor}`}>
                {audit.readinessScore}/100
              </span>
            </div>
          ) : null}
        </div>

        {audit && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="rounded-xl border border-border bg-card p-2.5">
                <div className="text-[10px] font-bold text-muted-foreground">Current Size</div>
                <div className="text-sm font-black text-foreground mt-0.5">
                  {fmtSize(audit.fileSize)}
                </div>
              </div>
              <div className="rounded-xl border border-border bg-card p-2.5">
                <div className="text-[10px] font-bold text-muted-foreground">Est. 4G / 3G Load</div>
                <div className="text-sm font-black text-foreground mt-0.5">
                  {audit.estLoad4gSec}s{" "}
                  <span className="text-[10px] font-bold text-muted-foreground">
                    / {audit.estLoad3gSec}s
                  </span>
                </div>
              </div>
              <div className="rounded-xl border border-border bg-card p-2.5">
                <div className="text-[10px] font-bold text-muted-foreground">Embedded Images</div>
                <div className="text-sm font-black text-foreground mt-0.5">
                  {audit.embeddedImageCount}
                  {audit.oversizedImageCount > 0 && (
                    <span className="ml-1 text-[10px] font-extrabold text-[#ff5500]">
                      ({audit.oversizedImageCount} HD)
                    </span>
                  )}
                </div>
              </div>
              <div className="rounded-xl border border-border bg-card p-2.5">
                <div className="text-[10px] font-bold text-muted-foreground">Vector Text</div>
                <div className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>100% Preserved</span>
                </div>
              </div>
            </div>

            {/* Detected Structure / Bloat Chips */}
            <div className="flex flex-wrap gap-1.5">
              {!audit.isLinearizedHeader && (
                <span className="rounded-full bg-amber-500/12 border border-amber-500/30 text-amber-700 dark:text-amber-300 px-2.5 py-0.5 text-[10px] font-bold">
                  Not Yet Web-Optimized
                </span>
              )}
              {audit.oversizedImageCount > 0 && (
                <span className="rounded-full bg-[#ff5500]/12 border border-[#ff5500]/30 text-[#ff5500] px-2.5 py-0.5 text-[10px] font-bold">
                  {audit.oversizedImageCount} Oversized Image{audit.oversizedImageCount === 1 ? "" : "s"}
                </span>
              )}
              {audit.hasXmpMetadata && (
                <span className="rounded-full bg-secondary border border-border text-muted-foreground px-2.5 py-0.5 text-[10px] font-bold">
                  XMP Metadata Detected
                </span>
              )}
              {audit.hasAppPieceInfo && (
                <span className="rounded-full bg-secondary border border-border text-muted-foreground px-2.5 py-0.5 text-[10px] font-bold">
                  App PieceInfo Bloat
                </span>
              )}
              {audit.hasPageThumbnails && (
                <span className="rounded-full bg-secondary border border-border text-muted-foreground px-2.5 py-0.5 text-[10px] font-bold">
                  Embedded Page Thumbnails
                </span>
              )}
              {audit.hasComments && (
                <span className="rounded-full bg-secondary border border-border text-muted-foreground px-2.5 py-0.5 text-[10px] font-bold">
                  Review Comments Present
                </span>
              )}
              {audit.hasLinks && (
                <span className="rounded-full bg-emerald-500/12 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 px-2.5 py-0.5 text-[10px] font-bold">
                  Hyperlinks Preserved
                </span>
              )}
              {audit.hasJavaScript && (
                <span className="rounded-full bg-red-500/12 border border-red-500/30 text-red-600 dark:text-red-400 px-2.5 py-0.5 text-[10px] font-bold">
                  JavaScript Actions Detected
                </span>
              )}
            </div>
          </>
        )}
      </div>

      {/* Live Page Preview Stage */}
      <div className="relative flex flex-col items-center justify-center rounded-2xl border border-border bg-neutral-100/90 dark:bg-[#0d0d11] p-5 min-h-[420px] max-h-[540px] overflow-auto custom-scrollbar shadow-inner">
        {isLoadingPage ? (
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <Loader2 className="h-7 w-7 animate-spin text-[#ff5500]" />
            <span className="text-xs font-bold">Rendering Page {currentPage}...</span>
          </div>
        ) : pageImageUrl ? (
          <img
            src={pageImageUrl}
            alt={`PDF Page ${currentPage}`}
            className={`max-h-[460px] w-auto rounded-lg bg-white shadow-2xl border border-neutral-300/80 dark:border-neutral-700 transition-all ${
              webOptimizeOptions.grayscaleImages ? "grayscale-[35%]" : ""
            }`}
          />
        ) : null}

        {/* Active Pipeline Summary Pill */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[10.5px] font-bold text-muted-foreground">
          <span className="inline-flex items-center gap-1 rounded-full bg-card border border-border px-2.5 py-1">
            <Zap className="h-3 w-3 text-[#ff5500]" />
            {webOptimizeOptions.optimizeImages
              ? `Images: ${webOptimizeOptions.targetImageDpi ?? 150} DPI @ ${webOptimizeOptions.imageQuality ?? 80}%`
              : "Images: Lossless (Untouched)"}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-card border border-border px-2.5 py-1">
            <Globe className="h-3 w-3 text-[#ff5500]" />
            {webOptimizeOptions.useObjectStreams !== false ? "PDF 1.5+ Object Streams" : "Classic XRef"}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-card border border-border px-2.5 py-1">
            <Layers className="h-3 w-3 text-[#ff5500]" />
            View: {webOptimizeOptions.pageLayout || "OneColumn"}
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * RIGHT COMPREHENSIVE WEB OPTIMIZATION SETTINGS SIDEBAR
 */
export function WebOptimizePdfSettingsPanel({
  webOptimizeOptions,
  setWebOptimizeOptions,
}: WebOptimizePdfWorkspaceProps) {
  const patch = (next: Partial<WebOptimizePdfOptions>, markCustom = true) => {
    setWebOptimizeOptions((prev) => ({
      ...prev,
      ...next,
      ...(markCustom ? { preset: "custom" as WebOptimizePresetId } : {}),
    }));
  };

  const applyPreset = (id: Exclude<WebOptimizePresetId, "custom">) => {
    setWebOptimizeOptions((prev) => ({
      ...prev,
      ...WEB_OPTIMIZE_PRESETS[id].patch,
    }));
  };

  return (
    <div className="space-y-4 max-h-[640px] overflow-y-auto custom-scrollbar pr-1">
      {/* Header + Reset */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-muted-foreground">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>Web Optimize Settings</span>
        </div>
        <button
          type="button"
          onClick={() => setWebOptimizeOptions({ ...DEFAULT_WEB_OPTIMIZE_OPTIONS })}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground hover:text-[#ff5500] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* 1. QUICK WEB PROFILES */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
          <Sparkles className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>Optimization Profile</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {(
            Object.keys(WEB_OPTIMIZE_PRESETS) as Array<Exclude<WebOptimizePresetId, "custom">>
          ).map((key) => {
            const p = WEB_OPTIMIZE_PRESETS[key];
            const active = webOptimizeOptions.preset === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => applyPreset(key)}
                className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
                  active
                    ? "border-[#ff5500] bg-[#ff5500]/10 shadow-2xs"
                    : "border-border bg-card hover:border-foreground/30"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`text-[11px] font-extrabold ${
                      active ? "text-[#ff5500]" : "text-foreground"
                    }`}
                  >
                    {p.label}
                  </span>
                  {active && <Check className="h-3.5 w-3.5 text-[#ff5500] stroke-[3] shrink-0" />}
                </div>
                <div className="text-[9.5px] font-bold text-muted-foreground mt-0.5">{p.badge}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. EMBEDDED IMAGE OPTIMIZATION */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-3">
        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-3.5 w-3.5 text-[#ff5500]" />
            <div>
              <div className="text-xs font-extrabold text-foreground">
                Optimize Embedded Images
              </div>
              <div className="text-[10px] text-muted-foreground">
                Re-encodes photos in-place; vector text stays 100% sharp
              </div>
            </div>
          </div>
          <input
            type="checkbox"
            checked={Boolean(webOptimizeOptions.optimizeImages)}
            onChange={(e) => patch({ optimizeImages: e.target.checked })}
            className="h-4 w-4 accent-[#ff5500] cursor-pointer"
          />
        </label>

        {webOptimizeOptions.optimizeImages && (
          <div className="space-y-3 pt-1 border-t border-border/70">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-muted-foreground block">
                Max Image Resolution (DPI)
              </label>
              <div className="grid grid-cols-5 gap-1">
                {([72, 96, 150, 200, 300] as const).map((dpi) => (
                  <button
                    key={dpi}
                    type="button"
                    onClick={() => patch({ targetImageDpi: dpi })}
                    className={`rounded-lg border py-1.5 text-[10.5px] font-extrabold transition cursor-pointer ${
                      (webOptimizeOptions.targetImageDpi ?? 150) === dpi
                        ? "border-[#ff5500] bg-[#ff5500] text-white"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {dpi}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground">
                <span>JPEG Compression Quality</span>
                <span className="font-mono text-foreground">
                  {webOptimizeOptions.imageQuality ?? 80}%
                </span>
              </div>
              <input
                type="range"
                min={50}
                max={95}
                step={5}
                value={webOptimizeOptions.imageQuality ?? 80}
                onChange={(e) => patch({ imageQuality: Number(e.target.value) })}
                className="w-full accent-[#ff5500]"
              />
            </div>

            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span className="text-xs font-bold text-foreground">Convert Photos to Grayscale</span>
              <input
                type="checkbox"
                checked={Boolean(webOptimizeOptions.grayscaleImages)}
                onChange={(e) => patch({ grayscaleImages: e.target.checked })}
                className="h-4 w-4 accent-[#ff5500] cursor-pointer"
              />
            </label>
          </div>
        )}
      </div>

      {/* 3. STREAMING STRUCTURE & BLOAT CLEANUP */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
          <Zap className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>Streaming &amp; Bloat Cleanup</span>
        </div>

        {(
          [
            {
              key: "useObjectStreams",
              title: "PDF 1.5+ Compressed Object Streams",
              sub: "Compacts cross-reference table & structural dictionaries",
            },
            {
              key: "purgeUnusedObjects",
              title: "Purge Unused & Dead Objects",
              sub: "Removes incremental edit history & orphaned streams",
            },
            {
              key: "stripMetadata",
              title: "Strip XMP Metadata & Author Info",
              sub: "Removes XML packets, creator software & keywords",
            },
            {
              key: "stripAppData",
              title: "Remove App Data & Thumbnails",
              sub: "Strips PieceInfo (Illustrator/Photoshop) & page thumbs",
            },
            {
              key: "removeComments",
              title: "Remove Review Comments",
              sub: "Deletes sticky notes & markups (preserves hyperlinks)",
            },
            {
              key: "flattenFormFields",
              title: "Flatten Form Fields",
              sub: "Locks AcroForm inputs into lightweight static graphics",
            },
            {
              key: "removeJavaScript",
              title: "Strip JavaScript Actions",
              sub: "Removes /JS & /OpenAction scripts for safe web hosting",
            },
          ] as const
        ).map((item) => (
          <label
            key={item.key}
            className="flex items-center justify-between gap-2 py-0.5 cursor-pointer"
          >
            <div>
              <div className="text-[11.5px] font-bold text-foreground leading-tight">
                {item.title}
              </div>
              <div className="text-[9.5px] text-muted-foreground">{item.sub}</div>
            </div>
            <input
              type="checkbox"
              checked={Boolean(webOptimizeOptions[item.key])}
              onChange={(e) => patch({ [item.key]: e.target.checked })}
              className="h-4 w-4 accent-[#ff5500] shrink-0 cursor-pointer"
            />
          </label>
        ))}
      </div>

      {/* 4. INITIAL WEB VIEWER DISPLAY */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
          <Globe className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>Initial Web Viewer Settings</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-muted-foreground block">Page Layout</label>
            <ThemedSelect
              value={webOptimizeOptions.pageLayout || "OneColumn"}
              onChange={(e) =>
                patch({ pageLayout: e.target.value as WebOptimizePageLayout }, false)
              }
              className="w-full rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-bold text-foreground outline-none focus:border-[#ff5500]"
            >
              <option value="OneColumn">Continuous Scroll</option>
              <option value="SinglePage">Single Page</option>
              <option value="TwoColumnLeft">Two-Page Continuous</option>
              <option value="TwoPageLeft">Two-Page Spread</option>
            </ThemedSelect>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-muted-foreground block">
              Initial Panel
            </label>
            <ThemedSelect
              value={webOptimizeOptions.pageMode || "UseNone"}
              onChange={(e) =>
                patch({ pageMode: e.target.value as WebOptimizePageMode }, false)
              }
              className="w-full rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-bold text-foreground outline-none focus:border-[#ff5500]"
            >
              <option value="UseNone">Clean Full View</option>
              <option value="UseOutlines">Open Bookmarks</option>
              <option value="UseThumbs">Open Thumbnails</option>
            </ThemedSelect>
          </div>
        </div>
      </div>
    </div>
  );
}
