// Interactive Forensic Redact PDF Studio:
// Left Panel: Drag-to-draw redaction boxes, click-to-move/resize, Mark Preview vs Final Blackout toggle, Pages thumbnail rail with redaction counts.
// Right Panel: Search & Redact All Matches, 1-Click PII Auto-Detection (Emails, Phones, SSN/PAN/Aadhaar, Cards, Currency), Fill Color & Overlay Label, True Permanent Burn-In DPI, Metadata Sanitization & Active Redactions list.
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  DEFAULT_REDACT_OPTIONS,
  findAllPiiRedactionsInPdf,
  findRedactionMatchesInPdf,
  mergeUniqueRedactions,
  PII_PATTERNS,
  type PdfRedactionBox,
  type PiiPatternId,
  type RedactPdfOptions,
} from "@/lib/pdf-redactor";
import { renderPdfPage } from "@/lib/pdf-preview";

export interface RedactPdfWorkspaceProps {
  activeFile: {
    id?: string | undefined;
    name: string;
    size: number;
    buffer: ArrayBuffer;
    pageCount?: number | undefined;
  } | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  redactions: PdfRedactionBox[];
  setRedactions: React.Dispatch<React.SetStateAction<PdfRedactionBox[]>>;
  redactOptions: RedactPdfOptions;
  setRedactOptions: React.Dispatch<React.SetStateAction<RedactPdfOptions>>;
  redactCurrentPage: number;
  setRedactCurrentPage: React.Dispatch<React.SetStateAction<number>>;
  redactSelectedId: string | null;
  setRedactSelectedId: React.Dispatch<React.SetStateAction<string | null>>;
}

const FILL_SWATCHES = [
  { hex: "#000000", label: "Black" },
  { hex: "#18181b", label: "Charcoal" },
  { hex: "#ffffff", label: "White" },
  { hex: "#b91c1c", label: "Red" },
  { hex: "#0f172a", label: "Navy" },
];

const LABEL_PRESETS = ["", "REDACTED", "CONFIDENTIAL", "PII", "FOIA (b)(6)"];

/**
 * LEFT WIDE INTERACTIVE REDACTION CANVAS
 */
