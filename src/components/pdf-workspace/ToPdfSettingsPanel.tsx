// Tailored settings panel for PDF OCR and all 23+ X-to-PDF converters.
import { ThemedSelect } from "@/components/ui/ThemedSelect";
import React from "react";
import {
  FileText,
  FileSpreadsheet,
  Presentation,
  Image as ImageIcon,
  ScanText,
  PenTool,
  Sparkles,
  Loader2,
} from "lucide-react";
import {
  TO_PDF_TOOL_REGISTRY,
  type ToPdfOptions,
  type ToPdfToolSlug,
} from "@/lib/to-pdf-converters";

interface ToPdfSettingsPanelProps {
  slug: ToPdfToolSlug;
  fileCount: number;
  options: ToPdfOptions;
  onChange: (next: ToPdfOptions) => void;
  ocrProgress?: { percent: number; status: string } | null;
}

const OCR_LANGUAGES = [
  { code: "eng", label: "English (eng)" },
  { code: "hin", label: "Hindi (hin)" },
  { code: "spa", label: "Spanish (spa)" },
  { code: "fra", label: "French (fra)" },
  { code: "deu", label: "German (deu)" },
  { code: "por", label: "Portuguese (por)" },
  { code: "ita", label: "Italian (ita)" },
  { code: "ara", label: "Arabic (ara)" },
  { code: "chi_sim", label: "Chinese Simplified" },
  { code: "jpn", label: "Japanese (jpn)" },
];

