// Per-Tool Production Branded Animated Visual Engine for All 123 Tools
// - Full-height vertically balanced hero stages (Top Engine Strip + Center Animated Visual + Bottom KPI Bar)
// - Pixel-aligned, zero-overlap 4-card workflow illustrations with generous safe padding
// - Smooth GPU-accelerated CSS/SVG motion (tvs-dash-flow, tvs-scan-laser, tvs-swipe-line, tvs-pulse-ring)
// - Semantic <figure> + <figcaption> + aria-label for Google SEO & accessibility
// - White, Orange (#ff5500), and Black Day & Night brand parity
import React from "react";
import type { Tool } from "@/lib/tools";
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  FileCheck2,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Grid2x2,
  Image as ImageIcon,
  Layers,
  Lock,
  Merge,
  Monitor,
  Presentation,
  ScanText,
  Scissors,
  Settings2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tablet,
  Unlock,
  Wrench,
  Zap,
} from "lucide-react";

export type ShowcaseArchetype =
  | "pdf-merge"
  | "pdf-split"
  | "pdf-compress"
  | "pdf-convert-from"
  | "to-pdf-convert"
  | "pdf-overlay"
  | "pages-per-sheet"
  | "halve-pdf"
  | "flatten-rasterize"
  | "pdf-compare"
  | "pdf-redact-meta"
  | "pdf-security"
  | "pdf-repair"
  | "pdf-viewer"
  | "pdf-invoice"
  | "pdf-edit-annotate"
  | "ocr-text"
  | "image-convert"
  | "code-encoding"
  | "image-creative";

export type FormatVisualKind =
  | "pdf"
  | "word"
  | "excel"
  | "slides"
  | "image"
  | "code"
  | "ebook"
  | "multi";

export interface ToolVisualProfile {
  archetype: ShowcaseArchetype;
  srcBadge: string;
  dstBadge: string;
  srcKind: FormatVisualKind;
  dstKind: FormatVisualKind;
  engineTag: string;
}

function inferFormatBadgeAndKind(raw: string, slugPart: string): { badge: string; kind: FormatVisualKind } {
  const s = (slugPart + " " + raw).toLowerCase();
  if (s.includes("xlsx") || s.includes("xls") || s.includes("excel") || s.includes("ods") || s.includes("csv")) {
    const b = s.includes("ods") ? "ODS" : s.includes("xls") && !s.includes("xlsx") ? "XLS" : "XLSX";
    return { badge: b, kind: "excel" };
  }
  if (s.includes("pptx") || s.includes("ppt") || s.includes("powerpoint") || s.includes("odp")) {
    const b = s.includes("odp") ? "ODP" : s.includes("ppt") && !s.includes("pptx") ? "PPT" : "PPTX";
    return { badge: b, kind: "slides" };
  }
  if (s.includes("docx") || s.includes("doc") || s.includes("word") || s.includes("odt") || s.includes("rtf") || s.includes("pub")) {
    const b = s.includes("odt") ? "ODT" : s.includes("rtf") ? "RTF" : s.includes("pub") ? "PUB" : "DOCX";
    return { badge: b, kind: "word" };
  }
  if (s.includes("epub")) return { badge: "EPUB", kind: "ebook" };
  if (s.includes("html") || s.includes("markdown") || s.includes("md") || s.includes("xml") || s.includes("txt") || s.includes("text")) {
    const b = s.includes("html") ? "HTML" : s.includes("markdown") || s.includes(".md") ? "MD" : s.includes("xml") ? "XML" : "TXT";
    return { badge: b, kind: "code" };
  }
  if (s.includes("svg") || s.includes("png") || s.includes("jpg") || s.includes("jpeg") || s.includes("webp") || s.includes("heic") || s.includes("tiff") || s.includes("image") || s.includes("odg")) {
    const b = s.includes("svg")
      ? "SVG"
      : s.includes("webp")
        ? "WEBP"
        : s.includes("heic")
          ? "HEIC"
          : s.includes("tiff")
            ? "TIFF"
            : s.includes("png")
              ? "PNG"
              : s.includes("jpg") || s.includes("jpeg")
                ? "JPG"
                : "IMG";
    return { badge: b, kind: "image" };
  }
  if (s.includes("pdf/a") || s.includes("pdfa")) return { badge: "PDF/A", kind: "pdf" };
  if (s.includes("pdf")) return { badge: "PDF", kind: "pdf" };
  return { badge: "FILE", kind: "multi" };
}

