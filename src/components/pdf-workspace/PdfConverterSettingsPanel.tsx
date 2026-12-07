// Tailored conversion settings panel for all 18 PDF-to-X converters.
import { ThemedSelect } from "@/components/ui/ThemedSelect";
import React from "react";
import {
  FileText,
  FileSpreadsheet,
  Presentation,
  Code2,
  BookOpen,
  ShieldCheck,
  Image as ImageIcon,
  Layers,
  Sparkles,
} from "lucide-react";
import {
  PDF_CONVERTER_REGISTRY,
  type PdfConversionOptions,
  type PdfConverterSlug,
} from "@/lib/pdf-converters";

interface PdfConverterSettingsPanelProps {
  slug: PdfConverterSlug;
  pageCount: number;
  options: PdfConversionOptions;
  onChange: (next: PdfConversionOptions) => void;
  pageScope: "all" | "custom";
  setPageScope: (scope: "all" | "custom") => void;
  customPagesStr: string;
  setCustomPagesStr: (val: string) => void;
}

export const PdfConverterSettingsPanel: React.FC<PdfConverterSettingsPanelProps> = ({
  slug,
  pageCount,
  options,
  onChange,
  pageScope,
  setPageScope,
  customPagesStr,
  setCustomPagesStr,
}) => {
  const meta = PDF_CONVERTER_REGISTRY[slug];

  const CategoryIcon =
    meta.category === "spreadsheet"
      ? FileSpreadsheet
      : meta.category === "presentation"
        ? Presentation
        : meta.category === "web-text"
          ? Code2
          : meta.category === "ebook"
            ? BookOpen
            : meta.category === "archival"
              ? ShieldCheck
              : meta.category === "image"
                ? ImageIcon
                : FileText;

  const update = (patch: Partial<PdfConversionOptions>) => onChange({ ...options, ...patch });

  return (
    <div className="space-y-4">
      {/* Target Format Summary Pill */}
      <div className="rounded-2xl border border-[#ff5500]/25 bg-[#ff5500]/5 p-3.5 flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ff5500] text-white shadow-sm">
          <CategoryIcon className="h-4.5 w-4.5" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black text-foreground">{meta.label}</span>
            <span className="rounded-md bg-foreground text-background px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
              .{meta.extension}
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed mt-0.5">
            {meta.description}
          </p>
        </div>
      </div>

      {/* Layout Mode (DOCX, PPTX, ODT, ODP, HTML, EPUB, RTF) */}
      {meta.supportsLayoutMode && (
        <div className="space-y-2">
          <label className="text-xs font-bold text-foreground block">Conversion Mode</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => update({ layoutMode: "editable" })}
              className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                (options.layoutMode || "editable") === "editable"
                  ? "border-[#ff5500] bg-[#ff5500]/10 ring-1 ring-[#ff5500]/30"
                  : "border-border bg-card hover:border-foreground/30"
              }`}
            >
              <div className="text-xs font-extrabold text-foreground">Editable Text</div>
              <div className="text-[10px] text-muted-foreground mt-0.5 leading-snug">
                Headings, paragraphs &amp; tables. Auto-embeds scanned pages.
              </div>
            </button>
            <button
              type="button"
              onClick={() => update({ layoutMode: "exact-visual" })}
              className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                options.layoutMode === "exact-visual"
                  ? "border-[#ff5500] bg-[#ff5500]/10 ring-1 ring-[#ff5500]/30"
                  : "border-border bg-card hover:border-foreground/30"
              }`}
            >
              <div className="text-xs font-extrabold text-foreground">Exact Visual</div>
              <div className="text-[10px] text-muted-foreground mt-0.5 leading-snug">
                High-DPI page fidelity preserving exact PDF visuals.
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Spreadsheet Organization (Excel, XLSX, ODS) */}
      {meta.supportsSheetMode && (
        <div className="space-y-2">
          <label className="text-xs font-bold text-foreground block">Worksheet Layout</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => update({ sheetMode: "per-page" })}
              className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                (options.sheetMode || "per-page") === "per-page"
                  ? "border-[#ff5500] bg-[#ff5500]/10 ring-1 ring-[#ff5500]/30"
                  : "border-border bg-card hover:border-foreground/30"
              }`}
            >
              <div className="text-xs font-extrabold text-foreground">Sheet per Page</div>
              <div className="text-[10px] text-muted-foreground mt-0.5">
                Each PDF page becomes its own tab.
              </div>
            </button>
            <button
              type="button"
              onClick={() => update({ sheetMode: "single-sheet" })}
              className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                options.sheetMode === "single-sheet"
                  ? "border-[#ff5500] bg-[#ff5500]/10 ring-1 ring-[#ff5500]/30"
                  : "border-border bg-card hover:border-foreground/30"
              }`}
            >
              <div className="text-xs font-extrabold text-foreground">Single Sheet</div>
              <div className="text-[10px] text-muted-foreground mt-0.5">
                Combine all pages into one continuous table.
              </div>
            </button>
          </div>
        </div>
      )}

      {/* SVG Mode */}
      {meta.supportsSvgMode && (
        <div className="space-y-2">
          <label className="text-xs font-bold text-foreground block">SVG Vector Mode</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => update({ svgMode: "hybrid-exact" })}
              className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                (options.svgMode || "hybrid-exact") === "hybrid-exact"
                  ? "border-[#ff5500] bg-[#ff5500]/10 ring-1 ring-[#ff5500]/30"
                  : "border-border bg-card hover:border-foreground/30"
              }`}
            >
              <div className="text-xs font-extrabold text-foreground">Exact + Text Layer</div>
              <div className="text-[10px] text-muted-foreground mt-0.5">
                Exact visual fidelity with selectable vector text.
              </div>
            </button>
            <button
              type="button"
              onClick={() => update({ svgMode: "pure-vector-text" })}
              className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                options.svgMode === "pure-vector-text"
                  ? "border-[#ff5500] bg-[#ff5500]/10 ring-1 ring-[#ff5500]/30"
                  : "border-border bg-card hover:border-foreground/30"
              }`}
            >
              <div className="text-xs font-extrabold text-foreground">Pure Vector Text</div>
              <div className="text-[10px] text-muted-foreground mt-0.5">
                Lightweight editable &lt;text&gt; nodes for Figma/Illustrator.
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Resolution / DPI (PNG, TIFF, SVG) */}
      {meta.supportsDpi && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-foreground">Output Resolution (DPI)</label>
            <span className="text-[11px] font-mono font-bold text-[#ff5500]">{options.dpi || 150} DPI</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {([72, 150, 200, 300] as const).map((dpiVal) => (
              <button
                key={dpiVal}
                type="button"
                onClick={() => update({ dpi: dpiVal })}
                className={`rounded-xl border py-2 text-center text-xs font-bold transition-all cursor-pointer ${
                  (options.dpi || 150) === dpiVal
                    ? "border-[#ff5500] bg-[#ff5500] text-white shadow-sm"
                    : "border-border bg-card text-foreground hover:border-foreground/30"
                }`}
              >
                {dpiVal}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* JPEG Image Quality Slider */}
      {meta.supportsImageQuality && (
        <div className="space-y-1.5 rounded-xl border border-border bg-secondary/35 px-3.5 py-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-foreground">JPEG Image Quality</label>
            <span className="text-[11px] font-mono font-bold text-[#ff5500]">
              {options.imageQuality || 90}%
            </span>
          </div>
          <input
            type="range"
            min={50}
            max={100}
            step={2}
            value={options.imageQuality || 90}
            onChange={(e) => update({ imageQuality: Number(e.target.value) })}
            className="w-full accent-[#ff5500]"
          />
          <div className="flex justify-between text-[9.5px] text-muted-foreground font-semibold">
            <span>Smaller file (50%)</span>
            <span>Balanced (90%)</span>
            <span>Maximum (100%)</span>
          </div>
        </div>
      )}

      {/* PNG Transparent Background */}
      {meta.supportsTransparentBg && (
        <label className="flex items-center justify-between rounded-xl border border-border bg-secondary/35 px-3.5 py-2.5 cursor-pointer">
          <div>
            <span className="text-xs font-bold text-foreground block">Transparent Background</span>
            <span className="text-[10px] text-muted-foreground">Export PNG alpha channel instead of solid white</span>
          </div>
          <input
            type="checkbox"
            checked={Boolean(options.transparentBg)}
            onChange={(e) => update({ transparentBg: e.target.checked })}
            className="h-4 w-4 accent-[#ff5500] cursor-pointer"
          />
        </label>
      )}

      {/* TIFF Archival Settings */}
      {meta.supportsTiffOptions && (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground block">TIFF Container Packaging</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => update({ tiffMultiPage: true })}
                className={`rounded-xl border p-2 text-center text-xs font-bold transition-all cursor-pointer ${
                  (options.tiffMultiPage ?? true)
                    ? "border-[#ff5500] bg-[#ff5500]/10 text-[#ff5500]"
                    : "border-border bg-card text-foreground hover:border-foreground/30"
                }`}
              >
                Single Multi-Page TIFF
              </button>
              <button
                type="button"
                onClick={() => update({ tiffMultiPage: false })}
                className={`rounded-xl border p-2 text-center text-xs font-bold transition-all cursor-pointer ${
                  options.tiffMultiPage === false
                    ? "border-[#ff5500] bg-[#ff5500]/10 text-[#ff5500]"
                    : "border-border bg-card text-foreground hover:border-foreground/30"
                }`}
              >
                Separate TIFFs (ZIP)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-muted-foreground block">Compression</label>
              <ThemedSelect
                value={options.tiffCompression || "packbits"}
                onChange={(e) => update({ tiffCompression: e.target.value as "packbits" | "none" })}
                className="w-full rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-semibold text-foreground"
              >
                <option value="packbits">PackBits (Lossless)</option>
                <option value="none">Uncompressed</option>
              </ThemedSelect>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-muted-foreground block">Color Depth</label>
              <ThemedSelect
                value={options.tiffColorMode || "rgb"}
                onChange={(e) => update({ tiffColorMode: e.target.value as "rgb" | "grayscale" })}
                className="w-full rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-semibold text-foreground"
              >
                <option value="rgb">24-bit RGB Color</option>
                <option value="grayscale">8-bit Grayscale</option>
              </ThemedSelect>
            </div>
          </div>
        </div>
      )}

      {/* PDF/A Archival Standard */}
      {meta.supportsPdfAStandard && (
        <div className="space-y-2">
          <label className="text-xs font-bold text-foreground block">ISO 19005 PDF/A Standard</label>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: "2b", title: "PDF/A-2b", sub: "Recommended" },
                { id: "1b", title: "PDF/A-1b", sub: "Strict Legacy" },
                { id: "3b", title: "PDF/A-3b", sub: "Modern Archive" },
              ] as const
            ).map((std) => (
              <button
                key={std.id}
                type="button"
                onClick={() => update({ pdfAStandard: std.id })}
                className={`rounded-xl border p-2 text-center transition-all cursor-pointer ${
                  (options.pdfAStandard || "2b") === std.id
                    ? "border-[#ff5500] bg-[#ff5500]/10 ring-1 ring-[#ff5500]/30"
                    : "border-border bg-card hover:border-foreground/30"
                }`}
              >
                <div className="text-xs font-extrabold text-foreground">{std.title}</div>
                <div className="text-[10px] text-muted-foreground">{std.sub}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Page Headers / YAML Frontmatter (TXT, MD) */}
      {meta.supportsPageHeaders && (
        <label className="flex items-center justify-between rounded-xl border border-border bg-secondary/35 px-3.5 py-2.5 cursor-pointer">
          <div>
            <span className="text-xs font-bold text-foreground block">
              {slug === "pdf-to-markdown" ? "Include Frontmatter & Page Dividers" : "Include Page Break Headers"}
            </span>
            <span className="text-[10px] text-muted-foreground">
              {slug === "pdf-to-markdown"
                ? "Adds YAML metadata header and --- between pages"
                : "Marks each page boundary cleanly in output"}
            </span>
          </div>
          <input
            type="checkbox"
            checked={options.includePageHeaders ?? true}
            onChange={(e) => update({ includePageHeaders: e.target.checked })}
            className="h-4 w-4 accent-[#ff5500] cursor-pointer"
          />
        </label>
      )}

      {/* Page Range Filter (when PDF has 2+ pages) */}
      {pageCount > 1 && (
        <div className="space-y-2 pt-1 border-t border-border/70">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-[#ff5500]" />
              <span>Pages to Convert ({pageCount} total)</span>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setPageScope("all")}
              className={`rounded-xl border py-2 text-xs font-bold transition-all cursor-pointer ${
                pageScope === "all"
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-card text-foreground hover:border-foreground/30"
              }`}
            >
              All {pageCount} Pages
            </button>
            <button
              type="button"
              onClick={() => setPageScope("custom")}
              className={`rounded-xl border py-2 text-xs font-bold transition-all cursor-pointer ${
                pageScope === "custom"
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-card text-foreground hover:border-foreground/30"
              }`}
            >
              Custom Range
            </button>
          </div>
          {pageScope === "custom" && (
            <input
              type="text"
              value={customPagesStr}
              onChange={(e) => setCustomPagesStr(e.target.value)}
              placeholder={`e.g. 1-3, ${pageCount}`}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-[#ff5500]/30 focus:border-[#ff5500]"
            />
          )}
        </div>
      )}

      {/* Local Privacy Guarantee */}
      <div className="flex items-center gap-2 rounded-xl bg-secondary/40 px-3 py-2 text-[11px] text-muted-foreground">
        <Sparkles className="h-3.5 w-3.5 text-[#ff5500] shrink-0" />
        <span>100% browser-side conversion — password-protected PDFs supported seamlessly.</span>
      </div>
    </div>
  );
};