export const ToPdfSettingsPanel: React.FC<ToPdfSettingsPanelProps> = ({
  slug,
  fileCount,
  options,
  onChange,
  ocrProgress,
}) => {
  const meta = TO_PDF_TOOL_REGISTRY[slug];
  const update = (patch: Partial<ToPdfOptions>) => onChange({ ...options, ...patch });

  const Icon =
    meta.kind === "ocr"
      ? ScanText
      : meta.kind === "image"
        ? ImageIcon
        : meta.kind === "spreadsheet"
          ? FileSpreadsheet
          : meta.kind === "presentation"
            ? Presentation
            : meta.kind === "drawing"
              ? PenTool
              : FileText;

  return (
    <div className="space-y-4">
      {/* Header Format Pill */}
      <div className="rounded-2xl border border-[#ff5500]/25 bg-[#ff5500]/5 p-3.5 flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ff5500] text-white shadow-sm">
          <Icon className="h-4.5 w-4.5" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-black text-foreground">{meta.label}</span>
            <span className="rounded-md bg-foreground text-background px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
              {meta.kind === "ocr" ? "PDF → TXT" : `${meta.sourceBadge} → PDF`}
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed mt-0.5">
            {meta.description}
          </p>
        </div>
      </div>

      {/* Live OCR Progress Bar */}
      {meta.kind === "ocr" && ocrProgress && (
        <div className="rounded-2xl border border-[#ff5500]/30 bg-card p-3.5 space-y-2 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="flex items-center gap-2 text-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#ff5500]" />
              <span className="truncate">{ocrProgress.status}</span>
            </span>
            <span className="font-mono text-[#ff5500]">{ocrProgress.percent}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
            <div
              className="h-full bg-[#ff5500] rounded-full transition-all duration-300"
              style={{ width: `${Math.max(4, Math.min(100, ocrProgress.percent))}%` }}
            />
          </div>
        </div>
      )}

      {/* OCR Options */}
      {meta.kind === "ocr" && (
        <>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground block">OCR Recognition Language</label>
            <ThemedSelect
              value={options.ocrLanguage || "eng"}
              onChange={(e) => update({ ocrLanguage: e.target.value })}
              className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-[#ff5500]/30 focus:border-[#ff5500]"
            >
              {OCR_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </ThemedSelect>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-foreground">OCR Scan Resolution</label>
              <span className="text-[11px] font-mono font-bold text-[#ff5500]">{options.ocrDpi || 200} DPI</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {([150, 200, 300] as const).map((dpiVal) => (
                <button
                  key={dpiVal}
                  type="button"
                  onClick={() => update({ ocrDpi: dpiVal })}
                  className={`rounded-xl border py-2 text-xs font-bold transition-all cursor-pointer ${
                    (options.ocrDpi || 200) === dpiVal
                      ? "border-[#ff5500] bg-[#ff5500] text-white shadow-sm"
                      : "border-border bg-card text-foreground hover:border-foreground/30"
                  }`}
                >
                  {dpiVal} DPI
                </button>
              ))}
            </div>
            <p className="text-[10px] text-muted-foreground">
              200 DPI is ideal for most scanned pages; use 300 DPI for tiny or faint text.
            </p>
          </div>
        </>
      )}

      {/* Page Size & Orientation (Images, Documents, Spreadsheets, Universal) */}
      {(meta.kind === "image" || meta.kind === "document" || meta.kind === "spreadsheet" || meta.kind === "universal") && (
        <div className="space-y-2">
          <label className="text-xs font-bold text-foreground block">PDF Page Size</label>
          <div className={`grid gap-2 ${meta.kind === "image" ? "grid-cols-3" : "grid-cols-2"}`}>
            {(meta.kind === "image"
              ? ([
                  { id: "a4", label: "A4" },
                  { id: "letter", label: "US Letter" },
                  { id: "fit", label: "Fit Image" },
                ] as const)
              : ([
                  { id: "a4", label: "A4 Standard" },
                  { id: "letter", label: "US Letter" },
                ] as const)
            ).map((ps) => (
              <button
                key={ps.id}
                type="button"
                onClick={() => update({ pageSize: ps.id })}
                className={`rounded-xl border py-2 text-xs font-bold transition-all cursor-pointer ${
                  (options.pageSize || "a4") === ps.id
                    ? "border-[#ff5500] bg-[#ff5500]/10 text-[#ff5500] ring-1 ring-[#ff5500]/30"
                    : "border-border bg-card text-foreground hover:border-foreground/30"
                }`}
              >
                {ps.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Orientation (Images, Spreadsheets, Documents) */}
      {(meta.kind === "image" || meta.kind === "spreadsheet" || meta.kind === "document") && (
        <div className="space-y-2">
          <label className="text-xs font-bold text-foreground block">Page Orientation</label>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: "auto", label: "Auto" },
                { id: "portrait", label: "Portrait" },
                { id: "landscape", label: "Landscape" },
              ] as const
            ).map((ori) => (
              <button
                key={ori.id}
                type="button"
                onClick={() => update({ orientation: ori.id })}
                className={`rounded-xl border py-2 text-xs font-bold transition-all cursor-pointer ${
                  (options.orientation || "auto") === ori.id
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-card text-foreground hover:border-foreground/30"
                }`}
              >
                {ori.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Typography controls for Document / Text / Markdown / RTF / EPUB */}
      {meta.kind === "document" && (
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-muted-foreground block">Font Family</label>
            <ThemedSelect
              value={options.fontFamily || "Helvetica"}
              onChange={(e) => update({ fontFamily: e.target.value as "Helvetica" | "TimesRoman" | "Courier" })}
              className="w-full rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-semibold text-foreground"
            >
              <option value="Helvetica">Sans (Helvetica)</option>
              <option value="TimesRoman">Serif (Times Roman)</option>
              <option value="Courier">Monospace (Courier)</option>
            </ThemedSelect>
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-muted-foreground block">Body Size</label>
            <ThemedSelect
              value={options.fontSize || 11}
              onChange={(e) => update({ fontSize: Number(e.target.value) })}
              className="w-full rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-semibold text-foreground"
            >
              <option value={9}>9 pt (Compact)</option>
              <option value={10}>10 pt</option>
              <option value={11}>11 pt (Standard)</option>
              <option value={12}>12 pt (Readable)</option>
              <option value={14}>14 pt (Large)</option>
            </ThemedSelect>
          </div>
        </div>
      )}

      {/* Page Numbers toggle for Documents & Spreadsheets */}
      {(meta.kind === "document" || meta.kind === "spreadsheet") && (
        <label className="flex items-center justify-between rounded-xl border border-border bg-secondary/35 px-3.5 py-2.5 cursor-pointer">
          <div>
            <span className="text-xs font-bold text-foreground block">Add Footer Page Numbers</span>
            <span className="text-[10px] text-muted-foreground">Displays “Page X of Y” cleanly on every page</span>
          </div>
          <input
            type="checkbox"
            checked={options.includePageNumbers ?? true}
            onChange={(e) => update({ includePageNumbers: e.target.checked })}
            className="h-4 w-4 accent-[#ff5500] cursor-pointer"
          />
        </label>
      )}

      {/* Summary badge */}
      <div className="flex items-center gap-2 rounded-xl bg-secondary/40 px-3 py-2 text-[11px] text-muted-foreground">
        <Sparkles className="h-3.5 w-3.5 text-[#ff5500] shrink-0" />
        <span>
          {meta.multiFile && fileCount > 1
            ? `${fileCount} files queued — will compile into one multi-page PDF.`
            : "100% browser-side conversion — zero server upload required."}
        </span>
      </div>
    </div>
  );
};
