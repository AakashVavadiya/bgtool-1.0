// Interactive Flatten PDF Studio:
// - Live Interactive Element Audit (Form Fields, Annotations, Hyperlinks, OCG Layers, JS/Actions)
// - Page Preview with live orange bounding-box overlays highlighting detected fields & annotations
// - Smart Vector Flatten (keeps body text searchable) vs Full Visual Burn-In (150/200/300 DPI uneditable)
// - Granular checkboxes, Page Range scope, Zoom controls, and Multi-PDF batch selector
import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FileCheck2,
  FilePlus,
  FileText,
  Layers,
  Link2,
  Loader2,
  Lock,
  MessageSquareText,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { renderPdfPage } from "@/lib/pdf-preview";
import { parseLayoutPageRange } from "@/lib/pdf-layout-engines";
import {
  DEFAULT_FLATTEN_PDF_OPTIONS,
  type FlattenAuditReport,
  type FlattenPdfOptions,
  type FlattenVisualDpi,
} from "@/lib/pdf-flattener";

interface UploadedPdfLite {
  id: string;
  name: string;
  size: number;
  buffer: ArrayBuffer;
  pageCount?: number | undefined;
}

export interface FlattenPdfStudioProps {
  files: UploadedPdfLite[];
  setFiles: React.Dispatch<React.SetStateAction<any[]>>;
  activeFile: UploadedPdfLite | null;
  activeFileIndex: number;
  setActiveFileIndex: React.Dispatch<React.SetStateAction<number>>;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  flattenOptions: FlattenPdfOptions;
  setFlattenOptions: React.Dispatch<React.SetStateAction<FlattenPdfOptions>>;
  flattenAudit: FlattenAuditReport | null;
  isAuditingFlatten: boolean;
}

