// Full-Screen Interactive Annotate PDF Studio:
// Top toolbar, collapsible 3-tab Left Sidebar (Comments / Pages / Search),
// floating vertical Left Tool Dock (Highlight, Underline, Strike, Squiggly, Note, Text, Line, Arrow, Rect, Ellipse, Callout, Freehand, Stamp, Image, Eraser, Color & Stroke),
// and interactive high-DPI PDF canvas with drag-draw, move, resize, inline edit, undo/redo, and vector PDF export.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  MousePointer2,
  Highlighter,
  Underline,
  Strikethrough,
  Waves,
  MessageSquare,
  Type,
  Minus,
  ArrowUpRight,
  Square,
  Circle,
  MessageSquareQuote,
  PenTool,
  Stamp,
  Image as ImageIcon,
  Eraser,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  Search,
  Layers,
  PanelLeft,
  Download,
  Upload,
  X,
  Sun,
  Moon,
  Trash2,
  Loader2,
  SlidersHorizontal,
  Check,
  Copy,
} from "lucide-react";
import {
  type PdfAnnotationItem,
  type PdfAnnotationPoint,
  type PdfAnnotationTool,
} from "@/lib/pdf-annotations";
import { getPdfJs, renderPdfPage } from "@/lib/pdf-preview";

interface AnnotatePdfStudioProps {
  file: {
    id: string;
    name: string;
    size: number;
    buffer: ArrayBuffer;
    pageCount?: number | undefined;
    thumbnailUrl?: string | undefined;
  };
  annotations: PdfAnnotationItem[];
  setAnnotations: React.Dispatch<React.SetStateAction<PdfAnnotationItem[]>>;
  processing: boolean;
  onExportAnnotatedPdf: () => void;
  onQuickDownloadAnnotatedPdf: () => void;
  onUploadNewPdf: () => void;
  onClose: () => void;
}

const COLOR_SWATCHES = [
  { hex: "#facc15", label: "Yellow" },
  { hex: "#ff5500", label: "Brand Orange" },
  { hex: "#ef4444", label: "Red" },
  { hex: "#22c55e", label: "Green" },
  { hex: "#3b82f6", label: "Blue" },
  { hex: "#a855f7", label: "Purple" },
  { hex: "#111827", label: "Black" },
];

const STAMP_PRESETS = [
  { label: "APPROVED", color: "#16a34a" },
  { label: "CONFIDENTIAL", color: "#dc2626" },
  { label: "DRAFT", color: "#ff5500" },
  { label: "REVIEWED", color: "#2563eb" },
  { label: "URGENT", color: "#dc2626" },
  { label: "REJECTED", color: "#b91c1c" },
  { label: "FINAL", color: "#111827" },
];

const DOCK_TOOLS: {
  id: PdfAnnotationTool;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  defaultColor?: string;
}[] = [
  { id: "select", label: "Select & Move (V)", Icon: MousePointer2 },
  { id: "highlight", label: "Highlight Text", Icon: Highlighter, defaultColor: "#facc15" },
  { id: "underline", label: "Underline", Icon: Underline, defaultColor: "#22c55e" },
  { id: "strikethrough", label: "Strikethrough", Icon: Strikethrough, defaultColor: "#ef4444" },
  { id: "squiggly", label: "Squiggly Line", Icon: Waves, defaultColor: "#ef4444" },
  { id: "note", label: "Sticky Note Comment", Icon: MessageSquare, defaultColor: "#ff5500" },
  { id: "text", label: "Add Text", Icon: Type, defaultColor: "#111827" },
  { id: "line", label: "Straight Line", Icon: Minus, defaultColor: "#ef4444" },
  { id: "arrow", label: "Arrow Pointer", Icon: ArrowUpRight, defaultColor: "#ff5500" },
  { id: "rect", label: "Rectangle", Icon: Square, defaultColor: "#ff5500" },
  { id: "ellipse", label: "Circle / Ellipse", Icon: Circle, defaultColor: "#ff5500" },
  { id: "callout", label: "Callout Box", Icon: MessageSquareQuote, defaultColor: "#ff5500" },
  { id: "freehand", label: "Freehand Pen", Icon: PenTool, defaultColor: "#ef4444" },
  { id: "stamp", label: "Rubber Stamp", Icon: Stamp, defaultColor: "#16a34a" },
  { id: "image", label: "Insert Image", Icon: ImageIcon },
  { id: "eraser", label: "Eraser (Click to Delete)", Icon: Eraser },
];

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function makeSquigglySvgPath(x: number, y: number, w: number): string {
  const step = 6;
  const amp = 2.4;
  let d = `M ${x.toFixed(1)} ${y.toFixed(1)}`;
  let cx = x;
  let up = true;
  while (cx < x + w) {
    const nx = Math.min(x + w, cx + step);
    const mid = (cx + nx) / 2;
    d += ` Q ${mid.toFixed(1)} ${(up ? y - amp : y + amp).toFixed(1)} ${nx.toFixed(1)} ${y.toFixed(1)}`;
    cx = nx;
    up = !up;
  }
  return d;
}

