// Interactive Extract PDF Images Studio:
// Auto-extracts all embedded images on upload (native JPEG/PNG/RGB/CMYK/SMask + pdfjs deep scan),
// displays a selectable checkerboard gallery with native resolution/page/size metadata,
// 1-click single download, Full-Resolution Lightbox, format/quality/filter settings, and ZIP batch export.
import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Image as ImageIcon,
  Layers,
  Loader2,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import {
  convertExtractedImageAsset,
  renderPagesAsExtractedImages,
  type ExtractedImageFormatOption,
  type ExtractedPdfImageAsset,
} from "@/lib/pdf-image-extractor";

export interface ExtractPdfImagesWorkspaceProps {
  activeFile: {
    id?: string | undefined;
    name: string;
    size: number;
    buffer: ArrayBuffer;
    pageCount?: number | undefined;
  } | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  extractedImages: ExtractedPdfImageAsset[];
  setExtractedImages: React.Dispatch<React.SetStateAction<ExtractedPdfImageAsset[]>>;
  selectedExtractedImageIds: string[];
  setSelectedExtractedImageIds: React.Dispatch<React.SetStateAction<string[]>>;
  isScanningImages: boolean;
  scanImagesProgress: { percent: number; status: string } | null;
  extractImgFormat: ExtractedImageFormatOption;
  setExtractImgFormat: React.Dispatch<React.SetStateAction<ExtractedImageFormatOption>>;
  extractImgQuality: number;
  setExtractImgQuality: React.Dispatch<React.SetStateAction<number>>;
  extractImgMinDim: number;
  setExtractImgMinDim: React.Dispatch<React.SetStateAction<number>>;
  extractImgDedupe: boolean;
  setExtractImgDedupe: React.Dispatch<React.SetStateAction<boolean>>;
  extractImgIncludePageName: boolean;
  setExtractImgIncludePageName: React.Dispatch<React.SetStateAction<boolean>>;
  onRescanImages: () => void;
}