export function classifyToolVisual(tool: Tool): ToolVisualProfile {
  const s = tool.slug;

  if (s === "merge-pdf" || s.includes("merge")) {
    return { archetype: "pdf-merge", srcBadge: "PDFs", dstBadge: "MERGED", srcKind: "pdf", dstKind: "pdf", engineTag: "Lossless Vector Binder" };
  }
  if (s === "halve-pdf-pages") {
    return { archetype: "halve-pdf", srcBadge: "SPREAD", dstBadge: "2× PAGES", srcKind: "pdf", dstKind: "pdf", engineTag: "Spine Cut & Gutter Engine" };
  }
  if (s === "pages-per-sheet") {
    return { archetype: "pages-per-sheet", srcBadge: "4 PAGES", dstBadge: "N-UP", srcKind: "pdf", dstKind: "pdf", engineTag: "Vector N-Up Imposition" };
  }
  if (s === "pdf-overlay") {
    return { archetype: "pdf-overlay", srcBadge: "BASE+OV", dstBadge: "LAYERED", srcKind: "pdf", dstKind: "pdf", engineTag: "Multi-Layer Compositor" };
  }
  if (s === "flatten-pdf" || s === "rasterize-pdf") {
    return {
      archetype: "flatten-rasterize",
      srcBadge: "PDF",
      dstBadge: s === "rasterize-pdf" ? "300 DPI" : "LOCKED",
      srcKind: "pdf",
      dstKind: "pdf",
      engineTag: s === "rasterize-pdf" ? "High-DPI Raster Engine" : "Vector Form & Layer Lock",
    };
  }
  if (s === "compare-pdfs") {
    return { archetype: "pdf-compare", srcBadge: "PDF A|B", dstBadge: "DIFF", srcKind: "pdf", dstKind: "pdf", engineTag: "Text + Pixel Diff Engine" };
  }
  if (s === "redact-pdf" || s === "remove-pdf-metadata") {
    return {
      archetype: "pdf-redact-meta",
      srcBadge: "PDF",
      dstBadge: s === "redact-pdf" ? "REDACTED" : "CLEAN",
      srcKind: "pdf",
      dstKind: "pdf",
      engineTag: s === "redact-pdf" ? "Forensic PII Burn-In" : "Deep XMP Privacy Scrub",
    };
  }
  if (s === "repair-pdf") {
    return { archetype: "pdf-repair", srcBadge: "DAMAGED", dstBadge: "REPAIRED", srcKind: "pdf", dstKind: "pdf", engineTag: "Binary XRef Recovery" };
  }
  if (s === "view-as-pdf" || s === "set-pdf-viewer-preferences") {
    return {
      archetype: "pdf-viewer",
      srcBadge: s === "view-as-pdf" ? "ANY FILE" : "PDF",
      dstBadge: s === "view-as-pdf" ? "VIEWER" : "PREFS",
      srcKind: s === "view-as-pdf" ? "multi" : "pdf",
      dstKind: "pdf",
      engineTag: s === "view-as-pdf" ? "Universal All-Format Reader" : "ISO 32000-1 Catalog Writer",
    };
  }
  if (s === "split-pdf" || s === "extract-pdf-pages" || s === "remove-pdf-pages" || s === "rearrange-pdf-pages") {
    return { archetype: "pdf-split", srcBadge: "PDF", dstBadge: "PAGES", srcKind: "pdf", dstKind: "pdf", engineTag: "Zero-Reencode Page Slicer" };
  }
  if (s === "compress-pdf" || s === "web-optimize-pdf") {
    return {
      archetype: "pdf-compress",
      srcBadge: "18.4 MB",
      dstBadge: s === "web-optimize-pdf" ? "FAST WEB" : "2.1 MB",
      srcKind: "pdf",
      dstKind: "pdf",
      engineTag: s === "web-optimize-pdf" ? "Linearized Web Stream" : "Smart Stream Quantizer",
    };
  }
  if (s === "protect-pdf" || s === "unlock-pdf" || s === "generate-password") {
    return {
      archetype: "pdf-security",
      srcBadge: s === "unlock-pdf" ? "LOCKED" : "PDF",
      dstBadge: s === "unlock-pdf" ? "UNLOCKED" : "RC4-128",
      srcKind: "pdf",
      dstKind: "pdf",
      engineTag: "In-Browser PDF Encryption",
    };
  }
  if (s.includes("invoice") || s.includes("einvoice")) {
    return {
      archetype: "pdf-invoice",
      srcBadge: s.startsWith("xml-") ? "XML" : "INVOICE",
      dstBadge: s.includes("einvoice") && !s.startsWith("xml-") ? "PDF+XML" : "PDF",
      srcKind: s.startsWith("xml-") ? "code" : "pdf",
      dstKind: s.includes("einvoice") && !s.startsWith("xml-") ? "code" : "pdf",
      engineTag: "ZUGFeRD / UBL XML Builder",
    };
  }
  if (s === "pdf-ocr" || s === "image-to-text-ocr") {
    return {
      archetype: "ocr-text",
      srcBadge: s === "pdf-ocr" ? "SCAN PDF" : "IMAGE",
      dstBadge: "TEXT",
      srcKind: s === "pdf-ocr" ? "pdf" : "image",
      dstKind: "code",
      engineTag: "Neural OCR Text Recognition",
    };
  }
  if (s === "convert-pdf-to") {
    return { archetype: "pdf-convert-from", srcBadge: "PDF", dstBadge: "16 FMTS", srcKind: "pdf", dstKind: "multi", engineTag: "Universal 16-Format Exporter" };
  }
  if (s.startsWith("pdf-to-") || s === "extract-pdf-images") {
    const targetPart = s === "extract-pdf-images" ? "png" : s.replace("pdf-to-", "");
    const dst = inferFormatBadgeAndKind(tool.outputs, targetPart);
    return { archetype: "pdf-convert-from", srcBadge: "PDF", dstBadge: dst.badge, srcKind: "pdf", dstKind: dst.kind, engineTag: `Spec-Valid ${dst.badge} Converter` };
  }
  if (s === "convert-to-pdf") {
    return { archetype: "to-pdf-convert", srcBadge: "ANY FILE", dstBadge: "PDF", srcKind: "multi", dstKind: "pdf", engineTag: "Universal Document-to-PDF" };
  }
  if (s.endsWith("-to-pdf")) {
    const srcPart = s.replace("-to-pdf", "");
    const src = inferFormatBadgeAndKind(tool.accepts, srcPart);
    return { archetype: "to-pdf-convert", srcBadge: src.badge, dstBadge: "PDF", srcKind: src.kind, dstKind: "pdf", engineTag: `${src.badge} to Vector PDF Engine` };
  }
  if (
    s.includes("base64") ||
    s.includes("binary") ||
    s.includes("hex") ||
    s.includes("octal") ||
    s.includes("decimal") ||
    s.includes("ascii")
  ) {
    const isToImg = s.endsWith("-to-image");
    const codeLabel = s.includes("base64")
      ? "BASE64"
      : s.includes("hex")
        ? "HEX"
        : s.includes("octal")
          ? "OCTAL"
          : s.includes("decimal")
            ? "DEC"
            : s.includes("ascii")
              ? "ASCII"
              : "BIN";
    return {
      archetype: "code-encoding",
      srcBadge: isToImg ? codeLabel : "IMG",
      dstBadge: isToImg ? "PNG/JPG" : codeLabel,
      srcKind: isToImg ? "code" : "image",
      dstKind: isToImg ? "image" : "code",
      engineTag: "Byte-Accurate Codec Engine",
    };
  }
  if (
    s === "convert-to-jpg" ||
    s === "convert-from-jpg" ||
    s === "html-to-image" ||
    s.endsWith("-to-image") ||
    s.startsWith("image-to-")
  ) {
    const parts = s.split("-to-");
    const src = inferFormatBadgeAndKind(tool.accepts, parts[0] || "");
    const dst = inferFormatBadgeAndKind(tool.outputs, parts[1] || "");
    return {
      archetype: "image-convert",
      srcBadge: src.badge,
      dstBadge: dst.badge,
      srcKind: src.kind,
      dstKind: dst.kind,
      engineTag: "Lossless Color-Profile Pipeline",
    };
  }
  if (tool.category === "PDF Tools" || s.includes("pdf")) {
    return { archetype: "pdf-edit-annotate", srcBadge: "PDF", dstBadge: "EDITED", srcKind: "pdf", dstKind: "pdf", engineTag: "Precision Vector PDF Engine" };
  }

  return { archetype: "image-creative", srcBadge: "IMG", dstBadge: "OUTPUT", srcKind: "image", dstKind: "image", engineTag: "Studio Render Engine" };
}

/** Crisp animated SVG directional flow bridge used between Source & Target cards */
function AnimatedFlowBridge({ icon }: { icon?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1.5 shrink-0 px-1">
      <div className="relative flex h-10 w-10 items-center justify-center">
        <span className="absolute inset-0 rounded-full border-2 border-dashed border-[#ff5500]/55 tvs-spin-slow" />
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ff5500] text-white shadow-md shadow-[#ff5500]/30">
          {icon || <ArrowRight className="h-3.5 w-3.5" />}
        </span>
      </div>
      <svg width="46" height="8" viewBox="0 0 46 8" fill="none" aria-hidden="true">
        <line
          x1="2"
          y1="4"
          x2="44"
          y2="4"
          stroke="#ff5500"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="6 6"
          className="tvs-dash-flow"
        />
      </svg>
    </div>
  );
}

