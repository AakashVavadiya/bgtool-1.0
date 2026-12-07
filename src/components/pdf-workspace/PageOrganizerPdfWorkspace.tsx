// Interactive Visual Page Organizer Studio powering:
// 1) Rearrange PDF Pages (drag-and-drop reorder, rotate, duplicate, blank page insert, reverse/custom order)
// 2) Remove PDF Pages (click-to-delete overlays, Auto-Detect Blank Pages, range sync, safety guard)
// 3) Extract PDF Pages (click-to-extract, range sync, Single PDF vs Separate PDFs ZIP, reverse order)
// Includes a shared Full-Page High-DPI Inspection Lightbox across all 3 tools.
import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  FileOutput,
  FilePlus2,
  FileX,
  GripVertical,
  Loader2,
  Package,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { getPdfJs, renderPdfPage } from "@/lib/pdf-preview";

export type PageOrganizerMode = "rearrange" | "remove" | "extract";

export interface OrganizerPageCardItem {
  id: string;
  /** 1-indexed original page number; 0 = inserted blank page */
  sourcePage: number;
  /** Additional rotation in degrees (0, 90, 180, 270) */
  rotationDelta: number;
}

export interface PageOrganizerWorkspaceProps {
  mode: PageOrganizerMode;
  activeFile: {
    id?: string | undefined;
    name: string;
    size: number;
    buffer: ArrayBuffer;
    pageCount?: number | undefined;
  } | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  // Rearrange state
  orgItems: OrganizerPageCardItem[];
  setOrgItems: React.Dispatch<React.SetStateAction<OrganizerPageCardItem[]>>;
  // Remove / Extract shared selection state (1-indexed original page numbers)
  orgSelectedPages: number[];
  setOrgSelectedPages: React.Dispatch<React.SetStateAction<number[]>>;
  orgRangeInput: string;
  setOrgRangeInput: React.Dispatch<React.SetStateAction<string>>;
  // Extract-specific options
  extractOutputMode: "single-pdf" | "separate-pdfs";
  setExtractOutputMode: React.Dispatch<React.SetStateAction<"single-pdf" | "separate-pdfs">>;
  extractReverseOrder: boolean;
  setExtractReverseOrder: React.Dispatch<React.SetStateAction<boolean>>;
}

function pagesToRangeStr(pages: number[]): string {
  if (!pages || pages.length === 0) return "";
  const sorted = Array.from(new Set(pages)).sort((a, b) => a - b);
  if (sorted.length === 0) return "";
  const ranges: string[] = [];
  let start = sorted[0]!;
  let prev = sorted[0]!;
  for (let i = 1; i < sorted.length; i++) {
    const curr = sorted[i]!;
    if (curr === prev + 1) {
      prev = curr;
    } else {
      ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
      start = curr;
      prev = curr;
    }
  }
  ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
  return ranges.join(", ");
}

function parseOrderedPages(input: string, totalPages: number, preserveOrder: boolean): number[] {
  const out: number[] = [];
  const seen = new Set<number>();
  const parts = input.split(",").map((s) => s.trim()).filter(Boolean);
  for (const part of parts) {
    if (part.includes("-")) {
      const [sRaw, eRaw] = part.split("-").map((s) => parseInt(s.trim(), 10));
      if (!Number.isFinite(sRaw) || !Number.isFinite(eRaw)) continue;
      const step = sRaw! <= eRaw! ? 1 : -1;
      for (let p = sRaw!; step > 0 ? p <= eRaw! : p >= eRaw!; p += step) {
        if (p >= 1 && p <= totalPages) {
          if (preserveOrder || !seen.has(p)) {
            out.push(p);
            seen.add(p);
          }
        }
      }
    } else {
      const p = parseInt(part, 10);
      if (Number.isFinite(p) && p >= 1 && p <= totalPages) {
        if (preserveOrder || !seen.has(p)) {
          out.push(p);
          seen.add(p);
        }
      }
    }
  }
  return preserveOrder ? out : out.sort((a, b) => a - b);
}

/**
 * Detect blank pages in a PDF using pdfjs-dist text check + low-res pixel luminance scan
 */
async function scanBlankPdfPages(buffer: ArrayBuffer, totalPages: number): Promise<number[]> {
  const pdfjs = await getPdfJs();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer.slice(0)) }).promise;
  const blanks: number[] = [];
  const limit = Math.min(doc.numPages, Math.max(totalPages, 1), 80);

  for (let p = 1; p <= limit; p++) {
    try {
      const page = await doc.getPage(p);
      const tc = await page.getTextContent();
      const hasText = tc.items.some(
        (item: any) => typeof item?.str === "string" && item.str.trim().length > 0
      );
      if (hasText) continue;

      const vp = page.getViewport({ scale: 0.25 });
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(8, Math.round(vp.width));
      canvas.height = Math.max(8, Math.round(vp.height));
      const ctx = canvas.getContext("2d");
      if (!ctx) continue;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp } as any).promise;

      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let nonWhite = 0;
      const totalPx = canvas.width * canvas.height;
      for (let i = 0; i < imgData.length; i += 4) {
        if (imgData[i]! < 245 || imgData[i + 1]! < 245 || imgData[i + 2]! < 245) {
          nonWhite++;
        }
      }
      if (nonWhite / Math.max(1, totalPx) < 0.004) {
        blanks.push(p);
      }
    } catch {
      // skip unreadable page
    }
  }
  return blanks;
}