function fmtSize(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const k = 1024;
  const units = ["B", "KB", "MB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
  return `${(bytes / Math.pow(k, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

const CHECKER_STYLE: React.CSSProperties = {
  backgroundImage:
    "linear-gradient(45deg, rgba(148,163,184,0.16) 25%, transparent 25%), linear-gradient(-45deg, rgba(148,163,184,0.16) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(148,163,184,0.16) 75%), linear-gradient(-45deg, transparent 75%, rgba(148,163,184,0.16) 75%)",
  backgroundSize: "16px 16px",
  backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0px",
};

/**
 * LEFT WIDE STUDIO GALLERY + FULL-RESOLUTION LIGHTBOX
 */
export function ExtractPdfImagesPreviewPanel({
  activeFile,
  fileInputRef,
  extractedImages,
  setExtractedImages,
  selectedExtractedImageIds,
  setSelectedExtractedImageIds,
  isScanningImages,
  scanImagesProgress,
  extractImgFormat,
  extractImgQuality,
  extractImgIncludePageName,
  onRescanImages,
}: ExtractPdfImagesWorkspaceProps) {
  const [pageFilter, setPageFilter] = useState<number | "all">("all");
  const [inspectIdx, setInspectIdx] = useState<number | null>(null);
  const [isRenderingPagesFallback, setIsRenderingPagesFallback] = useState<boolean>(false);

  const uniquePages = useMemo(
    () => Array.from(new Set(extractedImages.map((i) => i.pageNumber))).sort((a, b) => a - b),
    [extractedImages]
  );

  const visibleImages = useMemo(
    () =>
      pageFilter === "all"
        ? extractedImages
        : extractedImages.filter((i) => i.pageNumber === pageFilter),
    [extractedImages, pageFilter]
  );

  // Reset filter when file changes
  useEffect(() => {
    setPageFilter("all");
    setInspectIdx(null);
  }, [activeFile?.id]);

  // Lightbox keyboard navigation
  useEffect(() => {
    if (inspectIdx === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInspectIdx(null);
      else if (e.key === "ArrowLeft") setInspectIdx((i) => (i !== null && i > 0 ? i - 1 : i));
      else if (e.key === "ArrowRight")
        setInspectIdx((i) => (i !== null && i < visibleImages.length - 1 ? i + 1 : i));
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [inspectIdx, visibleImages.length]);

  const toggleSelect = (id: string) => {
    setSelectedExtractedImageIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleDownloadSingle = async (asset: ExtractedPdfImageAsset) => {
    const converted = await convertExtractedImageAsset(
      asset,
      extractImgFormat,
      extractImgQuality / 100
    );
    const baseName = (activeFile?.name || "document").replace(/\.[^.]+$/, "");
    const fname = extractImgIncludePageName
      ? `${baseName}_p${asset.pageNumber}_img${String(asset.indexOnPage).padStart(2, "0")}.${converted.extension}`
      : `${baseName}_image_${asset.indexOnPage}.${converted.extension}`;
    const blob = new Blob([converted.bytes as unknown as BlobPart], { type: converted.mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fname;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const handleRenderPagesFallback = async () => {
    if (!activeFile?.buffer) return;
    setIsRenderingPagesFallback(true);
    try {
      const rendered = await renderPagesAsExtractedImages(
        activeFile.buffer,
        activeFile.pageCount || 1,
        2.0
      );
      setExtractedImages(rendered);
      setSelectedExtractedImageIds(rendered.map((r) => r.id));
    } finally {
      setIsRenderingPagesFallback(false);
    }
  };

  const inspectedAsset = inspectIdx !== null ? visibleImages[inspectIdx] || null : null;

  return (
    <div className="flex flex-col gap-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5500]" />
            <h3 className="font-display font-extrabold uppercase text-xs sm:text-sm tracking-wider text-foreground">
              EXTRACTED EMBEDDED IMAGES ({extractedImages.length} FOUND)
            </h3>
          </div>
          <p className="text-[11px] text-muted-foreground pl-4.5">
            Click cards to select images for ZIP export, or click Download on any image to save immediately
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            disabled={isScanningImages}
            onClick={onRescanImages}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card hover:bg-secondary px-3 py-1.5 text-xs font-bold text-foreground transition cursor-pointer disabled:opacity-40"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#ff5500] ${isScanningImages ? "animate-spin" : ""}`} />
            <span>Re-Scan</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#ff5500] hover:bg-[#e04b00] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-sm transition cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 stroke-[2.5]" />
            <span>Change PDF</span>
          </button>
        </div>
      </div>

      {/* Filter & Bulk Selection Strip */}
      {extractedImages.length > 0 && !isScanningImages && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedExtractedImageIds(visibleImages.map((v) => v.id))}
              className="rounded-full border border-border bg-card hover:bg-secondary px-3 py-1 text-[11px] font-bold text-foreground cursor-pointer"
            >
              Select All ({visibleImages.length})
            </button>
            <button
              type="button"
              onClick={() => setSelectedExtractedImageIds([])}
              className="rounded-full border border-border bg-card hover:bg-secondary px-3 py-1 text-[11px] font-bold text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Clear
            </button>

            {uniquePages.length > 1 && (
              <div className="flex items-center gap-1 pl-1">
                <button
                  type="button"
                  onClick={() => setPageFilter("all")}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold transition cursor-pointer ${
                    pageFilter === "all"
                      ? "bg-[#ff5500] text-white"
                      : "bg-secondary text-muted-foreground hover:text-foreground"
                  }`}
                >
                  All Pages
                </button>
                {uniquePages.slice(0, 10).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPageFilter(p)}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold transition cursor-pointer ${
                      pageFilter === p
                        ? "bg-[#ff5500] text-white"
                        : "bg-secondary text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    P.{p}
                  </button>
                ))}
              </div>
            )}
          </div>

          <span className="text-[11px] font-mono font-bold text-muted-foreground">
            <span className="text-[#ff5500] font-extrabold">{selectedExtractedImageIds.length}</span>{" "}
            selected for ZIP
          </span>
        </div>
      )}

      {/* Gallery / Scanning / Empty Fallback */}
      {isScanningImages ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-secondary/20 py-24 px-6 text-center space-y-3">
          <Loader2 className="h-9 w-9 animate-spin text-[#ff5500]" />
          <div className="text-sm font-extrabold text-foreground">
            {scanImagesProgress?.status || "Scanning PDF for embedded images..."}
          </div>
          <div className="w-64 h-2 rounded-full bg-secondary overflow-hidden">
            <div
              className="h-full bg-[#ff5500] transition-all duration-200"
              style={{ width: `${Math.max(8, scanImagesProgress?.percent ?? 20)}%` }}
            />
          </div>
        </div>
      ) : visibleImages.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-secondary/20 py-16 px-6 text-center space-y-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ff5500]/12 text-[#ff5500]">
            <ImageIcon className="h-7 w-7" />
          </div>
          <h4 className="text-base font-extrabold text-foreground">
            No Embedded Raster Images Found
          </h4>
          <p className="max-w-md text-xs text-muted-foreground leading-relaxed">
            This PDF appears to contain pure text or vector shapes (or images smaller than your
            minimum size filter). You can lower the size filter or render each PDF page as a
            high-resolution PNG image instead.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <button
              type="button"
              disabled={isRenderingPagesFallback}
              onClick={handleRenderPagesFallback}
              className="inline-flex items-center gap-2 rounded-full bg-[#ff5500] hover:bg-[#e04b00] text-white px-5 py-2.5 text-xs font-extrabold shadow-md transition cursor-pointer disabled:opacity-50"
            >
              {isRenderingPagesFallback ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              <span>Render PDF Pages as High-DPI Images</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 max-h-[600px] overflow-y-auto custom-scrollbar p-1">
          {visibleImages.map((asset, idx) => {
            const isSel = selectedExtractedImageIds.includes(asset.id);
            return (
              <div
                key={asset.id}
                onClick={() => toggleSelect(asset.id)}
                className={`group relative flex flex-col rounded-2xl border-2 p-2 transition-all cursor-pointer select-none ${
                  isSel
                    ? "border-[#ff5500] bg-[#ff5500]/6 ring-2 ring-[#ff5500]/20 shadow-md"
                    : "border-border bg-card hover:border-foreground/30 opacity-80 hover:opacity-100"
                }`}
              >
                {/* Top Meta Row */}
                <div className="flex items-center justify-between mb-1.5 px-0.5">
                  <span className="rounded-md bg-secondary px-1.5 py-0.5 text-[10px] font-bold text-foreground">
                    Page {asset.pageNumber}
                  </span>
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition ${
                      isSel
                        ? "border-[#ff5500] bg-[#ff5500] text-white"
                        : "border-border bg-background"
                    }`}
                  >
                    {isSel && <Check className="h-3 w-3 stroke-[3]" />}
                  </span>
                </div>

                {/* Image Preview with Checkerboard */}
                <div
                  className="relative aspect-square w-full rounded-xl overflow-hidden border border-border/70 flex items-center justify-center p-1.5"
                  style={CHECKER_STYLE}
                >
                  <img
                    src={asset.dataUrl}
                    alt={`Page ${asset.pageNumber} Image ${asset.indexOnPage}`}
                    draggable={false}
                    className="max-w-full max-h-full object-contain rounded-md shadow-2xs pointer-events-none"
                  />

                  {/* Hover Action Overlay */}
                  <div className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setInspectIdx(idx);
                      }}
                      title="Inspect Full Resolution"
                      className="rounded-lg bg-black/75 hover:bg-[#ff5500] text-white p-1.5 shadow cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDownloadSingle(asset);
                      }}
                      title="Download This Image"
                      className="rounded-lg bg-black/75 hover:bg-[#ff5500] text-white p-1.5 shadow cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Dimensions + Format + Size */}
                <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-muted-foreground px-0.5">
                  <span className="font-bold text-foreground">
                    {asset.width}×{asset.height}
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="rounded bg-[#ff5500]/12 text-[#ff5500] px-1 py-0.2 font-extrabold uppercase text-[9px]">
                      {extractImgFormat === "original" ? asset.nativeFormat : extractImgFormat}
                    </span>
                    <span>{fmtSize(asset.sizeBytes)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* FULL-RESOLUTION IMAGE LIGHTBOX */}
      {inspectedAsset &&
        inspectIdx !== null &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[99995] flex flex-col bg-[#0e0e12]/95 text-white backdrop-blur-md"
            onClick={() => setInspectIdx(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#141419] px-5 py-3"
            >
              <div className="flex items-center gap-3">
                <span className="font-display text-sm font-black">
                  Page {inspectedAsset.pageNumber} · Image #{inspectedAsset.indexOnPage}
                </span>
                <span className="rounded-full bg-[#ff5500]/15 border border-[#ff5500]/40 px-2.5 py-0.5 text-[11px] font-mono font-extrabold text-[#ff5500]">
                  {inspectedAsset.width} × {inspectedAsset.height} px ·{" "}
                  {inspectedAsset.nativeFormat.toUpperCase()} · {fmtSize(inspectedAsset.sizeBytes)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center rounded-xl border border-white/15 bg-white/5 p-0.5">
                  <button
                    type="button"
                    disabled={inspectIdx <= 0}
                    onClick={() => setInspectIdx((i) => (i !== null && i > 0 ? i - 1 : i))}
                    className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="px-2 text-xs font-mono font-bold">
                    {inspectIdx + 1} / {visibleImages.length}
                  </span>
                  <button
                    type="button"
                    disabled={inspectIdx >= visibleImages.length - 1}
                    onClick={() =>
                      setInspectIdx((i) =>
                        i !== null && i < visibleImages.length - 1 ? i + 1 : i
                      )
                    }
                    className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleDownloadSingle(inspectedAsset)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff5500] hover:bg-[#e04b00] text-white px-3.5 py-1.5 text-xs font-extrabold cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download</span>
                </button>

                <button
                  type="button"
                  onClick={() => setInspectIdx(null)}
                  className="inline-flex items-center gap-1 rounded-xl bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
                >
                  <X className="h-4 w-4" />
                  <span>Close</span>
                </button>
              </div>
            </div>

            <div
              onClick={(e) => e.stopPropagation()}
              className="flex-1 overflow-auto p-6 flex items-center justify-center"
            >
              <div
                className="rounded-2xl p-4 border border-white/15 shadow-2xl max-w-[90vw] max-h-[82vh] flex items-center justify-center"
                style={CHECKER_STYLE}
              >
                <img
                  src={inspectedAsset.dataUrl}
                  alt="Extracted image full resolution"
                  className="max-w-full max-h-[76vh] object-contain rounded-lg"
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

/**
 * RIGHT SETTINGS PANEL
 */
export function ExtractPdfImagesSettingsPanel({
  extractedImages,
  selectedExtractedImageIds,
  extractImgFormat,
  setExtractImgFormat,
  extractImgQuality,
  setExtractImgQuality,
  extractImgMinDim,
  setExtractImgMinDim,
  extractImgDedupe,
  setExtractImgDedupe,
  extractImgIncludePageName,
  setExtractImgIncludePageName,
}: ExtractPdfImagesWorkspaceProps) {
  const selectedTotalBytes = useMemo(() => {
    const set = new Set(selectedExtractedImageIds);
    return extractedImages
      .filter((i) => set.has(i.id))
      .reduce((acc, i) => acc + i.sizeBytes, 0);
  }, [extractedImages, selectedExtractedImageIds]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-muted-foreground">
        <SlidersHorizontal className="h-3.5 w-3.5 text-[#ff5500]" />
        <span>Image Extraction Settings</span>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl border border-border bg-secondary/35 p-2.5 text-center">
          <div className="text-lg font-black text-foreground">{extractedImages.length}</div>
          <div className="text-[10px] font-bold text-muted-foreground">Found</div>
        </div>
        <div className="rounded-2xl border border-[#ff5500]/30 bg-[#ff5500]/8 p-2.5 text-center">
          <div className="text-lg font-black text-[#ff5500]">
            {selectedExtractedImageIds.length}
          </div>
          <div className="text-[10px] font-bold text-muted-foreground">Selected</div>
        </div>
        <div className="rounded-2xl border border-border bg-secondary/35 p-2.5 text-center">
          <div className="text-sm font-black text-foreground leading-7">
            {fmtSize(selectedTotalBytes)}
          </div>
          <div className="text-[10px] font-bold text-muted-foreground">Total Size</div>
        </div>
      </div>

      {/* Output Image Format */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2.5">
        <label className="text-xs font-extrabold text-foreground block">Output Image Format</label>
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              { id: "original", label: "Original (Lossless)", sub: "Keep native JPG / PNG" },
              { id: "png", label: "PNG (Lossless)", sub: "Preserves transparency" },
              { id: "jpg", label: "JPG (Compact)", sub: "Ideal for photos" },
              { id: "webp", label: "WebP (Modern)", sub: "Smallest web size" },
            ] as Array<{ id: ExtractedImageFormatOption; label: string; sub: string }>
          ).map((fmt) => {
            const active = extractImgFormat === fmt.id;
            return (
              <button
                key={fmt.id}
                type="button"
                onClick={() => setExtractImgFormat(fmt.id)}
                className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
                  active
                    ? "border-[#ff5500] bg-[#ff5500]/10"
                    : "border-border bg-card hover:border-foreground/30"
                }`}
              >
                <div
                  className={`text-[11px] font-extrabold ${
                    active ? "text-[#ff5500]" : "text-foreground"
                  }`}
                >
                  {fmt.label}
                </div>
                <div className="text-[9.5px] text-muted-foreground mt-0.5">{fmt.sub}</div>
              </button>
            );
          })}
        </div>

        {(extractImgFormat === "jpg" || extractImgFormat === "webp") && (
          <div className="pt-1 space-y-1">
            <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground">
              <span>Export Quality</span>
              <span className="font-mono text-foreground">{extractImgQuality}%</span>
            </div>
            <input
              type="range"
              min={60}
              max={100}
              step={2}
              value={extractImgQuality}
              onChange={(e) => setExtractImgQuality(Number(e.target.value))}
              className="w-full accent-[#ff5500]"
            />
          </div>
        )}
      </div>

      {/* Smart Filtering */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
          <Layers className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>Filtering &amp; Naming</span>
        </div>

        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-muted-foreground block">
            Minimum Image Resolution
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { px: 1, label: "All Sizes" },
              { px: 48, label: "Skip Icons (<48px)" },
              { px: 150, label: "Medium+ (≥150px)" },
              { px: 400, label: "Large (≥400px)" },
            ].map((opt) => (
              <button
                key={opt.px}
                type="button"
                onClick={() => setExtractImgMinDim(opt.px)}
                className={`rounded-xl border py-1.5 px-2 text-[10.5px] font-bold transition cursor-pointer ${
                  extractImgMinDim === opt.px
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <div>
            <div className="text-xs font-bold text-foreground">Skip Duplicate Images</div>
            <div className="text-[10px] text-muted-foreground">
              Avoid repeating identical header/footer logos
            </div>
          </div>
          <input
            type="checkbox"
            checked={extractImgDedupe}
            onChange={(e) => setExtractImgDedupe(e.target.checked)}
            className="h-4 w-4 accent-[#ff5500] rounded cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <div>
            <div className="text-xs font-bold text-foreground">Include Page # in Filenames</div>
            <div className="text-[10px] text-muted-foreground">e.g. report_p2_img01.jpg</div>
          </div>
          <input
            type="checkbox"
            checked={extractImgIncludePageName}
            onChange={(e) => setExtractImgIncludePageName(e.target.checked)}
            className="h-4 w-4 accent-[#ff5500] rounded cursor-pointer"
          />
        </label>
      </div>
    </div>
  );
}