/** Mini stylized format graphic used inside conversion pipelines */
function MiniFormatCard({
  kind,
  badge,
  highlight = false,
  animated = false,
}: {
  kind: FormatVisualKind;
  badge: string;
  highlight?: boolean;
  animated?: boolean;
}) {
  return (
    <div
      className={`relative w-full rounded-2xl border p-3.5 transition-all ${
        highlight
          ? "border-[#ff5500] bg-white dark:bg-[#141418] shadow-lg shadow-[#ff5500]/10"
          : "border-border bg-secondary/35 dark:bg-[#121216] shadow-xs"
      } ${animated ? "tvs-float" : ""}`}
    >
      <div className="flex items-center justify-between gap-2 pb-2 mb-2.5 border-b border-border/70">
        <span
          className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider ${
            highlight ? "bg-[#ff5500] text-white" : "bg-foreground text-background"
          }`}
        >
          {badge}
        </span>
        {kind === "excel" ? (
          <FileSpreadsheet className="h-4 w-4 text-emerald-500 shrink-0" />
        ) : kind === "slides" ? (
          <Presentation className="h-4 w-4 text-[#ff5500] shrink-0" />
        ) : kind === "image" ? (
          <ImageIcon className="h-4 w-4 text-[#ff5500] shrink-0" />
        ) : kind === "code" ? (
          <FileCode2 className="h-4 w-4 text-emerald-500 shrink-0" />
        ) : (
          <FileText className="h-4 w-4 text-foreground/75 shrink-0" />
        )}
      </div>

      {kind === "excel" ? (
        <div className="rounded-lg border border-border overflow-hidden text-[9.5px] font-mono">
          <div className="grid grid-cols-3 bg-emerald-600 text-white font-bold px-2 py-1">
            <span>A</span>
            <span>B</span>
            <span className="text-right">C</span>
          </div>
          <div className="grid grid-cols-3 px-2 py-1 bg-card border-b border-border/60">
            <span className="truncate">Item</span>
            <span>04</span>
            <span className="text-right text-emerald-600 dark:text-emerald-400 font-bold">$480</span>
          </div>
          <div className="grid grid-cols-3 px-2 py-1 bg-secondary/40">
            <span className="truncate">Tax</span>
            <span>18%</span>
            <span className="text-right text-emerald-600 dark:text-emerald-400 font-bold">$86</span>
          </div>
        </div>
      ) : kind === "slides" ? (
        <div className="rounded-lg border border-border bg-card p-2.5 space-y-2">
          <div className="h-2 w-2/3 rounded bg-[#ff5500]/80" />
          <div className="grid grid-cols-2 gap-2">
            <div className="h-11 rounded bg-secondary/80 border border-border/60 flex items-center justify-center">
              <div className="h-5 w-5 rounded-full border-2 border-[#ff5500]" />
            </div>
            <div className="space-y-1.5 py-1">
              <div className="h-1.5 w-full rounded bg-foreground/30" />
              <div className="h-1.5 w-4/5 rounded bg-foreground/20" />
              <div className="h-1.5 w-3/5 rounded bg-foreground/15" />
            </div>
          </div>
        </div>
      ) : kind === "image" ? (
        <div className="relative h-[74px] rounded-lg border border-border overflow-hidden bg-gradient-to-br from-[#ff5500]/18 via-amber-500/8 to-foreground/8 flex items-center justify-center">
          <svg viewBox="0 0 140 74" className="w-full h-full" aria-hidden="true">
            <circle cx="108" cy="20" r="10" fill="#ff5500" opacity="0.88" />
            <path d="M0 74 L44 28 L78 56 L102 36 L140 74 Z" fill="currentColor" className="text-foreground/20" />
            <path d="M26 74 L72 30 L122 74 Z" fill="currentColor" className="text-foreground/40" />
          </svg>
        </div>
      ) : kind === "code" ? (
        <div className="rounded-lg border border-border bg-neutral-950 text-emerald-400 p-2.5 font-mono text-[9px] leading-relaxed">
          <div><span className="text-[#ff5500]">&lt;doc&gt;</span> v2.1</div>
          <div className="text-neutral-300 truncate">01001001 89 50 4E</div>
          <div className="text-emerald-400">status: &quot;ready&quot;</div>
        </div>
      ) : kind === "multi" ? (
        <div className="grid grid-cols-2 gap-1.5">
          {["DOCX", "XLSX", "JPG", "PNG"].map((tag, idx) => (
            <div
              key={tag}
              className={`rounded-lg border px-2 py-1.5 text-center font-mono text-[9.5px] font-black ${
                idx === 0
                  ? "border-[#ff5500] bg-[#ff5500]/12 text-[#ff5500]"
                  : "border-border bg-card text-foreground"
              }`}
            >
              .{tag.toLowerCase()}
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-2 py-1">
          <div className="h-2.5 w-3/4 rounded bg-foreground/75" />
          <div className="h-1.5 w-full rounded bg-foreground/20" />
          <div className="h-1.5 w-5/6 rounded bg-foreground/20" />
          <div className="h-1.5 w-11/12 rounded bg-foreground/15" />
          <div className="pt-1 flex items-center gap-1.5">
            <span className="h-3 w-9 rounded bg-[#ff5500]/20 border border-[#ff5500]/40" />
            <span className="h-3 w-12 rounded bg-emerald-500/15 border border-emerald-500/30" />
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * PRODUCTION HERO ANIMATED STAGE (Section 1 Right Column)
 * Full-height, vertically balanced (min-h-[300px]) with top brand status strip,
 * crisp centerpiece animation, and bottom 3-column KPI bar.
 */
export function AnimatedToolHeroVisual({ tool }: { tool: Tool }) {
  const profile = classifyToolVisual(tool);
  const { archetype, srcBadge, dstBadge, srcKind, dstKind, engineTag } = profile;

  const ariaSummary = `Animated workflow preview of ${tool.name} converting ${tool.accepts} to ${tool.outputs}`;

  return (
    <figure
      role="img"
      aria-label={ariaSummary}
      className="rounded-2xl bg-neutral-50/90 dark:bg-[#0b0b0e] border border-border dark:border-white/10 p-4 sm:p-5 text-foreground shadow-inner overflow-hidden relative min-h-[310px] flex flex-col justify-between gap-4"
    >
      <figcaption className="sr-only">
        {tool.name} production workflow visualization converting {tool.accepts} into {tool.outputs}.
      </figcaption>

      {/* Subtle branded architectural grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-30 dark:opacity-15"
        style={{
          backgroundImage: "radial-gradient(rgba(255,85,0,0.22) 1px, transparent 1px)",
          backgroundSize: "20px 20px",
        }}
      />

      {/* TOP STATUS BAR */}
      <div className="relative z-10 flex items-center justify-between gap-2 pb-2.5 border-b border-border/70">
        <div className="flex items-center gap-2 min-w-0">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-60 animate-ping" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
          </span>
          <span className="font-mono text-[10.5px] font-black uppercase tracking-wider text-foreground truncate">
            {engineTag}
          </span>
        </div>
        <span className="shrink-0 rounded-md bg-card border border-border px-2 py-0.5 font-mono text-[10px] font-bold text-[#ff5500]">
          {srcBadge} → {dstBadge}
        </span>
      </div>

      {/* CENTER ANIMATED WORKFLOW STAGE */}
      <div className="relative z-10 flex-1 flex flex-col justify-center">
        {/* 1. OCR TEXT RECOGNITION */}
        {archetype === "ocr-text" ? (
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-3">
            {/* Left: Scanned Document with Bounded Optical Laser */}
            <div className="relative rounded-2xl border border-border bg-white dark:bg-[#141418] p-3.5 shadow-sm overflow-hidden">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-border/70">
                <span className="rounded bg-foreground text-background px-2 py-0.5 font-mono text-[9.5px] font-black">
                  {srcBadge}
                </span>
                <span className="font-mono text-[9.5px] font-bold text-muted-foreground">300 DPI Scan</span>
              </div>
              <div className="space-y-2 py-1">
                <div className="flex items-center justify-between text-[10px] font-mono font-bold text-foreground/80">
                  <span>INVOICE #2026</span>
                  <span>$4,850</span>
                </div>
                <div className="h-2 w-full rounded bg-foreground/15" />
                <div className="h-2 w-5/6 rounded bg-foreground/15" />
                <div className="h-2 w-2/3 rounded bg-foreground/15" />
              </div>
              {/* Bounded Optical Scan Beam */}
              <div className="pointer-events-none absolute inset-x-2 h-[2px] rounded-full bg-[#ff5500] shadow-[0_0_12px_2px_rgba(255,85,0,0.65)] tvs-scan-laser" />
            </div>

            <AnimatedFlowBridge icon={<ScanText className="h-3.5 w-3.5" />} />

            {/* Right: Extracted Editable Text Output */}
            <div className="rounded-2xl border-2 border-[#ff5500] bg-white dark:bg-[#141418] p-3.5 shadow-md space-y-2">
              <div className="flex items-center justify-between pb-2 border-b border-border/70">
                <span className="rounded bg-[#ff5500] text-white px-2 py-0.5 font-mono text-[9.5px] font-black">
                  EDITABLE TXT
                </span>
                <span className="font-mono text-[9.5px] font-extrabold text-emerald-600 dark:text-emerald-400">
                  99.4% Match
                </span>
              </div>
              <div className="rounded-lg bg-secondary/45 dark:bg-black/40 border border-border/70 p-2.5 font-mono text-[10px] leading-relaxed text-foreground">
                <div className="font-bold">Invoice #2026-084</div>
                <div className="text-muted-foreground">Subtotal: $4,200.00</div>
                <div className="font-bold text-emerald-600 dark:text-emerald-400">
                  Total: $4,850.00
                  <span className="inline-block w-1.5 h-3 bg-[#ff5500] ml-1 align-middle tvs-caret" />
                </div>
              </div>
            </div>
          </div>

        /* 2. PDF MERGE */
        ) : archetype === "pdf-merge" ? (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2.5 items-center">
              {[
                { name: "Contract.pdf", pages: "4p", cls: "tvs-merge-l" },
                { name: "Report.pdf", pages: "6p", cls: "tvs-float" },
                { name: "Annex.pdf", pages: "2p", cls: "tvs-merge-r" },
              ].map((doc, i) => (
                <div
                  key={doc.name}
                  className={`rounded-xl bg-white dark:bg-[#141418] border border-border p-2.5 text-center space-y-1.5 shadow-xs ${doc.cls}`}
                >
                  <div className="mx-auto h-10 w-8 rounded-lg bg-secondary/60 border-2 border-[#ff5500]/55 font-mono text-[9.5px] font-black text-[#ff5500] flex flex-col items-center justify-center">
                    <span>P{i + 1}</span>
                    <span className="text-[7.5px] text-muted-foreground">{doc.pages}</span>
                  </div>
                  <div className="text-[10px] font-extrabold truncate text-foreground">{doc.name}</div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-center gap-2">
              <svg width="36" height="8" viewBox="0 0 36 8" fill="none" aria-hidden="true">
                <line x1="2" y1="4" x2="34" y2="4" stroke="#ff5500" strokeWidth="2" strokeDasharray="5 5" className="tvs-dash-flow" />
              </svg>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ff5500] text-white px-3 py-1 text-[10px] font-black shadow-sm">
                <Merge className="h-3 w-3" />
                <span>Merging 12 Pages</span>
              </span>
              <svg width="36" height="8" viewBox="0 0 36 8" fill="none" aria-hidden="true">
                <line x1="2" y1="4" x2="34" y2="4" stroke="#ff5500" strokeWidth="2" strokeDasharray="5 5" className="tvs-dash-flow" />
              </svg>
            </div>

            <div className="rounded-xl bg-emerald-500/10 border-2 border-emerald-500/45 px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500 text-white font-mono text-[9.5px] font-black">
                  PDF
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-black text-foreground truncate">Merged_Master.pdf</div>
                  <div className="text-[9.5px] text-muted-foreground font-mono">12 Pages • Vectors &amp; Bookmarks Intact</div>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-emerald-500 text-white px-2.5 py-0.5 text-[9.5px] font-extrabold">
                Unified ✓
              </span>
            </div>
          </div>

        /* 3. PDF SPLIT */
        ) : archetype === "pdf-split" ? (
          <div className="space-y-3">
            <div className="grid grid-cols-4 gap-2.5">
              {[1, 2, 3, 4].map((p) => {
                const active = p === 1 || p === 3;
                return (
                  <div
                    key={p}
                    className={`rounded-xl p-2.5 text-center border transition-all ${
                      active
                        ? "border-[#ff5500] bg-[#ff5500]/10 shadow-sm tvs-float"
                        : "border-border bg-card opacity-55"
                    }`}
                  >
                    <div className="mx-auto h-12 w-9 rounded-lg bg-white dark:bg-zinc-900 text-foreground border border-border font-mono text-[10px] font-black flex items-center justify-center">
                      P.{p}
                    </div>
                    <span className={`mt-1.5 block text-[9.5px] font-extrabold ${active ? "text-[#ff5500]" : "text-muted-foreground"}`}>
                      {active ? "✓ Kept" : "Skip"}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="rounded-xl bg-card border border-border px-3.5 py-2.5 flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-extrabold text-foreground">
                <Scissors className="h-3.5 w-3.5 text-[#ff5500]" />
                <span>Custom Page Range Extraction</span>
              </span>
              <span className="font-mono font-black text-[#ff5500]">Pages 1, 3</span>
            </div>
          </div>

        /* 4. PDF COMPRESS */
        ) : archetype === "pdf-compress" ? (
          <div className="grid grid-cols-2 gap-3.5">
            <div className="rounded-2xl bg-white dark:bg-[#141418] border border-border p-4 space-y-2">
              <span className="text-[10px] uppercase text-muted-foreground font-extrabold">Original File</span>
              <div className="font-mono text-2xl font-black text-rose-600 dark:text-rose-400">18.4 MB</div>
              <div className="h-2 w-full rounded-full bg-rose-500/20 overflow-hidden">
                <div className="h-full w-full rounded-full bg-rose-500" />
              </div>
              <span className="text-[10px] text-muted-foreground block">Unoptimized embedded streams</span>
            </div>
            <div className="rounded-2xl bg-emerald-500/10 border-2 border-emerald-500 p-4 space-y-2">
              <span className="text-[10px] uppercase text-emerald-600 dark:text-emerald-400 font-extrabold">Optimized (-88%)</span>
              <div className="font-mono text-2xl font-black text-emerald-600 dark:text-emerald-400">2.1 MB</div>
              <div className="h-2 w-full rounded-full bg-emerald-500/20 overflow-hidden">
                <div className="h-full rounded-full bg-emerald-500 tvs-compress-bar" />
              </div>
              <span className="text-[10px] text-foreground font-semibold block">Crisp 300 DPI Vector Text</span>
            </div>
          </div>

        /* 5. PDF OVERLAY */
        ) : archetype === "pdf-overlay" ? (
          <div className="flex flex-col sm:flex-row items-center gap-5 px-1">
            <div className="relative h-40 w-36 shrink-0 mx-auto">
              <div className="absolute inset-0 rounded-xl border-2 border-border bg-white dark:bg-[#141418] p-3 shadow-sm flex flex-col justify-between">
                <div className="space-y-1.5">
                  <span className="rounded bg-foreground text-background px-1.5 py-0.5 text-[8.5px] font-mono font-black">BASE PDF</span>
                  <div className="h-2 w-3/4 rounded bg-foreground/60" />
                  <div className="h-1.5 w-full rounded bg-foreground/20" />
                </div>
                <div className="h-1.5 w-2/3 rounded bg-foreground/15" />
              </div>
              <div className="absolute inset-0 rounded-xl border-2 border-dashed border-[#ff5500] bg-[#ff5500]/12 p-3 flex flex-col justify-between tvs-overlay-drop">
                <div className="flex items-center justify-between">
                  <span className="rounded bg-[#ff5500] text-white px-1.5 py-0.5 text-[8.5px] font-mono font-black">OVERLAY</span>
                  <Layers className="h-3.5 w-3.5 text-[#ff5500]" />
                </div>
                <span className="self-end rounded bg-white dark:bg-black border border-[#ff5500] px-1.5 py-0.5 font-mono text-[8.5px] font-black text-[#ff5500]">
                  X:42 Y:18 pt
                </span>
              </div>
            </div>
            <div className="flex-1 space-y-2 text-left">
              <div className="text-xs font-black text-foreground">Multi-Layer PDF &amp; Image Stacking</div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Position letterheads, logos, and watermarks with exact X/Y coordinates, custom page ranges, and unequal page mapping.
              </p>
            </div>
          </div>

        /* 6. PAGES PER SHEET */
        ) : archetype === "pages-per-sheet" ? (
          <div className="flex flex-col sm:flex-row items-center gap-5 px-1">
            <div className="w-40 rounded-xl border-2 border-[#ff5500]/65 bg-white dark:bg-[#141418] p-2.5 shadow-md shrink-0 tvs-float">
              <div className="grid grid-cols-2 gap-1.5">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="aspect-[3/4] rounded-md border border-dashed border-border bg-secondary/40 p-1.5 flex flex-col justify-between"
                  >
                    <span className="font-mono text-[8.5px] font-black text-[#ff5500]">P.{n}</span>
                    <div className="space-y-1">
                      <div className="h-1 w-full rounded bg-foreground/30" />
                      <div className="h-1 w-3/4 rounded bg-foreground/20" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex-1 space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-black text-[#ff5500]">
                <Grid2x2 className="h-4 w-4" />
                <span>2, 4, 6, 8, 9 &amp; 16 Pages / Sheet</span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Vector N-up sheet imposition with A4/Letter/A3 presets, margins, gutters, page borders, and dashed cut guides.
              </p>
            </div>
          </div>

        /* 7. HALVE PDF PAGES */
        ) : archetype === "halve-pdf" ? (
          <div className="flex items-center justify-center gap-1.5 py-2">
            <div className="w-28 h-36 rounded-l-xl border-2 border-border bg-white dark:bg-[#141418] p-3 flex flex-col justify-between shadow-sm tvs-split-l">
              <span className="rounded bg-foreground text-background px-1.5 py-0.5 text-[9px] font-mono font-black self-start">LEFT P.1</span>
              <div className="space-y-1.5">
                <div className="h-1.5 w-full rounded bg-foreground/25" />
                <div className="h-1.5 w-4/5 rounded bg-foreground/20" />
              </div>
            </div>
            <div className="relative h-40 w-[2px] bg-[#ff5500] shadow-[0_0_12px_#ff5500] flex items-center justify-center">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ff5500] text-white shadow-md">
                <Scissors className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="w-28 h-36 rounded-r-xl border-2 border-[#ff5500]/65 bg-white dark:bg-[#141418] p-3 flex flex-col justify-between shadow-sm tvs-split-r">
              <span className="rounded bg-[#ff5500] text-white px-1.5 py-0.5 text-[9px] font-mono font-black self-start">RIGHT P.2</span>
              <div className="space-y-1.5">
                <div className="h-1.5 w-full rounded bg-foreground/25" />
                <div className="h-1.5 w-4/5 rounded bg-foreground/20" />
              </div>
            </div>
          </div>

        /* 8. COMPARE PDFs */
        ) : archetype === "pdf-compare" ? (
          <div className="relative h-44 rounded-2xl border border-border bg-white dark:bg-[#141418] overflow-hidden shadow-sm">
            <div className="absolute inset-0 p-4 space-y-2.5">
              <div className="flex justify-between text-[10px] font-mono font-bold">
                <span>Contract_v2.pdf</span>
                <span className="text-emerald-600 dark:text-emerald-400">+1 Added</span>
              </div>
              <div className="h-2 w-3/4 rounded bg-foreground/20" />
              <div className="rounded-lg bg-emerald-500/15 border border-emerald-500/40 px-2.5 py-1.5 text-[10.5px] font-mono font-bold text-emerald-700 dark:text-emerald-300">
                + Net 15 Days · $12,500.00
              </div>
              <div className="h-2 w-5/6 rounded bg-foreground/15" />
            </div>
            <div className="absolute inset-0 p-4 space-y-2.5 bg-secondary dark:bg-zinc-900 tvs-swipe-clip">
              <div className="flex justify-between text-[10px] font-mono font-bold">
                <span>Contract_v1.pdf</span>
                <span className="text-rose-500">-1 Removed</span>
              </div>
              <div className="h-2 w-3/4 rounded bg-foreground/20" />
              <div className="rounded-lg bg-rose-500/15 border border-rose-500/40 px-2.5 py-1.5 text-[10.5px] font-mono font-bold text-rose-700 dark:text-rose-300 line-through">
                - Net 30 Days · $10,000.00
              </div>
              <div className="h-2 w-5/6 rounded bg-foreground/15" />
            </div>
            <div className="absolute top-0 bottom-0 w-[2px] bg-[#ff5500] shadow-[0_0_10px_#ff5500] tvs-swipe-line">
              <span className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full bg-[#ff5500] text-white px-2.5 py-0.5 text-[9.5px] font-mono font-black shadow whitespace-nowrap">
                A | B
              </span>
            </div>
          </div>

        /* 9. REDACT / METADATA */
        ) : archetype === "pdf-redact-meta" ? (
          <div className="relative rounded-2xl border border-border bg-white dark:bg-[#141418] p-4 space-y-2.5 overflow-hidden shadow-sm">
            <div className="flex items-center justify-between text-[10px] font-mono font-bold">
              <span className="inline-flex items-center gap-1.5 text-[#ff5500]">
                <EyeOff className="h-3.5 w-3.5" />
                <span>{tool.slug === "redact-pdf" ? "Permanent PII Redaction" : "Deep XMP & Info Scrub"}</span>
              </span>
              <span className="text-emerald-600 dark:text-emerald-400">Unrecoverable</span>
            </div>
            <div className="space-y-2 font-mono text-[11px]">
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground w-14 shrink-0">Email:</span>
                <span className="flex-1 rounded bg-foreground text-background px-2.5 py-1 text-[10px] font-black tracking-widest">
                  ████ REDACTED ████
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground w-14 shrink-0">Phone:</span>
                <span className="flex-1 rounded bg-foreground text-background px-2.5 py-1 text-[10px] font-black tracking-widest">
                  ████ REDACTED ████
                </span>
              </div>
            </div>
            <div className="pointer-events-none absolute inset-x-2 h-[2px] bg-[#ff5500] shadow-[0_0_10px_#ff5500] tvs-scan-laser" />
          </div>

        /* 10. FLATTEN / RASTERIZE */
        ) : archetype === "flatten-rasterize" ? (
          <div className="relative rounded-2xl border border-border bg-white dark:bg-[#141418] p-4 space-y-3 overflow-hidden shadow-sm">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-black text-foreground">
                <Lock className="h-4 w-4 text-[#ff5500]" />
                <span>{tool.slug === "rasterize-pdf" ? "High-DPI Image Burn-In" : "Forms & Annotations Locked"}</span>
              </span>
              <span className="rounded-full bg-[#ff5500] text-white px-2.5 py-0.5 text-[10px] font-mono font-black">
                {dstBadge}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-[10px] font-bold">
              <div className="rounded-xl border border-[#ff5500]/40 bg-[#ff5500]/10 p-2.5 text-center">
                <div className="text-[#ff5500] font-mono font-black">Forms</div>
                <div className="text-muted-foreground mt-0.5">Locked</div>
              </div>
              <div className="rounded-xl border border-border bg-secondary/40 p-2.5 text-center">
                <div className="text-foreground font-mono font-black">Stamps</div>
                <div className="text-muted-foreground mt-0.5">Baked</div>
              </div>
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-2.5 text-center">
                <div className="text-emerald-600 dark:text-emerald-400 font-mono font-black">Links</div>
                <div className="text-muted-foreground mt-0.5">Kept</div>
              </div>
            </div>
            <div className="pointer-events-none absolute inset-x-2 h-[2px] bg-[#ff5500] shadow-[0_0_10px_#ff5500] tvs-scan-laser" />
          </div>

        /* 11. SECURITY */
        ) : archetype === "pdf-security" ? (
          <div className="flex items-center gap-4 rounded-2xl border border-border bg-white dark:bg-[#141418] p-5 shadow-sm">
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
              <span className="absolute inset-0 rounded-full border-2 border-[#ff5500]/50 tvs-pulse-ring" />
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ff5500] text-white shadow-lg shadow-[#ff5500]/30">
                {tool.slug.includes("unlock") ? <Unlock className="h-7 w-7" /> : <Lock className="h-7 w-7" />}
              </span>
            </div>
            <div className="space-y-1.5 min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-black text-foreground">{tool.name}</span>
                <span className="rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-2.5 py-0.5 font-mono text-[10px] font-bold">
                  {tool.slug.includes("unlock") ? "UNLOCKED" : "RC4-128"}
                </span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Password protection, printing permissions, and copy restrictions executed locally in-browser.
              </p>
            </div>
          </div>

        /* 12. REPAIR PDF */
        ) : archetype === "pdf-repair" ? (
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-center space-y-1">
              <Wrench className="h-6 w-6 text-rose-500 mx-auto" />
              <div className="text-xs font-black text-rose-600 dark:text-rose-400">Damaged XRef</div>
              <div className="text-[10px] text-muted-foreground">Broken EOF / Streams</div>
            </div>
            <AnimatedFlowBridge />
            <div className="rounded-2xl border-2 border-emerald-500/50 bg-emerald-500/10 p-4 text-center space-y-1 tvs-float">
              <FileCheck2 className="h-6 w-6 text-emerald-500 mx-auto" />
              <div className="text-xs font-black text-emerald-600 dark:text-emerald-400">Rebuilt PDF</div>
              <div className="text-[10px] text-muted-foreground">Clean Spec Output</div>
            </div>
          </div>

        /* 13. VIEWER / PREFS */
        ) : archetype === "pdf-viewer" ? (
          <div className="rounded-2xl border border-border bg-white dark:bg-[#141418] overflow-hidden shadow-sm">
            <div className="flex items-center justify-between px-3.5 py-2 bg-secondary/70 border-b border-border text-[10px] font-mono">
              <span className="font-bold text-foreground inline-flex items-center gap-1.5">
                {tool.slug === "view-as-pdf" ? <Eye className="h-3.5 w-3.5 text-[#ff5500]" /> : <Settings2 className="h-3.5 w-3.5 text-[#ff5500]" />}
                <span>{tool.slug === "view-as-pdf" ? "All-Format In-Browser Reader" : "Initial View · Book Spread"}</span>
              </span>
              <span className="text-[#ff5500] font-black">Fit Width</span>
            </div>
            <div className="p-4 grid grid-cols-2 gap-3 bg-secondary/20">
              <div className="h-28 rounded-xl bg-white dark:bg-zinc-900 border border-border p-3 space-y-2 tvs-float">
                <div className="h-2 w-2/3 rounded bg-[#ff5500]/80" />
                <div className="h-1.5 w-full rounded bg-foreground/20" />
                <div className="h-1.5 w-5/6 rounded bg-foreground/20" />
              </div>
              <div className="h-28 rounded-xl bg-white dark:bg-zinc-900 border-2 border-[#ff5500]/55 p-3 space-y-2 tvs-float">
                <div className="h-2 w-1/2 rounded bg-foreground/65" />
                <div className="h-1.5 w-full rounded bg-foreground/20" />
                <div className="h-1.5 w-4/5 rounded bg-foreground/20" />
              </div>
            </div>
          </div>

        /* 14. INVOICE / E-INVOICE */
        ) : archetype === "pdf-invoice" ? (
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <MiniFormatCard kind="pdf" badge="INVOICE PDF" />
            <AnimatedFlowBridge />
            <MiniFormatCard kind="code" badge="EN 16931 XML" highlight animated />
          </div>

        /* 15. ALL CONVERTERS & EDITORS — ALIGNED 3-COLUMN ANIMATED PIPELINE */
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-3">
            <MiniFormatCard kind={srcKind} badge={srcBadge} />
            <AnimatedFlowBridge />
            <MiniFormatCard kind={dstKind} badge={dstBadge} highlight animated />
          </div>
        )}
      </div>

      {/* BOTTOM PRODUCTION KPI STRIP */}
      <div className="relative z-10 grid grid-cols-3 gap-2 pt-2.5 border-t border-border/70">
        <div className="rounded-xl bg-card border border-border px-2.5 py-1.5 text-center">
          <div className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Output</div>
          <div className="font-mono text-[11px] font-black text-foreground truncate">{dstBadge}</div>
        </div>
        <div className="rounded-xl bg-card border border-border px-2.5 py-1.5 text-center">
          <div className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Speed</div>
          <div className="font-mono text-[11px] font-black text-[#ff5500]">&lt; 0.5 sec</div>
        </div>
        <div className="rounded-xl bg-card border border-border px-2.5 py-1.5 text-center">
          <div className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Privacy</div>
          <div className="font-mono text-[11px] font-black text-emerald-600 dark:text-emerald-400">100% Local</div>
        </div>
      </div>
    </figure>
  );
}

export interface RichUseCaseCard {
  badge: string;
  title: string;
  desc: string;
  metric: string;
  scene: "pipeline" | "inspector" | "devices" | "security";
}

export function getRichUseCasesForTool(tool: Tool): RichUseCaseCard[] {
  const profile = classifyToolVisual(tool);
  const { archetype, srcBadge, dstBadge } = profile;

  switch (archetype) {
    case "pdf-merge":
      return [
        {
          badge: "Unlimited PDFs · Drag & Drop",
          title: "Combine Contracts & Appendices",
          desc: "Unify signed agreements, financial statements, and supporting exhibits into one clean, submission-ready master PDF.",
          metric: "Custom Page Order",
          scene: "pipeline",
        },
        {
          badge: "Visual Page Reordering",
          title: "Inspect Every Page Before Merging",
          desc: "Preview every document thumbnail side by side, reorder files effortlessly, and verify page flow before exporting.",
          metric: "Live Thumbnails",
          scene: "inspector",
        },
        {
          badge: "Bookmarks & Vectors Preserved",
          title: "Print, Email & Portal Ready",
          desc: "Retains crisp vector typography, hyperlinks, and original page dimensions so your merged PDF opens cleanly everywhere.",
          metric: "Original Resolution",
          scene: "devices",
        },
        {
          badge: "Local Browser Processing",
          title: "Confidential Legal & HR Bundles",
          desc: "Sensitive merger packets, tax returns, and client dossiers stay private on your device with zero server retention.",
          metric: "Zero Cloud Upload",
          scene: "security",
        },
      ];

    case "ocr-text":
      return [
        {
          badge: `${srcBadge} → ${dstBadge} Neural OCR`,
          title: "Digitize Receipts, Forms & Scans",
          desc: "Extract clean, editable text from scanned invoices, notes, book pages, and screenshots with high recognition accuracy.",
          metric: "99.4% Accuracy",
          scene: "pipeline",
        },
        {
          badge: "Line & Paragraph Preservation",
          title: "Clean Reading-Order Extraction",
          desc: "Reconstructs natural paragraphs, headings, and tabular data so copied text pastes cleanly into Docs, Excel, or email.",
          metric: "Smart Layout",
          scene: "inspector",
        },
        {
          badge: "Desktop, Tablet & Mobile",
          title: "Copy, Search & Export Anywhere",
          desc: "Download as UTF-8 TXT or copy straight to clipboard on Windows, macOS, iOS, and Android without installing apps.",
          metric: "UTF-8 Standard",
          scene: "devices",
        },
        {
          badge: "Private In-Browser OCR",
          title: "Zero Cloud Upload for IDs & Bills",
          desc: "Process sensitive personal IDs, medical slips, and financial statements locally in memory with complete privacy.",
          metric: "100% Local",
          scene: "security",
        },
      ];

    case "pdf-convert-from":
      return [
        {
          badge: `${srcBadge} → ${dstBadge} Engine`,
          title: `Extract Editable ${dstBadge} Structure`,
          desc: `Accurately reconstructs tables, headings, paragraphs, and visual assets from PDF into clean ${tool.outputs} files.`,
          metric: `Spec-Valid ${dstBadge}`,
          scene: "pipeline",
        },
        {
          badge: "DPI, Layout & Page Ranges",
          title: "Fine-Tune Every Export Setting",
          desc: "Choose exact page ranges (e.g. 1–5), editable vs. exact-visual layout, or crisp 300 DPI rendering with live preview.",
          metric: "Pro Controls",
          scene: "inspector",
        },
        {
          badge: "Office, Web & Design Ready",
          title: `Open Seamlessly in Any ${dstBadge} App`,
          desc: "Exports open natively in Microsoft Office, Google Workspace, LibreOffice, Apple apps, and modern web browsers.",
          metric: "Cross-Platform",
          scene: "devices",
        },
        {
          badge: "Private In-Browser Engine",
          title: "Fast & Secure Document Conversion",
          desc: `Convert confidential reports, invoices, and multi-page statements into ${dstBadge} in seconds without uploading to third parties.`,
          metric: "Sub-Second Speed",
          scene: "security",
        },
      ];

    case "to-pdf-convert":
      return [
        {
          badge: `${srcBadge} → PDF Pipeline`,
          title: `Turn ${srcBadge} Files into Universal PDF`,
          desc: `Convert ${tool.accepts} into clean, print-ready PDF documents that look identical on every screen and operating system.`,
          metric: "Exact Page Fit",
          scene: "pipeline",
        },
        {
          badge: "A4, Letter & Orientation",
          title: "Custom Page Size & Margins",
          desc: "Select A4, US Letter, or Fit-to-Content sizing with portrait or landscape layout before downloading your PDF.",
          metric: "Layout Presets",
          scene: "inspector",
        },
        {
          badge: "Fixed Fonts & Print Layout",
          title: "Share Without Broken Formatting",
          desc: "Eliminate shifted columns, missing fonts, and broken tables when sending documents to clients, recruiters, or print shops.",
          metric: "Universal PDF",
          scene: "devices",
        },
        {
          badge: "100% Client-Side Privacy",
          title: "Safe for Financial & Personal Files",
          desc: "All conversion runs locally inside your browser tab—ideal for resumes, spreadsheets, scans, and confidential drafts.",
          metric: "Private & Instant",
          scene: "security",
        },
      ];

    default:
      return [
        {
          badge: `${srcBadge} → ${dstBadge}`,
          title: `${tool.name} Workflow`,
          desc: `Transform ${tool.accepts} into clean ${tool.outputs} with calibrated accuracy and zero unwanted quality loss.`,
          metric: "High-Fidelity",
          scene: "pipeline",
        },
        {
          badge: "Real-Time Visual Controls",
          title: "Preview & Fine-Tune Every Detail",
          desc: `Adjust format parameters and inspect your ${tool.outputs} result live before saving to your device.`,
          metric: "Live Preview",
          scene: "inspector",
        },
        {
          badge: "Desktop, Tablet & Mobile",
          title: "Universal Format Compatibility",
          desc: `Every ${tool.outputs} file exported by ${tool.name} follows strict industry standards for seamless cross-platform use.`,
          metric: "100% Compliant",
          scene: "devices",
        },
        {
          badge: "Instant Local Processing",
          title: "Fast, Private & Watermark-Free",
          desc: "Enjoy sub-second browser execution with zero forced watermarks, zero sign-up friction, and complete file privacy.",
          metric: "Private & Fast",
          scene: "security",
        },
      ];
  }
}

/**
 * 4 PIXEL-ALIGNED, ZERO-OVERLAP ANIMATED WORKFLOW CARD ILLUSTRATIONS (Section 2 Cards)
 * Built with strict flexbox alignment, bounded motion, and clean BG.tools branding.
 */
export function AnimatedWorkflowCardVisual({
  tool,
  scene,
  cardTitle,
}: {
  tool: Tool;
  scene: RichUseCaseCard["scene"];
  cardTitle: string;
}) {
  const profile = classifyToolVisual(tool);
  const { srcBadge, dstBadge, dstKind } = profile;

  return (
    <figure
      role="img"
      aria-label={`${cardTitle} — visual workflow for ${tool.name}`}
      className="w-full h-full flex items-center justify-center relative"
    >
      <figcaption className="sr-only">
        {cardTitle} illustration for {tool.name} ({tool.accepts} to {tool.outputs})
      </figcaption>

      {/* SCENE 1: ALIGNED CONVERSION PIPELINE (ZERO COLLISION) */}
      {scene === "pipeline" && (
        <div className="flex items-center justify-center gap-3 w-full max-w-[248px]">
          <div className="w-[78px] shrink-0 rounded-xl border border-border bg-card p-2.5 shadow-xs flex flex-col items-center gap-1.5">
            <span className="rounded bg-foreground text-background px-1.5 py-0.5 font-mono text-[8.5px] font-black leading-none">
              {srcBadge}
            </span>
            <div className="w-full space-y-1 pt-0.5">
              <div className="h-1.5 w-full rounded bg-foreground/25" />
              <div className="h-1.5 w-3/4 mx-auto rounded bg-foreground/15" />
            </div>
          </div>

          <div className="flex flex-col items-center justify-center gap-1 shrink-0">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ff5500] text-white shadow-md shadow-[#ff5500]/30">
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
            <svg width="28" height="6" viewBox="0 0 28 6" fill="none" aria-hidden="true">
              <line x1="1" y1="3" x2="27" y2="3" stroke="#ff5500" strokeWidth="2" strokeDasharray="4 4" className="tvs-dash-flow" />
            </svg>
          </div>

          <div className="w-[78px] shrink-0 rounded-xl border-2 border-[#ff5500] bg-white dark:bg-[#141418] p-2.5 shadow-md flex flex-col items-center gap-1.5 tvs-float">
            <span className="rounded bg-[#ff5500] text-white px-1.5 py-0.5 font-mono text-[8.5px] font-black leading-none">
              {dstBadge}
            </span>
            {dstKind === "excel" ? (
              <div className="w-full grid grid-cols-2 gap-0.5 pt-0.5">
                <span className="h-2 rounded-xs bg-emerald-500/45" />
                <span className="h-2 rounded-xs bg-emerald-500/20" />
                <span className="h-2 rounded-xs bg-foreground/15" />
                <span className="h-2 rounded-xs bg-foreground/15" />
              </div>
            ) : dstKind === "code" ? (
              <div className="font-mono text-[8px] font-extrabold text-emerald-600 dark:text-emerald-400 pt-0.5">
                &lt;/&gt; OK
              </div>
            ) : (
              <div className="w-full space-y-1 pt-0.5">
                <div className="h-1.5 w-full rounded bg-[#ff5500]/55" />
                <div className="h-1.5 w-4/5 mx-auto rounded bg-emerald-500/55" />
              </div>
            )}
          </div>
        </div>
      )}

      {/* SCENE 2: ALIGNED BOUNDED INSPECTOR WINDOW */}
      {scene === "inspector" && (
        <div className="w-[216px] rounded-xl border border-border bg-card shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-2.5 py-1.5 bg-secondary/60 border-b border-border/70">
            <span className="inline-flex items-center gap-1 font-mono text-[8.5px] font-black text-[#ff5500]">
              <Sparkles className="h-2.5 w-2.5 shrink-0" />
              <span>INSPECTOR</span>
            </span>
            <span className="rounded bg-background border border-border px-1.5 py-0.2 font-mono text-[8px] font-bold text-foreground">
              100%
            </span>
          </div>
          <div className="relative p-2.5 overflow-hidden">
            <div className="grid grid-cols-3 gap-1.5">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className={`h-11 rounded-lg border p-1.5 flex flex-col justify-between ${
                    n === 2
                      ? "border-[#ff5500] bg-[#ff5500]/10"
                      : "border-border bg-secondary/40"
                  }`}
                >
                  <span className="font-mono text-[7.5px] font-black text-muted-foreground">0{n}</span>
                  <div className="h-1 w-full rounded bg-foreground/25" />
                </div>
              ))}
            </div>
            <div className="pointer-events-none absolute inset-x-2 h-[2px] rounded-full bg-[#ff5500] shadow-[0_0_8px_#ff5500] tvs-scan-laser" />
          </div>
        </div>
      )}

      {/* SCENE 3: ALIGNED CROSS-PLATFORM DEVICE TRIO */}
      {scene === "devices" && (
        <div className="flex items-center justify-center gap-3">
          <div className="w-[62px] rounded-xl border border-border bg-card py-2.5 px-2 shadow-xs flex flex-col items-center justify-center gap-1.5">
            <Monitor className="h-5 w-5 text-foreground" strokeWidth={1.8} />
            <span className="font-mono text-[8.5px] font-bold text-muted-foreground leading-none">Desktop</span>
          </div>
          <div className="w-[68px] rounded-xl border-2 border-[#ff5500] bg-[#ff5500]/10 py-3 px-2 shadow-md flex flex-col items-center justify-center gap-1.5 tvs-float">
            <Tablet className="h-5 w-5 text-[#ff5500]" strokeWidth={2} />
            <span className="font-mono text-[8.5px] font-black text-[#ff5500] leading-none truncate max-w-full">
              {dstBadge}
            </span>
          </div>
          <div className="w-[62px] rounded-xl border border-border bg-card py-2.5 px-2 shadow-xs flex flex-col items-center justify-center gap-1.5">
            <Smartphone className="h-5 w-5 text-emerald-500" strokeWidth={1.8} />
            <span className="font-mono text-[8.5px] font-bold text-muted-foreground leading-none">Mobile</span>
          </div>
        </div>
      )}

      {/* SCENE 4: ALIGNED PRIVACY SHIELD & LOCAL ENGINE (ZERO OVERLAP!) */}
      {scene === "security" && (
        <div className="flex items-center justify-center gap-3 w-full max-w-[238px]">
          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
            <span className="absolute inset-0 rounded-full border-2 border-emerald-500/45 tvs-pulse-ring" />
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
            </span>
          </div>
          <div className="rounded-xl border border-border bg-card px-3 py-2 shadow-xs flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-1.5 font-mono text-[9px] font-black text-[#ff5500] leading-none">
              <Zap className="h-3 w-3 shrink-0" />
              <span className="truncate">EPHEMERAL RAM</span>
            </div>
            <div className="flex items-center gap-1.5 text-[9.5px] font-bold text-foreground leading-none">
              <Cpu className="h-3 w-3 shrink-0 text-muted-foreground" />
              <span className="truncate">No Image Archiving</span>
            </div>
            <div className="flex items-center gap-1 text-[9px] font-mono font-extrabold text-emerald-600 dark:text-emerald-400 leading-none">
              <CheckCircle2 className="h-3 w-3 shrink-0" />
              <span className="truncate">No AI Training</span>
            </div>
          </div>
        </div>
      )}
    </figure>
  );
}