export function AnnotatePdfStudio({
  file,
  annotations,
  setAnnotations,
  processing,
  onExportAnnotatedPdf,
  onQuickDownloadAnnotatedPdf,
  onUploadNewPdf,
  onClose,
}: AnnotatePdfStudioProps) {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === "undefined") return true;
    return document.documentElement.classList.contains("dark") || true;
  });
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [sidebarTab, setSidebarTab] = useState<"comments" | "pages" | "search">("comments");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [zoom, setZoom] = useState<number>(100);
  const [activeTool, setActiveTool] = useState<PdfAnnotationTool>("highlight");
  const [activeColor, setActiveColor] = useState<string>("#facc15");
  const [strokeWidth, setStrokeWidth] = useState<number>(2.5);
  const [opacity, setOpacity] = useState<number>(0.4);
  const [fontSize, setFontSize] = useState<number>(14);
  const [shapeFilled, setShapeFilled] = useState<boolean>(false);
  const [activeStamp, setActiveStamp] = useState<string>("APPROVED");

  const [showColorPopover, setShowColorPopover] = useState<boolean>(false);
  const [showStylePopover, setShowStylePopover] = useState<boolean>(false);
  const [showStampPopover, setShowStampPopover] = useState<boolean>(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [undoStack, setUndoStack] = useState<PdfAnnotationItem[][]>([]);
  const [redoStack, setRedoStack] = useState<PdfAnnotationItem[][]>([]);

  // Page render state
  const [pageImgUrl, setPageImgUrl] = useState<string | null>(null);
  const [pageDims, setPageDims] = useState<{ width: number; height: number }>({ width: 595, height: 842 });
  const [loadingPage, setLoadingPage] = useState<boolean>(false);
  const [pageThumbs, setPageThumbs] = useState<Record<number, string>>({});

  // Search state
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [pageTexts, setPageTexts] = useState<Record<number, string>>({});
  const [searchingPdf, setSearchingPdf] = useState<boolean>(false);

  // Drawing / dragging interaction state
  const [draftAnn, setDraftAnn] = useState<PdfAnnotationItem | null>(null);
  const interactionRef = useRef<{
    mode: "draw" | "move" | "resize";
    startX: number;
    startY: number;
    targetId?: string;
    origAnn?: PdfAnnotationItem;
    points?: PdfAnnotationPoint[];
  } | null>(null);

  const canvasBoxRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const totalPages = Math.max(1, file.pageCount || 1);

  // Lock body scroll while full-screen studio is open
  useEffect(() => {
    if (typeof document === "undefined") return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Render active page at crisp DPI
  useEffect(() => {
    let cancelled = false;
    setLoadingPage(true);
    const safePage = clamp(currentPage, 1, totalPages);
    renderPdfPage(file.buffer, safePage, 1.85)
      .then((res) => {
        if (cancelled) return;
        setPageImgUrl(res.dataUrl);
        setPageDims({ width: res.width / 1.85, height: res.height / 1.85 });
      })
      .catch((err) => {
        if (!cancelled) console.warn("Annotate studio page render error:", err);
      })
      .finally(() => {
        if (!cancelled) setLoadingPage(false);
      });
    return () => {
      cancelled = true;
    };
  }, [file.id, file.buffer, currentPage, totalPages]);

  // Load page thumbnails for Pages tab
  useEffect(() => {
    let cancelled = false;
    setPageThumbs(file.thumbnailUrl ? { 1: file.thumbnailUrl } : {});
    const load = async () => {
      const limit = Math.min(totalPages, 50);
      for (let p = 1; p <= limit; p++) {
        if (cancelled) break;
        if (p === 1 && file.thumbnailUrl) continue;
        try {
          const res = await renderPdfPage(file.buffer, p, 0.35);
          if (cancelled) break;
          setPageThumbs((prev) => ({ ...prev, [p]: res.dataUrl }));
        } catch {
          // ignore
        }
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [file.id, file.buffer, file.thumbnailUrl, totalPages]);

  // Extract page text lazily when Search tab is opened
  useEffect(() => {
    if (sidebarTab !== "search" || Object.keys(pageTexts).length > 0) return;
    let cancelled = false;
    setSearchingPdf(true);
    (async () => {
      try {
        const pdfjs = await getPdfJs();
        const task = pdfjs.getDocument({ data: new Uint8Array(file.buffer.slice(0)) });
        const doc = await task.promise;
        const map: Record<number, string> = {};
        for (let p = 1; p <= Math.min(doc.numPages, 80); p++) {
          if (cancelled) break;
          const pg = await doc.getPage(p);
          const tc = await pg.getTextContent();
          map[p] = (tc.items as any[]).map((it) => it?.str || "").join(" ").replace(/\s+/g, " ").trim();
        }
        await (doc as any).destroy?.().catch?.(() => {});
        if (!cancelled) setPageTexts(map);
      } catch {
        // ignore search extraction errors
      } finally {
        if (!cancelled) setSearchingPdf(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sidebarTab, file.buffer, pageTexts]);

  const commitAnnotations = (next: PdfAnnotationItem[]) => {
    setUndoStack((prev) => [...prev.slice(-39), annotations]);
    setRedoStack([]);
    setAnnotations(next);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1]!;
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((r) => [...r, annotations]);
    setAnnotations(prev);
    setSelectedId(null);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1]!;
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((s) => [...s, annotations]);
    setAnnotations(next);
  };

  const deleteAnnotation = (id: string) => {
    commitAnnotations(annotations.filter((a) => a.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const updateAnnotation = (id: string, patch: Partial<PdfAnnotationItem>) => {
    setAnnotations((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  };

  // Keyboard shortcuts (Ctrl+Z, Ctrl+Y, Delete, Escape)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      const isEditingText = tag === "input" || tag === "textarea";
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !isEditingText) {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y" && !isEditingText) {
        e.preventDefault();
        handleRedo();
      } else if ((e.key === "Delete" || e.key === "Backspace") && selectedId && !isEditingText) {
        e.preventDefault();
        deleteAnnotation(selectedId);
      } else if (e.key === "Escape") {
        setActiveTool("select");
        setSelectedId(null);
        setShowColorPopover(false);
        setShowStylePopover(false);
        setShowStampPopover(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId, annotations, undoStack, redoStack]);

  const selectTool = (t: PdfAnnotationTool) => {
    if (t === "image") {
      imageInputRef.current?.click();
      return;
    }
    setActiveTool(t);
    setShowColorPopover(false);
    setShowStylePopover(false);
    setShowStampPopover(t === "stamp");

    const meta = DOCK_TOOLS.find((d) => d.id === t);
    if (t === "highlight") {
      setActiveColor("#facc15");
      setOpacity(0.4);
    } else if (meta?.defaultColor) {
      setActiveColor(meta.defaultColor);
      setOpacity(1);
    }
  };

  const handleImageFilePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const imgFile = e.target.files?.[0];
    e.target.value = "";
    if (!imgFile) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      if (!dataUrl) return;
      const newAnn: PdfAnnotationItem = {
        id: `ann-${Date.now()}`,
        pageNumber: currentPage,
        kind: "image",
        xPercent: 28,
        yPercent: 28,
        widthPercent: 32,
        heightPercent: 22,
        color: activeColor,
        strokeWidth: 1,
        opacity: 1,
        imageDataUrl: dataUrl,
        text: imgFile.name,
        createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      commitAnnotations([...annotations, newAnn]);
      setSelectedId(newAnn.id);
      setActiveTool("select");
    };
    reader.readAsDataURL(imgFile);
  };

  const getPointerPct = (clientX: number, clientY: number): { xPct: number; yPct: number } => {
    const rect = canvasBoxRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return { xPct: 0, yPct: 0 };
    return {
      xPct: clamp(((clientX - rect.left) / rect.width) * 100, 0, 100),
      yPct: clamp(((clientY - rect.top) / rect.height) * 100, 0, 100),
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    setShowColorPopover(false);
    setShowStylePopover(false);
    setShowStampPopover(false);

    const { xPct, yPct } = getPointerPct(e.clientX, e.clientY);

    if (activeTool === "select" || activeTool === "eraser") {
      setSelectedId(null);
      return;
    }

    const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    // Instant click-to-place tools: Sticky Note, Free Text, Stamp
    if (activeTool === "note") {
      const newAnn: PdfAnnotationItem = {
        id: `ann-${Date.now()}`,
        pageNumber: currentPage,
        kind: "note",
        xPercent: clamp(xPct - 1.5, 1, 95),
        yPercent: clamp(yPct - 1.5, 1, 95),
        widthPercent: 3.5,
        heightPercent: 3.5,
        color: activeColor,
        strokeWidth: 2,
        opacity: 1,
        text: "New comment...",
        author: "Reviewer",
        createdAt: nowTime,
      };
      commitAnnotations([...annotations, newAnn]);
      setSelectedId(newAnn.id);
      setSidebarOpen(true);
      setSidebarTab("comments");
      setActiveTool("select");
      return;
    }

    if (activeTool === "text") {
      const newAnn: PdfAnnotationItem = {
        id: `ann-${Date.now()}`,
        pageNumber: currentPage,
        kind: "text",
        xPercent: clamp(xPct, 1, 75),
        yPercent: clamp(yPct, 1, 92),
        widthPercent: 28,
        heightPercent: 6,
        color: activeColor,
        strokeWidth: 1,
        opacity: 1,
        fontSize,
        text: "Type text here",
        createdAt: nowTime,
      };
      commitAnnotations([...annotations, newAnn]);
      setSelectedId(newAnn.id);
      setActiveTool("select");
      return;
    }

    if (activeTool === "stamp") {
      const stampMeta = STAMP_PRESETS.find((s) => s.label === activeStamp) || STAMP_PRESETS[0]!;
      const newAnn: PdfAnnotationItem = {
        id: `ann-${Date.now()}`,
        pageNumber: currentPage,
        kind: "stamp",
        xPercent: clamp(xPct - 11, 2, 74),
        yPercent: clamp(yPct - 3, 2, 90),
        widthPercent: 22,
        heightPercent: 6.5,
        color: stampMeta.color,
        strokeWidth: 2.5,
        opacity: 0.92,
        fontSize: 16,
        text: stampMeta.label,
        rotation: -8,
        createdAt: nowTime,
      };
      commitAnnotations([...annotations, newAnn]);
      setSelectedId(newAnn.id);
      setActiveTool("select");
      return;
    }

    // Drag-to-draw tools: Highlight, Underline, Strikethrough, Squiggly, Line, Arrow, Rect, Ellipse, Callout, Freehand
    e.currentTarget.setPointerCapture(e.pointerId);
    const id = `ann-${Date.now()}`;
    const startPoints: PdfAnnotationPoint[] = [{ xPercent: xPct, yPercent: yPct }];
    const initialDraft: PdfAnnotationItem = {
      id,
      pageNumber: currentPage,
      kind: activeTool as PdfAnnotationItem["kind"],
      xPercent: xPct,
      yPercent: yPct,
      widthPercent: 0.5,
      heightPercent: 0.5,
      x2Percent: xPct,
      y2Percent: yPct,
      points: activeTool === "freehand" ? startPoints : undefined,
      color: activeColor,
      fillColor: shapeFilled ? activeColor : "transparent",
      strokeWidth,
      opacity: activeTool === "highlight" ? Math.min(0.55, opacity) : opacity,
      fontSize,
      text: activeTool === "callout" ? "Callout note" : undefined,
      createdAt: nowTime,
    };
    setDraftAnn(initialDraft);
    interactionRef.current = {
      mode: "draw",
      startX: xPct,
      startY: yPct,
      points: startPoints,
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const inter = interactionRef.current;
    if (!inter) return;
    const { xPct, yPct } = getPointerPct(e.clientX, e.clientY);

    if (inter.mode === "draw" && draftAnn) {
      if (draftAnn.kind === "freehand") {
        const pts = [...(inter.points || []), { xPercent: xPct, yPercent: yPct }];
        inter.points = pts;
        const xs = pts.map((p) => p.xPercent);
        const ys = pts.map((p) => p.yPercent);
        const minX = Math.min(...xs);
        const minY = Math.min(...ys);
        setDraftAnn({
          ...draftAnn,
          xPercent: minX,
          yPercent: minY,
          widthPercent: Math.max(1, Math.max(...xs) - minX),
          heightPercent: Math.max(1, Math.max(...ys) - minY),
          points: pts,
        });
      } else if (draftAnn.kind === "line" || draftAnn.kind === "arrow") {
        setDraftAnn({
          ...draftAnn,
          x2Percent: xPct,
          y2Percent: yPct,
          widthPercent: Math.abs(xPct - inter.startX),
          heightPercent: Math.abs(yPct - inter.startY),
        });
      } else if (draftAnn.kind === "callout") {
        const boxX = clamp(xPct, 2, 74);
        const boxY = clamp(yPct, 2, 86);
        setDraftAnn({
          ...draftAnn,
          xPercent: boxX,
          yPercent: boxY,
          widthPercent: 24,
          heightPercent: 8,
          x2Percent: inter.startX,
          y2Percent: inter.startY,
        });
      } else {
        const minX = Math.min(inter.startX, xPct);
        const minY = Math.min(inter.startY, yPct);
        const w = Math.max(1, Math.abs(xPct - inter.startX));
        const h =
          draftAnn.kind === "underline" || draftAnn.kind === "strikethrough" || draftAnn.kind === "squiggly"
            ? Math.max(2.2, Math.abs(yPct - inter.startY))
            : Math.max(1.8, Math.abs(yPct - inter.startY));
        setDraftAnn({
          ...draftAnn,
          xPercent: minX,
          yPercent: minY,
          widthPercent: w,
          heightPercent: h,
        });
      }
    } else if (inter.mode === "move" && inter.targetId && inter.origAnn) {
      const dx = xPct - inter.startX;
      const dy = yPct - inter.startY;
      const o = inter.origAnn;
      if (o.kind === "freehand" && o.points) {
        updateAnnotation(inter.targetId, {
          xPercent: clamp(o.xPercent + dx, 0, 98),
          yPercent: clamp(o.yPercent + dy, 0, 98),
          points: o.points.map((pt) => ({
            xPercent: clamp(pt.xPercent + dx, 0, 100),
            yPercent: clamp(pt.yPercent + dy, 0, 100),
          })),
        });
      } else if (o.kind === "line" || o.kind === "arrow") {
        updateAnnotation(inter.targetId, {
          xPercent: clamp(o.xPercent + dx, 0, 100),
          yPercent: clamp(o.yPercent + dy, 0, 100),
          x2Percent: clamp((o.x2Percent ?? o.xPercent) + dx, 0, 100),
          y2Percent: clamp((o.y2Percent ?? o.yPercent) + dy, 0, 100),
        });
      } else {
        updateAnnotation(inter.targetId, {
          xPercent: clamp(o.xPercent + dx, 0, 100 - o.widthPercent),
          yPercent: clamp(o.yPercent + dy, 0, 100 - o.heightPercent),
        });
      }
    } else if (inter.mode === "resize" && inter.targetId && inter.origAnn) {
      const dx = xPct - inter.startX;
      const dy = yPct - inter.startY;
      const o = inter.origAnn;
      updateAnnotation(inter.targetId, {
        widthPercent: clamp(o.widthPercent + dx, 3, 100 - o.xPercent),
        heightPercent: clamp(o.heightPercent + dy, 2, 100 - o.yPercent),
      });
    }
  };

  const handleCanvasPointerUp = () => {
    const inter = interactionRef.current;
    if (!inter) return;
    if (inter.mode === "draw" && draftAnn) {
      const isTiny =
        draftAnn.kind !== "freehand" &&
        draftAnn.kind !== "callout" &&
        draftAnn.widthPercent < 1.2 &&
        draftAnn.heightPercent < 1.2;
      if (!isTiny) {
        commitAnnotations([...annotations, draftAnn]);
        setSelectedId(draftAnn.id);
      }
      setDraftAnn(null);
    }
    interactionRef.current = null;
  };

  const startMoveAnnotation = (e: React.PointerEvent, ann: PdfAnnotationItem) => {
    e.stopPropagation();
    if (activeTool === "eraser") {
      deleteAnnotation(ann.id);
      return;
    }
    setSelectedId(ann.id);
    if (activeTool !== "select") return;
    const { xPct, yPct } = getPointerPct(e.clientX, e.clientY);
    setUndoStack((prev) => [...prev.slice(-39), annotations]);
    setRedoStack([]);
    interactionRef.current = {
      mode: "move",
      startX: xPct,
      startY: yPct,
      targetId: ann.id,
      origAnn: ann,
    };
  };

  const startResizeAnnotation = (e: React.PointerEvent, ann: PdfAnnotationItem) => {
    e.stopPropagation();
    const { xPct, yPct } = getPointerPct(e.clientX, e.clientY);
    setUndoStack((prev) => [...prev.slice(-39), annotations]);
    setRedoStack([]);
    interactionRef.current = {
      mode: "resize",
      startX: xPct,
      startY: yPct,
      targetId: ann.id,
      origAnn: ann,
    };
  };

  const pageAnnotations = useMemo(
    () => annotations.filter((a) => a.pageNumber === currentPage),
    [annotations, currentPage]
  );

  const selectedAnn = useMemo(
    () => annotations.find((a) => a.id === selectedId) || null,
    [annotations, selectedId]
  );

  const searchHits = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return [];
    const hits: { page: number; snippet: string }[] = [];
    for (const [pStr, text] of Object.entries(pageTexts)) {
      const idx = text.toLowerCase().indexOf(q);
      if (idx >= 0) {
        const start = Math.max(0, idx - 32);
        const end = Math.min(text.length, idx + q.length + 52);
        hits.push({
          page: Number(pStr),
          snippet: `${start > 0 ? "..." : ""}${text.slice(start, end)}${end < text.length ? "..." : ""}`,
        });
      }
    }
    return hits.sort((a, b) => a.page - b.page);
  }, [searchTerm, pageTexts]);

  // Scaled canvas size in CSS pixels
  const baseRenderW = Math.min(760, Math.max(460, pageDims.width * 1.15));
  const canvasPxW = Math.round(baseRenderW * (zoom / 100));
  const canvasPxH = Math.round(canvasPxW * (pageDims.height / Math.max(1, pageDims.width)));

  const renderSvgAnnotation = (ann: PdfAnnotationItem, isDraft = false) => {
    const x = (ann.xPercent / 100) * canvasPxW;
    const y = (ann.yPercent / 100) * canvasPxH;
    const w = (ann.widthPercent / 100) * canvasPxW;
    const h = (ann.heightPercent / 100) * canvasPxH;
    const isSel = !isDraft && ann.id === selectedId;
    const pointerProps = isDraft
      ? {}
      : {
          style: { cursor: activeTool === "eraser" ? "crosshair" : activeTool === "select" ? "move" : "pointer" },
          onPointerDown: (e: React.PointerEvent) => startMoveAnnotation(e, ann),
        };

    if (ann.kind === "highlight") {
      return (
        <rect
          key={ann.id}
          x={x}
          y={y}
          width={Math.max(4, w)}
          height={Math.max(4, h)}
          rx={2}
          fill={ann.color}
          fillOpacity={ann.opacity}
          stroke={isSel ? "#ff5500" : "none"}
          strokeWidth={isSel ? 1.5 : 0}
          strokeDasharray={isSel ? "4 2" : undefined}
          {...pointerProps}
        />
      );
    }

    if (ann.kind === "underline") {
      return (
        <g key={ann.id} {...pointerProps}>
          <rect x={x} y={y} width={Math.max(4, w)} height={Math.max(10, h)} fill="transparent" />
          <line
            x1={x}
            y1={y + h}
            x2={x + w}
            y2={y + h}
            stroke={ann.color}
            strokeWidth={Math.max(2, ann.strokeWidth)}
            strokeOpacity={ann.opacity}
          />
        </g>
      );
    }

    if (ann.kind === "strikethrough") {
      return (
        <g key={ann.id} {...pointerProps}>
          <rect x={x} y={y} width={Math.max(4, w)} height={Math.max(10, h)} fill="transparent" />
          <line
            x1={x}
            y1={y + h / 2}
            x2={x + w}
            y2={y + h / 2}
            stroke={ann.color}
            strokeWidth={Math.max(2, ann.strokeWidth)}
            strokeOpacity={ann.opacity}
          />
        </g>
      );
    }

    if (ann.kind === "squiggly") {
      return (
        <g key={ann.id} {...pointerProps}>
          <rect x={x} y={y} width={Math.max(4, w)} height={Math.max(10, h)} fill="transparent" />
          <path
            d={makeSquigglySvgPath(x, y + h, Math.max(4, w))}
            fill="none"
            stroke={ann.color}
            strokeWidth={Math.max(1.8, ann.strokeWidth * 0.85)}
            strokeOpacity={ann.opacity}
          />
        </g>
      );
    }

    if (ann.kind === "line" || ann.kind === "arrow") {
      const x2 = ((ann.x2Percent ?? ann.xPercent + ann.widthPercent) / 100) * canvasPxW;
      const y2 = ((ann.y2Percent ?? ann.yPercent + ann.heightPercent) / 100) * canvasPxH;
      const angle = Math.atan2(y2 - y, x2 - x);
      const headLen = Math.max(10, ann.strokeWidth * 4.5);
      const spread = Math.PI / 6.5;
      const ax1 = x2 - headLen * Math.cos(angle - spread);
      const ay1 = y2 - headLen * Math.sin(angle - spread);
      const ax2 = x2 - headLen * Math.cos(angle + spread);
      const ay2 = y2 - headLen * Math.sin(angle + spread);

      return (
        <g key={ann.id} {...pointerProps}>
          <line x1={x} y1={y} x2={x2} y2={y2} stroke="transparent" strokeWidth={14} />
          <line
            x1={x}
            y1={y}
            x2={x2}
            y2={y2}
            stroke={ann.color}
            strokeWidth={ann.strokeWidth}
            strokeOpacity={ann.opacity}
            strokeLinecap="round"
          />
          {ann.kind === "arrow" && (
            <polyline
              points={`${ax1},${ay1} ${x2},${y2} ${ax2},${ay2}`}
              fill="none"
              stroke={ann.color}
              strokeWidth={ann.strokeWidth}
              strokeOpacity={ann.opacity}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </g>
      );
    }

    if (ann.kind === "rect") {
      return (
        <rect
          key={ann.id}
          x={x}
          y={y}
          width={Math.max(4, w)}
          height={Math.max(4, h)}
          fill={ann.fillColor && ann.fillColor !== "transparent" ? ann.fillColor : "transparent"}
          fillOpacity={ann.fillColor && ann.fillColor !== "transparent" ? 0.22 : 0}
          stroke={ann.color}
          strokeWidth={ann.strokeWidth}
          strokeOpacity={ann.opacity}
          {...pointerProps}
        />
      );
    }

    if (ann.kind === "ellipse") {
      return (
        <ellipse
          key={ann.id}
          cx={x + w / 2}
          cy={y + h / 2}
          rx={Math.max(2, w / 2)}
          ry={Math.max(2, h / 2)}
          fill={ann.fillColor && ann.fillColor !== "transparent" ? ann.fillColor : "transparent"}
          fillOpacity={ann.fillColor && ann.fillColor !== "transparent" ? 0.22 : 0}
          stroke={ann.color}
          strokeWidth={ann.strokeWidth}
          strokeOpacity={ann.opacity}
          {...pointerProps}
        />
      );
    }

    if (ann.kind === "freehand" && ann.points && ann.points.length >= 2) {
      const ptsStr = ann.points
        .map((p) => `${((p.xPercent / 100) * canvasPxW).toFixed(1)},${((p.yPercent / 100) * canvasPxH).toFixed(1)}`)
        .join(" ");
      return (
        <g key={ann.id} {...pointerProps}>
          <polyline points={ptsStr} fill="none" stroke="transparent" strokeWidth={14} />
          <polyline
            points={ptsStr}
            fill="none"
            stroke={ann.color}
            strokeWidth={ann.strokeWidth}
            strokeOpacity={ann.opacity}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      );
    }

    if (ann.kind === "callout" && ann.x2Percent !== undefined && ann.y2Percent !== undefined) {
      const tx = (ann.x2Percent / 100) * canvasPxW;
      const ty = (ann.y2Percent / 100) * canvasPxH;
      const anchorX = tx < x ? x : tx > x + w ? x + w : x + w / 2;
      const anchorY = y + h / 2;
      return (
        <line
          key={`${ann.id}-leader`}
          x1={anchorX}
          y1={anchorY}
          x2={tx}
          y2={ty}
          stroke={ann.color}
          strokeWidth={Math.max(1.8, ann.strokeWidth)}
          strokeLinecap="round"
        />
      );
    }

    return null;
  };

  if (typeof document === "undefined") return null;

  const shellBg = isDark ? "bg-[#1a1b1f] text-neutral-100" : "bg-[#f3f4f6] text-neutral-900";
  const barBg = isDark ? "bg-[#23252b] border-white/10" : "bg-white border-neutral-200";
  const panelBg = isDark ? "bg-[#1f2127] border-white/10" : "bg-white border-neutral-200";
  const dockBg = isDark ? "bg-[#262830] border-white/12 shadow-2xl" : "bg-white border-neutral-200 shadow-xl";

  return createPortal(
    <div className={`fixed inset-0 z-[99990] flex flex-col select-none ${shellBg}`}>
      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleImageFilePicked}
        className="hidden"
      />

      {/* TOP STUDIO TOOLBAR (matches reference layout + bg.tools Orange/Black accent) */}
      <header className={`h-12 shrink-0 border-b px-3 flex items-center justify-between gap-2 ${barBg}`}>
        {/* Left Action Group */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              sidebarOpen
                ? "bg-[#ff5500]/15 text-[#ff5500]"
                : isDark
                  ? "hover:bg-white/10 text-neutral-300"
                  : "hover:bg-neutral-100 text-neutral-700"
            }`}
            title="Toggle Sidebar"
          >
            <PanelLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onUploadNewPdf}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              isDark ? "hover:bg-white/10 text-neutral-300" : "hover:bg-neutral-100 text-neutral-700"
            }`}
            title="Open another PDF"
          >
            <Upload className="h-4 w-4" />
          </button>

          <div className={`h-5 w-px mx-1 ${isDark ? "bg-white/10" : "bg-neutral-200"}`} />

          <button
            type="button"
            disabled={undoStack.length === 0}
            onClick={handleUndo}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-30 ${
              isDark ? "hover:bg-white/10 text-neutral-200" : "hover:bg-neutral-100 text-neutral-700"
            }`}
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={redoStack.length === 0}
            onClick={handleRedo}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-30 ${
              isDark ? "hover:bg-white/10 text-neutral-200" : "hover:bg-neutral-100 text-neutral-700"
            }`}
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="h-4 w-4" />
          </button>

          <div className={`hidden sm:block h-5 w-px mx-1 ${isDark ? "bg-white/10" : "bg-neutral-200"}`} />

          {/* Page Pager */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className={`p-1 rounded-md disabled:opacity-30 cursor-pointer ${
                isDark ? "hover:bg-white/10" : "hover:bg-neutral-100"
              }`}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs font-mono font-bold px-1.5">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className={`p-1 rounded-md disabled:opacity-30 cursor-pointer ${
                isDark ? "hover:bg-white/10" : "hover:bg-neutral-100"
              }`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className={`hidden md:block h-5 w-px mx-1 ${isDark ? "bg-white/10" : "bg-neutral-200"}`} />

          {/* Zoom Controls */}
          <div className="hidden md:flex items-center gap-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(50, z - 15))}
              className={`p-1.5 rounded-lg cursor-pointer ${isDark ? "hover:bg-white/10" : "hover:bg-neutral-100"}`}
              title="Zoom Out"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(100)}
              className={`px-2 py-1 rounded-md text-[11px] font-mono font-bold cursor-pointer ${
                isDark ? "hover:bg-white/10" : "hover:bg-neutral-100"
              }`}
              title="Reset Zoom"
            >
              {zoom}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(220, z + 15))}
              className={`p-1.5 rounded-lg cursor-pointer ${isDark ? "hover:bg-white/10" : "hover:bg-neutral-100"}`}
              title="Zoom In"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>

          {/* Active Mode Pill */}
          <span className="hidden lg:inline-flex items-center gap-1.5 ml-2 rounded-lg border border-[#ff5500]/35 bg-[#ff5500]/10 px-2.5 py-1 text-[11px] font-extrabold text-[#ff5500]">
            <PenTool className="h-3 w-3" />
            <span>Annotate ({annotations.length})</span>
          </span>
        </div>

        {/* Center Filename */}
        <div className="hidden xl:flex items-center gap-2 min-w-0 max-w-xs">
          <span className="text-xs font-bold truncate opacity-80" title={file.name}>
            {file.name}
          </span>
        </div>

        {/* Right Actions: Theme + Save/Download + Close */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              isDark ? "hover:bg-white/10 text-amber-400" : "hover:bg-neutral-100 text-neutral-700"
            }`}
            title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            disabled={processing}
            onClick={onQuickDownloadAnnotatedPdf}
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
              isDark
                ? "border-white/15 bg-white/5 hover:bg-white/10 text-white"
                : "border-neutral-300 bg-neutral-50 hover:bg-neutral-100 text-neutral-900"
            }`}
          >
            <Download className="h-3.5 w-3.5 text-[#ff5500]" />
            <span>Quick Save</span>
          </button>

          <button
            type="button"
            disabled={processing}
            onClick={onExportAnnotatedPdf}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff5500] hover:bg-[#e04b00] px-3.5 py-1.5 text-xs font-black text-white shadow-md shadow-[#ff5500]/25 transition-all cursor-pointer disabled:opacity-50"
          >
            {processing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5 stroke-[3]" />}
            <span>{processing ? "Saving..." : "Apply & Finish"}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className={`p-1.5 rounded-lg cursor-pointer ${isDark ? "hover:bg-white/10 text-neutral-400 hover:text-white" : "hover:bg-neutral-100 text-neutral-500"}`}
            title="Minimize Studio"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* MAIN STUDIO WORKAREA */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* LEFT COLLAPSIBLE 3-TAB SIDEBAR (Comments / Pages / Search) */}
        {sidebarOpen && (
          <aside className={`w-[268px] shrink-0 border-r flex flex-col ${panelBg}`}>
            {/* 3 Tabs Header */}
            <div className={`grid grid-cols-3 border-b ${isDark ? "border-white/10" : "border-neutral-200"}`}>
              {(
                [
                  { id: "comments" as const, label: "Comments", Icon: MessageSquare },
                  { id: "pages" as const, label: "Pages", Icon: Layers },
                  { id: "search" as const, label: "Search", Icon: Search },
                ]
              ).map((tab) => {
                const active = sidebarTab === tab.id;
                const TabIcon = tab.Icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSidebarTab(tab.id)}
                    className={`py-2.5 flex items-center justify-center gap-1.5 text-[11px] font-bold border-b-2 transition-colors cursor-pointer ${
                      active
                        ? "border-[#ff5500] text-[#ff5500]"
                        : isDark
                          ? "border-transparent text-neutral-400 hover:text-white"
                          : "border-transparent text-neutral-500 hover:text-neutral-900"
                    }`}
                    title={tab.label}
                  >
                    <TabIcon className="h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>

            {/* Sidebar Tab Body */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-2.5">
              {/* TAB 1: COMMENTS & ANNOTATIONS LIST */}
              {sidebarTab === "comments" && (
                <>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold">Comments &amp; Markup ({annotations.length})</h3>
                    {annotations.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          commitAnnotations([]);
                          setSelectedId(null);
                        }}
                        className="text-[10px] font-bold text-red-400 hover:underline cursor-pointer"
                      >
                        Clear All
                      </button>
                    )}
                  </div>

                  {annotations.length === 0 ? (
                    <div className="py-10 text-center space-y-2 opacity-65">
                      <MessageSquare className="h-7 w-7 mx-auto opacity-40" />
                      <p className="text-xs font-semibold">No comments in this document.</p>
                      <p className="text-[11px] leading-relaxed">
                        Pick any tool from the vertical dock to highlight, underline, draw, stamp, or drop sticky notes.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {annotations.map((ann) => {
                        const isSel = ann.id === selectedId;
                        return (
                          <div
                            key={ann.id}
                            onClick={() => {
                              setCurrentPage(ann.pageNumber);
                              setSelectedId(ann.id);
                            }}
                            className={`rounded-xl border p-2.5 space-y-1.5 cursor-pointer transition-all ${
                              isSel
                                ? "border-[#ff5500] bg-[#ff5500]/10"
                                : isDark
                                  ? "border-white/10 bg-white/[0.03] hover:border-white/25"
                                  : "border-neutral-200 bg-neutral-50 hover:border-neutral-300"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span
                                  className="h-2.5 w-2.5 rounded-full shrink-0 border border-white/30"
                                  style={{ backgroundColor: ann.color }}
                                />
                                <span className="text-[11px] font-extrabold capitalize truncate">{ann.kind}</span>
                                <span className="text-[10px] font-mono opacity-60">P.{ann.pageNumber}</span>
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteAnnotation(ann.id);
                                }}
                                className="p-1 rounded hover:bg-red-500/20 text-neutral-400 hover:text-red-400 cursor-pointer"
                                title="Delete"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>

                            {isSel && (ann.kind === "note" || ann.kind === "text" || ann.kind === "callout" || ann.kind === "stamp") ? (
                              <textarea
                                rows={2}
                                value={ann.text || ""}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => updateAnnotation(ann.id, { text: e.target.value })}
                                placeholder="Write note or text..."
                                className={`w-full rounded-lg border px-2 py-1.5 text-xs focus:outline-none focus:border-[#ff5500] ${
                                  isDark ? "bg-black/40 border-white/15 text-white" : "bg-white border-neutral-300 text-neutral-900"
                                }`}
                              />
                            ) : (
                              ann.text && (
                                <p className="text-[11px] opacity-80 line-clamp-2 break-words">{ann.text}</p>
                              )
                            )}

                            {/* Optional comment input on selected shape/highlight */}
                            {isSel && ann.kind !== "note" && ann.kind !== "text" && ann.kind !== "callout" && ann.kind !== "stamp" && (
                              <input
                                type="text"
                                value={ann.comment || ""}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => updateAnnotation(ann.id, { comment: e.target.value })}
                                placeholder="Add a comment note..."
                                className={`w-full rounded-lg border px-2 py-1 text-[11px] focus:outline-none focus:border-[#ff5500] ${
                                  isDark ? "bg-black/40 border-white/15 text-white" : "bg-white border-neutral-300 text-neutral-900"
                                }`}
                              />
                            )}
                            {!isSel && ann.comment && (
                              <p className="text-[10.5px] opacity-75 italic truncate">“{ann.comment}”</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {/* TAB 2: PAGES THUMBNAILS */}
              {sidebarTab === "pages" && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-extrabold">Pages ({totalPages})</h3>
                  <div className="grid grid-cols-2 gap-2">
                    {Array.from({ length: Math.min(totalPages, 50) }, (_, i) => i + 1).map((pNum) => {
                      const active = pNum === currentPage;
                      const count = annotations.filter((a) => a.pageNumber === pNum).length;
                      return (
                        <button
                          key={pNum}
                          type="button"
                          onClick={() => setCurrentPage(pNum)}
                          className={`rounded-xl border-2 p-1.5 text-left transition-all cursor-pointer ${
                            active
                              ? "border-[#ff5500] bg-[#ff5500]/10"
                              : isDark
                                ? "border-white/10 bg-white/[0.03] hover:border-white/25"
                                : "border-neutral-200 bg-neutral-50 hover:border-neutral-400"
                          }`}
                        >
                          <div className="aspect-[3/4] w-full rounded-lg bg-white overflow-hidden flex items-center justify-center relative">
                            {pageThumbs[pNum] ? (
                              <img src={pageThumbs[pNum]} alt={`Page ${pNum}`} className="w-full h-full object-contain" />
                            ) : (
                              <Loader2 className="h-4 w-4 animate-spin text-neutral-400" />
                            )}
                            {count > 0 && (
                              <span className="absolute top-1 right-1 rounded-full bg-[#ff5500] text-white text-[9px] font-black px-1.5 py-0.2">
                                {count}
                              </span>
                            )}
                          </div>
                          <div className="mt-1 text-center text-[10px] font-mono font-bold">Page {pNum}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 3: IN-PDF TEXT SEARCH */}
              {sidebarTab === "search" && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-extrabold">Search Document</h3>
                  <div className="relative">
                    <Search className="h-3.5 w-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 opacity-50" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Find text in PDF..."
                      className={`w-full rounded-lg border pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-[#ff5500] ${
                        isDark ? "bg-black/40 border-white/15 text-white" : "bg-neutral-50 border-neutral-300 text-neutral-900"
                      }`}
                    />
                  </div>
                  {searchingPdf ? (
                    <div className="flex items-center gap-2 text-xs opacity-70 py-4">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#ff5500]" />
                      <span>Indexing pages...</span>
                    </div>
                  ) : searchTerm.trim() ? (
                    searchHits.length === 0 ? (
                      <p className="text-xs opacity-60 py-4 text-center">No matches found.</p>
                    ) : (
                      <div className="space-y-1.5">
                        {searchHits.map((hit) => (
                          <button
                            key={hit.page}
                            type="button"
                            onClick={() => setCurrentPage(hit.page)}
                            className={`w-full text-left rounded-lg border p-2 transition-colors cursor-pointer ${
                              isDark
                                ? "border-white/10 bg-white/[0.03] hover:border-[#ff5500]"
                                : "border-neutral-200 bg-neutral-50 hover:border-[#ff5500]"
                            }`}
                          >
                            <div className="text-[10px] font-black text-[#ff5500]">Page {hit.page}</div>
                            <p className="text-[11px] opacity-80 line-clamp-2 mt-0.5">{hit.snippet}</p>
                          </button>
                        ))}
                      </div>
                    )
                  ) : (
                    <p className="text-[11px] opacity-60">Type a keyword to jump to matching pages.</p>
                  )}
                </div>
              )}
            </div>
          </aside>
        )}

        {/* FLOATING VERTICAL LEFT TOOL DOCK (Matches Reference Screenshot!) */}
        <div className="relative z-30 flex items-start p-2.5 shrink-0">
          <div className={`flex flex-col items-center gap-0.5 rounded-xl border p-1 max-h-[calc(100vh-76px)] overflow-y-auto custom-scrollbar ${dockBg}`}>
            {DOCK_TOOLS.map((toolItem) => {
              const ToolIcon = toolItem.Icon;
              const active = activeTool === toolItem.id;
              return (
                <button
                  key={toolItem.id}
                  type="button"
                  onClick={() => selectTool(toolItem.id)}
                  title={toolItem.label}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg transition-all cursor-pointer shrink-0 ${
                    active
                      ? "bg-[#ff5500] text-white shadow-sm"
                      : isDark
                        ? "text-neutral-300 hover:bg-white/10 hover:text-white"
                        : "text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950"
                  }`}
                >
                  <ToolIcon className="h-4 w-4" />
                </button>
              );
            })}

            <div className={`w-6 h-px my-1 ${isDark ? "bg-white/12" : "bg-neutral-200"}`} />

            {/* Active Color Picker Dot */}
            <button
              type="button"
              onClick={() => {
                setShowColorPopover((v) => !v);
                setShowStylePopover(false);
                setShowStampPopover(false);
              }}
              title="Annotation Color"
              className={`flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer shrink-0 ${
                isDark ? "hover:bg-white/10" : "hover:bg-neutral-100"
              }`}
            >
              <span
                className="h-4.5 w-4.5 rounded-full border-2 border-white shadow-sm"
                style={{ backgroundColor: activeColor }}
              />
            </button>

            {/* Stroke & Opacity Settings */}
            <button
              type="button"
              onClick={() => {
                setShowStylePopover((v) => !v);
                setShowColorPopover(false);
                setShowStampPopover(false);
              }}
              title="Stroke Width, Opacity & Font Size"
              className={`flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer shrink-0 ${
                showStylePopover
                  ? "bg-[#ff5500]/20 text-[#ff5500]"
                  : isDark
                    ? "text-neutral-300 hover:bg-white/10"
                    : "text-neutral-700 hover:bg-neutral-100"
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
          </div>

          {/* Color Picker Popover */}
          {showColorPopover && (
            <div className={`absolute left-14 bottom-12 z-40 rounded-xl border p-3 w-52 space-y-2.5 shadow-2xl ${panelBg}`}>
              <div className="text-[11px] font-black uppercase tracking-wider opacity-70">Markup Color</div>
              <div className="flex flex-wrap gap-2">
                {COLOR_SWATCHES.map((sw) => (
                  <button
                    key={sw.hex}
                    type="button"
                    title={sw.label}
                    onClick={() => {
                      setActiveColor(sw.hex);
                      if (selectedId) updateAnnotation(selectedId, { color: sw.hex });
                    }}
                    className={`h-6 w-6 rounded-full border-2 transition-transform hover:scale-110 cursor-pointer ${
                      activeColor === sw.hex ? "border-[#ff5500] ring-2 ring-[#ff5500]/40" : "border-white/50"
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2 pt-1 border-t border-white/10">
                <input
                  type="color"
                  value={activeColor}
                  onChange={(e) => {
                    setActiveColor(e.target.value);
                    if (selectedId) updateAnnotation(selectedId, { color: e.target.value });
                  }}
                  className="h-7 w-9 rounded cursor-pointer border-0 bg-transparent"
                />
                <span className="font-mono text-xs uppercase font-bold">{activeColor}</span>
              </div>
            </div>
          )}

          {/* Stroke / Opacity / Font Popover */}
          {showStylePopover && (
            <div className={`absolute left-14 bottom-4 z-40 rounded-xl border p-3.5 w-60 space-y-3 shadow-2xl ${panelBg}`}>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-bold">
                  <span>Stroke Thickness</span>
                  <span className="font-mono text-[#ff5500]">{strokeWidth}px</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={0.5}
                  value={strokeWidth}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    setStrokeWidth(v);
                    if (selectedId) updateAnnotation(selectedId, { strokeWidth: v });
                  }}
                  className="w-full accent-[#ff5500]"
                />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-bold">
                  <span>Opacity</span>
                  <span className="font-mono text-[#ff5500]">{Math.round(opacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.15}
                  max={1}
                  step={0.05}
                  value={opacity}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    setOpacity(v);
                    if (selectedId) updateAnnotation(selectedId, { opacity: v });
                  }}
                  className="w-full accent-[#ff5500]"
                />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-bold">
                  <span>Text Size</span>
                  <span className="font-mono text-[#ff5500]">{fontSize}pt</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={32}
                  step={1}
                  value={fontSize}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    setFontSize(v);
                    if (selectedId) updateAnnotation(selectedId, { fontSize: v });
                  }}
                  className="w-full accent-[#ff5500]"
                />
              </div>
              <label className="flex items-center justify-between text-xs font-bold cursor-pointer pt-1">
                <span>Soft Shape Fill</span>
                <input
                  type="checkbox"
                  checked={shapeFilled}
                  onChange={(e) => setShapeFilled(e.target.checked)}
                  className="h-4 w-4 accent-[#ff5500]"
                />
              </label>
            </div>
          )}

          {/* Stamp Preset Popover */}
          {showStampPopover && (
            <div className={`absolute left-14 top-44 z-40 rounded-xl border p-3 w-48 space-y-1.5 shadow-2xl ${panelBg}`}>
              <div className="text-[10px] font-black uppercase tracking-wider opacity-70 mb-1">
                Pick Stamp &amp; Click PDF
              </div>
              {STAMP_PRESETS.map((st) => (
                <button
                  key={st.label}
                  type="button"
                  onClick={() => {
                    setActiveStamp(st.label);
                    setActiveColor(st.color);
                    setShowStampPopover(false);
                  }}
                  className={`w-full rounded-lg border-2 px-2.5 py-1 text-center text-[11px] font-black tracking-wider cursor-pointer transition-all ${
                    activeStamp === st.label ? "scale-[1.02] shadow-sm" : "opacity-80 hover:opacity-100"
                  }`}
                  style={{ borderColor: st.color, color: st.color, backgroundColor: `${st.color}14` }}
                >
                  {st.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* CENTER INTERACTIVE FULL-PAGE PDF CANVAS */}
        <main className="flex-1 overflow-auto custom-scrollbar flex justify-center items-start p-5 sm:p-8">
          <div className="relative my-auto">
            {/* Floating Quick Action Bar for Selected Annotation */}
            {selectedAnn && selectedAnn.pageNumber === currentPage && (
              <div className="absolute -top-11 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 rounded-full border border-white/15 bg-black/90 text-white px-3 py-1 shadow-xl">
                <span className="text-[10px] font-black uppercase tracking-wider text-[#ff5500] px-1">
                  {selectedAnn.kind}
                </span>
                {COLOR_SWATCHES.slice(0, 5).map((sw) => (
                  <button
                    key={sw.hex}
                    type="button"
                    onClick={() => updateAnnotation(selectedAnn.id, { color: sw.hex })}
                    className="h-3.5 w-3.5 rounded-full border border-white/60 cursor-pointer hover:scale-125 transition-transform"
                    style={{ backgroundColor: sw.hex }}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => {
                    const dup: PdfAnnotationItem = {
                      ...selectedAnn,
                      id: `ann-${Date.now()}`,
                      xPercent: clamp(selectedAnn.xPercent + 3, 0, 92),
                      yPercent: clamp(selectedAnn.yPercent + 3, 0, 92),
                    };
                    commitAnnotations([...annotations, dup]);
                    setSelectedId(dup.id);
                  }}
                  className="p-1 rounded-full hover:bg-white/15 cursor-pointer"
                  title="Duplicate"
                >
                  <Copy className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteAnnotation(selectedAnn.id)}
                  className="p-1 rounded-full hover:bg-red-500/30 text-red-400 cursor-pointer"
                  title="Delete (Del)"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            )}

            {/* Document Page Stage */}
            <div
              ref={canvasBoxRef}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              className="relative bg-white shadow-2xl ring-1 ring-black/25 overflow-hidden"
              style={{
                width: `${canvasPxW}px`,
                height: `${canvasPxH}px`,
                cursor:
                  activeTool === "select"
                    ? "default"
                    : activeTool === "eraser"
                      ? "crosshair"
                      : activeTool === "text"
                        ? "text"
                        : "crosshair",
              }}
            >
              {loadingPage && !pageImgUrl ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-neutral-500">
                  <Loader2 className="h-7 w-7 animate-spin text-[#ff5500]" />
                  <span className="text-xs font-bold">Loading Page {currentPage}...</span>
                </div>
              ) : pageImgUrl ? (
                <img
                  src={pageImgUrl}
                  alt={`PDF Page ${currentPage}`}
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none select-none"
                />
              ) : null}

              {/* SVG Vector Overlay Layer */}
              <svg
                width={canvasPxW}
                height={canvasPxH}
                className="absolute inset-0 z-10"
                style={{ pointerEvents: activeTool === "select" || activeTool === "eraser" ? "auto" : "none" }}
              >
                {pageAnnotations.map((a) => renderSvgAnnotation(a, false))}
                {draftAnn && renderSvgAnnotation(draftAnn, true)}
              </svg>

              {/* HTML Interactive Overlay Layer (Sticky Notes, Free Text, Callout Boxes, Stamps, Images) */}
              <div className="absolute inset-0 z-20 pointer-events-none">
                {[...pageAnnotations, ...(draftAnn ? [draftAnn] : [])].map((ann) => {
                  const isSel = ann.id === selectedId;
                  const interactiveStyle: React.CSSProperties = {
                    left: `${ann.xPercent}%`,
                    top: `${ann.yPercent}%`,
                    width: ann.kind === "note" ? undefined : `${ann.widthPercent}%`,
                    height: ann.kind === "note" || ann.kind === "text" ? undefined : `${ann.heightPercent}%`,
                    pointerEvents: activeTool === "select" || activeTool === "eraser" ? "auto" : "none",
                  };

                  if (ann.kind === "note") {
                    return (
                      <div
                        key={ann.id}
                        style={interactiveStyle}
                        onPointerDown={(e) => startMoveAnnotation(e, ann)}
                        title={ann.text || "Sticky Note"}
                        className={`absolute flex h-7 w-7 items-center justify-center rounded-lg shadow-lg border-2 border-white text-white cursor-pointer transition-transform hover:scale-110 ${
                          isSel ? "ring-2 ring-[#ff5500] ring-offset-1" : ""
                        }`}
                      >
                        <div
                          className="absolute inset-0 rounded-md flex items-center justify-center"
                          style={{ backgroundColor: ann.color }}
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                        </div>
                      </div>
                    );
                  }

                  if (ann.kind === "text") {
                    return (
                      <div
                        key={ann.id}
                        style={interactiveStyle}
                        onPointerDown={(e) => startMoveAnnotation(e, ann)}
                        className={`absolute min-w-[80px] rounded px-1.5 py-0.5 ${
                          isSel ? "ring-2 ring-[#ff5500] bg-white/85" : "hover:ring-1 hover:ring-[#ff5500]/50"
                        }`}
                      >
                        {isSel ? (
                          <textarea
                            rows={2}
                            value={ann.text || ""}
                            onPointerDown={(e) => e.stopPropagation()}
                            onChange={(e) => updateAnnotation(ann.id, { text: e.target.value })}
                            style={{ color: ann.color, fontSize: `${(ann.fontSize || 14) * (zoom / 100)}px` }}
                            className="w-full bg-transparent outline-none resize-none font-medium leading-snug"
                          />
                        ) : (
                          <div
                            style={{ color: ann.color, fontSize: `${(ann.fontSize || 14) * (zoom / 100)}px` }}
                            className="whitespace-pre-wrap break-words font-medium leading-snug"
                          >
                            {ann.text || "Text"}
                          </div>
                        )}
                      </div>
                    );
                  }

                  if (ann.kind === "callout") {
                    return (
                      <div
                        key={ann.id}
                        style={{ ...interactiveStyle, borderColor: ann.color }}
                        onPointerDown={(e) => startMoveAnnotation(e, ann)}
                        className={`absolute rounded-lg border-2 bg-white/95 p-1.5 shadow-md ${
                          isSel ? "ring-2 ring-[#ff5500]" : ""
                        }`}
                      >
                        {isSel ? (
                          <textarea
                            rows={2}
                            value={ann.text || ""}
                            onPointerDown={(e) => e.stopPropagation()}
                            onChange={(e) => updateAnnotation(ann.id, { text: e.target.value })}
                            className="w-full h-full bg-transparent text-neutral-900 text-xs outline-none resize-none leading-tight"
                          />
                        ) : (
                          <div className="text-xs text-neutral-900 leading-tight break-words">
                            {ann.text || "Callout"}
                          </div>
                        )}
                        {isSel && (
                          <div
                            onPointerDown={(e) => startResizeAnnotation(e, ann)}
                            className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 rounded-full bg-[#ff5500] border-2 border-white cursor-nwse-resize"
                          />
                        )}
                      </div>
                    );
                  }

                  if (ann.kind === "stamp") {
                    return (
                      <div
                        key={ann.id}
                        style={{
                          ...interactiveStyle,
                          borderColor: ann.color,
                          color: ann.color,
                          backgroundColor: `${ann.color}18`,
                          transform: `rotate(${ann.rotation ?? -8}deg)`,
                        }}
                        onPointerDown={(e) => startMoveAnnotation(e, ann)}
                        className={`absolute rounded-md border-[3px] px-2 py-1 flex items-center justify-center font-black uppercase tracking-widest shadow-sm ${
                          isSel ? "ring-2 ring-[#ff5500] ring-offset-1" : ""
                        }`}
                      >
                        <span style={{ fontSize: `${(ann.fontSize || 16) * (zoom / 100)}px` }}>
                          {ann.text || "APPROVED"}
                        </span>
                        {isSel && (
                          <div
                            onPointerDown={(e) => startResizeAnnotation(e, ann)}
                            className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 rounded-full bg-[#ff5500] border-2 border-white cursor-nwse-resize"
                          />
                        )}
                      </div>
                    );
                  }

                  if (ann.kind === "image" && ann.imageDataUrl) {
                    return (
                      <div
                        key={ann.id}
                        style={interactiveStyle}
                        onPointerDown={(e) => startMoveAnnotation(e, ann)}
                        className={`absolute ${isSel ? "ring-2 ring-[#ff5500]" : ""}`}
                      >
                        <img
                          src={ann.imageDataUrl}
                          alt="Inserted annotation"
                          draggable={false}
                          className="w-full h-full object-contain select-none"
                        />
                        {isSel && (
                          <div
                            onPointerDown={(e) => startResizeAnnotation(e, ann)}
                            className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 rounded-full bg-[#ff5500] border-2 border-white cursor-nwse-resize"
                          />
                        )}
                      </div>
                    );
                  }

                  // Resize handle for selected SVG rectangle / highlight / ellipse
                  if (
                    isSel &&
                    (ann.kind === "highlight" ||
                      ann.kind === "rect" ||
                      ann.kind === "ellipse" ||
                      ann.kind === "underline" ||
                      ann.kind === "strikethrough" ||
                      ann.kind === "squiggly")
                  ) {
                    return (
                      <div
                        key={`${ann.id}-handle`}
                        style={{
                          left: `${ann.xPercent + ann.widthPercent}%`,
                          top: `${ann.yPercent + ann.heightPercent}%`,
                          pointerEvents: "auto",
                        }}
                        onPointerDown={(e) => startResizeAnnotation(e, ann)}
                        className="absolute -translate-x-1/2 -translate-y-1/2 h-3.5 w-3.5 rounded-full bg-[#ff5500] border-2 border-white shadow cursor-nwse-resize"
                      />
                    );
                  }

                  return null;
                })}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>,
    document.body
  );
}