/**
 * LEFT WIDE INTERACTIVE GRID PANEL + FULL-PAGE INSPECTION LIGHTBOX
 */
export function PageOrganizerGridPanel({
  mode,
  activeFile,
  fileInputRef,
  orgItems,
  setOrgItems,
  orgSelectedPages,
  setOrgSelectedPages,
  setOrgRangeInput,
}: PageOrganizerWorkspaceProps) {
  const totalPages = Math.max(1, activeFile?.pageCount || 1);
  const allPages = useMemo(() => Array.from({ length: totalPages }, (_, i) => i + 1), [totalPages]);

  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);
  const [isScanningBlanks, setIsScanningBlanks] = useState<boolean>(false);
  const [scanMessage, setScanMessage] = useState<string | null>(null);

  // Full-Page Lightbox Inspector
  const [inspectPageNum, setInspectPageNum] = useState<number | null>(null);
  const [inspectImageUrl, setInspectImageUrl] = useState<string | null>(null);
  const [inspectLoading, setInspectLoading] = useState<boolean>(false);

  // Load page thumbnails asynchronously
  useEffect(() => {
    if (!activeFile?.buffer) return;
    let alive = true;
    setThumbs({});
    const load = async () => {
      const limit = Math.min(totalPages, 60);
      for (let p = 1; p <= limit; p++) {
        if (!alive) return;
        try {
          const res = await renderPdfPage(activeFile.buffer, p, 0.45);
          if (!alive) return;
          setThumbs((prev) => ({ ...prev, [p]: res.dataUrl }));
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

  // Load high-res image for full-page lightbox
  useEffect(() => {
    if (!inspectPageNum || !activeFile?.buffer || inspectPageNum === 0) {
      setInspectImageUrl(null);
      return;
    }
    let alive = true;
    setInspectLoading(true);
    renderPdfPage(activeFile.buffer, inspectPageNum, 1.9)
      .then((res) => {
        if (alive) {
          setInspectImageUrl(res.dataUrl);
          setInspectLoading(false);
        }
      })
      .catch(() => {
        if (alive) setInspectLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [inspectPageNum, activeFile?.id, activeFile?.buffer]);

  // Lightbox keyboard navigation
  useEffect(() => {
    if (inspectPageNum === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInspectPageNum(null);
      else if (e.key === "ArrowLeft" && inspectPageNum > 1) setInspectPageNum(inspectPageNum - 1);
      else if (e.key === "ArrowRight" && inspectPageNum < totalPages) setInspectPageNum(inspectPageNum + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [inspectPageNum, totalPages]);

  // Sync selection helper (Remove / Extract)
  const applySelection = (nextPages: number[]) => {
    const clean = Array.from(new Set(nextPages))
      .filter((p) => p >= 1 && p <= totalPages)
      .sort((a, b) => a - b);
    setOrgSelectedPages(clean);
    setOrgRangeInput(pagesToRangeStr(clean));
  };

  const togglePageSelection = (pageNum: number) => {
    if (orgSelectedPages.includes(pageNum)) {
      applySelection(orgSelectedPages.filter((p) => p !== pageNum));
    } else {
      applySelection([...orgSelectedPages, pageNum]);
    }
  };

  // Rearrange helpers
  const moveCard = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || toIdx < 0 || toIdx >= orgItems.length) return;
    setOrgItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      if (moved) next.splice(toIdx, 0, moved);
      return next;
    });
  };

  const rotateCard = (idx: number) => {
    setOrgItems((prev) =>
      prev.map((it, i) =>
        i === idx ? { ...it, rotationDelta: (it.rotationDelta + 90) % 360 } : it
      )
    );
  };

  const duplicateCard = (idx: number) => {
    setOrgItems((prev) => {
      const target = prev[idx];
      if (!target) return prev;
      const copy: OrganizerPageCardItem = {
        ...target,
        id: `dup-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      };
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
  };

  const removeCard = (idx: number) => {
    setOrgItems((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== idx)));
  };

  const insertBlankPage = () => {
    setOrgItems((prev) => [
      ...prev,
      {
        id: `blank-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sourcePage: 0,
        rotationDelta: 0,
      },
    ]);
  };

  // Auto-detect blank pages (Remove mode)
  const handleDetectBlankPages = async () => {
    if (!activeFile?.buffer) return;
    setIsScanningBlanks(true);
    setScanMessage(null);
    try {
      const blanks = await scanBlankPdfPages(activeFile.buffer, totalPages);
      if (blanks.length === 0) {
        setScanMessage("No completely blank pages detected in this PDF.");
      } else if (blanks.length >= totalPages) {
        setScanMessage("All pages appear blank — please manually pick which pages to remove.");
      } else {
        applySelection(blanks);
        setScanMessage(
          `Auto-selected ${blanks.length} blank page${blanks.length === 1 ? "" : "s"} (${pagesToRangeStr(blanks)}) for removal!`
        );
      }
      setTimeout(() => setScanMessage(null), 5000);
    } finally {
      setIsScanningBlanks(false);
    }
  };

  const headerTitle =
    mode === "rearrange"
      ? `DRAG & DROP PAGE ORGANIZER (${orgItems.length} ${orgItems.length === 1 ? "PAGE" : "PAGES"})`
      : mode === "remove"
        ? `CLICK PAGES TO REMOVE (${orgSelectedPages.length} OF ${totalPages} MARKED)`
        : `SELECT PAGES TO EXTRACT (${orgSelectedPages.length} OF ${totalPages} SELECTED)`;

  const headerSubtitle =
    mode === "rearrange"
      ? "Drag any thumbnail to reorder, or use card buttons to rotate, duplicate, delete, or inspect full page"
      : mode === "remove"
        ? "Click thumbnails to mark unwanted pages for deletion — remaining pages stay untouched"
        : "Click thumbnails to pick the exact pages you want to extract into a new PDF or ZIP";

  return (
    <div className="flex flex-col gap-3">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full inline-block ${
                mode === "remove" ? "bg-red-500" : "bg-[#ff5500]"
              }`}
            />
            <h3 className="font-display font-extrabold uppercase text-xs sm:text-sm tracking-wider text-foreground">
              {headerTitle}
            </h3>
          </div>
          <p className="text-[11px] text-muted-foreground pl-4.5">{headerSubtitle}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {mode === "rearrange" && (
            <button
              type="button"
              onClick={insertBlankPage}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card hover:bg-secondary px-3 py-1.5 text-xs font-bold text-foreground transition cursor-pointer"
            >
              <FilePlus2 className="h-3.5 w-3.5 text-[#ff5500]" />
              <span>+ Blank Page</span>
            </button>
          )}

          {mode === "remove" && (
            <button
              type="button"
              disabled={isScanningBlanks}
              onClick={handleDetectBlankPages}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#ff5500]/40 bg-[#ff5500]/10 hover:bg-[#ff5500]/20 px-3 py-1.5 text-xs font-extrabold text-[#ff5500] transition cursor-pointer disabled:opacity-50"
            >
              {isScanningBlanks ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>Auto-Detect Blank Pages</span>
            </button>
          )}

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

      {/* Quick Filter Strip (Remove & Extract modes) */}
      {mode !== "rearrange" && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {mode === "extract" && (
              <button
                type="button"
                onClick={() => applySelection(allPages)}
                className="rounded-full border border-border bg-card hover:bg-secondary px-3 py-1 text-[11px] font-bold text-foreground cursor-pointer transition"
              >
                Select All
              </button>
            )}
            <button
              type="button"
              onClick={() => applySelection([])}
              className="rounded-full border border-border bg-card hover:bg-secondary px-3 py-1 text-[11px] font-bold text-muted-foreground hover:text-foreground cursor-pointer transition"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => applySelection(allPages.filter((p) => p % 2 === 1))}
              className="rounded-full border border-border bg-card hover:bg-secondary px-3 py-1 text-[11px] font-bold text-muted-foreground hover:text-foreground cursor-pointer transition"
            >
              Odd Pages
            </button>
            <button
              type="button"
              onClick={() => applySelection(allPages.filter((p) => p % 2 === 0))}
              className="rounded-full border border-border bg-card hover:bg-secondary px-3 py-1 text-[11px] font-bold text-muted-foreground hover:text-foreground cursor-pointer transition"
            >
              Even Pages
            </button>
            <button
              type="button"
              onClick={() =>
                applySelection(allPages.filter((p) => !orgSelectedPages.includes(p)))
              }
              className="rounded-full border border-border bg-card hover:bg-secondary px-3 py-1 text-[11px] font-bold text-muted-foreground hover:text-foreground cursor-pointer transition"
            >
              Invert Selection
            </button>
          </div>

          <div className="text-[11px] font-mono font-bold text-muted-foreground">
            {mode === "remove" ? (
              <>
                Keeping{" "}
                <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">
                  {Math.max(0, totalPages - orgSelectedPages.length)}
                </span>{" "}
                of {totalPages} pages
              </>
            ) : (
              <>
                Extracting{" "}
                <span className="text-[#ff5500] font-extrabold">{orgSelectedPages.length}</span> of{" "}
                {totalPages} pages
              </>
            )}
          </div>
        </div>
      )}

      {scanMessage && (
        <div className="rounded-xl border border-[#ff5500]/30 bg-[#ff5500]/10 px-3 py-2 text-xs font-bold text-[#ff5500] flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          <span>{scanMessage}</span>
        </div>
      )}

      {/* ==================== THUMBNAIL GRID ==================== */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 max-h-[600px] overflow-y-auto custom-scrollbar p-1">
        {mode === "rearrange"
          ? orgItems.map((item, idx) => {
              const isDragged = dragIdx === idx;
              const isDropTarget = overIdx === idx && dragIdx !== null && dragIdx !== idx;
              const isMoved = item.sourcePage > 0 && item.sourcePage !== idx + 1;

              return (
                <div
                  key={item.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", String(idx));
                    e.dataTransfer.effectAllowed = "move";
                    setDragIdx(idx);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragIdx !== null && dragIdx !== idx) setOverIdx(idx);
                  }}
                  onDragLeave={() => {
                    if (overIdx === idx) setOverIdx(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragIdx !== null && dragIdx !== idx) {
                      moveCard(dragIdx, idx);
                    }
                    setDragIdx(null);
                    setOverIdx(null);
                  }}
                  onDragEnd={() => {
                    setDragIdx(null);
                    setOverIdx(null);
                  }}
                  className={`group relative flex flex-col rounded-2xl border-2 p-2 transition-all select-none cursor-grab active:cursor-grabbing ${
                    isDragged
                      ? "opacity-35 scale-95 border-dashed border-[#ff5500]"
                      : isDropTarget
                        ? "border-[#ff5500] ring-4 ring-[#ff5500]/30 scale-[1.03] bg-[#ff5500]/8 shadow-xl"
                        : "border-border bg-card hover:border-[#ff5500]/60 hover:shadow-md"
                  }`}
                >
                  {/* Position Pill + Drag Grip */}
                  <div className="flex items-center justify-between mb-1.5 px-0.5">
                    <div className="flex items-center gap-1">
                      <GripVertical className="h-3.5 w-3.5 text-muted-foreground group-hover:text-[#ff5500]" />
                      <span className="rounded-md bg-[#ff5500] text-white px-1.5 py-0.5 text-[10px] font-black leading-none">
                        #{idx + 1}
                      </span>
                      {item.sourcePage === 0 ? (
                        <span className="rounded bg-secondary px-1.5 py-0.5 text-[9px] font-bold text-muted-foreground">
                          Blank
                        </span>
                      ) : isMoved ? (
                        <span className="text-[9px] font-bold text-[#ff5500]">
                          was p.{item.sourcePage}
                        </span>
                      ) : null}
                    </div>
                    {item.rotationDelta !== 0 && (
                      <span className="rounded bg-black/80 text-white px-1 py-0.5 text-[9px] font-mono font-bold">
                        {item.rotationDelta}°
                      </span>
                    )}
                  </div>

                  {/* Thumbnail Sheet */}
                  <div className="relative aspect-[1/1.38] w-full rounded-xl overflow-hidden bg-white border border-border/70 flex items-center justify-center shadow-2xs">
                    {item.sourcePage === 0 ? (
                      <div className="flex flex-col items-center justify-center text-neutral-400 gap-1">
                        <FilePlus2 className="h-6 w-6 opacity-50" />
                        <span className="text-[10px] font-bold">Blank Page</span>
                      </div>
                    ) : thumbs[item.sourcePage] ? (
                      <img
                        src={thumbs[item.sourcePage]}
                        alt={`Page ${item.sourcePage}`}
                        draggable={false}
                        className="w-full h-full object-contain transition-transform duration-200 pointer-events-none"
                        style={{
                          transform: item.rotationDelta
                            ? `rotate(${item.rotationDelta}deg)`
                            : undefined,
                        }}
                      />
                    ) : (
                      <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                    )}

                    {/* Full-Page Inspect Button */}
                    {item.sourcePage > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setInspectPageNum(item.sourcePage);
                        }}
                        title="Full-Page Preview"
                        className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 rounded-lg bg-black/75 hover:bg-[#ff5500] text-white p-1.5 shadow transition cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Per-Card Action Strip */}
                  <div className="mt-2 flex items-center justify-between gap-0.5 pt-1 border-t border-border/60">
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={(e) => {
                          e.stopPropagation();
                          moveCard(idx, idx - 1);
                        }}
                        title="Move Left"
                        className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === orgItems.length - 1}
                        onClick={(e) => {
                          e.stopPropagation();
                          moveCard(idx, idx + 1);
                        }}
                        title="Move Right"
                        className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          rotateCard(idx);
                        }}
                        title="Rotate 90°"
                        className="p-1 rounded-lg text-muted-foreground hover:text-[#ff5500] hover:bg-[#ff5500]/10 cursor-pointer"
                      >
                        <RotateCw className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          duplicateCard(idx);
                        }}
                        title="Duplicate Page"
                        className="p-1 rounded-lg text-muted-foreground hover:text-[#ff5500] hover:bg-[#ff5500]/10 cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={orgItems.length <= 1}
                        onClick={(e) => {
                          e.stopPropagation();
                          removeCard(idx);
                        }}
                        title="Delete Page"
                        className="p-1 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-500/10 disabled:opacity-25 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          : allPages.map((pageNum) => {
              const isSelected = orgSelectedPages.includes(pageNum);
              const extractOrderIdx = isSelected ? orgSelectedPages.indexOf(pageNum) + 1 : 0;

              return (
                <div
                  key={pageNum}
                  onClick={() => togglePageSelection(pageNum)}
                  className={`group relative flex flex-col rounded-2xl border-2 p-2 transition-all cursor-pointer select-none ${
                    mode === "remove"
                      ? isSelected
                        ? "border-red-500 bg-red-500/8 ring-2 ring-red-500/25 shadow-md"
                        : "border-border bg-card hover:border-red-400/60 hover:shadow-sm"
                      : isSelected
                        ? "border-[#ff5500] bg-[#ff5500]/8 ring-2 ring-[#ff5500]/25 shadow-md"
                        : "border-border bg-card hover:border-[#ff5500]/60 opacity-80 hover:opacity-100"
                  }`}
                >
                  {/* Top Badge Row */}
                  <div className="flex items-center justify-between mb-1.5 px-0.5">
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-black leading-none ${
                        mode === "remove"
                          ? isSelected
                            ? "bg-red-500 text-white"
                            : "bg-secondary text-foreground"
                          : isSelected
                            ? "bg-[#ff5500] text-white"
                            : "bg-secondary text-foreground"
                      }`}
                    >
                      Page {pageNum}
                    </span>

                    {mode === "remove" ? (
                      isSelected ? (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-red-500 text-white px-2 py-0.5 text-[9px] font-black uppercase">
                          <Trash2 className="h-2.5 w-2.5" />
                          Remove
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                          Keep
                        </span>
                      )
                    ) : isSelected ? (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-[#ff5500] text-white px-2 py-0.5 text-[9px] font-black">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                        #{extractOrderIdx}
                      </span>
                    ) : (
                      <span className="h-4 w-4 rounded-full border-2 border-border inline-block" />
                    )}
                  </div>

                  {/* Thumbnail Sheet */}
                  <div className="relative aspect-[1/1.38] w-full rounded-xl overflow-hidden bg-white border border-border/70 flex items-center justify-center shadow-2xs">
                    {thumbs[pageNum] ? (
                      <img
                        src={thumbs[pageNum]}
                        alt={`Page ${pageNum}`}
                        draggable={false}
                        className={`w-full h-full object-contain transition-all pointer-events-none ${
                          mode === "remove" && isSelected ? "opacity-35 grayscale" : ""
                        }`}
                      />
                    ) : (
                      <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                    )}

                    {/* Bold Red Delete Overlay when marked in Remove mode */}
                    {mode === "remove" && isSelected && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-500/15 pointer-events-none">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-500 text-white shadow-lg">
                          <X className="h-6 w-6 stroke-[3]" />
                        </div>
                        <span className="mt-1.5 rounded-full bg-red-600 text-white px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider shadow">
                          Will Delete
                        </span>
                      </div>
                    )}

                    {/* Full-Page Inspect Button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setInspectPageNum(pageNum);
                      }}
                      title="Full-Page Preview"
                      className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 rounded-lg bg-black/75 hover:bg-[#ff5500] text-white p-1.5 shadow transition cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
      </div>

      {/* FULL-PAGE INSPECTION LIGHTBOX */}
      {inspectPageNum !== null &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[99995] flex flex-col bg-[#0e0e12]/95 text-white backdrop-blur-md"
            onClick={() => setInspectPageNum(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#141419] px-5 py-3"
            >
              <div className="flex items-center gap-3">
                <span className="font-display text-base font-black">
                  bg<span className="text-[#ff5500]">.</span> Page {inspectPageNum} of {totalPages}
                </span>
                <span className="hidden sm:inline text-xs text-neutral-400 truncate max-w-[260px]">
                  {activeFile?.name}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center rounded-xl border border-white/15 bg-white/5 p-0.5">
                  <button
                    type="button"
                    disabled={inspectPageNum <= 1}
                    onClick={() => setInspectPageNum((p) => (p && p > 1 ? p - 1 : 1))}
                    className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="px-2.5 text-xs font-mono font-bold">
                    {inspectPageNum} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={inspectPageNum >= totalPages}
                    onClick={() =>
                      setInspectPageNum((p) => (p && p < totalPages ? p + 1 : totalPages))
                    }
                    className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                {mode !== "rearrange" && (
                  <button
                    type="button"
                    onClick={() => togglePageSelection(inspectPageNum)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-extrabold cursor-pointer transition ${
                      mode === "remove"
                        ? orgSelectedPages.includes(inspectPageNum)
                          ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                          : "bg-red-600 hover:bg-red-500 text-white"
                        : orgSelectedPages.includes(inspectPageNum)
                          ? "bg-white/15 hover:bg-white/25 text-white"
                          : "bg-[#ff5500] hover:bg-[#e04b00] text-white"
                    }`}
                  >
                    {mode === "remove"
                      ? orgSelectedPages.includes(inspectPageNum)
                        ? "Keep This Page"
                        : "Mark for Removal"
                      : orgSelectedPages.includes(inspectPageNum)
                        ? "Remove from Selection"
                        : "Select for Extraction"}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setInspectPageNum(null)}
                  className="inline-flex items-center gap-1 rounded-xl bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
                >
                  <X className="h-4 w-4" />
                  <span>Close</span>
                </button>
              </div>
            </div>

            <div
              onClick={(e) => e.stopPropagation()}
              className="flex-1 overflow-auto p-6 flex items-start justify-center"
            >
              {inspectLoading ? (
                <div className="my-28 flex flex-col items-center gap-2 text-neutral-400">
                  <Loader2 className="h-8 w-8 animate-spin text-[#ff5500]" />
                  <span className="text-xs font-bold">Rendering Page {inspectPageNum}...</span>
                </div>
              ) : inspectImageUrl ? (
                <img
                  src={inspectImageUrl}
                  alt={`Full Page ${inspectPageNum}`}
                  className="max-w-[780px] w-full h-auto rounded-lg bg-white shadow-2xl border border-white/15"
                />
              ) : null}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

/**
 * RIGHT MODE-SPECIFIC SETTINGS SIDEBAR
 */
export function PageOrganizerSettingsPanel({
  mode,
  activeFile,
  orgItems,
  setOrgItems,
  orgSelectedPages,
  setOrgSelectedPages,
  orgRangeInput,
  setOrgRangeInput,
  extractOutputMode,
  setExtractOutputMode,
  extractReverseOrder,
  setExtractReverseOrder,
}: PageOrganizerWorkspaceProps) {
  const totalPages = Math.max(1, activeFile?.pageCount || 1);
  const [customOrderText, setCustomOrderText] = useState<string>("");

  const resetRearrangeOrder = () => {
    setOrgItems(
      Array.from({ length: totalPages }, (_, i) => ({
        id: `pg-${i + 1}`,
        sourcePage: i + 1,
        rotationDelta: 0,
      }))
    );
    setCustomOrderText("");
  };

  if (mode === "rearrange") {
    const movedCount = orgItems.filter(
      (it, idx) => it.sourcePage > 0 && it.sourcePage !== idx + 1
    ).length;
    const rotatedCount = orgItems.filter((it) => it.rotationDelta !== 0).length;
    const blankCount = orgItems.filter((it) => it.sourcePage === 0).length;

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-muted-foreground">
            <ArrowUpDown className="h-3.5 w-3.5 text-[#ff5500]" />
            <span>Rearrange Controls</span>
          </div>
          <button
            type="button"
            onClick={resetRearrangeOrder}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground hover:text-[#ff5500] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset Order</span>
          </button>
        </div>

        {/* Summary Metrics */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl border border-border bg-secondary/35 p-2.5 text-center">
            <div className="text-lg font-black text-foreground">{orgItems.length}</div>
            <div className="text-[10px] font-bold text-muted-foreground">Output Pages</div>
          </div>
          <div className="rounded-2xl border border-border bg-secondary/35 p-2.5 text-center">
            <div className="text-lg font-black text-[#ff5500]">{movedCount}</div>
            <div className="text-[10px] font-bold text-muted-foreground">Moved</div>
          </div>
          <div className="rounded-2xl border border-border bg-secondary/35 p-2.5 text-center">
            <div className="text-lg font-black text-foreground">{rotatedCount + blankCount}</div>
            <div className="text-[10px] font-bold text-muted-foreground">Rot / Blank</div>
          </div>
        </div>

        {/* Quick Reorder Presets */}
        <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2.5">
          <label className="text-xs font-extrabold text-foreground block">Quick Reorder</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setOrgItems((prev) => [...prev].reverse())}
              className="rounded-xl border border-border bg-card hover:border-[#ff5500] px-3 py-2 text-xs font-bold text-foreground transition cursor-pointer"
            >
              Reverse Order ({totalPages} → 1)
            </button>
            <button
              type="button"
              onClick={resetRearrangeOrder}
              className="rounded-xl border border-border bg-card hover:border-[#ff5500] px-3 py-2 text-xs font-bold text-foreground transition cursor-pointer"
            >
              Original (1 → {totalPages})
            </button>
            <button
              type="button"
              onClick={() =>
                setOrgItems((prev) => [
                  ...prev.filter((_, i) => i % 2 === 0),
                  ...prev.filter((_, i) => i % 2 === 1),
                ])
              }
              className="rounded-xl border border-border bg-card hover:border-[#ff5500] px-3 py-2 text-xs font-bold text-foreground transition cursor-pointer"
            >
              Odd Pages First
            </button>
            <button
              type="button"
              onClick={() =>
                setOrgItems((prev) => [
                  ...prev.filter((_, i) => i % 2 === 1),
                  ...prev.filter((_, i) => i % 2 === 0),
                ])
              }
              className="rounded-xl border border-border bg-card hover:border-[#ff5500] px-3 py-2 text-xs font-bold text-foreground transition cursor-pointer"
            >
              Even Pages First
            </button>
          </div>
        </div>

        {/* Manual Custom Sequence Input */}
        <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2">
          <label className="text-xs font-extrabold text-foreground block">
            Custom Page Sequence
          </label>
          <p className="text-[11px] text-muted-foreground">
            Type an exact order like <span className="font-mono font-bold">3, 1, 2</span> or{" "}
            <span className="font-mono font-bold">{totalPages}-1</span> (duplicates allowed).
          </p>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={customOrderText}
              onChange={(e) => setCustomOrderText(e.target.value)}
              placeholder={`e.g. ${totalPages}, 1-${Math.max(1, totalPages - 1)}`}
              className="flex-1 rounded-xl border border-border bg-background px-3 py-2 text-xs font-mono font-bold text-foreground outline-none focus:border-[#ff5500]"
            />
            <button
              type="button"
              onClick={() => {
                const seq = parseOrderedPages(customOrderText, totalPages, true);
                if (seq.length === 0) return;
                setOrgItems(
                  seq.map((p, idx) => ({
                    id: `seq-${idx}-${p}-${Date.now()}`,
                    sourcePage: p,
                    rotationDelta: 0,
                  }))
                );
              }}
              className="rounded-xl bg-[#0a0a0a] hover:bg-[#1f1f1f] text-white dark:bg-white dark:text-black px-3 py-2 text-xs font-extrabold cursor-pointer"
            >
              Apply
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (mode === "remove") {
    const keepCount = Math.max(0, totalPages - orgSelectedPages.length);
    const isInvalidAllRemoved = orgSelectedPages.length >= totalPages;

    return (
      <div className="space-y-4">
        <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-muted-foreground">
          <FileX className="h-3.5 w-3.5 text-red-500" />
          <span>Remove Pages Settings</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl border border-red-500/30 bg-red-500/8 p-3 text-center">
            <div className="text-xl font-black text-red-600 dark:text-red-400">
              {orgSelectedPages.length}
            </div>
            <div className="text-[10px] font-bold text-muted-foreground">Pages to Remove</div>
          </div>
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/8 p-3 text-center">
            <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">
              {keepCount}
            </div>
            <div className="text-[10px] font-bold text-muted-foreground">Pages Remaining</div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2">
          <label className="text-xs font-extrabold text-foreground block">
            Pages to Delete (Range)
          </label>
          <input
            type="text"
            value={orgRangeInput}
            onChange={(e) => {
              const raw = e.target.value;
              setOrgRangeInput(raw);
              setOrgSelectedPages(parseOrderedPages(raw, totalPages, false));
            }}
            placeholder={`e.g. 1, 3-${Math.max(3, Math.min(5, totalPages))}`}
            className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-xs font-mono font-bold text-foreground outline-none focus:border-red-500"
          />
          <div className="flex flex-wrap gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setOrgSelectedPages([1]);
                setOrgRangeInput("1");
              }}
              className="rounded-lg border border-border bg-card hover:border-red-400 px-2.5 py-1 text-[10px] font-bold cursor-pointer"
            >
              First Page
            </button>
            <button
              type="button"
              onClick={() => {
                setOrgSelectedPages([totalPages]);
                setOrgRangeInput(String(totalPages));
              }}
              className="rounded-lg border border-border bg-card hover:border-red-400 px-2.5 py-1 text-[10px] font-bold cursor-pointer"
            >
              Last Page
            </button>
            <button
              type="button"
              onClick={() => {
                setOrgSelectedPages([]);
                setOrgRangeInput("");
              }}
              className="rounded-lg border border-border bg-card hover:border-foreground px-2.5 py-1 text-[10px] font-bold cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>

        {isInvalidAllRemoved && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs font-bold text-red-600 dark:text-red-400">
            You cannot remove every page in the PDF. Deselect at least 1 page to keep.
          </div>
        )}
      </div>
    );
  }

  // EXTRACT PDF PAGES SETTINGS
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-muted-foreground">
        <FileOutput className="h-3.5 w-3.5 text-[#ff5500]" />
        <span>Extract Pages Settings</span>
      </div>

      <div className="rounded-2xl border border-[#ff5500]/30 bg-[#ff5500]/8 p-3 flex items-center justify-between">
        <div>
          <div className="text-xs font-extrabold text-foreground">Selected for Extraction</div>
          <div className="text-[10px] text-muted-foreground">
            Original document remains unchanged
          </div>
        </div>
        <div className="text-xl font-black text-[#ff5500]">
          {orgSelectedPages.length} <span className="text-xs text-muted-foreground">/ {totalPages}</span>
        </div>
      </div>

      {/* Page Range Input */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2">
        <label className="text-xs font-extrabold text-foreground block">
          Pages to Extract (Range)
        </label>
        <input
          type="text"
          value={orgRangeInput}
          onChange={(e) => {
            const raw = e.target.value;
            setOrgRangeInput(raw);
            setOrgSelectedPages(parseOrderedPages(raw, totalPages, false));
          }}
          placeholder={`e.g. 1-${Math.min(3, totalPages)}, ${totalPages}`}
          className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-xs font-mono font-bold text-foreground outline-none focus:border-[#ff5500]"
        />
        <div className="flex flex-wrap gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => {
              const half = Math.max(1, Math.ceil(totalPages / 2));
              const list = Array.from({ length: half }, (_, i) => i + 1);
              setOrgSelectedPages(list);
              setOrgRangeInput(pagesToRangeStr(list));
            }}
            className="rounded-lg border border-border bg-card hover:border-[#ff5500] px-2.5 py-1 text-[10px] font-bold cursor-pointer"
          >
            First Half
          </button>
          <button
            type="button"
            onClick={() => {
              const start = Math.max(1, Math.ceil(totalPages / 2) + 1);
              const list =
                start <= totalPages
                  ? Array.from({ length: totalPages - start + 1 }, (_, i) => start + i)
                  : [totalPages];
              setOrgSelectedPages(list);
              setOrgRangeInput(pagesToRangeStr(list));
            }}
            className="rounded-lg border border-border bg-card hover:border-[#ff5500] px-2.5 py-1 text-[10px] font-bold cursor-pointer"
          >
            Second Half
          </button>
          <button
            type="button"
            onClick={() => {
              setOrgSelectedPages([]);
              setOrgRangeInput("");
            }}
            className="rounded-lg border border-border bg-card hover:border-foreground px-2.5 py-1 text-[10px] font-bold cursor-pointer"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Output Mode */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>Extraction Mode</span>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setExtractOutputMode("single-pdf")}
            className={`w-full rounded-xl border p-3 text-left transition cursor-pointer ${
              extractOutputMode === "single-pdf"
                ? "border-[#ff5500] bg-[#ff5500]/10"
                : "border-border bg-card hover:border-foreground/30"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-foreground">
                Merge into Single PDF
              </span>
              {extractOutputMode === "single-pdf" && (
                <Check className="h-4 w-4 text-[#ff5500] stroke-[2.8]" />
              )}
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              Combines all {orgSelectedPages.length || "selected"} pages into one new PDF document.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setExtractOutputMode("separate-pdfs")}
            className={`w-full rounded-xl border p-3 text-left transition cursor-pointer ${
              extractOutputMode === "separate-pdfs"
                ? "border-[#ff5500] bg-[#ff5500]/10"
                : "border-border bg-card hover:border-foreground/30"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-foreground">
                <Package className="h-3.5 w-3.5 text-[#ff5500]" />
                <span>Separate PDF per Page (ZIP)</span>
              </span>
              {extractOutputMode === "separate-pdfs" && (
                <Check className="h-4 w-4 text-[#ff5500] stroke-[2.8]" />
              )}
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              Exports each selected page as its own individual PDF bundled in a ZIP archive.
            </p>
          </button>
        </div>

        <label className="flex items-center justify-between gap-2 pt-1 cursor-pointer">
          <span className="text-xs font-bold text-foreground">Reverse extracted page order</span>
          <input
            type="checkbox"
            checked={extractReverseOrder}
            onChange={(e) => setExtractReverseOrder(e.target.checked)}
            className="h-4 w-4 accent-[#ff5500] rounded cursor-pointer"
          />
        </label>
      </div>
    </div>
  );
}