export function FlattenPdfPreviewPanel({
  files = [],
  setFiles,
  activeFile,
  activeFileIndex,
  setActiveFileIndex,
  fileInputRef,
  flattenOptions,
  flattenAudit,
  isAuditingFlatten,
}: FlattenPdfStudioProps) {
  const totalPages = Math.max(1, activeFile?.pageCount || flattenAudit?.pageCount || 1);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoomPercent, setZoomPercent] = useState(100);
  const [showAuditBoxes, setShowAuditBoxes] = useState(true);
  const [pageUrl, setPageUrl] = useState<string | null>(null);
  const [pageAspect, setPageAspect] = useState(595.28 / 841.89);
  const [isLoadingPage, setIsLoadingPage] = useState(false);

  const safePage = Math.max(1, Math.min(totalPages, currentPage));

  useEffect(() => {
    setCurrentPage(1);
  }, [activeFile?.id]);

  useEffect(() => {
    if (!activeFile?.buffer) {
      setPageUrl(null);
      return;
    }
    let alive = true;
    setIsLoadingPage(true);
    const scale = zoomPercent > 140 ? 1.85 : 1.4;
    renderPdfPage(activeFile.buffer, safePage, scale)
      .then((res) => {
        if (!alive) return;
        setPageUrl(res.dataUrl);
        if (res.width > 0 && res.height > 0) setPageAspect(res.width / res.height);
        setIsLoadingPage(false);
      })
      .catch(() => {
        if (alive) setIsLoadingPage(false);
      });
    return () => {
      alive = false;
    };
  }, [activeFile?.id, activeFile?.buffer, safePage, zoomPercent > 140]);

  const targetPages = useMemo(
    () => parseLayoutPageRange(flattenOptions.pageRangeStr, totalPages),
    [flattenOptions.pageRangeStr, totalPages]
  );
  const isCurrentPageTargeted = targetPages.includes(safePage);

  const currentPageElements = useMemo(
    () => (flattenAudit?.pageElements || []).filter((el) => el.page === safePage),
    [flattenAudit?.pageElements, safePage]
  );

  const isVisualMode = flattenOptions.mode === "visual";
  const willFlattenForms = isVisualMode || flattenOptions.flattenFormFields;
  const willFlattenAnnots = isVisualMode || flattenOptions.flattenAnnotations;
  const willPreserveLinks = !isVisualMode && (!flattenOptions.flattenAnnotations || flattenOptions.preserveLinks);
  const willStripLayersScripts =
    isVisualMode || flattenOptions.mergeOcgLayers || flattenOptions.stripJavaScript;

  const previewW = Math.round((420 * zoomPercent) / 100);
  const previewH = Math.round(previewW / Math.max(0.35, pageAspect));

  const formCount = flattenAudit?.formFieldCount ?? 0;
  const annotCount = flattenAudit?.annotationCount ?? 0;
  const linkCount = flattenAudit?.linkCount ?? 0;
  const layersAndScriptsCount =
    (flattenAudit?.ocgLayerCount ?? 0) + (flattenAudit?.scriptCount ?? 0);

  return (
    <div className="flex flex-col gap-3">
      {/* Multi-PDF File Bar (when 1+ files loaded) */}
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

      {/* Live Interactive Document Audit Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {/* 1. Form Fields */}
        <div className="rounded-2xl border border-border bg-card p-2.5 flex flex-col gap-1">
          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              <FileCheck2 className="h-3 w-3 text-[#ff5500]" />
              Forms
            </span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[9px] font-black uppercase ${
                formCount === 0
                  ? "bg-secondary text-muted-foreground"
                  : willFlattenForms
                    ? "bg-[#ff5500]/15 text-[#ff5500]"
                    : "bg-secondary text-foreground"
              }`}
            >
              {isAuditingFlatten ? "..." : formCount === 0 ? "None" : willFlattenForms ? "Will Lock" : "Keep"}
            </span>
          </div>
          <div className="text-base font-mono font-black text-foreground">
            {isAuditingFlatten ? "—" : formCount}
          </div>
          <div className="text-[9.5px] text-muted-foreground truncate">
            {formCount > 0 && flattenAudit
              ? [
                  flattenAudit.formBreakdown.text ? `${flattenAudit.formBreakdown.text} text` : "",
                  flattenAudit.formBreakdown.checkbox ? `${flattenAudit.formBreakdown.checkbox} check` : "",
                  flattenAudit.formBreakdown.dropdown ? `${flattenAudit.formBreakdown.dropdown} list` : "",
                  flattenAudit.formBreakdown.signature ? `${flattenAudit.formBreakdown.signature} sig` : "",
                ]
                  .filter(Boolean)
                  .join(", ") || "Interactive fields"
              : "No fillable fields"}
          </div>
        </div>

        {/* 2. Annotations & Markup */}
        <div className="rounded-2xl border border-border bg-card p-2.5 flex flex-col gap-1">
          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              <MessageSquareText className="h-3 w-3 text-[#ff5500]" />
              Annots
            </span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[9px] font-black uppercase ${
                annotCount === 0
                  ? "bg-secondary text-muted-foreground"
                  : willFlattenAnnots
                    ? "bg-[#ff5500]/15 text-[#ff5500]"
                    : "bg-secondary text-foreground"
              }`}
            >
              {isAuditingFlatten ? "..." : annotCount === 0 ? "None" : willFlattenAnnots ? "Will Bake" : "Keep"}
            </span>
          </div>
          <div className="text-base font-mono font-black text-foreground">
            {isAuditingFlatten ? "—" : annotCount}
          </div>
          <div className="text-[9.5px] text-muted-foreground truncate">
            Comments, stamps, markup
          </div>
        </div>

        {/* 3. Hyperlinks */}
        <div className="rounded-2xl border border-border bg-card p-2.5 flex flex-col gap-1">
          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              <Link2 className="h-3 w-3 text-[#ff5500]" />
              Links
            </span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[9px] font-black uppercase ${
                linkCount === 0
                  ? "bg-secondary text-muted-foreground"
                  : willPreserveLinks
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                    : "bg-[#ff5500]/15 text-[#ff5500]"
              }`}
            >
              {isAuditingFlatten ? "..." : linkCount === 0 ? "None" : willPreserveLinks ? "Preserved" : "Flatten"}
            </span>
          </div>
          <div className="text-base font-mono font-black text-foreground">
            {isAuditingFlatten ? "—" : linkCount}
          </div>
          <div className="text-[9.5px] text-muted-foreground truncate">
            {willPreserveLinks ? "Stay clickable" : "Converted to flat"}
          </div>
        </div>

        {/* 4. Layers & Scripts */}
        <div className="rounded-2xl border border-border bg-card p-2.5 flex flex-col gap-1">
          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              <ShieldAlert className="h-3 w-3 text-[#ff5500]" />
              Layers/JS
            </span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[9px] font-black uppercase ${
                layersAndScriptsCount === 0
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  : willStripLayersScripts
                    ? "bg-[#ff5500]/15 text-[#ff5500]"
                    : "bg-secondary text-foreground"
              }`}
            >
              {isAuditingFlatten
                ? "..."
                : layersAndScriptsCount === 0
                  ? "Clean"
                  : willStripLayersScripts
                    ? "Will Scrub"
                    : "Keep"}
            </span>
          </div>
          <div className="text-base font-mono font-black text-foreground">
            {isAuditingFlatten ? "—" : layersAndScriptsCount}
          </div>
          <div className="text-[9.5px] text-muted-foreground truncate">
            {flattenAudit
              ? `${flattenAudit.ocgLayerCount} OCG • ${flattenAudit.scriptCount} JS`
              : "OCG layers & scripts"}
          </div>
        </div>
      </div>

      {/* Preview Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5500]" />
          <h3 className="font-display font-extrabold uppercase text-xs tracking-wider text-foreground">
            FLATTEN AUDIT PREVIEW
          </h3>
          <span
            className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${
              isCurrentPageTargeted
                ? "bg-[#ff5500]/12 border-[#ff5500]/30 text-[#ff5500]"
                : "bg-secondary border-border text-muted-foreground"
            }`}
          >
            {isCurrentPageTargeted
              ? isVisualMode
                ? `Visual Burn-In (${flattenOptions.visualDpi} DPI)`
                : "Smart Vector Flatten"
              : "Untouched (Outside Range)"}
          </span>
          {currentPageElements.length > 0 && (
            <span className="text-[10.5px] font-mono font-bold text-muted-foreground">
              {currentPageElements.length} element{currentPageElements.length === 1 ? "" : "s"} on P.{safePage}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Highlight Detected Interactive Elements Toggle */}
          <button
            type="button"
            onClick={() => setShowAuditBoxes((v) => !v)}
            title="Show or hide detected form field & annotation highlights"
            className={`inline-flex items-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-bold transition cursor-pointer ${
              showAuditBoxes
                ? "border-[#ff5500] bg-[#ff5500]/12 text-[#ff5500]"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            {showAuditBoxes ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">Highlights</span>
          </button>

          {/* Zoom Controls */}
          <div className="flex items-center rounded-xl border border-border bg-secondary/70 p-0.5">
            <button
              type="button"
              disabled={zoomPercent <= 75}
              onClick={() => setZoomPercent((z) => Math.max(75, z - 25))}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoomPercent(100)}
              className="px-1.5 text-[11px] font-mono font-extrabold text-foreground hover:text-[#ff5500] cursor-pointer"
            >
              {zoomPercent}%
            </button>
            <button
              type="button"
              disabled={zoomPercent >= 200}
              onClick={() => setZoomPercent((z) => Math.min(200, z + 25))}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Page Navigator */}
          <div className="flex items-center rounded-xl border border-border bg-secondary/70 p-0.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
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
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Rendered Page Canvas + Detected Interactive Element Overlays */}
      <div className="relative flex overflow-auto rounded-2xl border border-border bg-neutral-100/90 dark:bg-[#0d0d11] p-5 min-h-[430px] max-h-[560px]">
        {isLoadingPage ? (
          <div className="m-auto flex flex-col items-center gap-2 text-muted-foreground">
            <Loader2 className="h-7 w-7 animate-spin text-[#ff5500]" />
            <span className="text-xs font-bold">Rendering Page {safePage}...</span>
          </div>
        ) : pageUrl ? (
          <div className="m-auto flex flex-col items-center gap-2.5">
            <div
              className="relative bg-white shadow-2xl border border-neutral-300 dark:border-neutral-700 overflow-hidden shrink-0"
              style={{ width: `${previewW}px`, height: `${previewH}px` }}
            >
              <img
                src={pageUrl}
                alt={`Page ${safePage}`}
                draggable={false}
                className="w-full h-full object-fill select-none pointer-events-none"
              />

              {/* Live Bounding-Box Highlights for Form Fields, Annotations & Links */}
              {showAuditBoxes &&
                isCurrentPageTargeted &&
                currentPageElements.map((el) => {
                  const isPreservedLink = el.kind === "link" && willPreserveLinks;
                  const isSkipped =
                    (el.kind === "form" && !willFlattenForms) ||
                    (el.kind === "annotation" && !willFlattenAnnots);

                  if (isSkipped) return null;

                  return (
                    <div
                      key={el.id}
                      title={`${el.kind.toUpperCase()} (${el.subtype}): ${el.label} — ${
                        isPreservedLink ? "Preserved clickable link" : "Will be flattened & locked"
                      }`}
                      className={`absolute rounded-[3px] border transition-opacity pointer-events-auto group ${
                        isPreservedLink
                          ? "border-emerald-500/80 bg-emerald-500/12"
                          : el.kind === "form"
                            ? "border-[#ff5500] border-dashed bg-[#ff5500]/12"
                            : "border-amber-500 border-dashed bg-amber-500/15"
                      }`}
                      style={{
                        left: `${el.xPct}%`,
                        top: `${el.yPct}%`,
                        width: `${el.wPct}%`,
                        height: `${el.hPct}%`,
                      }}
                    >
                      <span
                        className={`hidden group-hover:inline-block absolute -top-5 left-0 z-30 rounded px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow whitespace-nowrap ${
                          isPreservedLink ? "bg-emerald-600" : "bg-[#ff5500]"
                        }`}
                      >
                        {isPreservedLink ? "LINK KEPT" : `LOCK: ${el.label}`}
                      </span>
                    </div>
                  );
                })}
            </div>

            {/* Compact Legend */}
            <div className="flex flex-wrap items-center justify-center gap-3 text-[10.5px] font-bold text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-[#ff5500] bg-[#ff5500]/20" />
                Form Fields (Will Lock)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-amber-500 bg-amber-500/20" />
                Annotations / Stamps
              </span>
              {linkCount > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm border border-emerald-500 bg-emerald-500/20" />
                  {willPreserveLinks ? "Links (Kept Clickable)" : "Links (Flattened)"}
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="m-auto text-xs font-bold text-muted-foreground">No preview available</div>
        )}
      </div>
    </div>
  );
}

export function FlattenPdfSettingsPanel({
  activeFile,
  flattenOptions,
  setFlattenOptions,
  flattenAudit,
}: FlattenPdfStudioProps) {
  const totalPages = Math.max(1, activeFile?.pageCount || flattenAudit?.pageCount || 1);
  const patch = (next: Partial<FlattenPdfOptions>) =>
    setFlattenOptions((prev) => ({ ...prev, ...next }));

  const targetPages = useMemo(
    () => parseLayoutPageRange(flattenOptions.pageRangeStr, totalPages),
    [flattenOptions.pageRangeStr, totalPages]
  );

  const isVisual = flattenOptions.mode === "visual";

  return (
    <div className="space-y-3.5 max-h-[660px] overflow-y-auto custom-scrollbar pr-1">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-muted-foreground">
          <Layers className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>Flatten PDF Options</span>
        </div>
        <button
          type="button"
          onClick={() => setFlattenOptions({ ...DEFAULT_FLATTEN_PDF_OPTIONS })}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground hover:text-[#ff5500] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* 1. FLATTEN MODE SELECTOR */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3 space-y-2">
        <label className="text-xs font-extrabold text-foreground block">Flattening Mode</label>
        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            onClick={() => patch({ mode: "vector" })}
            className={`rounded-xl border p-3 text-left transition cursor-pointer ${
              !isVisual
                ? "border-[#ff5500] bg-[#ff5500]/10"
                : "border-border bg-card hover:border-foreground/30"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Sparkles className={`h-3.5 w-3.5 ${!isVisual ? "text-[#ff5500]" : "text-muted-foreground"}`} />
                <span className={`text-xs font-extrabold ${!isVisual ? "text-[#ff5500]" : "text-foreground"}`}>
                  Smart Vector Flatten
                </span>
              </div>
              <span className="rounded-full bg-[#ff5500] text-white px-2 py-0.5 text-[9px] font-black uppercase">
                Recommended
              </span>
            </div>
            <p className="mt-1 text-[10.5px] text-muted-foreground leading-snug">
              Permanently locks fillable form fields &amp; annotations into vector graphics while keeping body text crisp, searchable &amp; small.
            </p>
          </button>

          <button
            type="button"
            onClick={() => patch({ mode: "visual" })}
            className={`rounded-xl border p-3 text-left transition cursor-pointer ${
              isVisual
                ? "border-[#ff5500] bg-[#ff5500]/10"
                : "border-border bg-card hover:border-foreground/30"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Lock className={`h-3.5 w-3.5 ${isVisual ? "text-[#ff5500]" : "text-muted-foreground"}`} />
                <span className={`text-xs font-extrabold ${isVisual ? "text-[#ff5500]" : "text-foreground"}`}>
                  Full Visual Flatten (Uneditable)
                </span>
              </div>
              <span className="rounded-full bg-foreground text-background px-2 py-0.5 text-[9px] font-black uppercase">
                Max Lock
              </span>
            </div>
            <p className="mt-1 text-[10.5px] text-muted-foreground leading-snug">
              Burns every layer, font, signature, and comment into high-DPI flat pages. 100% uneditable &amp; identical in every viewer or print shop.
            </p>
          </button>
        </div>

        {/* Visual DPI & Quality Controls */}
        {isVisual && (
          <div className="pt-2 mt-1 border-t border-border/70 space-y-2.5">
            <div className="space-y-1">
              <label className="text-[10.5px] font-bold text-muted-foreground block">
                Burn-In Resolution (DPI)
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { dpi: 150, label: "150 DPI", sub: "Compact" },
                    { dpi: 200, label: "200 DPI", sub: "Sharp" },
                    { dpi: 300, label: "300 DPI", sub: "Print HD" },
                  ] as Array<{ dpi: FlattenVisualDpi; label: string; sub: string }>
                ).map((item) => (
                  <button
                    key={item.dpi}
                    type="button"
                    onClick={() => patch({ visualDpi: item.dpi })}
                    className={`rounded-xl border py-1.5 text-center transition cursor-pointer ${
                      flattenOptions.visualDpi === item.dpi
                        ? "border-[#ff5500] bg-[#ff5500] text-white"
                        : "border-border bg-card text-foreground hover:border-foreground/30"
                    }`}
                  >
                    <div className="text-[11px] font-mono font-black">{item.label}</div>
                    <div className="text-[9px] opacity-80">{item.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10.5px] font-bold">
                <span className="text-muted-foreground">Render Quality</span>
                <span className="font-mono text-foreground">{flattenOptions.visualQuality}%</span>
              </div>
              <input
                type="range"
                min={60}
                max={100}
                step={2}
                value={flattenOptions.visualQuality}
                onChange={(e) => patch({ visualQuality: Number(e.target.value) })}
                className="w-full accent-[#ff5500]"
              />
            </div>
          </div>
        )}
      </div>

      {/* 2. GRANULAR FLATTEN & SECURITY CONTROLS */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold text-foreground">Elements to Flatten &amp; Scrub</span>
          <ShieldCheck className="h-3.5 w-3.5 text-[#ff5500]" />
        </div>

        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <div className="min-w-0">
            <div className="text-[11.5px] font-bold text-foreground flex items-center gap-1.5">
              <span>Lock Fillable Form Fields</span>
              {flattenAudit && flattenAudit.formFieldCount > 0 && (
                <span className="rounded bg-[#ff5500]/12 px-1.5 py-0.2 text-[9.5px] font-mono font-extrabold text-[#ff5500]">
                  {flattenAudit.formFieldCount}
                </span>
              )}
            </div>
            <div className="text-[10px] text-muted-foreground">
              Bakes text inputs, checkboxes, dropdowns &amp; signatures
            </div>
          </div>
          <input
            type="checkbox"
            checked={isVisual || flattenOptions.flattenFormFields}
            disabled={isVisual}
            onChange={(e) => patch({ flattenFormFields: e.target.checked })}
            className="h-4 w-4 accent-[#ff5500] cursor-pointer disabled:opacity-50"
          />
        </label>

        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <div className="min-w-0">
            <div className="text-[11.5px] font-bold text-foreground flex items-center gap-1.5">
              <span>Flatten Annotations &amp; Markup</span>
              {flattenAudit && flattenAudit.annotationCount > 0 && (
                <span className="rounded bg-[#ff5500]/12 px-1.5 py-0.2 text-[9.5px] font-mono font-extrabold text-[#ff5500]">
                  {flattenAudit.annotationCount}
                </span>
              )}
            </div>
            <div className="text-[10px] text-muted-foreground">
              Merges highlights, comments, stamps &amp; drawings
            </div>
          </div>
          <input
            type="checkbox"
            checked={isVisual || flattenOptions.flattenAnnotations}
            disabled={isVisual}
            onChange={(e) => patch({ flattenAnnotations: e.target.checked })}
            className="h-4 w-4 accent-[#ff5500] cursor-pointer disabled:opacity-50"
          />
        </label>

        <label
          className={`flex items-center justify-between gap-2 ${
            isVisual || !flattenOptions.flattenAnnotations ? "opacity-50" : "cursor-pointer"
          }`}
        >
          <div className="min-w-0">
            <div className="text-[11.5px] font-bold text-foreground flex items-center gap-1.5">
              <span>Preserve Clickable Hyperlinks</span>
              {flattenAudit && flattenAudit.linkCount > 0 && (
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.2 text-[9.5px] font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
                  {flattenAudit.linkCount}
                </span>
              )}
            </div>
            <div className="text-[10px] text-muted-foreground">
              {isVisual
                ? "Unavailable in Full Visual burn-in mode"
                : "Keeps URLs and TOC links clickable after flattening"}
            </div>
          </div>
          <input
            type="checkbox"
            checked={!isVisual && flattenOptions.preserveLinks}
            disabled={isVisual || !flattenOptions.flattenAnnotations}
            onChange={(e) => patch({ preserveLinks: e.target.checked })}
            className="h-4 w-4 accent-[#ff5500] cursor-pointer disabled:cursor-not-allowed"
          />
        </label>

        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <div className="min-w-0">
            <div className="text-[11.5px] font-bold text-foreground flex items-center gap-1.5">
              <span>Merge OCG / CAD Layers</span>
              {flattenAudit && flattenAudit.ocgLayerCount > 0 && (
                <span className="rounded bg-[#ff5500]/12 px-1.5 py-0.2 text-[9.5px] font-mono font-extrabold text-[#ff5500]">
                  {flattenAudit.ocgLayerCount}
                </span>
              )}
            </div>
            <div className="text-[10px] text-muted-foreground">
              Flattens toggleable Optional Content Group layers
            </div>
          </div>
          <input
            type="checkbox"
            checked={flattenOptions.mergeOcgLayers}
            onChange={(e) => patch({ mergeOcgLayers: e.target.checked })}
            className="h-4 w-4 accent-[#ff5500] cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <div className="min-w-0">
            <div className="text-[11.5px] font-bold text-foreground flex items-center gap-1.5">
              <span>Strip JavaScript &amp; Auto-Actions</span>
              {flattenAudit && flattenAudit.scriptCount > 0 && (
                <span className="rounded bg-[#ff5500]/12 px-1.5 py-0.2 text-[9.5px] font-mono font-extrabold text-[#ff5500]">
                  {flattenAudit.scriptCount}
                </span>
              )}
            </div>
            <div className="text-[10px] text-muted-foreground">
              Removes embedded scripts, OpenAction &amp; triggers
            </div>
          </div>
          <input
            type="checkbox"
            checked={flattenOptions.stripJavaScript}
            onChange={(e) => patch({ stripJavaScript: e.target.checked })}
            className="h-4 w-4 accent-[#ff5500] cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <div className="min-w-0">
            <div className="text-[11.5px] font-bold text-foreground">Sanitize Metadata &amp; XMP</div>
            <div className="text-[10px] text-muted-foreground">
              Clears author, software info &amp; XMP packet on export
            </div>
          </div>
          <input
            type="checkbox"
            checked={flattenOptions.sanitizeMetadata}
            onChange={(e) => patch({ sanitizeMetadata: e.target.checked })}
            className="h-4 w-4 accent-[#ff5500] cursor-pointer"
          />
        </label>
      </div>

      {/* 3. PAGE RANGE SCOPE */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold text-foreground">Pages to Flatten</span>
          <span className="rounded-full bg-[#ff5500]/12 px-2 py-0.5 text-[10px] font-mono font-extrabold text-[#ff5500]">
            {targetPages.length}/{totalPages} pages
          </span>
        </div>

        <div className="flex items-center gap-1 flex-wrap">
          {[
            { label: "All Pages", val: "" },
            { label: "Page 1", val: "1" },
            { label: `Last (P.${totalPages})`, val: String(totalPages) },
          ].map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => patch({ pageRangeStr: chip.val })}
              className={`rounded-lg px-2 py-1 text-[10px] font-bold transition cursor-pointer ${
                flattenOptions.pageRangeStr === chip.val
                  ? "bg-foreground text-background"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={flattenOptions.pageRangeStr}
          onChange={(e) => patch({ pageRangeStr: e.target.value })}
          placeholder="e.g. 1-3, 5 (Blank = flatten all pages)"
          className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-mono font-bold text-foreground outline-none focus:border-[#ff5500]"
        />

        {flattenAudit?.hasXfa && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-2 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <span>
              Dynamic XFA form detected — use <strong>Full Visual Flatten</strong> for maximum viewer compatibility.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
