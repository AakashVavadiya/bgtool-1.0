// Interactive PDF Metadata & Document Information Studio powering:
// 1) Remove PDF Metadata (Forensic Privacy Audit Inspector, collapsible raw XMP viewer, 8 granular scrub switches, batch multi-PDF)
// 2) Change PDF Document Information (Auto-populated properties editor, custom key-value pairs, date pickers, XMP XML sync, live diff preview)
import React, { useState } from "react";
import {
  Check,
  Code2,
  Eye,
  FileText,
  Loader2,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  DEFAULT_REMOVE_METADATA_OPTIONS,
  type EditDocumentInfoPayload,
  type InspectedPdfMetadata,
  type RemoveMetadataOptions,
} from "@/lib/pdf-metadata";
import { ThemedDatePicker } from "@/components/ui/ThemedDatePicker";

export type MetadataStudioMode = "remove" | "edit";

export interface MetadataPdfWorkspaceProps {
  mode: MetadataStudioMode;
  files?: Array<{
    id: string;
    name: string;
    size: number;
    buffer: ArrayBuffer;
    pageCount?: number | undefined;
    thumbnailUrl?: string | undefined;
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
    thumbnailUrl?: string | undefined;
  } | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  setPreviewModalItem?: (item: any) => void;
  inspectedMetadata: InspectedPdfMetadata | null;
  isInspectingMetadata: boolean;
  removeMetaOptions: RemoveMetadataOptions;
  setRemoveMetaOptions: React.Dispatch<React.SetStateAction<RemoveMetadataOptions>>;
  editDocInfo: EditDocumentInfoPayload;
  setEditDocInfo: React.Dispatch<React.SetStateAction<EditDocumentInfoPayload>>;
  onReloadOriginalDocInfo: () => void;
}