export function RedactPdfPreviewPanel({
  activeFile,
  fileInputRef,
  redactions,
  setRedactions,
  redactOptions,
  redactCurrentPage,
  setRedactCurrentPage,
  redactSelectedId,
  setRedactSelectedId,
}: RedactPdfWorkspaceProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [pageImageUrl, setPageImageUrl] = useState<string | null>(null);
  const [pageAspect, setPageAspect] = useState<number>(595.28 / 841.89);
  const [isLoadingPage, setIsLoadingPage] = useState<boolean>(false);
  const [pageThumbs, setPageThumbs] = useState<Record<number, string>>({});
  const [zoom, setZoom] = useState<number>(100);
  const [previewOpaque, setPreviewOpaque] = useState<boolean>(false);

  const [draftBox, setDraftBox] = useState<{
    startX: number;
    startY: number;
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);

  const [dragOp, setDragOp] = useState<
    | null
    | {
        mode: "move" | "resize";
        id: string;
        startX: number;
        startY: number;
        origX: number;
        origY: number;
        origW: number;
        origH: number;
      }
  >(null);

  const totalPages = Math.max(1, activeFile?.pageCount || 1);

  // Render high-DPI active page
  useEffect(() => {
    if (!activeFile?.buffer) {
      setPageImageUrl(null);
      return;
    }
    let alive = true;
    setIsLoadingPage(true);
    renderPdfPage(activeFile.buffer, redactCurrentPage, 1.85)
      .then((res) => {
        if (!alive) return;
        setPageImageUrl(res.dataUrl);
        if (res.width > 0 && res.height > 0) setPageAspect(res.width / res.height);
        setIsLoadingPage(false);
      })
      .catch(() => {
        if (alive) setIsLoadingPage(false);
      });
    return () => {
      alive = false;
    };
  }, [activeFile?.id, activeFile?.buffer, redactCurrentPage]);

  // Lazy thumbnails for left rail
  useEffect(() => {
    if (!activeFile?.buffer) return;
    let alive = true;
    setPageThumbs({});
    const load = async () => {
      for (let p = 1; p <= Math.min(totalPages, 35); p++) {
        if (!alive) return;
        try {
          const res = await renderPdfPage(activeFile.buffer, p, 0.32);
          if (!alive) return;
          setPageThumbs((prev) => ({ ...prev, [p]: res.dataUrl }));
        } catch {
          // continue
        }
      }
    };
    load();
    return () => {
      alive = false;
    };
  }, [activeFile?.id, activeFile?.buffer, totalPages]);

  // Keyboard delete for selected box
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea") return;
      if ((e.key === "Delete" || e.key === "Backspace") && redactSelectedId) {
        e.preventDefault();
        setRedactions((prev) => prev.filter((r) => r.id !== redactSelectedId));
        setRedactSelectedId(null);
      } else if (e.key === "Escape") {
        setRedactSelectedId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [redactSelectedId, setRedactions, setRedactSelectedId]);

  const getCoords = (e: React.PointerEvent | PointerEvent) => {
    const el = stageRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)),
      y: Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)),
    };
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    setRedactSelectedId(null);
    const pt = getCoords(e);
    setDraftBox({ startX: pt.x, startY: pt.y, x: pt.x, y: pt.y, w: 0.4, h: 0.4 });
  };

  useEffect(() => {
    if (!draftBox && !dragOp) return;

    const onMove = (e: PointerEvent) => {
      const pt = getCoords(e);
      if (draftBox) {
        setDraftBox((prev) =>
          prev
            ? {
                ...prev,
                x: Math.min(prev.startX, pt.x),
                y: Math.min(prev.startY, pt.y),
                w: Math.max(0.5, Math.abs(pt.x - prev.startX)),
                h: Math.max(0.5, Math.abs(pt.y - prev.startY)),
              }
            : null
        );
        return;
      }
      if (dragOp) {
        const dx = pt.x - dragOp.startX;
        const dy = pt.y - dragOp.startY;
        setRedactions((prev) =>
          prev.map((r) => {
            if (r.id !== dragOp.id) return r;
            if (dragOp.mode === "move") {
              return {
                ...r,
                xPercent: Math.max(0, Math.min(100 - r.widthPercent, dragOp.origX + dx)),
                yPercent: Math.max(0, Math.min(100 - r.heightPercent, dragOp.origY + dy)),
              };
            }
            return {
              ...r,
              widthPercent: Math.max(1.5, Math.min(100 - r.xPercent, dragOp.origW + dx)),
              heightPercent: Math.max(1.2, Math.min(100 - r.yPercent, dragOp.origH + dy)),
            };
          })
        );
      }
    };

    const onUp = () => {
      if (draftBox) {
        if (draftBox.w >= 1.2 && draftBox.h >= 1.0) {
          const id = `red-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          setRedactions((prev) => [
            ...prev,
            {
              id,
              pageNumber: redactCurrentPage,
              xPercent: draftBox.x,
              yPercent: draftBox.y,
              widthPercent: draftBox.w,
              heightPercent: draftBox.h,
              reason: "Manual Area",
            },
          ]);
          setRedactSelectedId(id);
        }
        setDraftBox(null);
      }
      if (dragOp) setDragOp(null);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [draftBox, dragOp, redactCurrentPage, setRedactions, setRedactSelectedId]);

  const pageRedactions = useMemo(
    () => redactions.filter((r) => r.pageNumber === redactCurrentPage),
    [redactions, redactCurrentPage]
  );

  const stageWidthPx = Math.round(560 * (zoom / 100));
  const stageHeightPx = Math.round(stageWidthPx / Math.max(0.35, pageAspect));
  const fillHex = redactOptions.fillColor || "#000000";
  const isLightFill = fillHex.toLowerCase() === "#ffffff";

  return (
    <div className="flex flex-col gap-3">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
          <h3 className="font-display font-extrabold uppercase text-xs sm:text-sm tracking-wider text-foreground">
            DRAG TO REDACT SENSITIVE AREAS
          </h3>
          <span className="rounded-full bg-red-500/12 border border-red-500/30 text-red-600 dark:text-red-400 px-2.5 py-0.5 text-[11px] font-extrabold">
            {redactions.length} Zone{redactions.length === 1 ? "" : "s"} Marked
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Mark vs Final Preview Toggle */}
          <button
            type="button"
            onClick={() => setPreviewOpaque((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
              previewOpaque
                ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
                : "border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400"
            }`}
            title="Switch between translucent mark preview and solid final redaction look"
          >
            {previewOpaque ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{previewOpaque ? "Final Blackout View" : "Mark Preview"}</span>
          </button>

          {/* Page Nav */}
          <div className="flex items-center rounded-xl border border-border bg-secondary/70 p-0.5">
            <button
              type="button"
              disabled={redactCurrentPage <= 1}
              onClick={() => setRedactCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="px-2 text-[11px] font-mono font-bold text-foreground">
              {redactCurrentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={redactCurrentPage >= totalPages}
              onClick={() => setRedactCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Zoom */}
          <div className="flex items-center rounded-xl border border-border bg-secondary/70 p-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(65, z - 15))}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="px-1.5 text-[11px] font-mono font-bold text-foreground">{zoom}%</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(175, z + 15))}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-xl border border-border bg-card hover:bg-secondary px-2.5 py-1.5 text-xs font-bold text-foreground cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 text-[#ff5500]" />
            <span>Change</span>
          </button>
        </div>
      </div>

      {/* Main Split: Pages Rail + Interactive Redaction Canvas */}
      <div className="grid grid-cols-1 md:grid-cols-[112px_1fr] gap-3 min-h-[540px] max-h-[680px]">
        {/* Left Pages Rail */}
        <div className="hidden md:flex flex-col rounded-2xl border border-border bg-secondary/35 p-2 overflow-y-auto custom-scrollbar space-y-2 max-h-[680px]">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground px-1">
            Pages ({totalPages})
          </div>
          {Array.from({ length: Math.min(totalPages, 35) }, (_, i) => i + 1).map((pNum) => {
            const count = redactions.filter((r) => r.pageNumber === pNum).length;
            const active = pNum === redactCurrentPage;
            return (
              <button
                key={pNum}
                type="button"
                onClick={() => setRedactCurrentPage(pNum)}
                className={`relative rounded-xl border-2 p-1 transition cursor-pointer ${
                  active
                    ? "border-[#ff5500] bg-[#ff5500]/10"
                    : "border-border/70 bg-card hover:border-foreground/30"
                }`}
              >
                <div className="aspect-[1/1.36] w-full rounded-md overflow-hidden bg-white flex items-center justify-center">
                  {pageThumbs[pNum] ? (
                    <img
                      src={pageThumbs[pNum]}
                      alt={`Page ${pNum}`}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                  )}
                </div>
                <span
                  className={`absolute top-1.5 left-1.5 rounded px-1 text-[9px] font-black ${
                    active ? "bg-[#ff5500] text-white" : "bg-black/75 text-white"
                  }`}
                >
                  {pNum}
                </span>
                {count > 0 && (
                  <span className="absolute top-1.5 right-1.5 rounded-full bg-red-600 text-white px-1.5 text-[9px] font-black shadow">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Interactive Redaction Canvas */}
        <div className="relative flex justify-center items-start overflow-auto custom-scrollbar rounded-2xl border border-border bg-neutral-100/90 dark:bg-[#0d0d11] p-5 shadow-inner min-h-[540px] max-h-[680px] select-none">
          {isLoadingPage ? (
            <div className="my-28 flex flex-col items-center gap-2 text-muted-foreground">
              <Loader2 className="h-7 w-7 animate-spin text-[#ff5500]" />
              <span className="text-xs font-bold">Rendering Page {redactCurrentPage}...</span>
            </div>
          ) : pageImageUrl ? (
            <div
              ref={stageRef}
              onPointerDown={handleStagePointerDown}
              className="relative bg-white shadow-2xl border border-neutral-300 dark:border-neutral-700 cursor-crosshair shrink-0"
              style={{ width: `${stageWidthPx}px`, height: `${stageHeightPx}px` }}
            >
              <img
                src={pageImageUrl}
                alt={`Page ${redactCurrentPage}`}
                draggable={false}
                className="w-full h-full object-fill block pointer-events-none select-none"
              />

              {/* Existing Redaction Boxes on this Page */}
              {pageRedactions.map((box) => {
                const isSel = redactSelectedId === box.id;
                const lbl = (box.label ?? redactOptions.overlayText ?? "").trim();
                return (
                  <div
                    key={box.id}
                    style={{
                      position: "absolute",
                      left: `${box.xPercent}%`,
                      top: `${box.yPercent}%`,
                      width: `${box.widthPercent}%`,
                      height: `${box.heightPercent}%`,
                      backgroundColor: previewOpaque ? fillHex : "rgba(220, 38, 38, 0.28)",
                      borderColor: previewOpaque
                        ? isSel
                          ? "#ff5500"
                          : isLightFill
                            ? "#d4d4d8"
                            : fillHex
                        : isSel
                          ? "#ff5500"
                          : "#dc2626",
                    }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setRedactSelectedId(box.id);
                      const pt = getCoords(e);
                      setDragOp({
                        mode: "move",
                        id: box.id,
                        startX: pt.x,
                        startY: pt.y,
                        origX: box.xPercent,
                        origY: box.yPercent,
                        origW: box.widthPercent,
                        origH: box.heightPercent,
                      });
                    }}
                    className={`group border-2 cursor-move flex items-center justify-center overflow-visible transition-colors ${
                      previewOpaque ? "border-solid" : "border-dashed"
                    } ${isSel ? "ring-2 ring-[#ff5500] z-30" : "z-20"}`}
                  >
                    {lbl && (
                      <span
                        className="truncate px-1 text-[10px] font-black tracking-wider pointer-events-none select-none"
                        style={{
                          color: previewOpaque
                            ? isLightFill
                              ? "#111827"
                              : "#ffffff"
                            : "#991b1b",
                        }}
                      >
                        {lbl}
                      </span>
                    )}

                    {/* Quick Delete Button */}
                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        setRedactions((prev) => prev.filter((r) => r.id !== box.id));
                        if (isSel) setRedactSelectedId(null);
                      }}
                      title="Remove redaction box"
                      className="opacity-0 group-hover:opacity-100 absolute -top-2.5 -right-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-white shadow cursor-pointer"
                    >
                      <X className="h-3 w-3 stroke-[3]" />
                    </button>

                    {/* Corner Resize Handle */}
                    {isSel && (
                      <button
                        type="button"
                        aria-label="Resize redaction box"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          const pt = getCoords(e);
                          setDragOp({
                            mode: "resize",
                            id: box.id,
                            startX: pt.x,
                            startY: pt.y,
                            origX: box.xPercent,
                            origY: box.yPercent,
                            origW: box.widthPercent,
                            origH: box.heightPercent,
                          });
                        }}
                        className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 rounded-full bg-[#ff5500] border-2 border-white shadow cursor-nwse-resize"
                      />
                    )}
                  </div>
                );
              })}

              {/* Active Drag-Draw Draft Box */}
              {draftBox && (
                <div
                  style={{
                    position: "absolute",
                    left: `${draftBox.x}%`,
                    top: `${draftBox.y}%`,
                    width: `${draftBox.w}%`,
                    height: `${draftBox.h}%`,
                  }}
                  className="pointer-events-none border-2 border-dashed border-[#ff5500] bg-red-500/25 z-40"
                />
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/**
 * RIGHT FORENSIC REDACTION SETTINGS SIDEBAR
 */
export function RedactPdfSettingsPanel({
  activeFile,
  redactions,
  setRedactions,
  redactOptions,
  setRedactOptions,
  setRedactCurrentPage,
  setRedactSelectedId,
}: RedactPdfWorkspaceProps) {
  const [searchKeyword, setSearchKeyword] = useState<string>("");
  const [caseSensitive, setCaseSensitive] = useState<boolean>(false);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const patch = (next: Partial<RedactPdfOptions>) => {
    setRedactOptions((prev) => ({ ...prev, ...next }));
  };

  const handleSearchAndMark = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeFile?.buffer || !searchKeyword.trim()) return;
    setIsSearching(true);
    setStatusNotice(null);
    try {
      const matches = await findRedactionMatchesInPdf(activeFile.buffer, {
        keyword: searchKeyword.trim(),
        caseSensitive,
        reason: `Search`,
      });
      if (matches.length === 0) {
        setStatusNotice(`No matches found for "${searchKeyword.trim()}".`);
      } else {
        const { merged, addedCount } = mergeUniqueRedactions(redactions, matches);
        setRedactions(merged);
        setRedactCurrentPage(matches[0]!.pageNumber);
        setRedactSelectedId(matches[0]!.id);
        setStatusNotice(
          addedCount > 0
            ? `Marked ${addedCount} match${addedCount === 1 ? "" : "es"} for "${searchKeyword.trim()}" across PDF!`
            : `All ${matches.length} match${matches.length === 1 ? "" : "es"} for "${searchKeyword.trim()}" are already marked.`
        );
      }
      setTimeout(() => setStatusNotice(null), 5000);
    } catch {
      setStatusNotice("Could not scan text in this PDF. Try drawing boxes directly on the page.");
      setTimeout(() => setStatusNotice(null), 5000);
    } finally {
      setIsSearching(false);
    }
  };

  const handleDetectPii = async (patternId: PiiPatternId) => {
    if (!activeFile?.buffer) return;
    const pat = PII_PATTERNS[patternId];
    setIsSearching(true);
    setStatusNotice(null);
    try {
      const matches = await findRedactionMatchesInPdf(activeFile.buffer, {
        regex: pat.regex,
        reason: pat.label,
      });
      if (matches.length === 0) {
        setStatusNotice(`No ${pat.label.toLowerCase()} detected in this PDF.`);
      } else {
        const { merged, addedCount } = mergeUniqueRedactions(redactions, matches);
        setRedactions(merged);
        setRedactCurrentPage(matches[0]!.pageNumber);
        setRedactSelectedId(matches[0]!.id);
        setStatusNotice(
          addedCount > 0
            ? `Auto-marked ${addedCount} ${pat.label} match${addedCount === 1 ? "" : "es"}!`
            : `All ${matches.length} ${pat.label} match${matches.length === 1 ? "" : "es"} are already marked.`
        );
      }
      setTimeout(() => setStatusNotice(null), 5000);
    } catch {
      setStatusNotice(`Could not scan ${pat.label.toLowerCase()} in this PDF.`);
      setTimeout(() => setStatusNotice(null), 5000);
    } finally {
      setIsSearching(false);
    }
  };

  const handleDetectAllPii = async () => {
    if (!activeFile?.buffer) return;
    setIsSearching(true);
    setStatusNotice(null);
    try {
      const matches = await findAllPiiRedactionsInPdf(activeFile.buffer);
      if (matches.length === 0) {
        setStatusNotice("No emails, phone numbers, IDs, cards, or amounts detected in this PDF.");
      } else {
        const { merged, addedCount } = mergeUniqueRedactions(redactions, matches);
        setRedactions(merged);
        setRedactCurrentPage(matches[0]!.pageNumber);
        setRedactSelectedId(matches[0]!.id);
        setStatusNotice(
          addedCount > 0
            ? `Auto-marked ${addedCount} sensitive PII item${addedCount === 1 ? "" : "s"} across PDF!`
            : `All ${matches.length} detected PII items are already marked.`
        );
      }
      setTimeout(() => setStatusNotice(null), 5000);
    } catch {
      setStatusNotice("Could not scan sensitive PII in this PDF.");
      setTimeout(() => setStatusNotice(null), 5000);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="space-y-4 max-h-[640px] overflow-y-auto custom-scrollbar pr-1">
      {/* Header + Reset */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-muted-foreground">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>Redaction Settings</span>
        </div>
        <button
          type="button"
          onClick={() => setRedactOptions({ ...DEFAULT_REDACT_OPTIONS })}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground hover:text-[#ff5500] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* 1. SEARCH & REDACT ALL MATCHES */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
          <Search className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>Search &amp; Redact Text</span>
        </div>
        <form onSubmit={handleSearchAndMark} className="flex gap-1.5">
          <input
            type="text"
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            placeholder="Find word, name, ID..."
            className="flex-1 rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-foreground outline-none focus:border-[#ff5500]"
          />
          <button
            type="submit"
            disabled={isSearching || !searchKeyword.trim()}
            className="rounded-xl bg-[#ff5500] hover:bg-[#e04b00] disabled:opacity-40 text-white px-3 py-2 text-xs font-extrabold cursor-pointer shrink-0"
          >
            {isSearching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Mark All"}
          </button>
        </form>
        <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground cursor-pointer">
          <input
            type="checkbox"
            checked={caseSensitive}
            onChange={(e) => setCaseSensitive(e.target.checked)}
            className="h-3.5 w-3.5 accent-[#ff5500]"
          />
          <span>Case sensitive match</span>
        </label>
      </div>

      {/* 2. 1-CLICK SMART PII AUTO-DETECTION */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
            <Sparkles className="h-3.5 w-3.5 text-[#ff5500]" />
            <span>Auto-Detect Sensitive PII</span>
          </div>
          <button
            type="button"
            disabled={isSearching}
            onClick={handleDetectAllPii}
            className="inline-flex items-center gap-1 rounded-lg bg-[#ff5500] hover:bg-[#e04b00] disabled:opacity-40 text-white px-2.5 py-1 text-[10.5px] font-extrabold shadow-xs transition cursor-pointer"
          >
            {isSearching ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
            <span>Detect All</span>
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(PII_PATTERNS) as PiiPatternId[]).map((pid) => (
            <button
              key={pid}
              type="button"
              disabled={isSearching}
              onClick={() => handleDetectPii(pid)}
              title={PII_PATTERNS[pid].desc}
              className="rounded-xl border border-border bg-card hover:border-[#ff5500] hover:text-[#ff5500] px-2.5 py-1.5 text-[11px] font-bold text-foreground transition cursor-pointer disabled:opacity-40"
            >
              + {PII_PATTERNS[pid].label}
            </button>
          ))}
        </div>
        {statusNotice && (
          <div className="rounded-xl bg-[#ff5500]/10 border border-[#ff5500]/30 px-2.5 py-1.5 text-[11px] font-bold text-[#ff5500]">
            {statusNotice}
          </div>
        )}
      </div>

      {/* 3. APPEARANCE: FILL COLOR & OVERLAY TEXT */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-3">
        <div className="text-xs font-extrabold text-foreground">Redaction Style</div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-muted-foreground">Fill Color</span>
          <div className="flex items-center gap-1.5">
            {FILL_SWATCHES.map((sw) => (
              <button
                key={sw.hex}
                type="button"
                title={sw.label}
                onClick={() => patch({ fillColor: sw.hex })}
                className={`h-6 w-6 rounded-full border-2 cursor-pointer transition ${
                  (redactOptions.fillColor || "#000000").toLowerCase() === sw.hex
                    ? "scale-115 border-[#ff5500] ring-2 ring-[#ff5500]/30"
                    : "border-border"
                }`}
                style={{ backgroundColor: sw.hex }}
              />
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-bold text-muted-foreground block">
            Overlay Stamp Label (Optional)
          </label>
          <div className="flex flex-wrap gap-1">
            {LABEL_PRESETS.map((lbl) => (
              <button
                key={lbl || "none"}
                type="button"
                onClick={() => patch({ overlayText: lbl })}
                className={`rounded-lg border px-2 py-1 text-[10px] font-bold cursor-pointer ${
                  (redactOptions.overlayText ?? "") === lbl
                    ? "border-[#ff5500] bg-[#ff5500] text-white"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                {lbl || "None (Solid)"}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={redactOptions.overlayText ?? ""}
            onChange={(e) => patch({ overlayText: e.target.value })}
            placeholder="Custom overlay text (leave blank for solid block)"
            className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-bold text-foreground outline-none focus:border-[#ff5500]"
          />
        </div>
      </div>

      {/* 4. FORENSIC SECURITY & SANITIZATION */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
          <span>Forensic Security (GDPR / HIPAA)</span>
        </div>

        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <div>
            <div className="text-[11.5px] font-bold text-foreground">
              True Permanent Burn-In (Unrecoverable)
            </div>
            <div className="text-[9.5px] text-muted-foreground">
              Destroys underlying text &amp; image streams on redacted pages
            </div>
          </div>
          <input
            type="checkbox"
            checked={redactOptions.permanentBurnIn !== false}
            onChange={(e) => patch({ permanentBurnIn: e.target.checked })}
            className="h-4 w-4 accent-[#ff5500] shrink-0 cursor-pointer"
          />
        </label>

        {redactOptions.permanentBurnIn !== false && (
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="text-[10.5px] font-bold text-muted-foreground">Burn-In Resolution</span>
            <div className="flex items-center gap-1">
              {([150, 200, 300] as const).map((dpi) => (
                <button
                  key={dpi}
                  type="button"
                  onClick={() => patch({ burnInDpi: dpi })}
                  className={`rounded-lg border px-2 py-0.5 text-[10px] font-extrabold cursor-pointer ${
                    (redactOptions.burnInDpi ?? 200) === dpi
                      ? "border-[#ff5500] bg-[#ff5500] text-white"
                      : "border-border bg-card text-muted-foreground"
                  }`}
                >
                  {dpi} DPI
                </button>
              ))}
            </div>
          </div>
        )}

        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <div>
            <div className="text-[11.5px] font-bold text-foreground">
              Sanitize Metadata &amp; Hidden Data
            </div>
            <div className="text-[9.5px] text-muted-foreground">
              Strips Author, XMP XML, Comments, Bookmarks &amp; Thumbnails
            </div>
          </div>
          <input
            type="checkbox"
            checked={redactOptions.sanitizeMetadata !== false}
            onChange={(e) => patch({ sanitizeMetadata: e.target.checked })}
            className="h-4 w-4 accent-[#ff5500] shrink-0 cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <div className="flex items-center gap-1.5">
            <Lock className="h-3 w-3 text-muted-foreground" />
            <span className="text-[11.5px] font-bold text-foreground">
              Flatten All Pages (Maximum Security)
            </span>
          </div>
          <input
            type="checkbox"
            checked={Boolean(redactOptions.flattenAllPages)}
            onChange={(e) => patch({ flattenAllPages: e.target.checked })}
            className="h-4 w-4 accent-[#ff5500] shrink-0 cursor-pointer"
          />
        </label>
      </div>

      {/* 5. ACTIVE REDACTIONS LIST */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
            <ShieldAlert className="h-3.5 w-3.5 text-red-500" />
            <span>Marked Areas ({redactions.length})</span>
          </div>
          {redactions.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setRedactions([]);
                setRedactSelectedId(null);
              }}
              className="text-[10.5px] font-bold text-red-500 hover:underline cursor-pointer"
            >
              Clear All
            </button>
          )}
        </div>

        {redactions.length === 0 ? (
          <p className="text-[11px] text-muted-foreground">
            Draw boxes directly on the PDF page, search text, or click a PII chip above.
          </p>
        ) : (
          <div className="max-h-40 overflow-y-auto custom-scrollbar space-y-1">
            {redactions.map((r, idx) => (
              <div
                key={r.id}
                onClick={() => {
                  setRedactCurrentPage(r.pageNumber);
                  setRedactSelectedId(r.id);
                }}
                className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card hover:border-[#ff5500] px-2.5 py-1.5 text-[11px] cursor-pointer"
              >
                <div className="min-w-0 truncate">
                  <span className="font-mono font-extrabold text-[#ff5500] mr-1.5">
                    P.{r.pageNumber}
                  </span>
                  <span className="font-bold text-foreground">
                    {r.reason || `Area #${idx + 1}`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setRedactions((prev) => prev.filter((x) => x.id !== r.id));
                  }}
                  className="text-muted-foreground hover:text-red-500 cursor-pointer shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
