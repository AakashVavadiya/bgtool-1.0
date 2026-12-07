// Forensic Repair PDF Studio: Live pre-repair diagnostics, structural health checklist,
// repair strategy controls (Auto Smart / Deep Visual / Structural Only), and bulk multi-PDF queue.
import React, { useEffect, useState } from "react";
import {
  Wrench,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Loader2,
  FilePlus,
  FileText,
  X,
  Plus,
  Check,
  Cpu,
  Layers,
  HardDrive,
  Image as ImageIcon,
} from "lucide-react";
import {
  diagnosePdfBuffer,
  type PdfDiagnosticReport,
  type PdfRepairMode,
  type PdfRepairOptions,
} from "@/lib/pdf-repair";

export interface RepairPdfWorkspaceProps {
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
    size?: number | undefined;
    buffer?: ArrayBuffer | undefined;
    pageCount?: number | undefined;
    thumbnailUrl?: string | undefined;
  } | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  repairOptions: PdfRepairOptions;
  setRepairOptions: React.Dispatch<React.SetStateAction<PdfRepairOptions>>;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}

export function RepairPdfDiagnosticPanel({
  files = [],
  activeFileIndex = 0,
  setActiveFileIndex,
  removeFile,
  activeFile,
  fileInputRef,
}: RepairPdfWorkspaceProps) {
  const [report, setReport] = useState<PdfDiagnosticReport | null>(null);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    if (!activeFile?.buffer) {
      setReport(null);
      return;
    }
    let cancelled = false;
    setScanning(true);
    diagnosePdfBuffer(activeFile.buffer)
      .then((res) => {
        if (!cancelled) setReport(res);
      })
      .catch((err) => {
        console.warn("PDF diagnostic scan warning:", err);
      })
      .finally(() => {
        if (!cancelled) setScanning(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeFile?.id, activeFile?.buffer]);

  const statusMeta =
    report?.healthStatus === "severely-damaged"
      ? {
          title: "Severe Binary Damage — Forensic Salvage Mode Ready",
          sub: "Core PDF syntax is broken. Our multi-stage engine will attempt XRef reconstruction, pdf.js recovery, and raw asset salvage.",
          badge: "Severely Damaged",
          bg: "border-red-500/40 bg-red-500/8",
          iconColor: "text-red-500",
          Icon: ShieldAlert,
        }
      : report?.healthStatus === "damaged"
        ? {
            title: "PDF Structural Corruption Detected — Ready to Repair",
            sub: "Broken headers, XRef tables, or truncated trailers were detected and can be reconstructed cleanly.",
            badge: "Damaged — Fixable",
            bg: "border-[#ff5500]/40 bg-[#ff5500]/8",
            iconColor: "text-[#ff5500]",
            Icon: AlertTriangle,
          }
        : report?.healthStatus === "warnings"
          ? {
              title: "Minor Structural Warnings Found",
              sub: "Rebuilding will strip trailing junk, normalize page trees, and generate a spotless ISO-compliant PDF.",
              badge: "Warnings Found",
              bg: "border-amber-500/40 bg-amber-500/8",
              iconColor: "text-amber-500",
              Icon: AlertTriangle,
            }
          : {
              title: "Structure Looks Healthy — Clean Rebuild Available",
              sub: "No fatal XRef errors detected. Running Repair will still rebuild a fresh, clean, optimized PDF structure.",
              badge: "Structurally Healthy",
              bg: "border-emerald-500/35 bg-emerald-500/8",
              iconColor: "text-emerald-500",
              Icon: ShieldCheck,
            };

  const StatusIcon = statusMeta.Icon;

  return (
    <div className="rounded-3xl border border-border/80 bg-card shadow-xl overflow-hidden flex flex-col">
      {/* Top Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-border/80 bg-secondary/35 px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Wrench className="h-3.5 w-3.5 text-[#ff5500]" />
            <span className="text-[11px] font-black uppercase tracking-wider text-foreground">
              Forensic PDF Diagnostics
            </span>
            <span className="rounded-full bg-[#ff5500]/12 border border-[#ff5500]/30 px-2 py-0.5 text-[10px] font-black text-[#ff5500]">
              {files.length} {files.length === 1 ? "PDF" : "PDFs"} QUEUED
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground truncate mt-0.5">
            {activeFile?.name} • {formatBytes(activeFile?.size || report?.fileSize || 0)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#ff5500] hover:bg-[#e04b00] px-3 py-1.5 text-[11px] font-extrabold text-white shadow-sm transition-colors cursor-pointer"
        >
          <FilePlus className="h-3.5 w-3.5" />
          <span>Add PDFs</span>
        </button>
      </div>

      {/* Main Content + Right PDFs Rail */}
      <div className="flex flex-col sm:flex-row min-h-[460px]">
        {/* Left/Center Diagnostic Report Body */}
        <div className="flex-1 p-5 space-y-4 overflow-y-auto custom-scrollbar">
          {scanning || !report ? (
            <div className="flex flex-col items-center justify-center py-24 gap-3 text-muted-foreground">
              <Loader2 className="h-7 w-7 animate-spin text-[#ff5500]" />
              <span className="text-xs font-bold">Scanning PDF binary structure, XRef table &amp; objects...</span>
            </div>
          ) : (
            <>
              {/* Health Status Banner */}
              <div className={`rounded-[14px] border p-4 flex items-start gap-3.5 ${statusMeta.bg}`}>
                <div className={`mt-0.5 shrink-0 ${statusMeta.iconColor}`}>
                  <StatusIcon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-extrabold text-foreground">{statusMeta.title}</h4>
                    <span className="rounded-[6px] bg-card border border-border px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-foreground">
                      {statusMeta.badge}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{statusMeta.sub}</p>
                </div>
              </div>

              {/* 4 Forensic Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-[12px] border border-border bg-secondary/25 p-3">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    <HardDrive className="h-3 w-3 text-[#ff5500]" />
                    <span>PDF Version</span>
                  </div>
                  <div className="mt-1 font-mono text-base font-black text-foreground">
                    {report.pdfVersion === "Unknown" ? "Missing" : `v${report.pdfVersion}`}
                  </div>
                </div>
                <div className="rounded-[12px] border border-border bg-secondary/25 p-3">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    <Layers className="h-3 w-3 text-[#ff5500]" />
                    <span>Pages Found</span>
                  </div>
                  <div className="mt-1 font-mono text-base font-black text-foreground">
                    {report.detectedPages}
                  </div>
                </div>
                <div className="rounded-[12px] border border-border bg-secondary/25 p-3">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    <Cpu className="h-3 w-3 text-[#ff5500]" />
                    <span>PDF Objects</span>
                  </div>
                  <div className="mt-1 font-mono text-base font-black text-foreground">
                    {report.objectCount}
                  </div>
                </div>
                <div className="rounded-[12px] border border-border bg-secondary/25 p-3">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    <ImageIcon className="h-3 w-3 text-[#ff5500]" />
                    <span>Raw Images</span>
                  </div>
                  <div className="mt-1 font-mono text-base font-black text-foreground">
                    {report.embeddedImageCount}
                  </div>
                </div>
              </div>

              {/* Structural Integrity Checklist */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                    Structural Inspection Checks ({report.issues.length})
                  </span>
                  <span className="text-[10px] font-mono text-muted-foreground">
                    {report.issues.filter((i) => i.severity === "error").length} errors •{" "}
                    {report.issues.filter((i) => i.severity === "warning").length} warnings
                  </span>
                </div>

                <div className="space-y-1.5">
                  {report.issues.map((issue, idx) => (
                    <div
                      key={`${issue.code}-${idx}`}
                      className="rounded-[10px] border border-border/80 bg-background/70 px-3 py-2.5 flex items-start gap-2.5"
                    >
                      {issue.severity === "error" ? (
                        <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                      ) : issue.severity === "warning" ? (
                        <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-extrabold text-foreground">{issue.title}</div>
                        <div className="text-[11px] text-muted-foreground leading-snug mt-0.5">
                          {issue.detail}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Right Vertical Selected PDFs Rail */}
        {files.length > 0 && (
          <div className="sm:w-[136px] shrink-0 border-t sm:border-t-0 sm:border-l border-border/70 bg-secondary/20 flex flex-col">
            <div className="px-2.5 py-2 border-b border-border/60 flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Files
              </span>
              <span className="text-[10px] font-mono font-bold text-[#ff5500]">{files.length}</span>
            </div>
            <div className="flex sm:flex-col gap-2 p-2 overflow-x-auto sm:overflow-y-auto custom-scrollbar flex-1">
              {files.map((item, idx) => {
                const isSel = idx === activeFileIndex;
                return (
                  <div
                    key={item.id}
                    onClick={() => setActiveFileIndex?.(idx)}
                    className={`relative group shrink-0 w-[96px] sm:w-full rounded-[10px] border-2 p-1.5 cursor-pointer transition-all ${
                      isSel
                        ? "border-[#ff5500] bg-[#ff5500]/5 shadow-sm"
                        : "border-border/70 bg-card hover:border-foreground/30"
                    }`}
                  >
                    {removeFile && files.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeFile(idx);
                        }}
                        className="absolute -top-1.5 -right-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-foreground text-background hover:bg-red-500 hover:text-white opacity-0 group-hover:opacity-100 transition-all cursor-pointer shadow-sm"
                        title="Remove file"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                    <div className="aspect-[3/4] w-full rounded-[7px] bg-white overflow-hidden border border-border/50 flex items-center justify-center relative">
                      {item.thumbnailUrl ? (
                        <img src={item.thumbnailUrl} alt={item.name} className="w-full h-full object-contain" />
                      ) : (
                        <div className="flex flex-col items-center gap-1 text-muted-foreground/60">
                          <FileText className="h-5 w-5 text-[#ff5500]/70" />
                          <span className="text-[8.5px] font-mono font-bold uppercase">PDF</span>
                        </div>
                      )}
                      {isSel && (
                        <span className="absolute bottom-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#ff5500] text-white shadow-xs">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[10px] font-bold text-foreground truncate" title={item.name}>
                      {item.name}
                    </p>
                    <p className="text-[9px] font-mono text-muted-foreground">{formatBytes(item.size)}</p>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="shrink-0 w-[96px] sm:w-full min-h-[84px] rounded-[10px] border-2 border-dashed border-border hover:border-[#ff5500] hover:bg-[#ff5500]/5 flex flex-col items-center justify-center gap-1 p-2 text-muted-foreground hover:text-[#ff5500] transition-all cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span className="text-[10px] font-extrabold">Add PDF</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function RepairPdfSettingsPanel({
  files = [],
  repairOptions,
  setRepairOptions,
}: RepairPdfWorkspaceProps) {
  const mode: PdfRepairMode = repairOptions.mode || "auto";
  const update = (patch: Partial<PdfRepairOptions>) =>
    setRepairOptions((prev) => ({ ...prev, ...patch }));

  return (
    <div className="space-y-3.5">
      {/* Repair Strategy Selector */}
      <div className="space-y-1.5">
        <label className="text-[11px] font-black uppercase tracking-wider text-muted-foreground block">
          Repair Engine Strategy
        </label>
        <div className="space-y-1.5">
          {(
            [
              {
                id: "auto" as const,
                title: "Auto Smart Repair (Recommended)",
                sub: "Reconstructs headers & XRef table, rebuilds lossless vectors, and auto-escalates to Deep Visual or Forensic Salvage if needed.",
              },
              {
                id: "deep-visual" as const,
                title: "Deep Visual Recovery",
                sub: "Uses forgiving pdf.js rendering to rebuild clean pages — best for corrupt fonts, blank pages, or viewer crashes.",
              },
              {
                id: "structural-only" as const,
                title: "Lossless Structural Only",
                sub: "Strictly rebuilds XRef, trailer & vector page tree with zero rasterization.",
              },
            ]
          ).map((opt) => {
            const active = mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => update({ mode: opt.id })}
                className={`w-full rounded-[12px] border p-2.5 text-left transition-all cursor-pointer ${
                  active
                    ? "border-[#ff5500] bg-[#ff5500]/8 ring-1 ring-[#ff5500]/25"
                    : "border-border bg-card hover:border-foreground/30"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-extrabold ${active ? "text-[#ff5500]" : "text-foreground"}`}>
                    {opt.title}
                  </span>
                  {active && (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#ff5500] text-white">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                  )}
                </div>
                <p className="text-[10.5px] text-muted-foreground leading-snug mt-0.5">{opt.sub}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Deep Visual Recovery DPI */}
      {mode === "deep-visual" && (
        <div className="rounded-[12px] border border-border bg-secondary/25 p-3 space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-bold text-foreground">Recovery Resolution</label>
            <span className="font-mono text-[11px] font-bold text-[#ff5500]">
              {repairOptions.deepRecoveryDpi || 200} DPI
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {([150, 200, 300] as const).map((dpiVal) => (
              <button
                key={dpiVal}
                type="button"
                onClick={() => update({ deepRecoveryDpi: dpiVal })}
                className={`rounded-[8px] border py-1.5 text-xs font-extrabold cursor-pointer transition-all ${
                  (repairOptions.deepRecoveryDpi || 200) === dpiVal
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-card text-foreground hover:border-foreground/30"
                }`}
              >
                {dpiVal} DPI
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Repair Checkboxes */}
      <div className="rounded-[14px] border border-border/80 bg-secondary/25 p-3 space-y-2">
        <span className="text-[10.5px] font-black uppercase tracking-wider text-muted-foreground block">
          Recovery Options
        </span>

        {(
          [
            {
              key: "rebuildXref" as const,
              title: "Rebuild XRef Table & Trailer",
              sub: "Fixes shifted byte offsets, missing %%EOF & corrupt pointers",
            },
            {
              key: "flattenBrokenForms" as const,
              title: "Flatten Corrupt Form Fields",
              sub: "Prevents broken AcroForm annotations from crashing readers",
            },
            {
              key: "skipCorruptPages" as const,
              title: "Salvage Intact Pages on Partial Damage",
              sub: "Skips fatally unreadable pages instead of aborting repair",
            },
            {
              key: "preserveMetadata" as const,
              title: "Preserve Document Title & Author",
              sub: "Retains valid PDF metadata while stripping damaged keys",
            },
          ]
        ).map((item) => {
          const checked = repairOptions[item.key] ?? true;
          return (
            <label
              key={item.key}
              className="flex items-start justify-between gap-3 rounded-[9px] border border-border/60 bg-card px-2.5 py-2 cursor-pointer hover:border-foreground/25 transition-colors"
            >
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-foreground block leading-tight">{item.title}</span>
                <span className="text-[9.5px] text-muted-foreground block mt-0.5 leading-snug">{item.sub}</span>
              </div>
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => update({ [item.key]: e.target.checked })}
                className="mt-0.5 h-4 w-4 accent-[#ff5500] shrink-0 cursor-pointer"
              />
            </label>
          );
        })}
      </div>

      {files.length > 1 && (
        <div className="rounded-[12px] border border-[#ff5500]/25 bg-[#ff5500]/5 px-3 py-2 text-[11px] font-semibold text-foreground">
          Batch repair ready: all <span className="font-black text-[#ff5500]">{files.length} PDFs</span> will be repaired and packaged into a ZIP (plus individual downloads).
        </div>
      )}
    </div>
  );
}