function fmtSize(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const k = 1024;
  const units = ["B", "KB", "MB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
  return `${(bytes / Math.pow(k, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

function nowLocalInput(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * LEFT WIDE INSPECTOR / LIVE DOCUMENT PROPERTIES PREVIEW PANEL
 */
export function MetadataPdfPreviewPanel({
  mode,
  files = [],
  activeFileIndex = 0,
  setActiveFileIndex,
  removeFile,
  activeFile,
  fileInputRef,
  setPreviewModalItem,
  inspectedMetadata,
  isInspectingMetadata,
  removeMetaOptions,
  editDocInfo,
}: MetadataPdfWorkspaceProps) {
  const [showRawXmp, setShowRawXmp] = useState<boolean>(false);

  const meta = inspectedMetadata;

  if (mode === "remove") {
    const standardRows = [
      { label: "Title", value: meta?.title || "", willRemove: removeMetaOptions.removeStandardInfo },
      { label: "Author", value: meta?.author || "", willRemove: removeMetaOptions.removeStandardInfo },
      { label: "Subject", value: meta?.subject || "", willRemove: removeMetaOptions.removeStandardInfo },
      { label: "Keywords", value: meta?.keywords || "", willRemove: removeMetaOptions.removeStandardInfo },
      { label: "Creator Software", value: meta?.creator || "", willRemove: removeMetaOptions.removeStandardInfo },
      { label: "PDF Producer", value: meta?.producer || "", willRemove: removeMetaOptions.removeStandardInfo },
      { label: "Creation Date", value: meta?.creationDateIso ? meta.creationDateIso.replace("T", " ") : "", willRemove: removeMetaOptions.removeStandardInfo },
      { label: "Modified Date", value: meta?.modificationDateIso ? meta.modificationDateIso.replace("T", " ") : "", willRemove: removeMetaOptions.removeStandardInfo },
      { label: "Document Language", value: meta?.language || "", willRemove: removeMetaOptions.removeLanguage },
    ].filter((r) => r.value.trim().length > 0);

    const hiddenItems = [
      meta?.hasXmpMetadata && {
        label: `XMP XML Metadata Stream (${fmtSize(meta.xmpByteSize)})`,
        willRemove: removeMetaOptions.removeXmpMetadata,
      },
      meta?.hasPieceInfo && {
        label: "Private App PieceInfo (Adobe / Office State)",
        willRemove: removeMetaOptions.removePieceInfo,
      },
      meta?.hasThumbnails && {
        label: "Embedded Page Thumbnails (/Thumb)",
        willRemove: removeMetaOptions.removeThumbnails,
      },
      meta?.hasComments && {
        label: `Reviewer Comments / Notes (${meta.commentCount})`,
        willRemove: removeMetaOptions.removeComments,
      },
      meta?.hasJavaScript && {
        label: "Document JavaScript / OpenAction Scripts",
        willRemove: removeMetaOptions.removeJavaScript,
      },
    ].filter(Boolean) as Array<{ label: string; willRemove: boolean }>;

    return (
      <div className="flex flex-col gap-3.5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
            <h3 className="font-display font-extrabold uppercase text-xs sm:text-sm tracking-wider text-foreground">
              METADATA PRIVACY AUDIT INSPECTOR
            </h3>
            {meta && (
              <span className="rounded-full bg-[#ff5500]/12 border border-[#ff5500]/30 text-[#ff5500] px-2.5 py-0.5 text-[11px] font-extrabold">
                {meta.totalMetadataItemsFound} Hidden Item{meta.totalMetadataItemsFound === 1 ? "" : "s"} Found
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {activeFile && setPreviewModalItem && (
              <button
                type="button"
                onClick={() => setPreviewModalItem(activeFile)}
                className="inline-flex items-center gap-1 rounded-xl border border-border bg-card hover:bg-secondary px-2.5 py-1.5 text-xs font-bold text-foreground cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5 text-[#ff5500]" />
                <span>Preview</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff5500] hover:bg-[#e04b00] px-3 py-1.5 text-xs font-extrabold text-white cursor-pointer"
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

        {isInspectingMetadata ? (
          <div className="flex flex-col items-center justify-center py-24 gap-2 text-muted-foreground">
            <Loader2 className="h-7 w-7 animate-spin text-[#ff5500]" />
            <span className="text-xs font-bold">Inspecting PDF Info Dictionary &amp; XMP XML...</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-[165px_1fr] gap-4">
            {/* Document Summary Card */}
            <div className="flex flex-col items-center rounded-2xl border border-border bg-secondary/25 p-3 text-center space-y-2 h-fit">
              <div className="w-full aspect-[1/1.36] rounded-xl overflow-hidden bg-white border border-border flex items-center justify-center shadow-xs">
                {activeFile?.thumbnailUrl ? (
                  <img
                    src={activeFile.thumbnailUrl}
                    alt={activeFile.name}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <FileText className="h-10 w-10 text-muted-foreground/40" />
                )}
              </div>
              <div className="w-full">
                <div className="text-xs font-extrabold text-foreground truncate" title={activeFile?.name}>
                  {activeFile?.name}
                </div>
                <div className="text-[10px] font-mono text-muted-foreground mt-0.5">
                  {meta?.pageCount || activeFile?.pageCount || 1} pages ·{" "}
                  {fmtSize(activeFile?.size || 0)}
                </div>
              </div>
            </div>

            {/* Detected Metadata Fields List */}
            <div className="space-y-3">
              {/* Standard Info Fields */}
              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="flex items-center justify-between border-b border-border bg-secondary/35 px-3.5 py-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-foreground">
                    Standard Info Dictionary ({standardRows.length})
                  </span>
                  <ShieldAlert className="h-3.5 w-3.5 text-[#ff5500]" />
                </div>
                {standardRows.length === 0 ? (
                  <div className="p-4 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4" />
                    <span>No standard Author / Title / Software metadata detected.</span>
                  </div>
                ) : (
                  <div className="divide-y divide-border/60">
                    {standardRows.map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-muted-foreground mr-2">{row.label}:</span>
                          <span
                            className={`font-semibold text-foreground break-all ${
                              row.willRemove ? "line-through opacity-60" : ""
                            }`}
                          >
                            {row.value}
                          </span>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[9.5px] font-black uppercase shrink-0 ${
                            row.willRemove
                              ? "bg-red-500/15 text-red-600 dark:text-red-400"
                              : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          }`}
                        >
                          {row.willRemove ? "Will Remove" : "Kept"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Custom Metadata Properties */}
              {meta && meta.customEntries.length > 0 && (
                <div className="rounded-2xl border border-border bg-card overflow-hidden">
                  <div className="border-b border-border bg-secondary/35 px-3.5 py-2 text-[11px] font-black uppercase tracking-wider text-foreground">
                    Custom Properties ({meta.customEntries.length})
                  </div>
                  <div className="divide-y divide-border/60">
                    {meta.customEntries.map((ce) => (
                      <div
                        key={ce.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-mono font-bold text-[#ff5500] mr-2">{ce.key}:</span>
                          <span
                            className={`font-semibold text-foreground break-all ${
                              removeMetaOptions.removeCustomProperties ? "line-through opacity-60" : ""
                            }`}
                          >
                            {ce.value}
                          </span>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[9.5px] font-black uppercase shrink-0 ${
                            removeMetaOptions.removeCustomProperties
                              ? "bg-red-500/15 text-red-600 dark:text-red-400"
                              : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          }`}
                        >
                          {removeMetaOptions.removeCustomProperties ? "Will Remove" : "Kept"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Hidden Streams & XMP XML */}
              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="flex items-center justify-between border-b border-border bg-secondary/35 px-3.5 py-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-foreground">
                    Hidden Streams &amp; Embedded Artifacts ({hiddenItems.length})
                  </span>
                  {meta?.hasXmpMetadata && meta.xmpPreviewSnippet && (
                    <button
                      type="button"
                      onClick={() => setShowRawXmp((v) => !v)}
                      className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#ff5500] hover:underline cursor-pointer"
                    >
                      <Code2 className="h-3 w-3" />
                      <span>{showRawXmp ? "Hide Raw XMP" : "Inspect Raw XMP"}</span>
                    </button>
                  )}
                </div>

                {hiddenItems.length === 0 ? (
                  <div className="p-4 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4" />
                    <span>No hidden XMP packets, app PieceInfo, thumbnails, or scripts detected.</span>
                  </div>
                ) : (
                  <div className="divide-y divide-border/60">
                    {hiddenItems.map((hi) => (
                      <div
                        key={hi.label}
                        className="flex items-center justify-between gap-2 px-3.5 py-2 text-xs"
                      >
                        <span
                          className={`font-semibold text-foreground ${
                            hi.willRemove ? "line-through opacity-60" : ""
                          }`}
                        >
                          {hi.label}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[9.5px] font-black uppercase shrink-0 ${
                            hi.willRemove
                              ? "bg-red-500/15 text-red-600 dark:text-red-400"
                              : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          }`}
                        >
                          {hi.willRemove ? "Will Scrub" : "Kept"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {showRawXmp && meta?.xmpPreviewSnippet && (
                  <pre className="max-h-40 overflow-auto bg-[#0f1014] text-emerald-300 p-3 text-[10px] font-mono leading-relaxed">
                    {meta.xmpPreviewSnippet}
                  </pre>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== CHANGE PDF DOCUMENT INFO LIVE PREVIEW ====================
  const previewRows = [
    { label: "Title", orig: meta?.title || "", next: editDocInfo.title },
    { label: "Author", orig: meta?.author || "", next: editDocInfo.author },
    { label: "Subject", orig: meta?.subject || "", next: editDocInfo.subject },
    { label: "Keywords", orig: meta?.keywords || "", next: editDocInfo.keywords },
    { label: "Creator App", orig: meta?.creator || "", next: editDocInfo.creator },
    { label: "Producer", orig: meta?.producer || "", next: editDocInfo.producer },
    {
      label: "Creation Date",
      orig: meta?.creationDateIso || "",
      next: editDocInfo.creationDateIso,
    },
    {
      label: "Modified Date",
      orig: meta?.modificationDateIso || "",
      next: editDocInfo.modificationDateIso,
    },
    { label: "Language", orig: meta?.language || "", next: editDocInfo.language },
  ];

  const modifiedCount = previewRows.filter((r) => r.orig.trim() !== r.next.trim()).length;

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5500]" />
          <h3 className="font-display font-extrabold uppercase text-xs sm:text-sm tracking-wider text-foreground">
            LIVE DOCUMENT PROPERTIES PREVIEW
          </h3>
          {modifiedCount > 0 && (
            <span className="rounded-full bg-[#ff5500]/12 border border-[#ff5500]/30 text-[#ff5500] px-2.5 py-0.5 text-[11px] font-extrabold">
              {modifiedCount} Field{modifiedCount === 1 ? "" : "s"} Updated
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {activeFile && setPreviewModalItem && (
            <button
              type="button"
              onClick={() => setPreviewModalItem(activeFile)}
              className="inline-flex items-center gap-1 rounded-xl border border-border bg-card hover:bg-secondary px-2.5 py-1.5 text-xs font-bold text-foreground cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5 text-[#ff5500]" />
              <span>Preview PDF</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff5500] hover:bg-[#e04b00] px-3 py-1.5 text-xs font-extrabold text-white cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 stroke-[2.5]" />
            <span>Change PDF</span>
          </button>
        </div>
      </div>

      {isInspectingMetadata ? (
        <div className="flex flex-col items-center justify-center py-24 gap-2 text-muted-foreground">
          <Loader2 className="h-7 w-7 animate-spin text-[#ff5500]" />
          <span className="text-xs font-bold">Loading existing PDF properties...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-[180px_1fr] gap-4">
          {/* File Card */}
          <div className="flex flex-col items-center rounded-2xl border border-border bg-secondary/25 p-3 text-center space-y-2 h-fit">
            <div className="w-full aspect-[1/1.36] rounded-xl overflow-hidden bg-white border border-border flex items-center justify-center shadow-xs">
              {activeFile?.thumbnailUrl ? (
                <img
                  src={activeFile.thumbnailUrl}
                  alt={activeFile.name}
                  className="w-full h-full object-contain"
                />
              ) : (
                <FileText className="h-10 w-10 text-muted-foreground/40" />
              )}
            </div>
            <div className="w-full">
              <div className="text-xs font-extrabold text-foreground truncate">
                {editDocInfo.title.trim() || activeFile?.name}
              </div>
              <div className="text-[10px] font-mono text-muted-foreground mt-0.5">
                {meta?.pageCount || activeFile?.pageCount || 1} pages ·{" "}
                {fmtSize(activeFile?.size || 0)}
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                editDocInfo.syncXmpPacket
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  : "bg-secondary text-muted-foreground"
              }`}
            >
              <Check className="h-3 w-3" />
              <span>{editDocInfo.syncXmpPacket ? "XMP Synced" : "Info Dict Only"}</span>
            </span>
          </div>

          {/* Live PDF Reader Properties Table */}
          <div className="space-y-3">
            <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-xs">
              <div className="border-b border-border bg-secondary/35 px-4 py-2.5 flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-foreground">
                  PDF Properties Sheet (Adobe / Browser / Spotlight)
                </span>
                <Tag className="h-3.5 w-3.5 text-[#ff5500]" />
              </div>
              <div className="divide-y divide-border/60">
                {previewRows.map((row) => {
                  const changed = row.orig.trim() !== row.next.trim();
                  return (
                    <div
                      key={row.label}
                      className={`grid grid-cols-[120px_1fr_auto] items-center gap-2 px-4 py-2 text-xs ${
                        changed ? "bg-[#ff5500]/[0.05]" : ""
                      }`}
                    >
                      <span className="font-bold text-muted-foreground">{row.label}</span>
                      <span className="font-semibold text-foreground break-words">
                        {row.next.trim() ? (
                          row.label.includes("Date") ? row.next.replace("T", " ") : row.next
                        ) : (
                          <span className="italic text-muted-foreground/60">(empty)</span>
                        )}
                      </span>
                      {changed && (
                        <span className="rounded-full bg-[#ff5500] text-white px-2 py-0.5 text-[9px] font-black uppercase">
                          Edited
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Custom Properties Live Preview */}
            {editDocInfo.customEntries.filter((e) => e.key.trim() || e.value.trim()).length > 0 && (
              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="border-b border-border bg-secondary/35 px-4 py-2 text-[11px] font-black uppercase tracking-wider text-foreground">
                  Custom Metadata Properties
                </div>
                <div className="divide-y divide-border/60">
                  {editDocInfo.customEntries
                    .filter((e) => e.key.trim() || e.value.trim())
                    .map((ce) => (
                      <div
                        key={ce.id}
                        className="grid grid-cols-[130px_1fr] gap-2 px-4 py-2 text-xs"
                      >
                        <span className="font-mono font-bold text-[#ff5500] truncate">
                          {ce.key || "(key)"}
                        </span>
                        <span className="font-semibold text-foreground break-words">
                          {ce.value || "(empty)"}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * RIGHT SETTINGS / EDITOR SIDEBAR
 */
export function MetadataPdfSettingsPanel({
  mode,
  removeMetaOptions,
  setRemoveMetaOptions,
  editDocInfo,
  setEditDocInfo,
  onReloadOriginalDocInfo,
}: MetadataPdfWorkspaceProps) {
  if (mode === "remove") {
    const toggle = (key: keyof RemoveMetadataOptions) => {
      setRemoveMetaOptions((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const isDeepPrivacyActive =
      removeMetaOptions.removeStandardInfo &&
      removeMetaOptions.removeCustomProperties &&
      removeMetaOptions.removeXmpMetadata &&
      removeMetaOptions.removePieceInfo &&
      removeMetaOptions.removeThumbnails &&
      removeMetaOptions.removeComments &&
      removeMetaOptions.removeJavaScript &&
      removeMetaOptions.removeLanguage;

    const isInfoXmpOnlyActive =
      removeMetaOptions.removeStandardInfo &&
      removeMetaOptions.removeCustomProperties &&
      removeMetaOptions.removeXmpMetadata &&
      removeMetaOptions.removePieceInfo &&
      removeMetaOptions.removeThumbnails &&
      removeMetaOptions.removeJavaScript &&
      !removeMetaOptions.removeComments &&
      !removeMetaOptions.removeLanguage;

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-muted-foreground">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#ff5500]" />
            <span>Metadata Scrub Options</span>
          </div>
          <button
            type="button"
            onClick={() =>
              isDeepPrivacyActive
                ? setRemoveMetaOptions({
                    removeStandardInfo: false,
                    removeCustomProperties: false,
                    removeXmpMetadata: false,
                    removePieceInfo: false,
                    removeThumbnails: false,
                    removeComments: false,
                    removeJavaScript: false,
                    removeLanguage: false,
                  })
                : setRemoveMetaOptions({ ...DEFAULT_REMOVE_METADATA_OPTIONS })
            }
            className="inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground hover:text-[#ff5500] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>{isDeepPrivacyActive ? "Clear All" : "Select All"}</span>
          </button>
        </div>

        {/* Quick Privacy Presets */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setRemoveMetaOptions({ ...DEFAULT_REMOVE_METADATA_OPTIONS })}
            className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
              isDeepPrivacyActive
                ? "border-[#ff5500] bg-[#ff5500]/12 text-[#ff5500] shadow-xs"
                : "border-border bg-card hover:border-foreground/30 text-foreground"
            }`}
          >
            <div className="text-[11px] font-extrabold flex items-center gap-1">
              <Sparkles className={`h-3 w-3 ${isDeepPrivacyActive ? "text-[#ff5500]" : "text-muted-foreground"}`} />
              <span>Deep Privacy Scrub</span>
            </div>
            <div
              className={`text-[9.5px] mt-0.5 ${
                isDeepPrivacyActive ? "opacity-85" : "text-muted-foreground"
              }`}
            >
              Strip everything (Recommended)
            </div>
          </button>
          <button
            type="button"
            onClick={() =>
              setRemoveMetaOptions({
                ...DEFAULT_REMOVE_METADATA_OPTIONS,
                removeComments: false,
                removeLanguage: false,
              })
            }
            className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
              isInfoXmpOnlyActive
                ? "border-[#ff5500] bg-[#ff5500]/12 text-[#ff5500] shadow-xs"
                : "border-border bg-card hover:border-foreground/30 text-foreground"
            }`}
          >
            <div className="text-[11px] font-extrabold flex items-center gap-1">
              <ShieldCheck className={`h-3 w-3 ${isInfoXmpOnlyActive ? "text-[#ff5500]" : "text-muted-foreground"}`} />
              <span>Info &amp; XMP Only</span>
            </div>
            <div
              className={`text-[9.5px] mt-0.5 ${
                isInfoXmpOnlyActive ? "opacity-85" : "text-muted-foreground"
              }`}
            >
              Keep comments &amp; language
            </div>
          </button>
        </div>

        {/* Granular Scrub Checkboxes */}
        <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2.5">
          {(
            [
              {
                key: "removeStandardInfo",
                title: "Standard Info Dictionary",
                sub: "Title, Author, Subject, Keywords, Creator, Producer & Dates",
              },
              {
                key: "removeCustomProperties",
                title: "Custom Metadata Properties",
                sub: "Deletes Company, Department, DocumentID & custom keys",
              },
              {
                key: "removeXmpMetadata",
                title: "XMP XML Metadata Streams",
                sub: "Strips hidden Adobe XML packets from catalog & pages",
              },
              {
                key: "removePieceInfo",
                title: "Private App PieceInfo",
                sub: "Removes Photoshop, Illustrator & Word hidden app state",
              },
              {
                key: "removeThumbnails",
                title: "Embedded Page Thumbnails",
                sub: "Removes stale cached preview thumbnails (/Thumb)",
              },
              {
                key: "removeComments",
                title: "Reviewer Comments & Notes",
                sub: "Strips reviewer names in annotations (keeps hyperlinks)",
              },
              {
                key: "removeJavaScript",
                title: "JavaScript & OpenAction",
                sub: "Removes embedded document scripts for safe sharing",
              },
              {
                key: "removeLanguage",
                title: "Document Language Tag (/Lang)",
                sub: "Removes locale identifier from PDF catalog",
              },
            ] as Array<{ key: keyof RemoveMetadataOptions; title: string; sub: string }>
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
                checked={removeMetaOptions[item.key]}
                onChange={() => toggle(item.key)}
                className="h-4 w-4 accent-[#ff5500] shrink-0 cursor-pointer"
              />
            </label>
          ))}
        </div>
      </div>
    );
  }

  // ==================== CHANGE PDF DOCUMENT INFO FORM ====================
  const patch = (next: Partial<EditDocumentInfoPayload>) => {
    setEditDocInfo((prev) => ({ ...prev, ...next }));
  };

  return (
    <div className="space-y-4 max-h-[640px] overflow-y-auto custom-scrollbar pr-1">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-muted-foreground">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>Edit Document Properties</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReloadOriginalDocInfo}
            className="text-[10.5px] font-bold text-muted-foreground hover:text-[#ff5500] cursor-pointer"
          >
            Reload
          </button>
          <button
            type="button"
            onClick={() =>
              setEditDocInfo({
                title: "",
                author: "",
                subject: "",
                keywords: "",
                creator: "",
                producer: "",
                creationDateIso: "",
                modificationDateIso: "",
                language: "",
                customEntries: [],
                syncXmpPacket: editDocInfo.syncXmpPacket,
              })
            }
            className="text-[10.5px] font-bold text-red-500 hover:underline cursor-pointer"
          >
            Clear All
          </button>
        </div>
      </div>

      {/* Core Document Fields */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2.5">
        <div className="space-y-1">
          <label className="text-[10.5px] font-bold text-muted-foreground block">Title</label>
          <input
            type="text"
            value={editDocInfo.title}
            onChange={(e) => patch({ title: e.target.value })}
            placeholder="e.g. Annual Financial Report 2026"
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-foreground outline-none focus:border-[#ff5500]"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label className="text-[10.5px] font-bold text-muted-foreground block">Author</label>
            <input
              type="text"
              value={editDocInfo.author}
              onChange={(e) => patch({ author: e.target.value })}
              placeholder="e.g. Jane Doe / Acme Corp"
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-foreground outline-none focus:border-[#ff5500]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10.5px] font-bold text-muted-foreground block">Language</label>
            <input
              type="text"
              value={editDocInfo.language}
              onChange={(e) => patch({ language: e.target.value })}
              placeholder="e.g. en-US"
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-foreground outline-none focus:border-[#ff5500]"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[10.5px] font-bold text-muted-foreground block">Subject / Description</label>
          <input
            type="text"
            value={editDocInfo.subject}
            onChange={(e) => patch({ subject: e.target.value })}
            placeholder="Brief summary of the PDF document"
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-foreground outline-none focus:border-[#ff5500]"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[10.5px] font-bold text-muted-foreground block">
            Keywords (Comma-separated tags)
          </label>
          <input
            type="text"
            value={editDocInfo.keywords}
            onChange={(e) => patch({ keywords: e.target.value })}
            placeholder="finance, report, 2026, executive"
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-foreground outline-none focus:border-[#ff5500]"
          />
        </div>
      </div>

      {/* Software & Dates */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2.5">
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label className="text-[10.5px] font-bold text-muted-foreground block">Creator App</label>
            <input
              type="text"
              value={editDocInfo.creator}
              onChange={(e) => patch({ creator: e.target.value })}
              placeholder="e.g. Microsoft Word"
              className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs font-bold text-foreground outline-none focus:border-[#ff5500]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10.5px] font-bold text-muted-foreground block">PDF Producer</label>
            <input
              type="text"
              value={editDocInfo.producer}
              onChange={(e) => patch({ producer: e.target.value })}
              placeholder="e.g. bg.tools"
              className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs font-bold text-foreground outline-none focus:border-[#ff5500]"
            />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className="text-[10.5px] font-bold text-muted-foreground">Creation Date</label>
            <button
              type="button"
              onClick={() => patch({ creationDateIso: nowLocalInput() })}
              className="text-[10px] font-extrabold text-[#ff5500] hover:underline cursor-pointer"
            >
              Set Now
            </button>
          </div>
          <ThemedDatePicker
            mode="datetime"
            value={editDocInfo.creationDateIso}
            onChange={(val) => patch({ creationDateIso: val })}
            placeholder="Select creation date & time"
            inputClassName="px-2.5 py-1.5"
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className="text-[10.5px] font-bold text-muted-foreground">Modification Date</label>
            <button
              type="button"
              onClick={() => patch({ modificationDateIso: nowLocalInput() })}
              className="text-[10px] font-extrabold text-[#ff5500] hover:underline cursor-pointer"
            >
              Set Now
            </button>
          </div>
          <ThemedDatePicker
            mode="datetime"
            value={editDocInfo.modificationDateIso}
            onChange={(val) => patch({ modificationDateIso: val })}
            placeholder="Select modification date & time"
            inputClassName="px-2.5 py-1.5"
          />
        </div>
      </div>

      {/* Custom Properties */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold text-foreground">Custom Metadata Fields</span>
          <button
            type="button"
            onClick={() =>
              patch({
                customEntries: [
                  ...editDocInfo.customEntries,
                  { id: `c-${Date.now()}`, key: "", value: "" },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-[#ff5500]/12 text-[#ff5500] hover:bg-[#ff5500]/20 px-2 py-1 text-[10.5px] font-extrabold cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            <span>Add Field</span>
          </button>
        </div>

        {editDocInfo.customEntries.length === 0 ? (
          <p className="text-[10.5px] text-muted-foreground">
            Add custom tags like <span className="font-mono font-bold">Company</span>,{" "}
            <span className="font-mono font-bold">Copyright</span>, or{" "}
            <span className="font-mono font-bold">Version</span>.
          </p>
        ) : (
          <div className="space-y-1.5">
            {editDocInfo.customEntries.map((entry) => (
              <div key={entry.id} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={entry.key}
                  onChange={(e) =>
                    patch({
                      customEntries: editDocInfo.customEntries.map((c) =>
                        c.id === entry.id ? { ...c, key: e.target.value } : c
                      ),
                    })
                  }
                  placeholder="Key (e.g. Company)"
                  className="w-2/5 rounded-lg border border-border bg-background px-2 py-1.5 text-[11px] font-mono font-bold text-foreground outline-none focus:border-[#ff5500]"
                />
                <input
                  type="text"
                  value={entry.value}
                  onChange={(e) =>
                    patch({
                      customEntries: editDocInfo.customEntries.map((c) =>
                        c.id === entry.id ? { ...c, value: e.target.value } : c
                      ),
                    })
                  }
                  placeholder="Value"
                  className="flex-1 rounded-lg border border-border bg-background px-2 py-1.5 text-[11px] font-bold text-foreground outline-none focus:border-[#ff5500]"
                />
                <button
                  type="button"
                  onClick={() =>
                    patch({
                      customEntries: editDocInfo.customEntries.filter((c) => c.id !== entry.id),
                    })
                  }
                  className="p-1 text-muted-foreground hover:text-red-500 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* XMP XML Sync Toggle */}
      <label className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-secondary/25 p-3.5 cursor-pointer">
        <div>
          <div className="text-xs font-extrabold text-foreground">Sync XMP XML Metadata Packet</div>
          <div className="text-[10px] text-muted-foreground">
            Updates embedded XMP XML so Adobe, macOS Spotlight &amp; Drive show matching properties
          </div>
        </div>
        <input
          type="checkbox"
          checked={editDocInfo.syncXmpPacket}
          onChange={(e) => patch({ syncXmpPacket: e.target.checked })}
          className="h-4 w-4 accent-[#ff5500] shrink-0 cursor-pointer"
        />
      </label>
    </div>
  );
}
