// Universal "Convert PDF to..." Export Hub Studio
// Supports all 16 distinct target formats (DOCX, XLSX, PPTX, RTF, JPG, PNG, SVG, TIFF, HTML, TXT, MD, EPUB, ODT, ODS, ODP, PDF/A)
// with category filters, live PDF preview, page-range inclusion indicators, custom output filename, and full per-format settings.
import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Code2,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Loader2,
  Presentation,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Upload,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { renderPdfPage } from "@/lib/pdf-preview";
import { parseLayoutPageRange } from "@/lib/pdf-layout-engines";
import {
  PDF_CONVERTER_REGISTRY,
  type PdfConversionOptions,
  type PdfConverterSlug,
} from "@/lib/pdf-converters";
import { PdfConverterSettingsPanel } from "@/components/pdf-workspace/PdfConverterSettingsPanel";

interface UploadedPdfLite {
  id: string;
  name: string;
  size: number;
  buffer: ArrayBuffer;
  pageCount?: number | undefined;
}

export interface ConvertPdfToStudioProps {
  activeFile: UploadedPdfLite | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  universalTargetSlug: PdfConverterSlug;
  setUniversalTargetSlug: React.Dispatch<React.SetStateAction<PdfConverterSlug>>;
  universalCustomFileName: string;
  setUniversalCustomFileName: React.Dispatch<React.SetStateAction<string>>;
  converterOptions: PdfConversionOptions;
  setConverterOptions: React.Dispatch<React.SetStateAction<PdfConversionOptions>>;
  converterPageScope: "all" | "custom";
  setConverterPageScope: React.Dispatch<React.SetStateAction<"all" | "custom">>;
  converterCustomPagesStr: string;
  setConverterCustomPagesStr: React.Dispatch<React.SetStateAction<string>>;
}

type FormatCategoryTab = "all" | "office" | "image" | "web-text" | "opendoc" | "archival";

interface FormatTile {
  slug: PdfConverterSlug;
  ext: string;
  title: string;
  tab: Exclude<FormatCategoryTab, "all">;
}

export const UNIVERSAL_PDF_EXPORT_FORMATS: FormatTile[] = [
  // Office
  { slug: "pdf-to-word", ext: "DOCX", title: "Word", tab: "office" },
  { slug: "pdf-to-excel", ext: "XLSX", title: "Excel", tab: "office" },
  { slug: "pdf-to-powerpoint", ext: "PPTX", title: "PowerPoint", tab: "office" },
  { slug: "pdf-to-rtf", ext: "RTF", title: "Rich Text", tab: "office" },
  // Images
  { slug: "pdf-to-jpg", ext: "JPG", title: "JPEG Photo", tab: "image" },
  { slug: "pdf-to-png", ext: "PNG", title: "Lossless PNG", tab: "image" },
  { slug: "pdf-to-svg", ext: "SVG", title: "Vector SVG", tab: "image" },
  { slug: "pdf-to-tiff", ext: "TIFF", title: "Multi TIFF", tab: "image" },
  // Web & Text
  { slug: "pdf-to-html", ext: "HTML", title: "Web Page", tab: "web-text" },
  { slug: "pdf-to-text", ext: "TXT", title: "Plain Text", tab: "web-text" },
  { slug: "pdf-to-markdown", ext: "MD", title: "Markdown", tab: "web-text" },
  { slug: "pdf-to-epub", ext: "EPUB", title: "E-Book", tab: "web-text" },
  // OpenDocument
  { slug: "pdf-to-odt", ext: "ODT", title: "Writer", tab: "opendoc" },
  { slug: "pdf-to-ods", ext: "ODS", title: "Calc Sheet", tab: "opendoc" },
  { slug: "pdf-to-odp", ext: "ODP", title: "Impress", tab: "opendoc" },
  // Archival
  { slug: "pdf-to-pdfa", ext: "PDF/A", title: "ISO Archive", tab: "archival" },
];

const CATEGORY_TABS: Array<{ id: FormatCategoryTab; label: string }> = [
  { id: "all", label: "All (16)" },
  { id: "office", label: "Office" },
  { id: "image", label: "Images" },
  { id: "web-text", label: "Web & Text" },
  { id: "opendoc", label: "OpenDoc" },
  { id: "archival", label: "PDF/A" },
];

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}

