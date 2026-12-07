// Dedicated Interactive Preview + Settings Studios for:
// 1. PDF Overlay (PdfOverlayPreviewPanel / PdfOverlaySettingsPanel)
// 2. Pages per Sheet (PagesPerSheetPreviewPanel / PagesPerSheetSettingsPanel)
// 3. Halve PDF Pages (HalvePdfPreviewPanel / HalvePdfSettingsPanel)
// 4. Rasterize PDF (RasterizePdfPreviewPanel / RasterizePdfSettingsPanel)
import { ThemedSelect } from "@/components/ui/ThemedSelect";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { PDFDocument } from "pdf-lib";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crosshair,
  Eye,
  EyeOff,
  FilePlus,
  FileText,
  Grid,
  Grid2x2,
  Image as ImageIcon,
  Layers,
  Loader2,
  Move,
  Plus,
  RotateCcw,
  Scissors,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { renderPdfPage } from "@/lib/pdf-preview";
import {
  computeOverlayPlacement,
  DEFAULT_HALVE_PDF_OPTIONS,
  DEFAULT_PAGES_PER_SHEET_OPTIONS,
  DEFAULT_PDF_OVERLAY_OPTIONS,
  DEFAULT_RASTERIZE_PDF_OPTIONS,
  getNUpSlotCoordinates,
  parseLayoutPageRange,
  resolveNUpGrid,
  resolveOverlayPageForBasePage,
  shouldHalvePage,
  type HalvePdfOptions,
  type NUpFlowOrder,
  type NUpOrientation,
  type NUpSheetSize,
  type OverlayLayerItem,
  type PagesPerSheetCount,
  type PagesPerSheetOptions,
  type PdfOverlayAlign,
  type PdfOverlayFitMode,
  type PdfOverlayOptions,
  type PdfOverlayPageMode,
  type PdfOverlayPositionMode,
  type RasterizeColorMode,
  type RasterizeDpi,
  type RasterizePdfOptions,
} from "@/lib/pdf-layout-engines";

interface UploadedPdfLite {
  id: string;
  name: string;
  size: number;
  buffer: ArrayBuffer;
  pageCount?: number | undefined;
}

// ============================================================================
// 1. MULTI-LAYER PDF & IMAGE OVERLAY STUDIO
// ============================================================================

export interface PdfOverlayStudioProps {
  files: UploadedPdfLite[];
  setFiles: React.Dispatch<React.SetStateAction<any[]>>;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  overlayOptions: PdfOverlayOptions;
  setOverlayOptions: React.Dispatch<React.SetStateAction<PdfOverlayOptions>>;
  overlayLayers: OverlayLayerItem[];
  setOverlayLayers: React.Dispatch<React.SetStateAction<OverlayLayerItem[]>>;
  selectedOverlayLayerId: string | null;
  setSelectedOverlayLayerId: React.Dispatch<React.SetStateAction<string | null>>;
}

const ALIGN_GRID: Array<{ id: PdfOverlayAlign; label: string }> = [
  { id: "top-left", label: "TL" },
  { id: "top-center", label: "TC" },
  { id: "top-right", label: "TR" },
  { id: "center-left", label: "CL" },
  { id: "center", label: "C" },
  { id: "center-right", label: "CR" },
  { id: "bottom-left", label: "BL" },
  { id: "bottom-center", label: "BC" },
  { id: "bottom-right", label: "BR" },
];