export function ConvertPdfToPreviewPanel({
  activeFile,
  fileInputRef,
  universalTargetSlug,
  universalCustomFileName,
  converterOptions,
  converterPageScope,
  converterCustomPagesStr,
}: ConvertPdfToStudioProps) {
  const totalPages = Math.max(1, activeFile?.pageCount || 1);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoomPercent, setZoomPercent] = useState(100);
  const [pageUrl, setPageUrl] = useState<string | null>(null);
  const [pageAspect, setPageAspect] = useState(595.28 / 841.89);
  const [isLoading, setIsLoading] = useState(false);

  const safePage = Math.max(1, Math.min(totalPages, currentPage));
  const targetMeta = PDF_CONVERTER_REGISTRY[universalTargetSlug] || PDF_CONVERTER_REGISTRY["pdf-to-word"];

  useEffect(() => {
    setCurrentPage(1);
  }, [activeFile?.id]);

  useEffect(() => {
    if (!activeFile?.buffer) {
      setPageUrl(null);
      return;
    }
    let alive = true;
    setIsLoading(true);
    const scale = zoomPercent > 140 ? 1.8 : 1.4;
    renderPdfPage(activeFile.buffer, safePage, scale)
      .then((res) => {
        if (!alive) return;
        setPageUrl(res.dataUrl);
        if (res.width > 0 && res.height > 0) setPageAspect(res.width / res.height);
        setIsLoading(false);
      })
      .catch(() => {
        if (alive) setIsLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [activeFile?.id, activeFile?.buffer, safePage, zoomPercent > 140]);

  const selectedPages = useMemo(() => {
    if (converterPageScope === "custom" && converterCustomPagesStr.trim()) {
      return parseLayoutPageRange(converterCustomPagesStr, totalPages);
    }
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }, [converterPageScope, converterCustomPagesStr, totalPages]);

  const isCurrentIncluded = selectedPages.includes(safePage);

  const previewW = Math.round((420 * zoomPercent) / 100);
  const previewH = Math.round(previewW / Math.max(0.35, pageAspect));

  const outBase =
    (universalCustomFileName.trim() || activeFile?.name.replace(/\.pdf$/i, "") || "document").replace(
      /[\\/:*?"<>|]/g,
      "_"
    );
  const isMultiImageZip =
    (universalTargetSlug === "pdf-to-jpg" ||
      universalTargetSlug === "pdf-to-png" ||
      universalTargetSlug === "pdf-to-svg" ||
      (universalTargetSlug === "pdf-to-tiff" && converterOptions.tiffMultiPage === false)) &&
    selectedPages.length > 1;
  const projectedOutFile = isMultiImageZip
    ? `${outBase}_${selectedPages.length}_${targetMeta.extension}_pages.zip`
    : `${outBase}.${targetMeta.extension}`;

  const TargetIcon =
    targetMeta.category === "spreadsheet"
      ? FileSpreadsheet
      : targetMeta.category === "presentation"
        ? Presentation
        : targetMeta.category === "web-text"
          ? Code2
          : targetMeta.category === "ebook"
            ? BookOpen
            : targetMeta.category === "archival"
              ? ShieldCheck
              : targetMeta.category === "image"
                ? ImageIcon
                : FileText;

  return (
    <div className="flex flex-col gap-3">
      {/* Live Source -> Target Conversion Flow Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-2xl border border-border bg-secondary/25 p-2.5">
        <div className="flex items-center gap-2 min-w-0 rounded-xl border border-border bg-card px-3 py-2">
          <span className="rounded-md bg-foreground text-background px-1.5 py-0.5 text-[10px] font-black shrink-0">
            PDF
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-extrabold text-foreground truncate">
              {activeFile?.name || "document.pdf"}
            </div>
            <div className="text-[10px] text-muted-foreground font-mono">
              {totalPages} page{totalPages === 1 ? "" : "s"} • {formatBytes(activeFile?.size || 0)}
            </div>
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 text-[10.5px] font-bold text-muted-foreground hover:text-[#ff5500] cursor-pointer shrink-0"
          >
            <Upload className="h-3 w-3" />
            <span>Change</span>
          </button>
        </div>

        <div className="mx-auto flex h-7 w-7 items-center justify-center rounded-full bg-[#ff5500] text-white shadow-sm shrink-0">
          <ArrowRight className="h-3.5 w-3.5" />
        </div>

        <div className="flex items-center gap-2 min-w-0 rounded-xl border border-[#ff5500]/40 bg-[#ff5500]/8 px-3 py-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#ff5500] text-white shrink-0">
            <TargetIcon className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-extrabold text-foreground truncate">{targetMeta.label}</div>
            <div className="text-[10px] font-mono text-[#ff5500] font-bold truncate">
              {projectedOutFile}
            </div>
          </div>
        </div>
      </div>

      {/* Preview Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5500]" />
          <h3 className="font-display font-extrabold uppercase text-xs tracking-wider text-foreground">
            EXPORT PREVIEW
          </h3>
          <span
            className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${
              isCurrentIncluded
                ? "bg-[#ff5500]/12 border-[#ff5500]/30 text-[#ff5500]"
                : "bg-secondary border-border text-muted-foreground"
            }`}
          >
            {isCurrentIncluded
              ? `Will Export (${selectedPages.length}/${totalPages}p → ${targetMeta.shortExt})`
              : "Skipped by Page Range"}
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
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

      {/* Rendered PDF Page Canvas */}
      <div className="relative flex overflow-auto rounded-2xl border border-border bg-neutral-100/90 dark:bg-[#0d0d11] p-5 min-h-[440px] max-h-[580px]">
        {isLoading ? (
          <div className="m-auto flex flex-col items-center gap-2 text-muted-foreground">
            <Loader2 className="h-7 w-7 animate-spin text-[#ff5500]" />
            <span className="text-xs font-bold">Rendering Page {safePage}...</span>
          </div>
        ) : pageUrl ? (
          <div className="m-auto flex flex-col items-center gap-2.5">
            <div
              className={`relative bg-white shadow-2xl border overflow-hidden shrink-0 transition-opacity ${
                isCurrentIncluded
                  ? "border-neutral-300 dark:border-neutral-700"
                  : "border-dashed border-muted-foreground/40 opacity-50"
              }`}
              style={{ width: `${previewW}px`, height: `${previewH}px` }}
            >
              <img
                src={pageUrl}
                alt={`Page ${safePage}`}
                draggable={false}
                className="w-full h-full object-fill select-none pointer-events-none"
              />
              {!isCurrentIncluded && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                  <span className="rounded-full bg-black/80 text-white px-3 py-1 text-xs font-extrabold">
                    Excluded by Page Range
                  </span>
                </div>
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

export function ConvertPdfToSettingsPanel({
  activeFile,
  universalTargetSlug,
  setUniversalTargetSlug,
  universalCustomFileName,
  setUniversalCustomFileName,
  converterOptions,
  setConverterOptions,
  converterPageScope,
  setConverterPageScope,
  converterCustomPagesStr,
  setConverterCustomPagesStr,
}: ConvertPdfToStudioProps) {
  const [activeTab, setActiveTab] = useState<FormatCategoryTab>("all");

  const visibleFormats = useMemo(
    () =>
      activeTab === "all"
        ? UNIVERSAL_PDF_EXPORT_FORMATS
        : UNIVERSAL_PDF_EXPORT_FORMATS.filter((f) => f.tab === activeTab),
    [activeTab]
  );

  const handleReset = () => {
    setUniversalTargetSlug("pdf-to-word");
    setConverterOptions({
      layoutMode: "editable",
      sheetMode: "per-page",
      dpi: 150,
      imageQuality: 90,
      transparentBg: false,
      svgMode: "hybrid-exact",
      tiffMultiPage: true,
      tiffCompression: "packbits",
      tiffColorMode: "rgb",
      pdfAStandard: "2b",
      includePageHeaders: true,
    });
    setConverterPageScope("all");
    setConverterCustomPagesStr("");
    setUniversalCustomFileName("");
  };

  return (
    <div className="space-y-4 max-h-[660px] overflow-y-auto custom-scrollbar pr-1">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>Choose Target Format</span>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground hover:text-[#ff5500] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* 1. Category Filter Strip + 16-Format Visual Picker Grid */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3 space-y-2.5">
        <div className="flex items-center gap-1 flex-wrap">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-2 py-1 text-[10px] font-extrabold transition cursor-pointer ${
                activeTab === tab.id
                  ? "bg-foreground text-background"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {visibleFormats.map((fmt) => {
            const isSelected = universalTargetSlug === fmt.slug;
            return (
              <button
                key={fmt.slug}
                type="button"
                onClick={() => setUniversalTargetSlug(fmt.slug)}
                className={`rounded-xl border px-1.5 py-2 text-center transition-all cursor-pointer ${
                  isSelected
                    ? "border-[#ff5500] bg-[#ff5500] text-white shadow-sm shadow-[#ff5500]/30 scale-[1.02]"
                    : "border-border bg-card text-foreground hover:border-[#ff5500]/60 hover:text-[#ff5500]"
                }`}
              >
                <div className="text-[11px] font-mono font-black leading-none">{fmt.ext}</div>
                <div
                  className={`text-[9px] font-bold mt-1 truncate ${
                    isSelected ? "text-white/90" : "text-muted-foreground"
                  }`}
                >
                  {fmt.title}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Tailored Format-Specific Conversion Settings (DPI, Quality, Layout, Sheet Mode, Page Range, etc.) */}
      <PdfConverterSettingsPanel
        slug={universalTargetSlug}
        pageCount={activeFile?.pageCount || 1}
        options={converterOptions}
        onChange={setConverterOptions}
        pageScope={converterPageScope}
        setPageScope={setConverterPageScope}
        customPagesStr={converterCustomPagesStr}
        setCustomPagesStr={setConverterCustomPagesStr}
      />

      {/* 3. Custom Output Filename */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3 space-y-1.5">
        <label className="text-[11px] font-extrabold text-foreground block">
          Output File Name (Optional)
        </label>
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={universalCustomFileName}
            onChange={(e) => setUniversalCustomFileName(e.target.value)}
            placeholder={activeFile?.name.replace(/\.pdf$/i, "") || "document"}
            className="flex-1 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-mono font-bold text-foreground outline-none focus:border-[#ff5500]"
          />
          <span className="rounded-xl border border-border bg-card px-2.5 py-1.5 text-[11px] font-mono font-black text-[#ff5500] shrink-0">
            .{PDF_CONVERTER_REGISTRY[universalTargetSlug].extension}
          </span>
        </div>
      </div>
    </div>
  );
}