async function readFilesAsOverlayLayers(fileList: FileList | File[]): Promise<OverlayLayerItem[]> {
  const arr = Array.from(fileList);
  const created: OverlayLayerItem[] = [];

  for (const file of arr) {
    const isPdf =
      file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    const isImage =
      file.type.startsWith("image/") ||
      /\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name);
    if (!isPdf && !isImage) continue;

    const buffer = await file.arrayBuffer();
    const id = `ov-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    if (isPdf) {
      let pageCount = 1;
      try {
        const doc = await PDFDocument.load(buffer.slice(0), { ignoreEncryption: true });
        pageCount = Math.max(1, doc.getPageCount());
      } catch {
        pageCount = 1;
      }
      created.push({
        id,
        name: file.name,
        kind: "pdf",
        mimeType: "application/pdf",
        buffer,
        pageCount,
        visible: true,
        options: { ...DEFAULT_PDF_OVERLAY_OPTIONS },
      });
    } else {
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => resolve("");
        reader.readAsDataURL(file);
      });
      const dims = await new Promise<{ w: number; h: number }>((resolve) => {
        if (!dataUrl) {
          resolve({ w: 300, h: 300 });
          return;
        }
        const img = new Image();
        img.onload = () =>
          resolve({
            w: Math.max(1, img.naturalWidth || img.width || 300),
            h: Math.max(1, img.naturalHeight || img.height || 300),
          });
        img.onerror = () => resolve({ w: 300, h: 300 });
        img.src = dataUrl;
      });
      created.push({
        id,
        name: file.name,
        kind: "image",
        mimeType: file.type || "image/png",
        buffer,
        pageCount: 1,
        visible: true,
        previewDataUrl: dataUrl,
        naturalWidth: dims.w,
        naturalHeight: dims.h,
        options: {
          ...DEFAULT_PDF_OVERLAY_OPTIONS,
          fitMode: "fit",
          scalePercent: 35,
          opacity: 0.95,
        },
      });
    }
  }
  return created;
}

export function PdfOverlayPreviewPanel({
  files = [],
  fileInputRef,
  overlayLayers = [],
  setOverlayLayers,
  selectedOverlayLayerId,
  setSelectedOverlayLayerId,
}: PdfOverlayStudioProps) {
  const baseFile = files[0] || null;
  const baseTotal = Math.max(1, baseFile?.pageCount || 1);

  const [currentPage, setCurrentPage] = useState(1);
  const [baseUrl, setBaseUrl] = useState<string | null>(null);
  const [baseDimsPt, setBaseDimsPt] = useState<{ w: number; h: number }>({ w: 595.28, h: 841.89 });
  const [isLoading, setIsLoading] = useState(false);

  // Preview Zoom & Alignment Grid
  const [zoomPercent, setZoomPercent] = useState<number>(100);
  const [showGrid, setShowGrid] = useState<boolean>(false);

  // Rendered cache for PDF overlay layers keyed by `${layerId}:${ovPage}`
  const [renderedPdfLayers, setRenderedPdfLayers] = useState<
    Record<string, { dataUrl: string; ptW: number; ptH: number }>
  >({});

  // Interactive Drag-to-Position on Canvas
  const [draggingLayerId, setDraggingLayerId] = useState<string | null>(null);
  const dragOriginRef = useRef<{
    layerId: string;
    startClientX: number;
    startClientY: number;
    mode: PdfOverlayPositionMode;
    startX: number;
    startY: number;
    pxPerPtX: number;
    pxPerPtY: number;
  } | null>(null);

  const layerPickerRef = useRef<HTMLInputElement>(null);
  const safePage = Math.max(1, Math.min(baseTotal, currentPage));

  useEffect(() => {
    setCurrentPage(1);
  }, [baseFile?.id]);

  // Render active Base PDF page + capture real PDF point dimensions
  useEffect(() => {
    if (!baseFile?.buffer) {
      setBaseUrl(null);
      return;
    }
    let alive = true;
    setIsLoading(true);
    const renderScale = zoomPercent > 150 ? 2.0 : 1.45;
    Promise.all([
      renderPdfPage(baseFile.buffer, safePage, renderScale),
      PDFDocument.load(baseFile.buffer.slice(0), { ignoreEncryption: true })
        .then((doc) => {
          const pg = doc.getPage(Math.max(0, Math.min(doc.getPageCount() - 1, safePage - 1)));
          return pg ? pg.getSize() : { width: 595.28, height: 841.89 };
        })
        .catch(() => ({ width: 595.28, height: 841.89 })),
    ])
      .then(([res, ptSize]) => {
        if (!alive) return;
        setBaseUrl(res.dataUrl);
        setBaseDimsPt({
          w: Math.max(50, ptSize.width || 595.28),
          h: Math.max(50, ptSize.height || 841.89),
        });
        setIsLoading(false);
      })
      .catch(() => {
        if (alive) setIsLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [baseFile?.id, baseFile?.buffer, safePage, zoomPercent > 150]);

  // Resolve which overlay page each layer displays on `safePage`
  const resolvedLayers = useMemo(() => {
    return overlayLayers.map((layer) => {
      const ovPage = layer.visible
        ? resolveOverlayPageForBasePage(safePage, layer.pageCount, layer.options, baseTotal)
        : null;
      return { layer, ovPage };
    });
  }, [overlayLayers, safePage, baseTotal]);

  // Render needed PDF overlay pages
  const pdfRenderKey = resolvedLayers
    .filter((r) => r.layer.kind === "pdf" && r.ovPage)
    .map((r) => `${r.layer.id}:${r.ovPage}`)
    .join("|");

  useEffect(() => {
    let alive = true;
    const tasks = resolvedLayers.filter((r) => r.layer.kind === "pdf" && r.ovPage);
    if (tasks.length === 0) return;

    (async () => {
      for (const { layer, ovPage } of tasks) {
        if (!ovPage) continue;
        const cacheKey = `${layer.id}:${ovPage}`;
        if (renderedPdfLayers[cacheKey]) continue;
        try {
          const [rendered, ptSize] = await Promise.all([
            renderPdfPage(layer.buffer, ovPage, 1.35),
            PDFDocument.load(layer.buffer.slice(0), { ignoreEncryption: true })
              .then((doc) => {
                const pg = doc.getPage(Math.max(0, Math.min(doc.getPageCount() - 1, ovPage - 1)));
                return pg ? pg.getSize() : { width: 595.28, height: 841.89 };
              })
              .catch(() => ({ width: 595.28, height: 841.89 })),
          ]);
          if (alive) {
            setRenderedPdfLayers((prev) => ({
              ...prev,
              [cacheKey]: {
                dataUrl: rendered.dataUrl,
                ptW: Math.max(10, ptSize.width || 595.28),
                ptH: Math.max(10, ptSize.height || 841.89),
              },
            }));
          }
        } catch {
          // ignore render failure for single overlay
        }
      }
    })();

    return () => {
      alive = false;
    };
  }, [pdfRenderKey]);

  const handleAddOverlayFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = e.target.files;
    if (!list || list.length === 0) return;
    const newLayers = await readFilesAsOverlayLayers(list);
    if (newLayers.length > 0) {
      setOverlayLayers((prev) => [...prev, ...newLayers]);
      setSelectedOverlayLayerId(newLayers[newLayers.length - 1]!.id);
    }
    e.target.value = "";
  };

  // Drag handlers for interactive canvas positioning
  useEffect(() => {
    if (!draggingLayerId) return;
    const handleMove = (ev: PointerEvent) => {
      const origin = dragOriginRef.current;
      if (!origin) return;
      const dxPt = Math.round((ev.clientX - origin.startClientX) / Math.max(0.05, origin.pxPerPtX));
      const dyPt = Math.round((ev.clientY - origin.startClientY) / Math.max(0.05, origin.pxPerPtY));
      setOverlayLayers((prev) =>
        prev.map((l) => {
          if (l.id !== origin.layerId) return l;
          if (origin.mode === "custom") {
            return {
              ...l,
              options: {
                ...l.options,
                customXPt: origin.startX + dxPt,
                customYPt: origin.startY + dyPt,
              },
            };
          }
          return {
            ...l,
            options: {
              ...l.options,
              offsetXPt: Math.max(-400, Math.min(400, origin.startX + dxPt)),
              offsetYPt: Math.max(-400, Math.min(400, origin.startY + dyPt)),
            },
          };
        })
      );
    };
    const handleUp = () => {
      setDraggingLayerId(null);
      dragOriginRef.current = null;
    };
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };
  }, [draggingLayerId, setOverlayLayers]);

  const baseAspect = baseDimsPt.w / Math.max(1, baseDimsPt.h);
  const basePreviewW = 420;
  const previewW = Math.round((basePreviewW * zoomPercent) / 100);
  const previewH = Math.round(previewW / Math.max(0.35, baseAspect));
  const pxPerPtX = previewW / baseDimsPt.w;
  const pxPerPtY = previewH / baseDimsPt.h;

  const activeLayerCountOnPage = resolvedLayers.filter((r) => r.ovPage !== null).length;
  const selectedResolved = resolvedLayers.find((r) => r.layer.id === selectedOverlayLayerId) || resolvedLayers[0];

  const handleWheelZoom = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    setZoomPercent((z) => {
      const next = e.deltaY < 0 ? z + 25 : z - 25;
      return Math.max(50, Math.min(300, next));
    });
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Hidden Multi-Layer PDF & Image Picker */}
      <input
        ref={layerPickerRef}
        type="file"
        multiple
        accept=".pdf,application/pdf,image/png,image/jpeg,image/webp,image/gif"
        onChange={handleAddOverlayFiles}
        className="hidden"
      />

      {/* Base PDF + Add Overlay Layer Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-secondary/25 p-2.5">
        <div className="flex items-center gap-2 min-w-0 rounded-xl border border-border bg-card px-3 py-1.5 flex-1">
          <span className="rounded-md bg-foreground text-background px-1.5 py-0.5 text-[10px] font-black shrink-0">
            BASE PDF
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-extrabold text-foreground truncate">
              {baseFile ? baseFile.name : "Base PDF"}
            </div>
            <div className="text-[10px] text-muted-foreground font-mono">
              {baseTotal} page{baseTotal === 1 ? "" : "s"} • {Math.round(baseDimsPt.w)}×{Math.round(baseDimsPt.h)} pt
            </div>
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="text-[10.5px] font-bold text-muted-foreground hover:text-[#ff5500] cursor-pointer shrink-0"
          >
            Change
          </button>
        </div>

        <button
          type="button"
          onClick={() => layerPickerRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff5500] hover:bg-[#e04b00] text-white px-3.5 py-2 text-xs font-extrabold shadow-sm transition cursor-pointer shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add PDF / Image Layer</span>
          {overlayLayers.length > 0 && (
            <span className="rounded-full bg-white/20 px-1.5 py-0.2 text-[10px] font-mono">
              {overlayLayers.length}
            </span>
          )}
        </button>
      </div>

      {/* Top Toolbar: Status + Zoom Controls + Page Navigator */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5500]" />
          <h3 className="font-display font-extrabold uppercase text-xs tracking-wider text-foreground">
            COMPOSITE PREVIEW
          </h3>
          <span className="rounded-full bg-[#ff5500]/12 border border-[#ff5500]/30 px-2 py-0.5 text-[10.5px] font-extrabold text-[#ff5500]">
            {overlayLayers.length === 0
              ? "No Layers Added"
              : `${activeLayerCountOnPage}/${overlayLayers.length} Active on P.${safePage}`}
          </span>
          {selectedResolved?.ovPage && selectedResolved.layer.kind === "pdf" && (
            <span className="rounded-full border border-border bg-secondary/60 px-2 py-0.5 text-[10px] font-mono font-bold text-foreground">
              Base P.{safePage} ← Ov P.{selectedResolved.ovPage}/{selectedResolved.layer.pageCount}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Alignment Grid Toggle */}
          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            title="Toggle 50pt Alignment Grid & Center Crosshair"
            className={`inline-flex items-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-bold transition cursor-pointer ${
              showGrid
                ? "border-[#ff5500] bg-[#ff5500]/12 text-[#ff5500]"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            <Grid className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Grid</span>
          </button>

          {/* Zoom In / Out Controls */}
          <div className="flex items-center rounded-xl border border-border bg-secondary/70 p-0.5">
            <button
              type="button"
              disabled={zoomPercent <= 50}
              onClick={() => setZoomPercent((z) => Math.max(50, z - 25))}
              title="Zoom Out"
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoomPercent(100)}
              title="Reset Zoom to 100%"
              className="px-1.5 text-[11px] font-mono font-extrabold text-foreground hover:text-[#ff5500] cursor-pointer"
            >
              {zoomPercent}%
            </button>
            <button
              type="button"
              disabled={zoomPercent >= 300}
              onClick={() => setZoomPercent((z) => Math.min(300, z + 25))}
              title="Zoom In"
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
              {safePage} / {baseTotal}
            </span>
            <button
              type="button"
              disabled={safePage >= baseTotal}
              onClick={() => setCurrentPage((p) => Math.min(baseTotal, p + 1))}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Composite Interactive Zoomable Canvas */}
      <div
        onWheel={handleWheelZoom}
        className="relative flex overflow-auto rounded-2xl border border-border bg-neutral-100/90 dark:bg-[#0d0d11] p-5 min-h-[470px] max-h-[600px]"
      >
        {overlayLayers.length === 0 ? (
          <div className="m-auto flex flex-col items-center gap-4 text-center max-w-md py-6">
            {baseUrl && (
              <img
                src={baseUrl}
                alt="Base PDF"
                className="h-44 w-auto rounded-xl bg-white shadow-lg border border-border"
              />
            )}
            <div className="space-y-1">
              <h4 className="text-sm font-extrabold text-foreground">
                Add One or More PDF / Image Overlay Layers
              </h4>
              <p className="text-xs text-muted-foreground">
                Stack letterheads, logos, PNG signatures, watermarks, or multi-page template PDFs with exact X/Y coordinates, page ranges, and unequal page mapping.
              </p>
            </div>
            <button
              type="button"
              onClick={() => layerPickerRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-full bg-[#ff5500] hover:bg-[#e04b00] text-white px-5 py-2.5 text-xs font-extrabold shadow-md cursor-pointer"
            >
              <FilePlus className="h-3.5 w-3.5" />
              <span>Upload Overlay PDF or Image</span>
            </button>
          </div>
        ) : isLoading ? (
          <div className="m-auto flex flex-col items-center gap-2 text-muted-foreground">
            <Loader2 className="h-7 w-7 animate-spin text-[#ff5500]" />
            <span className="text-xs font-bold">Rendering Composite Page {safePage}...</span>
          </div>
        ) : (
          <div className="m-auto flex flex-col items-center gap-2">
            <div
              className="relative bg-white shadow-2xl border border-neutral-300 dark:border-neutral-700 overflow-hidden shrink-0 select-none"
              style={{ width: `${previewW}px`, height: `${previewH}px` }}
            >
              {/* 1. UNDER Layers (zIndex 5..14) */}
              {resolvedLayers.map(({ layer, ovPage }, idx) => {
                if (!ovPage || layer.options.layer !== "under") return null;
                const pdfInfo = layer.kind === "pdf" ? renderedPdfLayers[`${layer.id}:${ovPage}`] : null;
                const srcUrl = layer.kind === "pdf" ? pdfInfo?.dataUrl : layer.previewDataUrl;
                if (!srcUrl) return null;
                const nativeW = layer.kind === "pdf" ? pdfInfo?.ptW || 595.28 : layer.naturalWidth || 300;
                const nativeH = layer.kind === "pdf" ? pdfInfo?.ptH || 841.89 : layer.naturalHeight || 300;
                const geom = computeOverlayPlacement(
                  baseDimsPt.w,
                  baseDimsPt.h,
                  nativeW,
                  nativeH,
                  layer.options
                );
                const isSelected = layer.id === (selectedOverlayLayerId || overlayLayers[0]?.id);
                return (
                  <div
                    key={layer.id}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedOverlayLayerId(layer.id);
                      setDraggingLayerId(layer.id);
                      dragOriginRef.current = {
                        layerId: layer.id,
                        startClientX: e.clientX,
                        startClientY: e.clientY,
                        mode: layer.options.positionMode,
                        startX:
                          layer.options.positionMode === "custom"
                            ? layer.options.customXPt
                            : layer.options.offsetXPt,
                        startY:
                          layer.options.positionMode === "custom"
                            ? layer.options.customYPt
                            : layer.options.offsetYPt,
                        pxPerPtX,
                        pxPerPtY,
                      };
                    }}
                    title={`${layer.name} — Drag to reposition`}
                    className={`absolute flex items-center justify-center cursor-move ${
                      isSelected ? "ring-1 ring-dashed ring-[#ff5500]" : ""
                    }`}
                    style={{
                      zIndex: 5 + idx,
                      left: `${geom.leftX * pxPerPtX}px`,
                      top: `${geom.topY * pxPerPtY}px`,
                      width: `${geom.boxW * pxPerPtX}px`,
                      height: `${geom.boxH * pxPerPtY}px`,
                    }}
                  >
                    <img
                      src={srcUrl}
                      alt={layer.name}
                      draggable={false}
                      className="pointer-events-none select-none shrink-0"
                      style={{
                        width: `${geom.drawW * pxPerPtX}px`,
                        height: `${geom.drawH * pxPerPtY}px`,
                        opacity: layer.options.opacity,
                        transform: `rotate(${layer.options.rotation}deg)`,
                      }}
                    />
                  </div>
                );
              })}

              {/* 2. BASE PDF Page Layer (zIndex 20) */}
              {baseUrl && (
                <img
                  src={baseUrl}
                  alt={`Base Page ${safePage}`}
                  draggable={false}
                  className="absolute inset-0 w-full h-full object-fill select-none pointer-events-none"
                  style={{
                    zIndex: 20,
                    mixBlendMode: resolvedLayers.some(
                      (r) => r.ovPage !== null && r.layer.options.layer === "under"
                    )
                      ? "multiply"
                      : "normal",
                  }}
                />
              )}

              {/* 3. OVER Layers (zIndex 30+) */}
              {resolvedLayers.map(({ layer, ovPage }, idx) => {
                if (!ovPage || layer.options.layer !== "over") return null;
                const pdfInfo = layer.kind === "pdf" ? renderedPdfLayers[`${layer.id}:${ovPage}`] : null;
                const srcUrl = layer.kind === "pdf" ? pdfInfo?.dataUrl : layer.previewDataUrl;
                if (!srcUrl) return null;
                const nativeW = layer.kind === "pdf" ? pdfInfo?.ptW || 595.28 : layer.naturalWidth || 300;
                const nativeH = layer.kind === "pdf" ? pdfInfo?.ptH || 841.89 : layer.naturalHeight || 300;
                const geom = computeOverlayPlacement(
                  baseDimsPt.w,
                  baseDimsPt.h,
                  nativeW,
                  nativeH,
                  layer.options
                );
                const isSelected = layer.id === (selectedOverlayLayerId || overlayLayers[0]?.id);
                return (
                  <div
                    key={layer.id}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedOverlayLayerId(layer.id);
                      setDraggingLayerId(layer.id);
                      dragOriginRef.current = {
                        layerId: layer.id,
                        startClientX: e.clientX,
                        startClientY: e.clientY,
                        mode: layer.options.positionMode,
                        startX:
                          layer.options.positionMode === "custom"
                            ? layer.options.customXPt
                            : layer.options.offsetXPt,
                        startY:
                          layer.options.positionMode === "custom"
                            ? layer.options.customYPt
                            : layer.options.offsetYPt,
                        pxPerPtX,
                        pxPerPtY,
                      };
                    }}
                    title={`${layer.name} — Drag to reposition`}
                    className={`absolute flex items-center justify-center cursor-move ${
                      isSelected
                        ? "ring-2 ring-[#ff5500] ring-offset-0"
                        : "hover:ring-1 hover:ring-[#ff5500]/60"
                    }`}
                    style={{
                      zIndex: 30 + idx,
                      left: `${geom.leftX * pxPerPtX}px`,
                      top: `${geom.topY * pxPerPtY}px`,
                      width: `${geom.boxW * pxPerPtX}px`,
                      height: `${geom.boxH * pxPerPtY}px`,
                      mixBlendMode: layer.kind === "pdf" ? "multiply" : "normal",
                    }}
                  >
                    <img
                      src={srcUrl}
                      alt={layer.name}
                      draggable={false}
                      className="pointer-events-none select-none shrink-0"
                      style={{
                        width: `${geom.drawW * pxPerPtX}px`,
                        height: `${geom.drawH * pxPerPtY}px`,
                        opacity: layer.options.opacity,
                        transform: `rotate(${layer.options.rotation}deg)`,
                      }}
                    />
                    {isSelected && (
                      <span className="pointer-events-none absolute -top-5 left-0 rounded bg-[#ff5500] px-1.5 py-0.5 text-[9px] font-mono font-black text-white shadow whitespace-nowrap">
                        X:{Math.round(geom.leftX)} Y:{Math.round(geom.topY)} pt
                      </span>
                    )}
                  </div>
                );
              })}

              {/* 4. Optional 50pt Alignment Grid & Crosshair */}
              {showGrid && (
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    zIndex: 60,
                    backgroundImage: `linear-gradient(to right, rgba(255,85,0,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,85,0,0.18) 1px, transparent 1px)`,
                    backgroundSize: `${50 * pxPerPtX}px ${50 * pxPerPtY}px`,
                  }}
                >
                  <div className="absolute left-1/2 top-0 bottom-0 w-px bg-[#ff5500]/55" />
                  <div className="absolute top-1/2 left-0 right-0 h-px bg-[#ff5500]/55" />
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 text-[10.5px] text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Move className="h-3 w-3 text-[#ff5500]" /> Drag any overlay layer on canvas to reposition
              </span>
              <span>•</span>
              <span>Ctrl + Scroll to zoom ({zoomPercent}%)</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function PdfOverlaySettingsPanel({
  files = [],
  overlayLayers = [],
  setOverlayLayers,
  selectedOverlayLayerId,
  setSelectedOverlayLayerId,
}: PdfOverlayStudioProps) {
  const baseTotal = Math.max(1, files[0]?.pageCount || 1);
  const addInputRef = useRef<HTMLInputElement>(null);

  const selectedLayer =
    overlayLayers.find((l) => l.id === selectedOverlayLayerId) || overlayLayers[0] || null;

  const patchLayer = (next: Partial<PdfOverlayOptions>) => {
    if (!selectedLayer) return;
    setOverlayLayers((prev) =>
      prev.map((l) =>
        l.id === selectedLayer.id ? { ...l, options: { ...l.options, ...next } } : l
      )
    );
  };

  const handleAddFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = e.target.files;
    if (!list || list.length === 0) return;
    const created = await readFilesAsOverlayLayers(list);
    if (created.length > 0) {
      setOverlayLayers((prev) => [...prev, ...created]);
      setSelectedOverlayLayerId(created[created.length - 1]!.id);
    }
    e.target.value = "";
  };

  const handleToggleVisible = (id: string) => {
    setOverlayLayers((prev) => prev.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l)));
  };

  const handleMoveLayer = (idx: number, delta: -1 | 1) => {
    setOverlayLayers((prev) => {
      const target = idx + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const item = next[idx]!;
      next[idx] = next[target]!;
      next[target] = item;
      return next;
    });
  };

  const handleDuplicateLayer = (layer: OverlayLayerItem) => {
    const copy: OverlayLayerItem = {
      ...layer,
      id: `ov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${layer.name} (Copy)`,
      options: {
        ...layer.options,
        offsetXPt: layer.options.offsetXPt + 15,
        offsetYPt: layer.options.offsetYPt + 15,
      },
    };
    setOverlayLayers((prev) => [...prev, copy]);
    setSelectedOverlayLayerId(copy.id);
  };

  const handleRemoveLayer = (id: string) => {
    setOverlayLayers((prev) => {
      const next = prev.filter((l) => l.id !== id);
      if (selectedOverlayLayerId === id) {
        setSelectedOverlayLayerId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  // Count how many Base pages this selected layer will apply to
  const matchedBasePagesCount = useMemo(() => {
    if (!selectedLayer) return 0;
    let count = 0;
    for (let p = 1; p <= baseTotal; p++) {
      if (resolveOverlayPageForBasePage(p, selectedLayer.pageCount, selectedLayer.options, baseTotal)) {
        count++;
      }
    }
    return count;
  }, [selectedLayer, baseTotal]);

  return (
    <div className="space-y-3.5 max-h-[660px] overflow-y-auto custom-scrollbar pr-1">
      <input
        ref={addInputRef}
        type="file"
        multiple
        accept=".pdf,application/pdf,image/png,image/jpeg,image/webp,image/gif"
        onChange={handleAddFiles}
        className="hidden"
      />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-muted-foreground">
          <Layers className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>Overlay Layer Stack ({overlayLayers.length})</span>
        </div>
        <button
          type="button"
          onClick={() => addInputRef.current?.click()}
          className="inline-flex items-center gap-1 rounded-lg bg-[#ff5500]/12 hover:bg-[#ff5500]/20 text-[#ff5500] px-2.5 py-1 text-[10.5px] font-extrabold cursor-pointer"
        >
          <Plus className="h-3 w-3" />
          <span>Add Layer</span>
        </button>
      </div>

      {/* MULTIPLE OVERLAYS LAYER STACK */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-2.5 space-y-1.5">
        {overlayLayers.length === 0 ? (
          <button
            type="button"
            onClick={() => addInputRef.current?.click()}
            className="w-full rounded-xl border border-dashed border-[#ff5500]/50 bg-[#ff5500]/5 hover:bg-[#ff5500]/10 py-4 text-center text-xs font-bold text-[#ff5500] cursor-pointer"
          >
            + Click to add PDF or Image overlay layer
          </button>
        ) : (
          overlayLayers.map((layer, idx) => {
            const isSel = selectedLayer?.id === layer.id;
            return (
              <div
                key={layer.id}
                onClick={() => setSelectedOverlayLayerId(layer.id)}
                className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 transition cursor-pointer ${
                  isSel
                    ? "border-[#ff5500] bg-[#ff5500]/10"
                    : "border-border bg-card hover:border-foreground/30"
                } ${!layer.visible ? "opacity-55" : ""}`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-lg shrink-0 ${
                    layer.kind === "pdf"
                      ? "bg-[#ff5500]/15 text-[#ff5500]"
                      : "bg-foreground/10 text-foreground"
                  }`}
                >
                  {layer.kind === "pdf" ? (
                    <FileText className="h-3.5 w-3.5" />
                  ) : (
                    <ImageIcon className="h-3.5 w-3.5" />
                  )}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-extrabold text-foreground truncate">
                    {layer.name}
                  </div>
                  <div className="flex items-center gap-1.5 text-[9.5px] font-mono text-muted-foreground">
                    <span className="uppercase font-bold text-[#ff5500]">
                      {layer.options.layer === "over" ? "OVER" : "UNDER"}
                    </span>
                    <span>•</span>
                    <span>{layer.kind === "pdf" ? `${layer.pageCount}p PDF` : "Image"}</span>
                    <span>•</span>
                    <span>{Math.round(layer.options.opacity * 100)}%</span>
                  </div>
                </div>

                <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => handleToggleVisible(layer.id)}
                    title={layer.visible ? "Hide layer" : "Show layer"}
                    className="p-1 rounded-md text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    {layer.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMoveLayer(idx, -1)}
                    title="Move up"
                    className="p-1 rounded-md text-muted-foreground hover:text-foreground disabled:opacity-25 cursor-pointer"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === overlayLayers.length - 1}
                    onClick={() => handleMoveLayer(idx, 1)}
                    title="Move down"
                    className="p-1 rounded-md text-muted-foreground hover:text-foreground disabled:opacity-25 cursor-pointer"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicateLayer(layer)}
                    title="Duplicate layer"
                    className="p-1 rounded-md text-muted-foreground hover:text-[#ff5500] cursor-pointer"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveLayer(layer.id)}
                    title="Remove layer"
                    className="p-1 rounded-md text-muted-foreground hover:text-destructive cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ACTIVE LAYER SETTINGS */}
      {selectedLayer && (
        <>
          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] font-black uppercase tracking-wider text-foreground truncate max-w-[210px]">
              Editing: {selectedLayer.name}
            </span>
            <button
              type="button"
              onClick={() =>
                patchLayer({
                  ...DEFAULT_PDF_OVERLAY_OPTIONS,
                  ...(selectedLayer.kind === "image" ? { scalePercent: 35, opacity: 0.95 } : {}),
                })
              }
              className="inline-flex items-center gap-1 text-[10.5px] font-bold text-muted-foreground hover:text-[#ff5500] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset Layer</span>
            </button>
          </div>

          {/* 1. Layer Placement (Over / Under) */}
          <div className="rounded-2xl border border-border bg-secondary/25 p-3 space-y-2">
            <label className="text-xs font-extrabold text-foreground block">Layer Placement</label>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: "over", label: "Overlay (On Top)", sub: "Stamps, logos, signatures" },
                  { id: "under", label: "Background (Behind)", sub: "Letterheads & templates" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => patchLayer({ layer: opt.id })}
                  className={`rounded-xl border p-2 text-left transition cursor-pointer ${
                    selectedLayer.options.layer === opt.id
                      ? "border-[#ff5500] bg-[#ff5500]/12 text-[#ff5500]"
                      : "border-border bg-card text-foreground hover:border-foreground/30"
                  }`}
                >
                  <div className="text-[11px] font-extrabold">{opt.label}</div>
                  <div className="text-[9.5px] opacity-75">{opt.sub}</div>
                </button>
              ))}
            </div>
          </div>

          {/* 2. Page Range & Unequal Page Mapping */}
          <div className="rounded-2xl border border-border bg-secondary/25 p-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-foreground">Page Range &amp; Mapping</span>
              <span className="rounded-full bg-[#ff5500]/12 px-2 py-0.5 text-[10px] font-mono font-extrabold text-[#ff5500]">
                {matchedBasePagesCount}/{baseTotal} pages
              </span>
            </div>

            {/* Target Base Page Range (1-5, 10-15) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[10.5px] font-bold text-muted-foreground">
                  Target Base Page Range
                </label>
                <div className="flex items-center gap-1">
                  {[
                    { label: "All", val: "" },
                    { label: "1", val: "1" },
                    { label: `1-${Math.min(5, baseTotal)}`, val: `1-${Math.min(5, baseTotal)}` },
                    { label: "Last", val: String(baseTotal) },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => patchLayer({ pageRangeStr: chip.val })}
                      className={`rounded-md px-1.5 py-0.5 text-[9.5px] font-bold transition cursor-pointer ${
                        selectedLayer.options.pageRangeStr === chip.val
                          ? "bg-foreground text-background"
                          : "bg-card border border-border text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="text"
                value={selectedLayer.options.pageRangeStr}
                onChange={(e) => patchLayer({ pageRangeStr: e.target.value })}
                placeholder="e.g. 1-5, 10-15 (Blank = all pages)"
                className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-mono font-bold text-foreground outline-none focus:border-[#ff5500]"
              />
            </div>

            {/* Page Mapping Strategy (Handles different Base vs Overlay page counts) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[10.5px] font-bold text-muted-foreground">
                  Page Mapping {selectedLayer.kind === "pdf" ? `(Base ${baseTotal}p ↔ Ov ${selectedLayer.pageCount}p)` : ""}
                </label>
              </div>
              <ThemedSelect
                value={selectedLayer.options.pageMode}
                onChange={(e) => patchLayer({ pageMode: e.target.value as PdfOverlayPageMode })}
                className="w-full rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-bold text-foreground outline-none focus:border-[#ff5500]"
              >
                <option value="repeat-first">Repeat Overlay Page 1 on All Target Pages</option>
                <option value="repeat-cycle">Cycle All Overlay Pages (1→1, 2→2, 1→3...)</option>
                <option value="repeat-last">1-to-1 then Repeat Last Overlay Page (Cover + Body)</option>
                <option value="one-to-one">Match 1-to-1 Only (Skip Extra Base Pages)</option>
                <option value="odd-only">Odd Base Pages Only (1, 3, 5...)</option>
                <option value="even-only">Even Base Pages Only (2, 4, 6...)</option>
                <option value="first-only">First Page Only</option>
                <option value="last-only">Last Page Only</option>
                <option value="explicit-map">Custom Explicit Page Map (e.g. 1:1, 2-5:2)</option>
              </ThemedSelect>

              {selectedLayer.options.pageMode === "explicit-map" && (
                <div className="space-y-1">
                  <input
                    type="text"
                    value={selectedLayer.options.explicitMapStr}
                    onChange={(e) => patchLayer({ explicitMapStr: e.target.value })}
                    placeholder="e.g. 1:1, 2-5:2, 6-10:1"
                    className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-mono font-bold text-foreground outline-none focus:border-[#ff5500]"
                  />
                  <p className="text-[9.5px] text-muted-foreground">
                    Syntax: <code className="font-mono text-foreground">BasePages:OverlayPage</code> separated by commas.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* 3. Custom Position (9-Point Align OR Exact X / Y) + Precision Offsets */}
          <div className="rounded-2xl border border-border bg-secondary/25 p-3 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Crosshair className="h-3.5 w-3.5 text-[#ff5500]" />
                <span className="text-xs font-extrabold text-foreground">Position &amp; Offsets</span>
              </div>
              <div className="grid grid-cols-2 rounded-lg border border-border bg-card p-0.5 text-[10px] font-extrabold">
                <button
                  type="button"
                  onClick={() => patchLayer({ positionMode: "align" })}
                  className={`rounded-md px-2 py-0.5 cursor-pointer transition ${
                    selectedLayer.options.positionMode === "align"
                      ? "bg-[#ff5500] text-white"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  9-Point
                </button>
                <button
                  type="button"
                  onClick={() => patchLayer({ positionMode: "custom" })}
                  className={`rounded-md px-2 py-0.5 cursor-pointer transition ${
                    selectedLayer.options.positionMode === "custom"
                      ? "bg-[#ff5500] text-white"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Exact X/Y
                </button>
              </div>
            </div>

            {selectedLayer.options.positionMode === "align" ? (
              <div className="grid grid-cols-3 gap-1">
                {ALIGN_GRID.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => patchLayer({ align: a.id })}
                    className={`rounded-lg border py-1.5 text-[10.5px] font-bold cursor-pointer ${
                      selectedLayer.options.align === a.id
                        ? "border-[#ff5500] bg-[#ff5500] text-white"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            ) : (
              /* EXACT X & Y COORDINATES */
              <div className="space-y-2 rounded-xl border border-[#ff5500]/30 bg-card p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#ff5500]">
                    Exact Coordinates (pt from Top-Left)
                  </span>
                  <button
                    type="button"
                    onClick={() => patchLayer({ customXPt: 0, customYPt: 0 })}
                    className="text-[9.5px] font-bold text-muted-foreground hover:text-[#ff5500] cursor-pointer"
                  >
                    Origin (0,0)
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-muted-foreground block">
                      X Position (pt)
                    </label>
                    <input
                      type="number"
                      value={selectedLayer.options.customXPt}
                      onChange={(e) =>
                        patchLayer({ customXPt: Math.round(Number(e.target.value) || 0) })
                      }
                      className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-mono font-bold text-foreground outline-none focus:border-[#ff5500]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-muted-foreground block">
                      Y Position (pt)
                    </label>
                    <input
                      type="number"
                      value={selectedLayer.options.customYPt}
                      onChange={(e) =>
                        patchLayer({ customYPt: Math.round(Number(e.target.value) || 0) })
                      }
                      className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-mono font-bold text-foreground outline-none focus:border-[#ff5500]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* FINE OFFSET CONTROLS (Horizontal & Vertical Nudge) */}
            <div className="space-y-2.5 pt-1 border-t border-border/70">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-extrabold text-foreground">
                  Fine Offset Adjustment (pt)
                </span>
                {(selectedLayer.options.offsetXPt !== 0 || selectedLayer.options.offsetYPt !== 0) && (
                  <button
                    type="button"
                    onClick={() => patchLayer({ offsetXPt: 0, offsetYPt: 0 })}
                    className="text-[10px] font-extrabold text-[#ff5500] hover:underline cursor-pointer"
                  >
                    Reset (0, 0)
                  </button>
                )}
              </div>

              {/* Horizontal Offset */}
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold text-muted-foreground">Horizontal (ΔX)</span>
                  <div className="flex items-center gap-1">
                    {[-10, -1, 1, 10].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() =>
                          patchLayer({
                            offsetXPt: Math.max(-400, Math.min(400, selectedLayer.options.offsetXPt + d)),
                          })
                        }
                        className="rounded border border-border bg-card hover:border-[#ff5500] hover:text-[#ff5500] px-1.5 py-0.5 text-[9.5px] font-mono font-bold cursor-pointer"
                      >
                        {d > 0 ? `+${d}` : d}
                      </button>
                    ))}
                    <input
                      type="number"
                      value={selectedLayer.options.offsetXPt}
                      onChange={(e) =>
                        patchLayer({
                          offsetXPt: Math.max(-400, Math.min(400, Number(e.target.value) || 0)),
                        })
                      }
                      className="w-14 rounded border border-border bg-background px-1.5 py-0.5 text-[10.5px] font-mono font-bold text-right text-foreground outline-none focus:border-[#ff5500]"
                    />
                  </div>
                </div>
                <input
                  type="range"
                  min={-300}
                  max={300}
                  step={1}
                  value={selectedLayer.options.offsetXPt}
                  onChange={(e) => patchLayer({ offsetXPt: Number(e.target.value) })}
                  className="w-full accent-[#ff5500]"
                />
              </div>

              {/* Vertical Offset */}
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold text-muted-foreground">Vertical (ΔY)</span>
                  <div className="flex items-center gap-1">
                    {[-10, -1, 1, 10].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() =>
                          patchLayer({
                            offsetYPt: Math.max(-400, Math.min(400, selectedLayer.options.offsetYPt + d)),
                          })
                        }
                        className="rounded border border-border bg-card hover:border-[#ff5500] hover:text-[#ff5500] px-1.5 py-0.5 text-[9.5px] font-mono font-bold cursor-pointer"
                      >
                        {d > 0 ? `+${d}` : d}
                      </button>
                    ))}
                    <input
                      type="number"
                      value={selectedLayer.options.offsetYPt}
                      onChange={(e) =>
                        patchLayer({
                          offsetYPt: Math.max(-400, Math.min(400, Number(e.target.value) || 0)),
                        })
                      }
                      className="w-14 rounded border border-border bg-background px-1.5 py-0.5 text-[10.5px] font-mono font-bold text-right text-foreground outline-none focus:border-[#ff5500]"
                    />
                  </div>
                </div>
                <input
                  type="range"
                  min={-300}
                  max={300}
                  step={1}
                  value={selectedLayer.options.offsetYPt}
                  onChange={(e) => patchLayer({ offsetYPt: Number(e.target.value) })}
                  className="w-full accent-[#ff5500]"
                />
              </div>
            </div>
          </div>

          {/* 4. Opacity, Sizing, Scale & Rotation */}
          <div className="rounded-2xl border border-border bg-secondary/25 p-3 space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-muted-foreground">Opacity</span>
                <span className="font-mono text-foreground">
                  {Math.round(selectedLayer.options.opacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={100}
                step={5}
                value={Math.round(selectedLayer.options.opacity * 100)}
                onChange={(e) => patchLayer({ opacity: Number(e.target.value) / 100 })}
                className="w-full accent-[#ff5500]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-muted-foreground block">Sizing Mode</label>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: "fit", label: "Fit Page" },
                    { id: "fill", label: "Stretch Fill" },
                    { id: "original", label: "Original Size" },
                  ] as Array<{ id: PdfOverlayFitMode; label: string }>
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => patchLayer({ fitMode: m.id })}
                    className={`rounded-xl border py-1.5 text-[10.5px] font-bold cursor-pointer ${
                      selectedLayer.options.fitMode === m.id
                        ? "border-[#ff5500] bg-[#ff5500] text-white"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-muted-foreground">Scale</span>
                <span className="font-mono text-foreground">{selectedLayer.options.scalePercent}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={250}
                step={5}
                value={selectedLayer.options.scalePercent}
                onChange={(e) => patchLayer({ scalePercent: Number(e.target.value) })}
                className="w-full accent-[#ff5500]"
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-muted-foreground">Rotation</span>
              <div className="flex items-center gap-1">
                {([0, 90, 180, 270] as const).map((deg) => (
                  <button
                    key={deg}
                    type="button"
                    onClick={() => patchLayer({ rotation: deg })}
                    className={`rounded-lg border px-2 py-1 text-[10.5px] font-mono font-bold cursor-pointer ${
                      selectedLayer.options.rotation === deg
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-card text-muted-foreground"
                    }`}
                  >
                    {deg}°
                  </button>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ============================================================================
// 2. PAGES PER SHEET (N-UP) STUDIO
// ============================================================================

export interface PagesPerSheetStudioProps {
  activeFile: UploadedPdfLite | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  nUpOptions: PagesPerSheetOptions;
  setNUpOptions: React.Dispatch<React.SetStateAction<PagesPerSheetOptions>>;
}

export function PagesPerSheetPreviewPanel({
  activeFile,
  fileInputRef,
  nUpOptions,
}: PagesPerSheetStudioProps) {
  const totalPages = Math.max(1, activeFile?.pageCount || 1);
  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const [sheetIdx, setSheetIdx] = useState(0);

  const targetPages = useMemo(
    () => parseLayoutPageRange(nUpOptions.pageRangeStr, totalPages),
    [nUpOptions.pageRangeStr, totalPages]
  );

  const { cols, rows, isLandscape } = resolveNUpGrid(nUpOptions.pagesPerSheet, nUpOptions.orientation);
  const perSheet = cols * rows;
  const totalSheets = Math.max(1, Math.ceil(targetPages.length / perSheet));
  const safeSheetIdx = Math.max(0, Math.min(totalSheets - 1, sheetIdx));
  const activeChunk = targetPages.slice(safeSheetIdx * perSheet, (safeSheetIdx + 1) * perSheet);

  useEffect(() => {
    setSheetIdx(0);
  }, [activeFile?.id, nUpOptions.pagesPerSheet]);

  useEffect(() => {
    if (!activeFile?.buffer) {
      setThumbs({});
      return;
    }
    let alive = true;
    const needed = activeChunk.filter((p) => !thumbs[p]);
    if (needed.length === 0) return;
    (async () => {
      for (const p of needed) {
        if (!alive) return;
        try {
          const res = await renderPdfPage(activeFile.buffer, p, 0.55);
          if (alive) setThumbs((prev) => ({ ...prev, [p]: res.dataUrl }));
        } catch {
          // ignore
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [activeFile?.id, activeFile?.buffer, activeChunk.join(",")]);

  // Build ordered 2D visual grid cells
  const gridCells = useMemo(() => {
    const matrix: Array<number | null> = new Array(perSheet).fill(null);
    activeChunk.forEach((pNum, slot) => {
      const { col, row } = getNUpSlotCoordinates(slot, cols, rows, nUpOptions.flowOrder);
      matrix[row * cols + col] = pNum;
    });
    return matrix;
  }, [activeChunk, cols, rows, perSheet, nUpOptions.flowOrder]);

  const sheetW = isLandscape ? 540 : 410;
  const sheetH = isLandscape ? 382 : 550;
  const marginPx = Math.round((nUpOptions.marginPt / 595) * sheetW);
  const gutterPx = Math.round((nUpOptions.gutterPt / 595) * sheetW);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5500]" />
          <h3 className="font-display font-extrabold uppercase text-xs sm:text-sm tracking-wider text-foreground">
            LIVE SHEET IMPOSITION PREVIEW
          </h3>
          <span className="rounded-full bg-[#ff5500]/12 border border-[#ff5500]/30 px-2.5 py-0.5 text-[11px] font-extrabold text-[#ff5500]">
            {targetPages.length} pages → {totalSheets} sheet{totalSheets === 1 ? "" : "s"} ({cols}×{rows})
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center rounded-xl border border-border bg-secondary/70 p-0.5">
            <button
              type="button"
              disabled={safeSheetIdx <= 0}
              onClick={() => setSheetIdx((i) => Math.max(0, i - 1))}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="px-2 text-[11px] font-mono font-bold text-foreground">
              Sheet {safeSheetIdx + 1} / {totalSheets}
            </span>
            <button
              type="button"
              disabled={safeSheetIdx >= totalSheets - 1}
              onClick={() => setSheetIdx((i) => Math.min(totalSheets - 1, i + 1))}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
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

      {/* Live Output Sheet Stage */}
      <div className="flex items-center justify-center overflow-auto rounded-2xl border border-border bg-neutral-100/90 dark:bg-[#0d0d11] p-5 min-h-[480px] max-h-[620px]">
        <div
          className="relative bg-white shadow-2xl border border-neutral-300 dark:border-neutral-700 shrink-0 transition-all"
          style={{
            width: `${sheetW}px`,
            height: `${sheetH}px`,
            padding: `${marginPx}px`,
          }}
        >
          {/* Optional dashed cut guides */}
          {nUpOptions.drawCutGuides && (
            <div className="pointer-events-none absolute inset-0">
              {Array.from({ length: cols - 1 }, (_, c) => (
                <div
                  key={`vc-${c}`}
                  style={{ left: `${((c + 1) / cols) * 100}%` }}
                  className="absolute inset-y-2 w-0 border-l border-dashed border-[#ff5500]/65"
                />
              ))}
              {Array.from({ length: rows - 1 }, (_, r) => (
                <div
                  key={`hr-${r}`}
                  style={{ top: `${((r + 1) / rows) * 100}%` }}
                  className="absolute inset-x-2 h-0 border-t border-dashed border-[#ff5500]/65"
                />
              ))}
            </div>
          )}

          <div
            className="w-full h-full grid"
            style={{
              gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
              gap: `${gutterPx}px`,
            }}
          >
            {gridCells.map((pNum, i) => (
              <div
                key={i}
                className={`relative flex items-center justify-center overflow-hidden bg-neutral-50/70 ${
                  nUpOptions.drawBorder ? "border border-neutral-300" : ""
                }`}
              >
                {pNum !== null ? (
                  <>
                    {thumbs[pNum] ? (
                      <img
                        src={thumbs[pNum]}
                        alt={`Page ${pNum}`}
                        className="max-w-full max-h-full object-contain"
                      />
                    ) : (
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    )}
                    <span className="absolute bottom-1 right-1 rounded bg-black/75 text-white px-1.5 py-0.2 text-[9px] font-mono font-black">
                      P.{pNum}
                    </span>
                  </>
                ) : (
                  <span className="text-[9px] font-bold text-neutral-300 uppercase">Empty</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PagesPerSheetSettingsPanel({
  nUpOptions,
  setNUpOptions,
}: PagesPerSheetStudioProps) {
  const patch = (next: Partial<PagesPerSheetOptions>) =>
    setNUpOptions((prev) => ({ ...prev, ...next }));

  return (
    <div className="space-y-4 max-h-[640px] overflow-y-auto custom-scrollbar pr-1">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-muted-foreground">
          <Grid2x2 className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>Pages Per Sheet (N-Up)</span>
        </div>
        <button
          type="button"
          onClick={() => setNUpOptions({ ...DEFAULT_PAGES_PER_SHEET_OPTIONS })}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground hover:text-[#ff5500] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* Pages per Sheet Selector */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2">
        <label className="text-xs font-extrabold text-foreground block">Pages per Sheet</label>
        <div className="grid grid-cols-3 gap-1.5">
          {([2, 4, 6, 8, 9, 16] as PagesPerSheetCount[]).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => patch({ pagesPerSheet: n })}
              className={`rounded-xl border py-2 text-xs font-extrabold transition cursor-pointer ${
                nUpOptions.pagesPerSheet === n
                  ? "border-[#ff5500] bg-[#ff5500] text-white shadow-xs"
                  : "border-border bg-card text-foreground hover:border-foreground/30"
              }`}
            >
              {n} per sheet
            </button>
          ))}
        </div>
      </div>

      {/* Sheet Size & Orientation */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-muted-foreground block">Sheet Size</label>
            <ThemedSelect
              value={nUpOptions.sheetSize}
              onChange={(e) => patch({ sheetSize: e.target.value as NUpSheetSize })}
              className="w-full rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-bold text-foreground outline-none focus:border-[#ff5500]"
            >
              <option value="A4">A4 (210 × 297 mm)</option>
              <option value="Letter">US Letter (8.5 × 11 in)</option>
              <option value="Legal">US Legal</option>
              <option value="A3">A3 (Large)</option>
              <option value="Tabloid">Tabloid / Ledger</option>
              <option value="Original">Match Original Size</option>
            </ThemedSelect>
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-muted-foreground block">Orientation</label>
            <ThemedSelect
              value={nUpOptions.orientation}
              onChange={(e) => patch({ orientation: e.target.value as NUpOrientation })}
              className="w-full rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-bold text-foreground outline-none focus:border-[#ff5500]"
            >
              <option value="auto">Auto (Optimal)</option>
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </ThemedSelect>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-bold text-muted-foreground block">Page Reading Order</label>
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                { id: "ltr", label: "Left → Right" },
                { id: "rtl", label: "Right → Left" },
                { id: "ttb", label: "Top → Bottom" },
              ] as Array<{ id: NUpFlowOrder; label: string }>
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => patch({ flowOrder: f.id })}
                className={`rounded-xl border py-1.5 text-[10.5px] font-bold cursor-pointer ${
                  nUpOptions.flowOrder === f.id
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Margins, Gutter & Borders */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <div className="flex justify-between text-[10.5px] font-bold text-muted-foreground">
              <span>Outer Margin</span>
              <span className="font-mono text-foreground">{nUpOptions.marginPt}pt</span>
            </div>
            <input
              type="range"
              min={0}
              max={72}
              step={2}
              value={nUpOptions.marginPt}
              onChange={(e) => patch({ marginPt: Number(e.target.value) })}
              className="w-full accent-[#ff5500]"
            />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-[10.5px] font-bold text-muted-foreground">
              <span>Cell Spacing</span>
              <span className="font-mono text-foreground">{nUpOptions.gutterPt}pt</span>
            </div>
            <input
              type="range"
              min={0}
              max={36}
              step={2}
              value={nUpOptions.gutterPt}
              onChange={(e) => patch({ gutterPt: Number(e.target.value) })}
              className="w-full accent-[#ff5500]"
            />
          </div>
        </div>

        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <span className="text-xs font-bold text-foreground">Draw Thin Border Around Pages</span>
          <input
            type="checkbox"
            checked={nUpOptions.drawBorder}
            onChange={(e) => patch({ drawBorder: e.target.checked })}
            className="h-4 w-4 accent-[#ff5500] cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <span className="text-xs font-bold text-foreground">Draw Dashed Cut Guides</span>
          <input
            type="checkbox"
            checked={nUpOptions.drawCutGuides}
            onChange={(e) => patch({ drawCutGuides: e.target.checked })}
            className="h-4 w-4 accent-[#ff5500] cursor-pointer"
          />
        </label>

        <div className="space-y-1">
          <label className="text-[11px] font-bold text-muted-foreground block">
            Specific Pages (Leave blank for all)
          </label>
          <input
            type="text"
            value={nUpOptions.pageRangeStr}
            onChange={(e) => patch({ pageRangeStr: e.target.value })}
            placeholder="e.g. 1-8, 10"
            className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-mono font-bold text-foreground outline-none focus:border-[#ff5500]"
          />
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. HALVE PDF PAGES (BOOK SPREAD / DUAL-PAGE SLICER) STUDIO
// ============================================================================

export interface HalvePdfStudioProps {
  activeFile: UploadedPdfLite | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  halveOptions: HalvePdfOptions;
  setHalveOptions: React.Dispatch<React.SetStateAction<HalvePdfOptions>>;
}

export function HalvePdfPreviewPanel({
  activeFile,
  fileInputRef,
  halveOptions,
  setHalveOptions,
}: HalvePdfStudioProps) {
  const totalPages = Math.max(1, activeFile?.pageCount || 1);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageUrl, setPageUrl] = useState<string | null>(null);
  const [pageAspect, setPageAspect] = useState(1.3);
  const [isLoading, setIsLoading] = useState(false);
  const [isDraggingCut, setIsDraggingCut] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  const safePage = Math.max(1, Math.min(totalPages, currentPage));
  const willHalve = shouldHalvePage(safePage, totalPages, halveOptions);

  const projectedOutputCount = useMemo(() => {
    let count = 0;
    for (let p = 1; p <= totalPages; p++) {
      count += shouldHalvePage(p, totalPages, halveOptions) ? 2 : 1;
    }
    return count;
  }, [totalPages, halveOptions]);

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
    renderPdfPage(activeFile.buffer, safePage, 1.5)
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
  }, [activeFile?.id, activeFile?.buffer, safePage]);

  const updateCutFromPointer = (clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const rawPct =
      halveOptions.direction === "vertical"
        ? ((clientX - rect.left) / Math.max(1, rect.width)) * 100
        : ((clientY - rect.top) / Math.max(1, rect.height)) * 100;
    const clamped = Math.max(20, Math.min(80, Math.round(rawPct)));
    setHalveOptions((prev) => ({ ...prev, splitRatioPercent: clamped }));
  };

  const stageW = pageAspect >= 1 ? 520 : 390;
  const stageH = Math.round(stageW / Math.max(0.4, pageAspect));
  const firstLabel =
    halveOptions.direction === "vertical"
      ? halveOptions.order === "reverse"
        ? "Page 2 (Left)"
        : "Page 1 (Left)"
      : halveOptions.order === "reverse"
        ? "Page 2 (Top)"
        : "Page 1 (Top)";
  const secondLabel =
    halveOptions.direction === "vertical"
      ? halveOptions.order === "reverse"
        ? "Page 1 (Right)"
        : "Page 2 (Right)"
      : halveOptions.order === "reverse"
        ? "Page 1 (Bottom)"
        : "Page 2 (Bottom)";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5500]" />
          <h3 className="font-display font-extrabold uppercase text-xs sm:text-sm tracking-wider text-foreground">
            INTERACTIVE PAGE HALVING CUT LINE
          </h3>
          <span className="rounded-full bg-[#ff5500]/12 border border-[#ff5500]/30 px-2.5 py-0.5 text-[11px] font-extrabold text-[#ff5500]">
            {totalPages} pages → {projectedOutputCount} pages
          </span>
        </div>

        <div className="flex items-center gap-1.5">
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
              Page {safePage} / {totalPages}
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

      {/* Interactive Cut Stage */}
      <div className="relative flex flex-col items-center justify-center overflow-auto rounded-2xl border border-border bg-neutral-100/90 dark:bg-[#0d0d11] p-5 min-h-[470px] max-h-[600px] select-none">
        {isLoading ? (
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <Loader2 className="h-7 w-7 animate-spin text-[#ff5500]" />
            <span className="text-xs font-bold">Rendering Page {safePage}...</span>
          </div>
        ) : pageUrl ? (
          <div
            ref={stageRef}
            onPointerDown={(e) => {
              if (!willHalve) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              setIsDraggingCut(true);
              updateCutFromPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!isDraggingCut) return;
              updateCutFromPointer(e.clientX, e.clientY);
            }}
            onPointerUp={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
              setIsDraggingCut(false);
            }}
            className={`relative bg-white shadow-2xl border border-neutral-300 dark:border-neutral-700 overflow-hidden shrink-0 touch-none ${
              willHalve
                ? halveOptions.direction === "vertical"
                  ? "cursor-ew-resize"
                  : "cursor-ns-resize"
                : "cursor-default"
            }`}
            style={{ width: `${stageW}px`, height: `${stageH}px` }}
          >
            <img
              src={pageUrl}
              alt={`Page ${safePage}`}
              draggable={false}
              className="w-full h-full object-fill block pointer-events-none select-none"
            />

            {willHalve ? (
              halveOptions.direction === "vertical" ? (
                <>
                  {/* Left Half Tint */}
                  <div
                    className="pointer-events-none absolute inset-y-0 left-0 bg-emerald-500/8 flex items-start justify-start p-2"
                    style={{ width: `${halveOptions.splitRatioPercent}%` }}
                  >
                    <span className="rounded-md bg-emerald-600/90 text-white px-2 py-0.5 text-[10px] font-black shadow">
                      {firstLabel}
                    </span>
                  </div>
                  {/* Right Half Tint */}
                  <div
                    className="pointer-events-none absolute inset-y-0 right-0 bg-blue-500/8 flex items-start justify-end p-2"
                    style={{ width: `${100 - halveOptions.splitRatioPercent}%` }}
                  >
                    <span className="rounded-md bg-blue-600/90 text-white px-2 py-0.5 text-[10px] font-black shadow">
                      {secondLabel}
                    </span>
                  </div>
                  {/* Vertical Cut Line + Scissor Pill */}
                  <div
                    className="pointer-events-none absolute inset-y-0 w-0.5 bg-[#ff5500] shadow-[0_0_10px_rgba(255,85,0,0.6)]"
                    style={{ left: `${halveOptions.splitRatioPercent}%` }}
                  >
                    {halveOptions.gutterTrimPt > 0 && (
                      <div
                        className="absolute inset-y-0 -translate-x-1/2 bg-rose-500/25 border-x border-rose-500/50"
                        style={{ width: `${Math.max(4, Math.round(halveOptions.gutterTrimPt * 0.8))}px` }}
                      />
                    )}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#ff5500] text-white px-2.5 py-1 text-[10px] font-black shadow-lg ring-2 ring-white">
                      <Scissors className="h-3 w-3" />
                      <span>{halveOptions.splitRatioPercent}%</span>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Top Half Tint */}
                  <div
                    className="pointer-events-none absolute inset-x-0 top-0 bg-emerald-500/8 flex items-start justify-start p-2"
                    style={{ height: `${halveOptions.splitRatioPercent}%` }}
                  >
                    <span className="rounded-md bg-emerald-600/90 text-white px-2 py-0.5 text-[10px] font-black shadow">
                      {firstLabel}
                    </span>
                  </div>
                  {/* Bottom Half Tint */}
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 bg-blue-500/8 flex items-end justify-start p-2"
                    style={{ height: `${100 - halveOptions.splitRatioPercent}%` }}
                  >
                    <span className="rounded-md bg-blue-600/90 text-white px-2 py-0.5 text-[10px] font-black shadow">
                      {secondLabel}
                    </span>
                  </div>
                  {/* Horizontal Cut Line + Scissor Pill */}
                  <div
                    className="pointer-events-none absolute inset-x-0 h-0.5 bg-[#ff5500] shadow-[0_0_10px_rgba(255,85,0,0.6)]"
                    style={{ top: `${halveOptions.splitRatioPercent}%` }}
                  >
                    {halveOptions.gutterTrimPt > 0 && (
                      <div
                        className="absolute inset-x-0 -translate-y-1/2 bg-rose-500/25 border-y border-rose-500/50"
                        style={{ height: `${Math.max(4, Math.round(halveOptions.gutterTrimPt * 0.8))}px` }}
                      />
                    )}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#ff5500] text-white px-2.5 py-1 text-[10px] font-black shadow-lg ring-2 ring-white">
                      <Scissors className="h-3 w-3" />
                      <span>{halveOptions.splitRatioPercent}%</span>
                    </div>
                  </div>
                </>
              )
            ) : (
              <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/80 text-white px-3 py-1 text-[11px] font-bold">
                Page {safePage} kept whole (excluded from halving)
              </div>
            )}
          </div>
        ) : null}

        {willHalve && (
          <div className="mt-2.5 text-[11px] font-semibold text-muted-foreground">
            Drag the orange scissor line directly on the page to fine-tune the exact cut position
          </div>
        )}
      </div>
    </div>
  );
}

export function HalvePdfSettingsPanel({
  halveOptions,
  setHalveOptions,
}: HalvePdfStudioProps) {
  const patch = (next: Partial<HalvePdfOptions>) =>
    setHalveOptions((prev) => ({ ...prev, ...next }));

  return (
    <div className="space-y-4 max-h-[640px] overflow-y-auto custom-scrollbar pr-1">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-muted-foreground">
          <Scissors className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>Halve Pages Settings</span>
        </div>
        <button
          type="button"
          onClick={() => setHalveOptions({ ...DEFAULT_HALVE_PDF_OPTIONS })}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground hover:text-[#ff5500] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* Cut Direction */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2">
        <label className="text-xs font-extrabold text-foreground block">Split Direction</label>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => patch({ direction: "vertical" })}
            className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
              halveOptions.direction === "vertical"
                ? "border-[#ff5500] bg-[#ff5500]/12 text-[#ff5500]"
                : "border-border bg-card text-foreground hover:border-foreground/30"
            }`}
          >
            <div className="text-[11px] font-extrabold">Vertical Cut (Left / Right)</div>
            <div className="text-[9.5px] opacity-75">2-page book spreads</div>
          </button>
          <button
            type="button"
            onClick={() => patch({ direction: "horizontal" })}
            className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
              halveOptions.direction === "horizontal"
                ? "border-[#ff5500] bg-[#ff5500]/12 text-[#ff5500]"
                : "border-border bg-card text-foreground hover:border-foreground/30"
            }`}
          >
            <div className="text-[11px] font-extrabold">Horizontal Cut (Top / Bottom)</div>
            <div className="text-[9.5px] opacity-75">Stacked receipts / slips</div>
          </button>
        </div>
      </div>

      {/* Split Ratio & Gutter Trim */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-3">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span className="text-muted-foreground">Cut Line Position</span>
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[#ff5500] font-extrabold">
                {halveOptions.splitRatioPercent}%
              </span>
              {halveOptions.splitRatioPercent !== 50 && (
                <button
                  type="button"
                  onClick={() => patch({ splitRatioPercent: 50 })}
                  className="text-[10px] font-bold text-muted-foreground hover:text-foreground underline cursor-pointer"
                >
                  Center (50%)
                </button>
              )}
            </div>
          </div>
          <input
            type="range"
            min={20}
            max={80}
            step={1}
            value={halveOptions.splitRatioPercent}
            onChange={(e) => patch({ splitRatioPercent: Number(e.target.value) })}
            className="w-full accent-[#ff5500]"
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span className="text-muted-foreground">Center Spine Gutter Trim</span>
            <span className="font-mono text-foreground">{halveOptions.gutterTrimPt}pt</span>
          </div>
          <input
            type="range"
            min={0}
            max={40}
            step={2}
            value={halveOptions.gutterTrimPt}
            onChange={(e) => patch({ gutterTrimPt: Number(e.target.value) })}
            className="w-full accent-[#ff5500]"
          />
          <p className="text-[10px] text-muted-foreground">
            Trims dark book-binding shadows cleanly along the center fold.
          </p>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-bold text-muted-foreground block">Output Half Order</label>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => patch({ order: "normal" })}
              className={`rounded-xl border py-1.5 text-[11px] font-bold cursor-pointer ${
                halveOptions.order === "normal"
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-card text-muted-foreground"
              }`}
            >
              {halveOptions.direction === "vertical" ? "Left → Right (LTR)" : "Top → Bottom"}
            </button>
            <button
              type="button"
              onClick={() => patch({ order: "reverse" })}
              className={`rounded-xl border py-1.5 text-[11px] font-bold cursor-pointer ${
                halveOptions.order === "reverse"
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-card text-muted-foreground"
              }`}
            >
              {halveOptions.direction === "vertical" ? "Right → Left (RTL)" : "Bottom → Top"}
            </button>
          </div>
        </div>
      </div>

      {/* Exclusions & Range */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2.5">
        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <div>
            <div className="text-xs font-bold text-foreground">Skip First Page (Cover)</div>
            <div className="text-[10px] text-muted-foreground">Keep front cover single-page</div>
          </div>
          <input
            type="checkbox"
            checked={halveOptions.skipFirstPage}
            onChange={(e) => patch({ skipFirstPage: e.target.checked })}
            className="h-4 w-4 accent-[#ff5500] cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <div>
            <div className="text-xs font-bold text-foreground">Skip Last Page (Back Cover)</div>
            <div className="text-[10px] text-muted-foreground">Keep back cover single-page</div>
          </div>
          <input
            type="checkbox"
            checked={halveOptions.skipLastPage}
            onChange={(e) => patch({ skipLastPage: e.target.checked })}
            className="h-4 w-4 accent-[#ff5500] cursor-pointer"
          />
        </label>

        <div className="space-y-1 pt-1">
          <label className="text-[11px] font-bold text-muted-foreground block">
            Specific Pages to Halve (Blank = All)
          </label>
          <input
            type="text"
            value={halveOptions.pageRangeStr}
            onChange={(e) => patch({ pageRangeStr: e.target.value })}
            placeholder="e.g. 2-10"
            className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-mono font-bold text-foreground outline-none focus:border-[#ff5500]"
          />
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 4. RASTERIZE PDF (FLATTEN TO UNEDITABLE IMAGE PDF) STUDIO
// ============================================================================

export interface RasterizePdfStudioProps {
  activeFile: UploadedPdfLite | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  rasterizeOptions: RasterizePdfOptions;
  setRasterizeOptions: React.Dispatch<React.SetStateAction<RasterizePdfOptions>>;
}

export function RasterizePdfPreviewPanel({
  activeFile,
  fileInputRef,
  rasterizeOptions,
}: RasterizePdfStudioProps) {
  const totalPages = Math.max(1, activeFile?.pageCount || 1);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageUrl, setPageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const safePage = Math.max(1, Math.min(totalPages, currentPage));
  const targetPages = useMemo(
    () => parseLayoutPageRange(rasterizeOptions.pageRangeStr, totalPages),
    [rasterizeOptions.pageRangeStr, totalPages]
  );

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
    renderPdfPage(activeFile.buffer, safePage, 1.45)
      .then((res) => {
        if (!alive) return;
        setPageUrl(res.dataUrl);
        setIsLoading(false);
      })
      .catch(() => {
        if (alive) setIsLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [activeFile?.id, activeFile?.buffer, safePage]);

  const filterCss =
    rasterizeOptions.colorMode === "grayscale"
      ? "grayscale(100%)"
      : rasterizeOptions.colorMode === "bw"
        ? "grayscale(100%) contrast(260%)"
        : "none";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5500]" />
          <h3 className="font-display font-extrabold uppercase text-xs sm:text-sm tracking-wider text-foreground">
            LIVE RASTERIZED OUTPUT PREVIEW
          </h3>
          <span className="rounded-full bg-[#ff5500]/12 border border-[#ff5500]/30 px-2.5 py-0.5 text-[11px] font-extrabold text-[#ff5500]">
            {rasterizeOptions.dpi} DPI · {rasterizeOptions.colorMode.toUpperCase()} ·{" "}
            {rasterizeOptions.imageFormat.toUpperCase()}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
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
              Page {safePage} / {totalPages}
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

      {/* Security / Flatten Badges */}
      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
        <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 px-2.5 py-1">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>No Selectable Text (Uneditable Image PDF)</span>
        </span>
        <span className="inline-flex items-center gap-1 rounded-lg bg-secondary border border-border text-foreground px-2.5 py-1">
          <ImageIcon className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>
            {targetPages.length} of {totalPages} page{totalPages === 1 ? "" : "s"} will be rasterized
          </span>
        </span>
      </div>

      {/* Live Filtered Preview */}
      <div className="flex items-center justify-center overflow-auto rounded-2xl border border-border bg-neutral-100/90 dark:bg-[#0d0d11] p-5 min-h-[450px] max-h-[580px]">
        {isLoading ? (
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <Loader2 className="h-7 w-7 animate-spin text-[#ff5500]" />
            <span className="text-xs font-bold">Rendering Page {safePage}...</span>
          </div>
        ) : pageUrl ? (
          <img
            src={pageUrl}
            alt={`Rasterized Page ${safePage}`}
            className="max-h-[520px] w-auto rounded-lg bg-white shadow-2xl border border-neutral-300 dark:border-neutral-700 transition-all"
            style={{ filter: targetPages.includes(safePage) ? filterCss : "none" }}
          />
        ) : null}
      </div>
    </div>
  );
}

export function RasterizePdfSettingsPanel({
  rasterizeOptions,
  setRasterizeOptions,
}: RasterizePdfStudioProps) {
  const patch = (next: Partial<RasterizePdfOptions>) =>
    setRasterizeOptions((prev) => ({ ...prev, ...next }));

  return (
    <div className="space-y-4 max-h-[640px] overflow-y-auto custom-scrollbar pr-1">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-muted-foreground">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>Rasterize PDF Settings</span>
        </div>
        <button
          type="button"
          onClick={() => setRasterizeOptions({ ...DEFAULT_RASTERIZE_PDF_OPTIONS })}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground hover:text-[#ff5500] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* DPI Resolution */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2">
        <label className="text-xs font-extrabold text-foreground block">Output Resolution (DPI)</label>
        <div className="grid grid-cols-5 gap-1">
          {([72, 100, 150, 200, 300] as RasterizeDpi[]).map((dpi) => (
            <button
              key={dpi}
              type="button"
              onClick={() => patch({ dpi })}
              className={`rounded-xl border py-2 text-[11px] font-mono font-extrabold transition cursor-pointer ${
                rasterizeOptions.dpi === dpi
                  ? "border-[#ff5500] bg-[#ff5500] text-white shadow-xs"
                  : "border-border bg-card text-foreground hover:border-foreground/30"
              }`}
            >
              {dpi}
            </button>
          ))}
        </div>
        <p className="text-[10px] text-muted-foreground">
          {rasterizeOptions.dpi <= 100
            ? "Compact web / email sharing (smallest file size)"
            : rasterizeOptions.dpi <= 150
              ? "Balanced crisp screen & office reading (Recommended)"
              : "High-resolution print-ready archival quality"}
        </p>
      </div>

      {/* Color Mode */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2">
        <label className="text-xs font-extrabold text-foreground block">Color Profile</label>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { id: "color", label: "Full Color" },
              { id: "grayscale", label: "Grayscale" },
              { id: "bw", label: "B&W Scan" },
            ] as Array<{ id: RasterizeColorMode; label: string }>
          ).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => patch({ colorMode: c.id })}
              className={`rounded-xl border py-2 text-[11px] font-bold transition cursor-pointer ${
                rasterizeOptions.colorMode === c.id
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Image Format & Quality */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-3">
        <div className="space-y-1.5">
          <label className="text-xs font-extrabold text-foreground block">Image Encoding</label>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => patch({ imageFormat: "jpeg" })}
              className={`rounded-xl border p-2 text-left transition cursor-pointer ${
                rasterizeOptions.imageFormat === "jpeg"
                  ? "border-[#ff5500] bg-[#ff5500]/12 text-[#ff5500]"
                  : "border-border bg-card text-foreground"
              }`}
            >
              <div className="text-[11px] font-extrabold">JPEG (Compact)</div>
              <div className="text-[9.5px] opacity-75">Smaller PDF size</div>
            </button>
            <button
              type="button"
              onClick={() => patch({ imageFormat: "png" })}
              className={`rounded-xl border p-2 text-left transition cursor-pointer ${
                rasterizeOptions.imageFormat === "png"
                  ? "border-[#ff5500] bg-[#ff5500]/12 text-[#ff5500]"
                  : "border-border bg-card text-foreground"
              }`}
            >
              <div className="text-[11px] font-extrabold">PNG (Lossless)</div>
              <div className="text-[9.5px] opacity-75">Zero compression artifacts</div>
            </button>
          </div>
        </div>

        {rasterizeOptions.imageFormat === "jpeg" && (
          <div className="space-y-1">
            <div className="flex justify-between text-[11px] font-bold">
              <span className="text-muted-foreground">JPEG Quality</span>
              <span className="font-mono text-foreground">{rasterizeOptions.jpegQuality}%</span>
            </div>
            <input
              type="range"
              min={50}
              max={100}
              step={2}
              value={rasterizeOptions.jpegQuality}
              onChange={(e) => patch({ jpegQuality: Number(e.target.value) })}
              className="w-full accent-[#ff5500]"
            />
          </div>
        )}
      </div>

      {/* Security & Range */}
      <div className="rounded-2xl border border-border bg-secondary/25 p-3.5 space-y-2.5">
        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <div>
            <div className="text-xs font-bold text-foreground">Strip Hidden Metadata</div>
            <div className="text-[10px] text-muted-foreground">Clears Author, Title &amp; Creator tags</div>
          </div>
          <input
            type="checkbox"
            checked={rasterizeOptions.sanitizeMetadata}
            onChange={(e) => patch({ sanitizeMetadata: e.target.checked })}
            className="h-4 w-4 accent-[#ff5500] cursor-pointer"
          />
        </label>

        <div className="space-y-1">
          <label className="text-[11px] font-bold text-muted-foreground block">
            Specific Pages (Leave blank for all pages)
          </label>
          <input
            type="text"
            value={rasterizeOptions.pageRangeStr}
            onChange={(e) => patch({ pageRangeStr: e.target.value })}
            placeholder="e.g. 1-4"
            className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-mono font-bold text-foreground outline-none focus:border-[#ff5500]"
          />
        </div>
      </div>
    </div>
  );
}
