// Full-Screen Interactive Fill Out PDF Studio
// Top toolbar (Undo/Redo, Select/Fill, Add Text, Edit Text, Sign, Pencil, Highlight, Eraser, Annotate, Image, Shapes, Detect Fields, Search, Done),
// collapsible Left Pages Sidebar ("Manage Pages"), live interactive AcroForm + Smart-Detected form fields layer,
// Signature Creator Modal (Draw / Type / Upload), and full-fidelity PDF export.
import { ThemedSelect } from "@/components/ui/ThemedSelect";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Undo2,
  Redo2,
  MousePointer2,
  Type,
  FilePenLine,
  PenTool,
  Pencil,
  Highlighter,
  Eraser,
  MessageSquarePlus,
  Image as ImageIcon,
  Circle,
  Square,
  Minus,
  ArrowUpRight,
  Search,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  Check,
  X,
  Upload,
  Download,
  Sun,
  Moon,
  Trash2,
  RotateCw,
  Copy,
  Loader2,
  Sparkles,
  Layers,
  Calendar,
  CircleDot,
  Lock,
  Unlock,
  Bold,
  Italic,
  Eye,
  EyeOff,
} from "lucide-react";
import {
  detectPdfFormFields,
  detectSmartFlatFields,
  renderFillStudioPage,
  type DetectedPdfFormField,
  type FillOverlayPoint,
  type FillOverlayTool,
  type FillPdfOverlayItem,
} from "@/lib/pdf-form-filler";
import {
  extractPdfPageElements,
  getPdfJs,
  type ExtractedPdfTextItem,
} from "@/lib/pdf-preview";

export interface FillStudioExportPayload {
  fieldValues: Record<string, string | boolean>;
  detectedFields: DetectedPdfFormField[];
  overlays: FillPdfOverlayItem[];
  flattenForm: boolean;
  pageOrder: number[];
  pageRotations: Record<number, number>;
}

interface FillOutPdfStudioProps {
  file: {
    id: string;
    name: string;
    size: number;
    buffer: ArrayBuffer;
    pageCount?: number | undefined;
  };
  processing: boolean;
  onDone: (payload: FillStudioExportPayload) => void;
  onQuickSave: (payload: FillStudioExportPayload) => void;
  onUploadNewPdf: () => void;
  onClose: () => void;
}

interface StudioSnapshot {
  fieldValues: Record<string, string | boolean>;
  overlays: FillPdfOverlayItem[];
}

const COLOR_SWATCHES = [
  { hex: "#111827", label: "Black" },
  { hex: "#1d4ed8", label: "Ink Blue" },
  { hex: "#ff5500", label: "Brand Orange" },
  { hex: "#dc2626", label: "Red" },
  { hex: "#16a34a", label: "Green" },
  { hex: "#facc15", label: "Yellow" },
  { hex: "#7c3aed", label: "Purple" },
];

const SIG_FONTS = [
  { label: "Script", css: "'Brush Script MT', 'Segoe Script', cursive" },
  { label: "Classic", css: "Georgia, 'Times New Roman', serif" },
  { label: "Modern", css: "'Trebuchet MS', Helvetica, sans-serif" },
  { label: "Mono", css: "'Courier New', monospace" },
];

export function FillOutPdfStudio({
  file,
  processing,
  onDone,
  onQuickSave,
  onUploadNewPdf,
  onClose,
}: FillOutPdfStudioProps) {
  // Theme (Day mode by default like screenshot, with instant Night mode toggle)
  const [isDark, setIsDark] = useState<boolean>(false);

  // Pages & Management
  const initialCount = Math.max(1, file.pageCount || 1);
  const [totalPages, setTotalPages] = useState<number>(initialCount);
  const [pageOrder, setPageOrder] = useState<number[]>(() =>
    Array.from({ length: initialCount }, (_, i) => i + 1)
  );
  const [pageRotations, setPageRotations] = useState<Record<number, number>>({});
  const [currentPage, setCurrentPage] = useState<number>(1); // original 1-indexed page number
  const [managePagesMode, setManagePagesMode] = useState<boolean>(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [zoom, setZoom] = useState<number>(100);

  // Page Image & Thumbnails
  const [pageImageUrl, setPageImageUrl] = useState<string | null>(null);
  const [pageAspect, setPageAspect] = useState<number>(595.28 / 841.89);
  const [isLoadingPage, setIsLoadingPage] = useState<boolean>(true);
  const [thumbnails, setThumbnails] = useState<Record<number, string>>({});

  // Detected Form Fields + Values
  const [detectedFields, setDetectedFields] = useState<DetectedPdfFormField[]>([]);
  const [fieldValues, setFieldValues] = useState<Record<string, string | boolean>>({});
  const [isDetectingFields, setIsDetectingFields] = useState<boolean>(true);
  const [showFieldHighlights, setShowFieldHighlights] = useState<boolean>(true);
  const [flattenForm, setFlattenForm] = useState<boolean>(false);
  const [detectBanner, setDetectBanner] = useState<string | null>(null);

  // Extracted existing text (for "Edit Text" mode)
  const [extractedTextItems, setExtractedTextItems] = useState<ExtractedPdfTextItem[]>([]);
  const [isLoadingTextItems, setIsLoadingTextItems] = useState<boolean>(false);

  // Overlays & Undo/Redo
  const [overlays, setOverlays] = useState<FillPdfOverlayItem[]>([]);
  const [undoStack, setUndoStack] = useState<StudioSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<StudioSnapshot[]>([]);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);
  const [editingOverlayId, setEditingOverlayId] = useState<string | null>(null);

  // Active Tool & Tool Popovers
  const [activeTool, setActiveTool] = useState<FillOverlayTool>("select");
  const [openDropdown, setOpenDropdown] = useState<
    null | "eraser" | "annotate" | "shapes" | "search"
  >(null);

  // Active Styling
  const [activeColor, setActiveColor] = useState<string>("#111827");
  const [activeStrokeWidth, setActiveStrokeWidth] = useState<number>(2.5);
  const [activeOpacity, setActiveOpacity] = useState<number>(1);
  const [activeFontSize, setActiveFontSize] = useState<number>(13);
  const [activeFontFamily, setActiveFontFamily] = useState<
    "Helvetica" | "TimesRoman" | "Courier"
  >("Helvetica");
  const [activeBold, setActiveBold] = useState<boolean>(false);
  const [activeItalic, setActiveItalic] = useState<boolean>(false);

  // Signature Creator Modal
  const [sigModalOpen, setSigModalOpen] = useState<boolean>(false);
  const [sigTab, setSigTab] = useState<"draw" | "type" | "upload">("draw");
  const [sigColor, setSigColor] = useState<string>("#111827");
  const [sigPenWidth, setSigPenWidth] = useState<number>(3);
  const [sigTypedText, setSigTypedText] = useState<string>("");
  const [sigFontIdx, setSigFontIdx] = useState<number>(0);
  const [sigUploadedUrl, setSigUploadedUrl] = useState<string>("");
  const [savedSignatureUrl, setSavedSignatureUrl] = useState<string | null>(null);
  const [pendingSignatureUrl, setPendingSignatureUrl] = useState<string | null>(null);
  const [hasDrawnSig, setHasDrawnSig] = useState<boolean>(false);
  const sigCanvasRef = useRef<HTMLCanvasElement>(null);
  const sigDrawingRef = useRef<boolean>(false);
  const sigUploadInputRef = useRef<HTMLInputElement>(null);

  // Image placement input
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [pendingImageDataUrl, setPendingImageDataUrl] = useState<string | null>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [pageTexts, setPageTexts] = useState<Record<number, string>>({});
  const [isIndexingSearch, setIsIndexingSearch] = useState<boolean>(false);

  // Drag / Draw / Resize state
  const pageStageRef = useRef<HTMLDivElement>(null);
  const [draftOverlay, setDraftOverlay] = useState<FillPdfOverlayItem | null>(null);
  const [dragState, setDragState] = useState<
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
        origX2?: number | undefined;
        origY2?: number | undefined;
        origPoints?: FillOverlayPoint[] | undefined;
      }
  >(null);

  // Sync page lock on body
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Reset & Auto-Detect AcroForm fields when file changes
  useEffect(() => {
    let alive = true;
    setIsDetectingFields(true);
    setDetectedFields([]);
    setFieldValues({});
    setOverlays([]);
    setUndoStack([]);
    setRedoStack([]);
    setSelectedOverlayId(null);
    setEditingOverlayId(null);
    setExtractedTextItems([]);
    setPageTexts({});
    setThumbnails({});
    setPageRotations({});
    setCurrentPage(1);
    setDetectBanner(null);

    detectPdfFormFields(file.buffer)
      .then(({ fields, pageCount }) => {
        if (!alive) return;
        const safeCount = Math.max(1, pageCount);
        setTotalPages(safeCount);
        setPageOrder(Array.from({ length: safeCount }, (_, i) => i + 1));
        setDetectedFields(fields);

        const initVals: Record<string, string | boolean> = {};
        for (const f of fields) {
          if (!(f.fieldName in initVals)) {
            initVals[f.fieldName] = f.initialValue;
          }
        }
        setFieldValues(initVals);
        setIsDetectingFields(false);

        if (fields.length > 0) {
          const uniqueNames = new Set(fields.map((f) => f.fieldName)).size;
          setDetectBanner(
            `Detected ${uniqueNames} interactive form field${uniqueNames === 1 ? "" : "s"} — click any field to fill!`
          );
          setTimeout(() => {
            if (alive) setDetectBanner(null);
          }, 4500);
        }
      })
      .catch((err) => {
        console.warn("AcroForm detection error:", err);
        if (alive) setIsDetectingFields(false);
      });

    return () => {
      alive = false;
    };
  }, [file.id, file.buffer]);

  // Fields on the current page
  const currentPageFields = useMemo(
    () => detectedFields.filter((f) => f.pageNumber === currentPage),
    [detectedFields, currentPage]
  );

  const hasAcroFormOnCurrentPage = useMemo(
    () => currentPageFields.some((f) => f.source === "acroform"),
    [currentPageFields]
  );

  // Render high-DPI current page (suppresses static baked widget appearances when live HTML AcroForm inputs cover them)
  useEffect(() => {
    let alive = true;
    setIsLoadingPage(true);

    renderFillStudioPage(file.buffer, currentPage, 2.0, hasAcroFormOnCurrentPage)
      .then((res) => {
        if (!alive) return;
        setPageImageUrl(res.dataUrl);
        if (res.width > 0 && res.height > 0) {
          setPageAspect(res.width / res.height);
        }
        if (res.totalPages > 0 && res.totalPages !== totalPages) {
          setTotalPages(res.totalPages);
        }
        setIsLoadingPage(false);
      })
      .catch((err) => {
        console.error("Fill studio page render error:", err);
        if (alive) setIsLoadingPage(false);
      });

    return () => {
      alive = false;
    };
  }, [file.id, file.buffer, currentPage, hasAcroFormOnCurrentPage]);

  // Lazy thumbnails for left sidebar
  useEffect(() => {
    let alive = true;
    const loadThumbs = async () => {
      const limit = Math.min(totalPages, 35);
      for (let p = 1; p <= limit; p++) {
        if (!alive) return;
        try {
          const res = await renderFillStudioPage(file.buffer, p, 0.35, false);
          if (!alive) return;
          setThumbnails((prev) => ({ ...prev, [p]: res.dataUrl }));
        } catch {
          // ignore
        }
      }
    };
    loadThumbs();
    return () => {
      alive = false;
    };
  }, [file.id, file.buffer, totalPages]);

  // Extract existing PDF text blocks whenever "Edit Text" mode is active
  useEffect(() => {
    if (activeTool !== "edit-text") return;
    let alive = true;
    setIsLoadingTextItems(true);
    extractPdfPageElements(file.buffer, currentPage, 1.5)
      .then((res) => {
        if (alive) {
          setExtractedTextItems(res.textItems || []);
          setIsLoadingTextItems(false);
        }
      })
      .catch(() => {
        if (alive) {
          setExtractedTextItems([]);
          setIsLoadingTextItems(false);
        }
      });
    return () => {
      alive = false;
    };
  }, [activeTool, file.id, file.buffer, currentPage]);

  // Lazy in-PDF text index when Search popover is opened
  useEffect(() => {
    if (openDropdown !== "search" || Object.keys(pageTexts).length > 0 || isIndexingSearch) {
      return;
    }
    let alive = true;
    setIsIndexingSearch(true);
    (async () => {
      try {
        const pdfjs = await getPdfJs();
        const doc = await pdfjs.getDocument({ data: new Uint8Array(file.buffer.slice(0)) }).promise;
        const map: Record<number, string> = {};
        for (let p = 1; p <= Math.min(doc.numPages, 60); p++) {
          if (!alive) return;
          const pg = await doc.getPage(p);
          const tc = await pg.getTextContent();
          map[p] = tc.items
            .map((i: any) => (typeof i.str === "string" ? i.str : ""))
            .join(" ");
        }
        if (alive) setPageTexts(map);
      } catch {
        // ignore
      } finally {
        if (alive) setIsIndexingSearch(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [openDropdown, file.id, file.buffer]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: { pageNumber: number; count: number; snippet: string }[] = [];
    for (const pNum of pageOrder) {
      const txt = pageTexts[pNum] || "";
      const lower = txt.toLowerCase();
      let idx = lower.indexOf(q);
      if (idx === -1) continue;
      let count = 0;
      const firstIdx = idx;
      while (idx !== -1) {
        count++;
        idx = lower.indexOf(q, idx + q.length);
      }
      const start = Math.max(0, firstIdx - 28);
      const end = Math.min(txt.length, firstIdx + q.length + 46);
      results.push({
        pageNumber: pNum,
        count,
        snippet: `${start > 0 ? "…" : ""}${txt.slice(start, end)}${end < txt.length ? "…" : ""}`,
      });
    }
    return results;
  }, [searchQuery, pageTexts, pageOrder]);

  // Snapshot helpers for Undo/Redo
  const pushUndoSnapshot = () => {
    setUndoStack((prev) => [
      ...prev.slice(-40),
      { fieldValues: { ...fieldValues }, overlays: [...overlays] },
    ]);
    setRedoStack([]);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1]!;
    setRedoStack((r) => [...r, { fieldValues: { ...fieldValues }, overlays: [...overlays] }]);
    setUndoStack((u) => u.slice(0, -1));
    setFieldValues(prev.fieldValues);
    setOverlays(prev.overlays);
    setSelectedOverlayId(null);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1]!;
    setUndoStack((u) => [...u, { fieldValues: { ...fieldValues }, overlays: [...overlays] }]);
    setRedoStack((r) => r.slice(0, -1));
    setFieldValues(next.fieldValues);
    setOverlays(next.overlays);
    setSelectedOverlayId(null);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || "").toLowerCase();
      const isTyping = tag === "input" || tag === "textarea" || tag === "select";

      if (e.key === "Escape") {
        if (sigModalOpen) {
          setSigModalOpen(false);
        } else if (openDropdown) {
          setOpenDropdown(null);
        } else if (editingOverlayId) {
          setEditingOverlayId(null);
        } else if (selectedOverlayId) {
          setSelectedOverlayId(null);
        } else if (activeTool !== "select") {
          setActiveTool("select");
        }
      } else if ((e.key === "Delete" || e.key === "Backspace") && !isTyping && selectedOverlayId) {
        e.preventDefault();
        pushUndoSnapshot();
        setOverlays((prev) => prev.filter((o) => o.id !== selectedOverlayId));
        setSelectedOverlayId(null);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !isTyping) {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y" && !isTyping) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sigModalOpen, openDropdown, editingOverlayId, selectedOverlayId, activeTool, undoStack, redoStack, fieldValues, overlays]);

  // Run Smart Auto-Detect Fields button handler (for flat PDFs or to find missed blanks)
  const handleRunSmartDetect = async () => {
    setIsDetectingFields(true);
    setShowFieldHighlights(true);
    try {
      const smart = await detectSmartFlatFields(file.buffer, detectedFields);
      if (smart.length > 0) {
        setDetectedFields((prev) => [...prev, ...smart]);
        setFieldValues((prev) => {
          const next = { ...prev };
          for (const f of smart) {
            if (!(f.fieldName in next)) next[f.fieldName] = f.initialValue;
          }
          return next;
        });
        setDetectBanner(
          `Auto-detected ${smart.length} additional fillable field${smart.length === 1 ? "" : "s"}!`
        );
      } else if (detectedFields.length > 0) {
        setDetectBanner(
          `All ${new Set(detectedFields.map((f) => f.fieldName)).size} interactive PDF fields are active and highlighted.`
        );
      } else {
        setDetectBanner(
          "No blank form lines found automatically — use Add Text, Checkmark, or Sign anywhere on the page!"
        );
      }
      setTimeout(() => setDetectBanner(null), 4500);
    } catch (err) {
      console.warn("Smart field detection failed:", err);
      setDetectBanner("Could not auto-detect additional fields on this page.");
      setTimeout(() => setDetectBanner(null), 3500);
    } finally {
      setIsDetectingFields(false);
    }
  };

  // Field value change handler
  const updateFieldValue = (fieldName: string, value: string | boolean) => {
    setFieldValues((prev) => ({ ...prev, [fieldName]: value }));
  };

  // Convert pointer event to percentage coordinates on the PDF page
  const getPageCoords = (e: React.PointerEvent | PointerEvent): FillOverlayPoint => {
    const el = pageStageRef.current;
    if (!el) return { xPercent: 0, yPercent: 0 };
    const rect = el.getBoundingClientRect();
    const xPercent = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const yPercent = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    return { xPercent, yPercent };
  };

  const makeId = () => `ov-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  // Canvas pointer down: create overlays or draw shapes/pencil/highlight/whiteout
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    setOpenDropdown(null);

    if (activeTool === "select") {
      setSelectedOverlayId(null);
      setEditingOverlayId(null);
      return;
    }

    if (activeTool === "edit-text" || activeTool === "eraser") {
      return;
    }

    const pt = getPageCoords(e);

    // Click-to-place tools
    if (
      activeTool === "text" ||
      activeTool === "checkmark" ||
      activeTool === "cross" ||
      activeTool === "dot" ||
      activeTool === "date" ||
      activeTool === "note" ||
      activeTool === "signature" ||
      activeTool === "image"
    ) {
      if (activeTool === "signature" && !pendingSignatureUrl) {
        setSigModalOpen(true);
        return;
      }
      if (activeTool === "image" && !pendingImageDataUrl) {
        imageInputRef.current?.click();
        return;
      }

      pushUndoSnapshot();
      const id = makeId();
      const todayStr = new Date().toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });

      let item: FillPdfOverlayItem;
      if (activeTool === "text") {
        item = {
          id,
          pageNumber: currentPage,
          kind: "text",
          xPercent: Math.max(1, Math.min(72, pt.xPercent)),
          yPercent: Math.max(1, Math.min(92, pt.yPercent - 1.2)),
          widthPercent: 26,
          heightPercent: 4.5,
          text: "Type text here",
          color: activeColor,
          strokeWidth: activeStrokeWidth,
          opacity: activeOpacity,
          fontSize: activeFontSize,
          fontFamily: activeFontFamily,
          bold: activeBold,
          italic: activeItalic,
          createdAt: new Date().toISOString(),
        };
      } else if (activeTool === "date") {
        item = {
          id,
          pageNumber: currentPage,
          kind: "date",
          xPercent: Math.max(1, Math.min(78, pt.xPercent)),
          yPercent: Math.max(1, Math.min(93, pt.yPercent - 1.2)),
          widthPercent: 18,
          heightPercent: 3.6,
          text: todayStr,
          color: activeColor,
          strokeWidth: activeStrokeWidth,
          opacity: 1,
          fontSize: activeFontSize,
          fontFamily: activeFontFamily,
          bold: activeBold,
          createdAt: new Date().toISOString(),
        };
      } else if (activeTool === "checkmark" || activeTool === "cross" || activeTool === "dot") {
        item = {
          id,
          pageNumber: currentPage,
          kind: activeTool,
          xPercent: Math.max(0.5, pt.xPercent - 1.3),
          yPercent: Math.max(0.5, pt.yPercent - 1.3),
          widthPercent: 2.8,
          heightPercent: 2.8 * pageAspect,
          color: activeColor,
          strokeWidth: Math.max(2.5, activeStrokeWidth),
          opacity: 1,
          createdAt: new Date().toISOString(),
        };
      } else if (activeTool === "note") {
        item = {
          id,
          pageNumber: currentPage,
          kind: "note",
          xPercent: Math.max(1, Math.min(94, pt.xPercent - 1.5)),
          yPercent: Math.max(1, Math.min(94, pt.yPercent - 1.5)),
          widthPercent: 3.6,
          heightPercent: 3.6 * pageAspect,
          text: "Add comment note...",
          color: "#ff5500",
          strokeWidth: 2,
          opacity: 1,
          author: "User",
          createdAt: new Date().toISOString(),
        };
      } else if (activeTool === "signature") {
        item = {
          id,
          pageNumber: currentPage,
          kind: "signature",
          xPercent: Math.max(1, Math.min(74, pt.xPercent - 11)),
          yPercent: Math.max(1, Math.min(88, pt.yPercent - 3.5)),
          widthPercent: 24,
          heightPercent: 7.5,
          imageDataUrl: pendingSignatureUrl!,
          color: sigColor,
          strokeWidth: 2,
          opacity: 1,
          createdAt: new Date().toISOString(),
        };
        setPendingSignatureUrl(null);
      } else {
        item = {
          id,
          pageNumber: currentPage,
          kind: "image",
          xPercent: Math.max(1, Math.min(72, pt.xPercent - 12)),
          yPercent: Math.max(1, Math.min(82, pt.yPercent - 8)),
          widthPercent: 24,
          heightPercent: 16,
          imageDataUrl: pendingImageDataUrl!,
          color: activeColor,
          strokeWidth: 1,
          opacity: activeOpacity,
          createdAt: new Date().toISOString(),
        };
        setPendingImageDataUrl(null);
      }

      setOverlays((prev) => [...prev, item]);
      setSelectedOverlayId(id);
      if (item.kind === "text" || item.kind === "date" || item.kind === "note") {
        setEditingOverlayId(id);
      }
      setActiveTool("select");
      return;
    }

    // Drag-to-draw tools: highlight, whiteout, pencil, rect, ellipse, line, arrow
    const id = makeId();
    const isHighlight = activeTool === "highlight";
    const draft: FillPdfOverlayItem = {
      id,
      pageNumber: currentPage,
      kind: activeTool,
      xPercent: pt.xPercent,
      yPercent: pt.yPercent,
      widthPercent: 0.5,
      heightPercent: 0.5,
      x2Percent: pt.xPercent,
      y2Percent: pt.yPercent,
      points: activeTool === "pencil" ? [pt] : undefined,
      color: isHighlight ? "#facc15" : activeTool === "whiteout" ? "#ffffff" : activeColor,
      strokeWidth: activeStrokeWidth,
      opacity: isHighlight ? 0.38 : activeOpacity,
      createdAt: new Date().toISOString(),
    };
    setDraftOverlay(draft);
    setSelectedOverlayId(null);
    setEditingOverlayId(null);
  };

  // Global pointer move / up for drawing, dragging, and resizing overlays
  useEffect(() => {
    if (!draftOverlay && !dragState) return;

    const onMove = (e: PointerEvent) => {
      const pt = getPageCoords(e);

      if (draftOverlay) {
        setDraftOverlay((prev) => {
          if (!prev) return null;
          if (prev.kind === "pencil") {
            const pts = [...(prev.points || []), pt];
            const xs = pts.map((p) => p.xPercent);
            const ys = pts.map((p) => p.yPercent);
            const minX = Math.min(...xs);
            const minY = Math.min(...ys);
            return {
              ...prev,
              points: pts,
              xPercent: minX,
              yPercent: minY,
              widthPercent: Math.max(0.5, Math.max(...xs) - minX),
              heightPercent: Math.max(0.5, Math.max(...ys) - minY),
            };
          }
          if (prev.kind === "line" || prev.kind === "arrow") {
            return {
              ...prev,
              x2Percent: pt.xPercent,
              y2Percent: pt.yPercent,
              widthPercent: Math.abs(pt.xPercent - prev.xPercent),
              heightPercent: Math.abs(pt.yPercent - prev.yPercent),
            };
          }
          // Box drag from anchor (store anchor in x2Percent/y2Percent during drag? Better: keep start in orig)
          const startX = prev.x2Percent ?? prev.xPercent;
          const startY = prev.y2Percent ?? prev.yPercent;
          return {
            ...prev,
            xPercent: Math.min(startX, pt.xPercent),
            yPercent: Math.min(startY, pt.yPercent),
            widthPercent: Math.max(0.6, Math.abs(pt.xPercent - startX)),
            heightPercent: Math.max(0.6, Math.abs(pt.yPercent - startY)),
          };
        });
        return;
      }

      if (dragState) {
        const dx = pt.xPercent - dragState.startX;
        const dy = pt.yPercent - dragState.startY;
        setOverlays((prev) =>
          prev.map((o) => {
            if (o.id !== dragState.id) return o;
            if (dragState.mode === "move") {
              if (o.kind === "line" || o.kind === "arrow") {
                return {
                  ...o,
                  xPercent: Math.max(0, Math.min(100, dragState.origX + dx)),
                  yPercent: Math.max(0, Math.min(100, dragState.origY + dy)),
                  x2Percent: Math.max(0, Math.min(100, (dragState.origX2 ?? dragState.origX) + dx)),
                  y2Percent: Math.max(0, Math.min(100, (dragState.origY2 ?? dragState.origY) + dy)),
                };
              }
              if (o.kind === "pencil" && dragState.origPoints) {
                return {
                  ...o,
                  xPercent: Math.max(0, Math.min(98, dragState.origX + dx)),
                  yPercent: Math.max(0, Math.min(98, dragState.origY + dy)),
                  points: dragState.origPoints.map((p) => ({
                    xPercent: Math.max(0, Math.min(100, p.xPercent + dx)),
                    yPercent: Math.max(0, Math.min(100, p.yPercent + dy)),
                  })),
                };
              }
              return {
                ...o,
                xPercent: Math.max(0, Math.min(100 - o.widthPercent, dragState.origX + dx)),
                yPercent: Math.max(0, Math.min(100 - o.heightPercent, dragState.origY + dy)),
              };
            } else {
              return {
                ...o,
                widthPercent: Math.max(2, Math.min(100 - o.xPercent, dragState.origW + dx)),
                heightPercent: Math.max(1.8, Math.min(100 - o.yPercent, dragState.origH + dy)),
              };
            }
          })
        );
      }
    };

    const onUp = () => {
      if (draftOverlay) {
        const isTiny =
          draftOverlay.kind === "pencil"
            ? (draftOverlay.points?.length || 0) < 2
            : draftOverlay.widthPercent < 0.9 && draftOverlay.heightPercent < 0.9;

        if (!isTiny) {
          pushUndoSnapshot();
          const finalItem: FillPdfOverlayItem =
            draftOverlay.kind === "line" || draftOverlay.kind === "arrow"
              ? draftOverlay
              : { ...draftOverlay, x2Percent: undefined, y2Percent: undefined };
          setOverlays((prev) => [...prev, finalItem]);
          setSelectedOverlayId(finalItem.id);
        }
        setDraftOverlay(null);
      }
      if (dragState) {
        setDragState(null);
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [draftOverlay, dragState]);

  // Clicking an extracted PDF text item in "Edit Text" mode
  const handleClickExistingText = (ti: ExtractedPdfTextItem) => {
    pushUndoSnapshot();
    const id = makeId();
    const item: FillPdfOverlayItem = {
      id,
      pageNumber: currentPage,
      kind: "edit-text",
      xPercent: Math.max(0.5, ti.xPercent - 0.3),
      yPercent: Math.max(0.5, ti.yPercent - 0.25),
      widthPercent: Math.min(96 - ti.xPercent, Math.max(12, ti.widthPercent + 4)),
      heightPercent: Math.max(2.6, ti.heightPercent + 0.7),
      text: ti.text,
      color: "#111827",
      strokeWidth: 1,
      opacity: 1,
      fontSize: Math.max(9, Math.min(28, Math.round(ti.fontSize || 12))),
      fontFamily: "Helvetica",
      bold: false,
      createdAt: new Date().toISOString(),
    };
    setOverlays((prev) => [...prev, item]);
    setSelectedOverlayId(id);
    setEditingOverlayId(id);
    setActiveTool("select");
  };

  // Image file upload -> normalize any image (PNG/JPG/WebP/SVG) to crisp PNG data URL so pdf-lib always embeds cleanly
  const normalizeFileToPngDataUrl = (fileObj: File): Promise<string | null> =>
    new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const rawUrl = typeof reader.result === "string" ? reader.result : null;
        if (!rawUrl) {
          resolve(null);
          return;
        }
        if (/^data:image\/(png|jpeg|jpg);base64,/i.test(rawUrl)) {
          resolve(rawUrl);
          return;
        }
        const img = new Image();
        img.onload = () => {
          try {
            const c = document.createElement("canvas");
            c.width = img.naturalWidth || 400;
            c.height = img.naturalHeight || 300;
            const ctx = c.getContext("2d");
            if (ctx) {
              ctx.drawImage(img, 0, 0);
              resolve(c.toDataURL("image/png"));
              return;
            }
          } catch {
            // fallback
          }
          resolve(rawUrl);
        };
        img.onerror = () => resolve(rawUrl);
        img.src = rawUrl;
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(fileObj);
    });

  const handleImageFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const dataUrl = await normalizeFileToPngDataUrl(f);
    if (!dataUrl) return;
    pushUndoSnapshot();
    const id = makeId();
    const item: FillPdfOverlayItem = {
      id,
      pageNumber: currentPage,
      kind: "image",
      xPercent: 35,
      yPercent: 35,
      widthPercent: 26,
      heightPercent: 18,
      imageDataUrl: dataUrl,
      color: "#111827",
      strokeWidth: 1,
      opacity: 1,
      createdAt: new Date().toISOString(),
    };
    setOverlays((prev) => [...prev, item]);
    setSelectedOverlayId(id);
    setActiveTool("select");
  };

  // Signature Draw Pad handlers
  const sigStartDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    sigDrawingRef.current = true;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = sigColor;
    ctx.lineWidth = sigPenWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    setHasDrawnSig(true);
  };

  const sigMoveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!sigDrawingRef.current) return;
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const sigEndDraw = () => {
    sigDrawingRef.current = false;
  };

  const clearSigPad = () => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawnSig(false);
  };

  const handleConfirmSignature = () => {
    let dataUrl = "";
    if (sigTab === "draw") {
      const canvas = sigCanvasRef.current;
      if (!canvas || !hasDrawnSig) return;
      dataUrl = canvas.toDataURL("image/png");
    } else if (sigTab === "type") {
      if (!sigTypedText.trim()) return;
      const off = document.createElement("canvas");
      off.width = 680;
      off.height = 190;
      const ctx = off.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, off.width, off.height);
      const fontCss = SIG_FONTS[sigFontIdx]?.css || SIG_FONTS[0]!.css;
      ctx.font = `italic 64px ${fontCss}`;
      ctx.fillStyle = sigColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(sigTypedText.trim(), off.width / 2, off.height / 2);
      dataUrl = off.toDataURL("image/png");
    } else {
      if (!sigUploadedUrl) return;
      dataUrl = sigUploadedUrl;
    }

    setSavedSignatureUrl(dataUrl);
    setSigModalOpen(false);

    // Place signature directly onto current page (selected & draggable/resizable!)
    pushUndoSnapshot();
    const id = makeId();
    const item: FillPdfOverlayItem = {
      id,
      pageNumber: currentPage,
      kind: "signature",
      xPercent: 34,
      yPercent: 68,
      widthPercent: 26,
      heightPercent: 8,
      imageDataUrl: dataUrl,
      color: sigColor,
      strokeWidth: 2,
      opacity: 1,
      createdAt: new Date().toISOString(),
    };
    setOverlays((prev) => [...prev, item]);
    setSelectedOverlayId(id);
    setActiveTool("select");
  };

  const handleSigUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const dataUrl = await normalizeFileToPngDataUrl(f);
    if (dataUrl) setSigUploadedUrl(dataUrl);
  };

  // Selected overlay helpers
  const selectedOverlay = useMemo(
    () => overlays.find((o) => o.id === selectedOverlayId) || null,
    [overlays, selectedOverlayId]
  );

  const updateSelectedOverlay = (patch: Partial<FillPdfOverlayItem>) => {
    if (!selectedOverlayId) return;
    setOverlays((prev) =>
      prev.map((o) => (o.id === selectedOverlayId ? { ...o, ...patch } : o))
    );
  };

  const duplicateSelectedOverlay = () => {
    if (!selectedOverlay) return;
    pushUndoSnapshot();
    const id = makeId();
    const copy: FillPdfOverlayItem = {
      ...selectedOverlay,
      id,
      xPercent: Math.min(90, selectedOverlay.xPercent + 2.5),
      yPercent: Math.min(90, selectedOverlay.yPercent + 2.5),
    };
    setOverlays((prev) => [...prev, copy]);
    setSelectedOverlayId(id);
  };

  const deleteSelectedOverlay = () => {
    if (!selectedOverlayId) return;
    pushUndoSnapshot();
    setOverlays((prev) => prev.filter((o) => o.id !== selectedOverlayId));
    setSelectedOverlayId(null);
    setEditingOverlayId(null);
  };

  // Manage Pages actions
  const handleRotatePage = (pageNum: number) => {
    setPageRotations((prev) => ({
      ...prev,
      [pageNum]: ((prev[pageNum] || 0) + 90) % 360,
    }));
  };

  const handleDeletePage = (pageNum: number) => {
    if (pageOrder.length <= 1) return;
    const nextOrder = pageOrder.filter((p) => p !== pageNum);
    setPageOrder(nextOrder);
    if (currentPage === pageNum) {
      setCurrentPage(nextOrder[0]!);
    }
  };

  // Build export payload
  const buildExportPayload = (): FillStudioExportPayload => ({
    fieldValues,
    detectedFields,
    overlays,
    flattenForm,
    pageOrder,
    pageRotations,
  });

  // Stats
  const uniqueFieldCount = useMemo(
    () => new Set(detectedFields.map((f) => f.fieldName)).size,
    [detectedFields]
  );

  const filledFieldCount = useMemo(() => {
    let count = 0;
    const seen = new Set<string>();
    for (const f of detectedFields) {
      if (seen.has(f.fieldName)) continue;
      seen.add(f.fieldName);
      const val = fieldValues[f.fieldName];
      if (typeof val === "boolean" ? val : typeof val === "string" && val.trim().length > 0) {
        count++;
      }
    }
    return count;
  }, [detectedFields, fieldValues]);

  const currentPageOverlays = useMemo(
    () => overlays.filter((o) => o.pageNumber === currentPage),
    [overlays, currentPage]
  );

  const visibleOverlays = useMemo(
    () =>
      draftOverlay && draftOverlay.pageNumber === currentPage
        ? [...currentPageOverlays, draftOverlay]
        : currentPageOverlays,
    [currentPageOverlays, draftOverlay, currentPage]
  );

  const stageWidthPx = Math.round(780 * (zoom / 100));
  const stageHeightPx = Math.round(stageWidthPx / Math.max(0.35, pageAspect));
  const currentRotation = pageRotations[currentPage] || 0;

  // Theme classes (bg.tools White / Orange / Black)
  const bgShell = isDark ? "bg-[#0e0e11] text-white" : "bg-[#f3f4f6] text-[#0a0a0a]";
  const bgHeader = isDark
    ? "bg-[#141418] border-[#27272e] text-white"
    : "bg-white border-neutral-200 text-[#0a0a0a]";
  const bgSidebar = isDark
    ? "bg-[#141418] border-[#27272e]"
    : "bg-white border-neutral-200";
  const bgSubbar = isDark
    ? "bg-[#18181d] border-[#27272e]"
    : "bg-[#fafafa] border-neutral-200";

  const toolBtnClass = (active: boolean) =>
    `flex flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer select-none ${
      active
        ? "bg-[#ff5500]/12 text-[#ff5500] ring-1 ring-[#ff5500]/40"
        : isDark
          ? "text-neutral-300 hover:bg-white/8 hover:text-white"
          : "text-neutral-700 hover:bg-neutral-100 hover:text-black"
    }`;

  const showFormatSubbar =
    Boolean(selectedOverlay) ||
    (activeTool !== "select" && activeTool !== "edit-text" && activeTool !== "eraser");

  const studioContent = (
    <div
      className={`fixed inset-0 z-[99990] flex flex-col select-none overflow-hidden ${bgShell}`}
      style={{ fontFamily: "inherit" }}
    >
      {/* Hidden File Inputs */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/*"
        onChange={handleImageFilePicked}
        className="hidden"
      />
      <input
        ref={sigUploadInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleSigUploadFile}
        className="hidden"
      />

      {/* ==================== TOP TOOLBAR ==================== */}
      <header
        className={`relative z-30 flex items-center justify-between gap-2 border-b px-3 py-1.5 shadow-xs ${bgHeader}`}
      >
        {/* LEFT: Brand + Zoom + Change PDF */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 pr-1">
            <span className="font-display text-lg font-black tracking-tight">
              bg<span className="text-[#ff5500]">.</span>
            </span>
            <span className="hidden xl:inline-block rounded-md bg-[#ff5500]/10 text-[#ff5500] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
              Fill PDF
            </span>
          </div>

          <div
            className={`flex items-center rounded-xl border px-1 py-0.5 ${
              isDark ? "border-[#2a2a33] bg-[#1b1b22]" : "border-neutral-200 bg-neutral-50"
            }`}
          >
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(50, z - 15))}
              title="Zoom Out"
              className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <ThemedSelect
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="bg-transparent text-xs font-bold px-1 outline-none cursor-pointer"
              aria-label="Zoom level"
            >
              {[50, 75, 85, 100, 115, 125, 150, 175, 200].map((v) => (
                <option key={v} value={v} className="text-black">
                  {v}%
                </option>
              ))}
            </ThemedSelect>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(200, z + 15))}
              title="Zoom In"
              className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onUploadNewPdf}
            title="Open another PDF"
            className={`hidden md:inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
              isDark
                ? "border-[#2a2a33] hover:bg-white/10 text-neutral-200"
                : "border-neutral-200 hover:bg-neutral-100 text-neutral-700"
            }`}
          >
            <Upload className="h-3.5 w-3.5 text-[#ff5500]" />
            <span className="hidden 2xl:inline">Open</span>
          </button>
        </div>

        {/* CENTER: Main Editing & Form-Filling Ribbon (icon above label like screenshot) */}
        <div className="flex items-center gap-0.5 overflow-x-auto no-scrollbar py-0.5">
          <button
            type="button"
            disabled={undoStack.length === 0}
            onClick={handleUndo}
            title="Undo (Ctrl+Z)"
            className={`${toolBtnClass(false)} disabled:opacity-35`}
          >
            <Undo2 className="h-4 w-4" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            disabled={redoStack.length === 0}
            onClick={handleRedo}
            title="Redo (Ctrl+Y)"
            className={`${toolBtnClass(false)} disabled:opacity-35`}
          >
            <Redo2 className="h-4 w-4" />
            <span>Redo</span>
          </button>

          <div className={`mx-1 h-7 w-px ${isDark ? "bg-white/10" : "bg-neutral-200"}`} />

          <button
            type="button"
            onClick={() => {
              setActiveTool("select");
              setOpenDropdown(null);
            }}
            title="Select & Fill Form Fields"
            className={toolBtnClass(activeTool === "select")}
          >
            <MousePointer2 className="h-4 w-4" />
            <span>Select</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTool("text");
              setOpenDropdown(null);
            }}
            title="Add New Text Anywhere"
            className={toolBtnClass(activeTool === "text")}
          >
            <Type className="h-4 w-4" />
            <span>Add Text</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTool("edit-text");
              setOpenDropdown(null);
            }}
            title="Click existing PDF text to edit in-place"
            className={toolBtnClass(activeTool === "edit-text")}
          >
            <FilePenLine className="h-4 w-4" />
            <span>Edit Text</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setOpenDropdown(null);
              setSigModalOpen(true);
            }}
            title="Add Signature (Draw, Type, or Upload)"
            className={toolBtnClass(activeTool === "signature" || sigModalOpen)}
          >
            <PenTool className="h-4 w-4" />
            <span>Sign</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTool("pencil");
              setOpenDropdown(null);
            }}
            title="Freehand Pencil"
            className={toolBtnClass(activeTool === "pencil")}
          >
            <Pencil className="h-4 w-4" />
            <span>Pencil</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTool("highlight");
              setOpenDropdown(null);
            }}
            title="Highlight Text"
            className={toolBtnClass(activeTool === "highlight")}
          >
            <Highlighter className="h-4 w-4" />
            <span>Highlight</span>
          </button>

          {/* Eraser / Whiteout Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenDropdown((d) => (d === "eraser" ? null : "eraser"))
              }
              title="Whiteout Box or Erase Overlays"
              className={toolBtnClass(activeTool === "whiteout" || activeTool === "eraser")}
            >
              <div className="flex items-center gap-0.5">
                <Eraser className="h-4 w-4" />
                <ChevronDown className="h-3 w-3 opacity-60" />
              </div>
              <span>Eraser</span>
            </button>
          </div>

          {/* Annotate / Form Marks Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenDropdown((d) => (d === "annotate" ? null : "annotate"))
              }
              title="Add Checkmark, Cross, Date, or Sticky Note"
              className={toolBtnClass(
                ["checkmark", "cross", "dot", "date", "note"].includes(activeTool)
              )}
            >
              <div className="flex items-center gap-0.5">
                <MessageSquarePlus className="h-4 w-4" />
                <ChevronDown className="h-3 w-3 opacity-60" />
              </div>
              <span>Annotate</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setOpenDropdown(null);
              imageInputRef.current?.click();
            }}
            title="Insert Image or Stamp"
            className={toolBtnClass(activeTool === "image")}
          >
            <ImageIcon className="h-4 w-4" />
            <span>Image</span>
          </button>

          {/* Shapes Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenDropdown((d) => (d === "shapes" ? null : "shapes"))
              }
              title="Draw Shapes (Ellipse, Rectangle, Line, Arrow)"
              className={toolBtnClass(
                ["ellipse", "rect", "line", "arrow"].includes(activeTool)
              )}
            >
              <div className="flex items-center gap-0.5">
                <Circle className="h-4 w-4" />
                <ChevronDown className="h-3 w-3 opacity-60" />
              </div>
              <span>Shapes</span>
            </button>
          </div>

          <div className={`mx-1 h-7 w-px ${isDark ? "bg-white/10" : "bg-neutral-200"}`} />

          {/* Detect Fields Button */}
          <button
            type="button"
            disabled={isDetectingFields}
            onClick={handleRunSmartDetect}
            title="Auto-detect fillable form fields on this PDF"
            className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold transition cursor-pointer ${
              isDark
                ? "bg-[#ff5500]/15 text-[#ff884d] hover:bg-[#ff5500]/25"
                : "bg-[#ff5500]/10 text-[#ff5500] hover:bg-[#ff5500]/18"
            }`}
          >
            <div className="flex items-center gap-1">
              {isDetectingFields ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {uniqueFieldCount > 0 && (
                <span className="rounded-full bg-[#ff5500] text-white text-[9px] px-1.5 leading-4">
                  {uniqueFieldCount}
                </span>
              )}
            </div>
            <span>Detect Fields</span>
          </button>
        </div>

        {/* RIGHT: Search, Theme, Quick Save, Done, Close */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setOpenDropdown((d) => (d === "search" ? null : "search"))}
            title="Search text in PDF"
            className={toolBtnClass(openDropdown === "search")}
          >
            <Search className="h-4 w-4" />
            <span className="hidden sm:inline">Search</span>
          </button>

          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            title={isDark ? "Switch to Day Mode" : "Switch to Night Mode"}
            className={`p-2 rounded-xl transition cursor-pointer ${
              isDark ? "hover:bg-white/10 text-amber-400" : "hover:bg-neutral-100 text-neutral-700"
            }`}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            disabled={processing}
            onClick={() => onQuickSave(buildExportPayload())}
            title="Quick Download Filled PDF"
            className={`hidden sm:inline-flex items-center justify-center p-2 rounded-xl border transition cursor-pointer disabled:opacity-40 ${
              isDark
                ? "border-[#2a2a33] hover:bg-white/10 text-neutral-200"
                : "border-neutral-200 hover:bg-neutral-100 text-neutral-700"
            }`}
          >
            <Download className="h-4 w-4" />
          </button>

          <button
            type="button"
            disabled={processing}
            onClick={() => onDone(buildExportPayload())}
            className="inline-flex items-center gap-2 rounded-xl bg-[#ff5500] hover:bg-[#e04b00] disabled:opacity-50 text-white px-5 py-2.5 text-sm font-extrabold shadow-lg shadow-[#ff5500]/25 transition hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            {processing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4 stroke-[2.8]" />
            )}
            <span>Done</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            title="Exit Full-Screen Studio"
            className={`p-2 rounded-xl transition cursor-pointer ${
              isDark ? "hover:bg-white/10 text-neutral-400" : "hover:bg-neutral-100 text-neutral-500"
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* FLOATING DROPDOWN POPOVERS (rendered cleanly below top bar) */}
        {openDropdown === "eraser" && (
          <div
            className={`absolute top-full left-1/2 -translate-x-1/2 mt-1.5 z-50 w-56 rounded-2xl border p-2 shadow-2xl ${
              isDark ? "bg-[#1a1a22] border-[#2d2d38]" : "bg-white border-neutral-200"
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setActiveTool("whiteout");
                setOpenDropdown(null);
              }}
              className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold hover:bg-[#ff5500]/10 hover:text-[#ff5500] cursor-pointer"
            >
              <Square className="h-4 w-4 fill-white stroke-current" />
              <div>
                <div>Whiteout Cover Box</div>
                <div className="text-[10px] opacity-60 font-medium">Drag to cover PDF content</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTool("eraser");
                setOpenDropdown(null);
              }}
              className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold hover:bg-[#ff5500]/10 hover:text-[#ff5500] cursor-pointer"
            >
              <Eraser className="h-4 w-4" />
              <div>
                <div>Click to Erase Overlay</div>
                <div className="text-[10px] opacity-60 font-medium">Click any added item to remove</div>
              </div>
            </button>
          </div>
        )}

        {openDropdown === "annotate" && (
          <div
            className={`absolute top-full left-1/2 -translate-x-1/2 mt-1.5 z-50 w-60 rounded-2xl border p-2 shadow-2xl grid grid-cols-1 gap-1 ${
              isDark ? "bg-[#1a1a22] border-[#2d2d38]" : "bg-white border-neutral-200"
            }`}
          >
            {[
              { id: "checkmark" as FillOverlayTool, label: "Checkmark (✓)", desc: "Tick boxes on flat forms", Icon: Check },
              { id: "cross" as FillOverlayTool, label: "Cross Mark (✗)", desc: "Mark X on form choices", Icon: X },
              { id: "dot" as FillOverlayTool, label: "Radio Dot (•)", desc: "Fill circular bubbles", Icon: CircleDot },
              { id: "date" as FillOverlayTool, label: "Today's Date Stamp", desc: "Insert current date text", Icon: Calendar },
              { id: "note" as FillOverlayTool, label: "Sticky Note Comment", desc: "Attach PDF popup note", Icon: MessageSquarePlus },
            ].map(({ id, label, desc, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTool(id);
                  setOpenDropdown(null);
                }}
                className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold hover:bg-[#ff5500]/10 hover:text-[#ff5500] cursor-pointer"
              >
                <Icon className="h-4 w-4 shrink-0 text-[#ff5500]" />
                <div>
                  <div>{label}</div>
                  <div className="text-[10px] opacity-60 font-medium">{desc}</div>
                </div>
              </button>
            ))}
          </div>
        )}

        {openDropdown === "shapes" && (
          <div
            className={`absolute top-full left-1/2 -translate-x-1/2 mt-1.5 z-50 w-52 rounded-2xl border p-2 shadow-2xl grid grid-cols-1 gap-1 ${
              isDark ? "bg-[#1a1a22] border-[#2d2d38]" : "bg-white border-neutral-200"
            }`}
          >
            {[
              { id: "ellipse" as FillOverlayTool, label: "Ellipse / Circle", Icon: Circle },
              { id: "rect" as FillOverlayTool, label: "Rectangle Box", Icon: Square },
              { id: "line" as FillOverlayTool, label: "Straight Line", Icon: Minus },
              { id: "arrow" as FillOverlayTool, label: "Arrow Pointer", Icon: ArrowUpRight },
            ].map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTool(id);
                  setOpenDropdown(null);
                }}
                className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold hover:bg-[#ff5500]/10 hover:text-[#ff5500] cursor-pointer"
              >
                <Icon className="h-4 w-4 text-[#ff5500]" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        )}

        {openDropdown === "search" && (
          <div
            className={`absolute top-full right-4 mt-1.5 z-50 w-80 rounded-2xl border p-3 shadow-2xl ${
              isDark ? "bg-[#1a1a22] border-[#2d2d38]" : "bg-white border-neutral-200"
            }`}
          >
            <div className="flex items-center gap-2 rounded-xl border border-neutral-300 dark:border-neutral-700 px-2.5 py-1.5">
              <Search className="h-4 w-4 text-[#ff5500]" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search text inside PDF..."
                className="w-full bg-transparent text-xs font-medium outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="opacity-60 hover:opacity-100 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <div className="mt-2 max-h-60 overflow-y-auto space-y-1">
              {isIndexingSearch ? (
                <div className="flex items-center gap-2 py-4 justify-center text-xs opacity-60">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Indexing PDF text...</span>
                </div>
              ) : !searchQuery.trim() ? (
                <div className="py-3 text-center text-[11px] opacity-60">
                  Type to search across all {pageOrder.length} page{pageOrder.length === 1 ? "" : "s"}.
                </div>
              ) : searchResults.length === 0 ? (
                <div className="py-3 text-center text-[11px] opacity-60">No matches found.</div>
              ) : (
                searchResults.map((r) => (
                  <button
                    key={r.pageNumber}
                    type="button"
                    onClick={() => {
                      setCurrentPage(r.pageNumber);
                      setOpenDropdown(null);
                    }}
                    className="w-full text-left rounded-xl p-2 hover:bg-[#ff5500]/10 transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-[#ff5500]">Page {r.pageNumber}</span>
                      <span className="opacity-60">{r.count} match{r.count === 1 ? "" : "es"}</span>
                    </div>
                    <div className="text-[11px] opacity-75 line-clamp-2 mt-0.5">{r.snippet}</div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </header>

      {/* ==================== CONTEXTUAL STATUS / FORMAT BAR ==================== */}
      <div
        className={`relative z-20 flex flex-wrap items-center justify-between gap-2 border-b px-4 py-1.5 text-xs ${bgSubbar}`}
      >
        {/* Left side: Form status & Quick toggles */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="inline-flex items-center gap-1.5 font-bold">
            <span className="h-2 w-2 rounded-full bg-[#ff5500]" />
            <span>
              {uniqueFieldCount > 0
                ? `${uniqueFieldCount} Form Field${uniqueFieldCount === 1 ? "" : "s"} (${filledFieldCount} filled)`
                : "Free-Fill Mode — Click Detect Fields or Add Text / Sign"}
            </span>
          </div>

          {uniqueFieldCount > 0 && (
            <button
              type="button"
              onClick={() => setShowFieldHighlights((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-bold transition cursor-pointer ${
                showFieldHighlights
                  ? "border-[#ff5500]/40 bg-[#ff5500]/10 text-[#ff5500]"
                  : isDark
                    ? "border-white/15 text-neutral-400"
                    : "border-neutral-300 text-neutral-600"
              }`}
            >
              {showFieldHighlights ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
              <span>{showFieldHighlights ? "Field Highlights On" : "Field Highlights Off"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setFlattenForm((f) => !f)}
            title="Editable keeps AcroForm fields interactive in PDF viewers; Flattened locks all answers permanently."
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-bold transition cursor-pointer ${
              flattenForm
                ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
                : isDark
                  ? "border-white/15 text-neutral-300 hover:bg-white/5"
                  : "border-neutral-300 text-neutral-700 hover:bg-neutral-100"
            }`}
          >
            {flattenForm ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
            <span>{flattenForm ? "Export: Flattened (Locked)" : "Export: Editable Form"}</span>
          </button>

          {activeTool === "edit-text" && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#ff5500]/10 text-[#ff5500] px-2 py-0.5 text-[11px] font-bold">
              {isLoadingTextItems ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>Scanning PDF text...</span>
                </>
              ) : (
                <span>Click any highlighted text on the page to edit it</span>
              )}
            </span>
          )}

          {savedSignatureUrl && (
            <button
              type="button"
              onClick={() => {
                pushUndoSnapshot();
                const id = makeId();
                setOverlays((prev) => [
                  ...prev,
                  {
                    id,
                    pageNumber: currentPage,
                    kind: "signature",
                    xPercent: 35,
                    yPercent: 70,
                    widthPercent: 25,
                    heightPercent: 7.5,
                    imageDataUrl: savedSignatureUrl,
                    color: sigColor,
                    strokeWidth: 2,
                    opacity: 1,
                  },
                ]);
                setSelectedOverlayId(id);
                setActiveTool("select");
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#ff5500]/40 bg-[#ff5500]/10 text-[#ff5500] px-2 py-0.5 text-[11px] font-bold hover:bg-[#ff5500]/20 cursor-pointer"
            >
              <PenTool className="h-3 w-3" />
              <span>+ Stamp Saved Signature</span>
            </button>
          )}
        </div>

        {/* Right side: Style controls when drawing tool or overlay is active */}
        {showFormatSubbar && (
          <div className="flex items-center gap-2 flex-wrap">
            {/* Color Swatches */}
            <div className="flex items-center gap-1">
              {COLOR_SWATCHES.map((sw) => {
                const currentColor = selectedOverlay ? selectedOverlay.color : activeColor;
                const isSel = currentColor.toLowerCase() === sw.hex.toLowerCase();
                return (
                  <button
                    key={sw.hex}
                    type="button"
                    title={sw.label}
                    onClick={() => {
                      setActiveColor(sw.hex);
                      if (selectedOverlay) updateSelectedOverlay({ color: sw.hex });
                    }}
                    className={`h-5 w-5 rounded-full border-2 transition cursor-pointer ${
                      isSel ? "scale-115 border-[#ff5500] ring-2 ring-[#ff5500]/40" : "border-white/70"
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                );
              })}
            </div>

            {/* Text controls */}
            {(activeTool === "text" ||
              activeTool === "date" ||
              selectedOverlay?.kind === "text" ||
              selectedOverlay?.kind === "edit-text" ||
              selectedOverlay?.kind === "date") && (
              <>
                <ThemedSelect
                  value={selectedOverlay?.fontFamily || activeFontFamily}
                  onChange={(e) => {
                    const v = e.target.value as "Helvetica" | "TimesRoman" | "Courier";
                    setActiveFontFamily(v);
                    if (selectedOverlay) updateSelectedOverlay({ fontFamily: v });
                  }}
                  className={`rounded-lg border px-1.5 py-0.5 text-[11px] font-bold outline-none ${
                    isDark ? "bg-[#22222c] border-white/15" : "bg-white border-neutral-300"
                  }`}
                >
                  <option value="Helvetica">Sans (Helvetica)</option>
                  <option value="TimesRoman">Serif (Times)</option>
                  <option value="Courier">Mono (Courier)</option>
                </ThemedSelect>

                <ThemedSelect
                  value={selectedOverlay?.fontSize || activeFontSize}
                  onChange={(e) => {
                    const sz = Number(e.target.value);
                    setActiveFontSize(sz);
                    if (selectedOverlay) updateSelectedOverlay({ fontSize: sz });
                  }}
                  className={`rounded-lg border px-1.5 py-0.5 text-[11px] font-bold outline-none ${
                    isDark ? "bg-[#22222c] border-white/15" : "bg-white border-neutral-300"
                  }`}
                >
                  {[9, 10, 11, 12, 13, 14, 16, 18, 22, 26, 32].map((sz) => (
                    <option key={sz} value={sz}>
                      {sz}pt
                    </option>
                  ))}
                </ThemedSelect>

                <button
                  type="button"
                  onClick={() => {
                    const next = !(selectedOverlay ? selectedOverlay.bold : activeBold);
                    setActiveBold(next);
                    if (selectedOverlay) updateSelectedOverlay({ bold: next });
                  }}
                  className={`p-1 rounded-lg border cursor-pointer ${
                    (selectedOverlay ? selectedOverlay.bold : activeBold)
                      ? "bg-[#ff5500] text-white border-[#ff5500]"
                      : "border-neutral-300 dark:border-white/15"
                  }`}
                  title="Bold"
                >
                  <Bold className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !(selectedOverlay ? selectedOverlay.italic : activeItalic);
                    setActiveItalic(next);
                    if (selectedOverlay) updateSelectedOverlay({ italic: next });
                  }}
                  className={`p-1 rounded-lg border cursor-pointer ${
                    (selectedOverlay ? selectedOverlay.italic : activeItalic)
                      ? "bg-[#ff5500] text-white border-[#ff5500]"
                      : "border-neutral-300 dark:border-white/15"
                  }`}
                  title="Italic"
                >
                  <Italic className="h-3.5 w-3.5" />
                </button>
              </>
            )}

            {/* Stroke width for drawing/shape tools */}
            {(["pencil", "rect", "ellipse", "line", "arrow", "checkmark", "cross"].includes(
              activeTool
            ) ||
              (selectedOverlay &&
                ["pencil", "rect", "ellipse", "line", "arrow", "checkmark", "cross"].includes(
                  selectedOverlay.kind
                ))) && (
              <label className="inline-flex items-center gap-1 text-[11px] font-bold">
                <span className="opacity-70">Stroke</span>
                <input
                  type="range"
                  min={1}
                  max={8}
                  step={0.5}
                  value={selectedOverlay?.strokeWidth ?? activeStrokeWidth}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setActiveStrokeWidth(v);
                    if (selectedOverlay) updateSelectedOverlay({ strokeWidth: v });
                  }}
                  className="w-16 accent-[#ff5500]"
                />
              </label>
            )}

            {/* Duplicate / Delete selected overlay */}
            {selectedOverlay && (
              <div className="flex items-center gap-1 pl-1 border-l border-neutral-300 dark:border-white/15">
                <button
                  type="button"
                  onClick={duplicateSelectedOverlay}
                  title="Duplicate selected item"
                  className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={deleteSelectedOverlay}
                  title="Delete selected item (Del)"
                  className="p-1 rounded-lg text-red-500 hover:bg-red-500/10 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Transient Detection Toast Banner */}
      {detectBanner && (
        <div className="pointer-events-none fixed top-24 left-1/2 -translate-x-1/2 z-[99995] rounded-full bg-[#0a0a0a] text-white px-4 py-2 text-xs font-bold shadow-2xl border border-[#ff5500]/50 flex items-center gap-2 animate-in fade-in slide-in-from-top-2 duration-200">
          <Sparkles className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>{detectBanner}</span>
        </div>
      )}

      {/* ==================== MAIN WORKSPACE (LEFT SIDEBAR + CENTER CANVAS) ==================== */}
      <div className="relative flex flex-1 min-h-0 overflow-hidden">
        {/* LEFT PAGES SIDEBAR ("Manage Pages" + Page Thumbnails) */}
        <aside
          className={`relative z-10 flex flex-col border-r transition-all duration-200 shrink-0 ${bgSidebar} ${
            sidebarOpen ? "w-44 sm:w-52" : "w-0 border-r-0 overflow-hidden"
          }`}
        >
          <div className="p-3 border-b border-neutral-200/80 dark:border-white/10">
            <button
              type="button"
              onClick={() => setManagePagesMode((m) => !m)}
              className={`w-full inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-extrabold transition cursor-pointer ${
                managePagesMode
                  ? "bg-[#ff5500] text-white border-[#ff5500] shadow-md"
                  : isDark
                    ? "border-[#2a2a33] bg-[#1b1b22] hover:bg-[#24242d] text-white"
                    : "border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-800 shadow-2xs"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{managePagesMode ? "Done Managing" : "Manage Pages"}</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            {pageOrder.map((origPageNum, idx) => {
              const isActive = currentPage === origPageNum;
              const pageFieldCount = new Set(
                detectedFields
                  .filter((f) => f.pageNumber === origPageNum)
                  .map((f) => f.fieldName)
              ).size;
              const pageOverlayCount = overlays.filter((o) => o.pageNumber === origPageNum).length;
              const rot = pageRotations[origPageNum] || 0;

              return (
                <div key={origPageNum} className="flex flex-col items-center gap-1.5">
                  <div className="relative group w-full max-w-[134px]">
                    <button
                      type="button"
                      onClick={() => setCurrentPage(origPageNum)}
                      className={`w-full overflow-hidden rounded-lg border-2 bg-white shadow-sm transition-all cursor-pointer ${
                        isActive
                          ? "border-[#ff5500] ring-2 ring-[#ff5500]/25"
                          : isDark
                            ? "border-[#2a2a33] hover:border-neutral-500"
                            : "border-neutral-200 hover:border-neutral-400"
                      }`}
                    >
                      {thumbnails[origPageNum] ? (
                        <img
                          src={thumbnails[origPageNum]}
                          alt={`Page ${idx + 1}`}
                          className="w-full h-auto block transition-transform"
                          style={{ transform: rot ? `rotate(${rot}deg)` : undefined }}
                        />
                      ) : (
                        <div className="aspect-[1/1.414] flex items-center justify-center bg-neutral-100">
                          <Loader2 className="h-4 w-4 animate-spin text-neutral-400" />
                        </div>
                      )}
                    </button>

                    {(pageFieldCount > 0 || pageOverlayCount > 0) && (
                      <span
                        title={`${pageFieldCount} form fields · ${pageOverlayCount} overlays`}
                        className="absolute top-1.5 right-1.5 rounded-full bg-[#0a0a0a]/85 text-white text-[9px] font-extrabold px-1.5 py-0.5 shadow"
                      >
                        {pageFieldCount + pageOverlayCount}
                      </span>
                    )}

                    {managePagesMode && (
                      <div className="absolute inset-x-1 bottom-1 flex items-center justify-center gap-1 rounded-lg bg-black/75 p-1 backdrop-blur-xs">
                        <button
                          type="button"
                          onClick={() => handleRotatePage(origPageNum)}
                          title="Rotate page 90°"
                          className="p-1 rounded text-white hover:text-[#ff5500] cursor-pointer"
                        >
                          <RotateCw className="h-3.5 w-3.5" />
                        </button>
                        {pageOrder.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDeletePage(origPageNum)}
                            title="Remove page"
                            className="p-1 rounded text-red-400 hover:text-red-300 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <span
                    className={`rounded-md px-2.5 py-0.5 text-[11px] font-extrabold ${
                      isActive
                        ? "bg-[#ff5500] text-white"
                        : isDark
                          ? "bg-white/10 text-neutral-400"
                          : "bg-neutral-200 text-neutral-700"
                    }`}
                  >
                    {idx + 1}
                  </span>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Sidebar Edge Collapse Toggle (just like the screenshot!) */}
        <button
          type="button"
          onClick={() => setSidebarOpen((o) => !o)}
          title={sidebarOpen ? "Collapse Pages Sidebar" : "Expand Pages Sidebar"}
          className={`absolute top-1/2 -translate-y-1/2 z-20 flex h-12 w-5 items-center justify-center rounded-r-lg border border-l-0 shadow-md transition-all cursor-pointer ${
            sidebarOpen ? "left-44 sm:left-52" : "left-0"
          } ${
            isDark
              ? "bg-[#1b1b22] border-[#2a2a33] text-neutral-300 hover:text-white"
              : "bg-white border-neutral-200 text-neutral-500 hover:text-black"
          }`}
        >
          {sidebarOpen ? (
            <ChevronLeft className="h-3.5 w-3.5" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5" />
          )}
        </button>

        {/* CENTER INTERACTIVE PDF DOCUMENT STAGE */}
        <main
          className="flex-1 overflow-auto p-6 sm:p-10 flex justify-center items-start"
          onClick={() => setOpenDropdown(null)}
        >
          <div
            ref={pageStageRef}
            onPointerDown={handleStagePointerDown}
            className={`relative bg-white shadow-2xl border transition-transform ${
              isDark ? "border-white/10 shadow-black/60" : "border-neutral-300/80 shadow-neutral-400/25"
            } ${
              activeTool === "select"
                ? "cursor-default"
                : activeTool === "text" || activeTool === "edit-text"
                  ? "cursor-text"
                  : "cursor-crosshair"
            }`}
            style={{
              width: `${stageWidthPx}px`,
              height: `${stageHeightPx}px`,
              transform: currentRotation ? `rotate(${currentRotation}deg)` : undefined,
            }}
          >
            {/* 1. High-DPI Rendered PDF Page Image */}
            {isLoadingPage ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white text-neutral-500">
                <Loader2 className="h-7 w-7 animate-spin text-[#ff5500]" />
                <span className="text-xs font-bold">Rendering PDF Form Page...</span>
              </div>
            ) : pageImageUrl ? (
              <img
                src={pageImageUrl}
                alt={`Page ${currentPage}`}
                draggable={false}
                className="w-full h-full object-fill pointer-events-none select-none block"
              />
            ) : null}

            {/* 2. LIVE INTERACTIVE ACROFORM + SMART-DETECTED FORM FIELDS LAYER */}
            <div
              className={`absolute inset-0 z-10 ${
                activeTool === "select" ? "pointer-events-auto" : "pointer-events-none"
              }`}
            >
              {currentPageFields.map((field) => {
                const val = fieldValues[field.fieldName] ?? field.initialValue;
                const boxStyle: React.CSSProperties = {
                  position: "absolute",
                  left: `${field.xPercent}%`,
                  top: `${field.yPercent}%`,
                  width: `${field.widthPercent}%`,
                  height: `${field.heightPercent}%`,
                };

                const inputTintClass = showFieldHighlights
                  ? "bg-[#c7d2fe]/70 hover:bg-[#c7d2fe]/90 focus:bg-white border border-[#818cf8]/50 focus:border-[#ff5500] focus:ring-2 focus:ring-[#ff5500]/30"
                  : "bg-white/95 hover:bg-neutral-50 focus:bg-white border border-transparent focus:border-[#ff5500] focus:ring-2 focus:ring-[#ff5500]/25";

                if (field.kind === "checkbox") {
                  const isChecked = val === true || val === "true";
                  return (
                    <button
                      key={field.id}
                      type="button"
                      role="checkbox"
                      aria-checked={isChecked}
                      title={field.label}
                      disabled={field.isReadOnly}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        pushUndoSnapshot();
                        updateFieldValue(field.fieldName, !isChecked);
                      }}
                      style={boxStyle}
                      className={`flex items-center justify-center rounded-[3px] transition-all cursor-pointer ${
                        isChecked
                          ? "bg-[#ff5500] border border-[#ff5500] text-white shadow-2xs"
                          : showFieldHighlights
                            ? "bg-[#c7d2fe]/80 border border-[#6366f1]/70 hover:border-[#ff5500]"
                            : "bg-white/90 border border-neutral-400 hover:border-[#ff5500]"
                      }`}
                    >
                      {isChecked && <Check className="w-[82%] h-[82%] stroke-[3.2]" />}
                    </button>
                  );
                }

                if (field.kind === "radio") {
                  const optionVal = field.radioValue || "";
                  const isSelected = typeof val === "string" && val === optionVal;
                  return (
                    <button
                      key={field.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      title={`${field.label}: ${optionVal}`}
                      disabled={field.isReadOnly}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        pushUndoSnapshot();
                        updateFieldValue(field.fieldName, isSelected ? "" : optionVal);
                      }}
                      style={boxStyle}
                      className={`flex items-center justify-center rounded-full transition-all cursor-pointer ${
                        isSelected
                          ? "bg-white border-2 border-[#ff5500] shadow-2xs"
                          : showFieldHighlights
                            ? "bg-[#c7d2fe]/85 border-2 border-[#4f46e5]/75 hover:border-[#ff5500]"
                            : "bg-white/95 border-2 border-neutral-500 hover:border-[#ff5500]"
                      }`}
                    >
                      {isSelected && (
                        <span className="w-[54%] h-[54%] rounded-full bg-[#ff5500] block" />
                      )}
                    </button>
                  );
                }

                if (field.kind === "dropdown" || field.kind === "optionlist") {
                  const strVal = typeof val === "string" ? val : "";
                  const opts = field.options || [];
                  return (
                    <ThemedSelect
                      key={field.id}
                      value={strVal}
                      disabled={field.isReadOnly}
                      title={field.label}
                      onPointerDown={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        pushUndoSnapshot();
                        updateFieldValue(field.fieldName, e.target.value);
                      }}
                      style={{
                        ...boxStyle,
                        fontSize: `${Math.max(10, Math.round((field.fontSize || 12) * (zoom / 100)))}px`,
                      }}
                      className={`rounded-[3px] px-1.5 text-[#0a0a0a] font-medium outline-none transition-all cursor-pointer ${inputTintClass}`}
                    >
                      <option value="">Select…</option>
                      {opts.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </ThemedSelect>
                  );
                }

                if (field.kind === "textarea") {
                  const strVal = typeof val === "string" ? val : "";
                  return (
                    <textarea
                      key={field.id}
                      value={strVal}
                      disabled={field.isReadOnly}
                      maxLength={field.maxLength}
                      placeholder={field.source === "smart" ? field.label : ""}
                      title={field.label}
                      onPointerDown={(e) => e.stopPropagation()}
                      onChange={(e) => updateFieldValue(field.fieldName, e.target.value)}
                      style={{
                        ...boxStyle,
                        fontSize: `${Math.max(10, Math.round((field.fontSize || 11) * (zoom / 100)))}px`,
                        lineHeight: 1.35,
                      }}
                      className={`rounded-[3px] px-2 py-1 text-[#0a0a0a] font-medium resize-none outline-none transition-all ${inputTintClass}`}
                    />
                  );
                }

                // Standard single-line text input
                const strVal = typeof val === "string" ? val : "";
                return (
                  <input
                    key={field.id}
                    type="text"
                    value={strVal}
                    disabled={field.isReadOnly}
                    maxLength={field.maxLength}
                    placeholder={field.source === "smart" ? field.label : ""}
                    title={field.label}
                    onPointerDown={(e) => e.stopPropagation()}
                    onChange={(e) => updateFieldValue(field.fieldName, e.target.value)}
                    style={{
                      ...boxStyle,
                      fontSize: `${Math.max(10, Math.round((field.fontSize || 11.5) * (zoom / 100)))}px`,
                    }}
                    className={`rounded-[3px] px-2 text-[#0a0a0a] font-medium outline-none transition-all ${inputTintClass}`}
                  />
                );
              })}
            </div>

            {/* 3. EXISTING PDF TEXT CLICKABLE LAYER (only visible in "Edit Text" mode) */}
            {activeTool === "edit-text" && (
              <div className="absolute inset-0 z-20 pointer-events-auto">
                {extractedTextItems.map((ti) => (
                  <button
                    key={ti.id}
                    type="button"
                    title={`Click to edit: "${ti.text}"`}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClickExistingText(ti);
                    }}
                    style={{
                      position: "absolute",
                      left: `${ti.xPercent}%`,
                      top: `${ti.yPercent}%`,
                      width: `${Math.max(2, ti.widthPercent)}%`,
                      height: `${Math.max(1.6, ti.heightPercent)}%`,
                    }}
                    className="rounded-xs border border-dashed border-[#ff5500]/55 bg-[#ff5500]/8 hover:bg-[#ff5500]/22 hover:border-[#ff5500] transition cursor-text"
                  />
                ))}
              </div>
            )}

            {/* 4. VECTOR SVG LAYER (Pencil, Line, Arrow, Rect, Ellipse, Highlight, Whiteout, Checkmark, Cross, Dot) */}
            <svg
              className="absolute inset-0 w-full h-full z-20 pointer-events-none"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              {visibleOverlays.map((ov) => {
                const sw = Math.max(0.18, (ov.strokeWidth || 2) * 0.14);
                if (ov.kind === "highlight") {
                  return (
                    <rect
                      key={ov.id}
                      x={ov.xPercent}
                      y={ov.yPercent}
                      width={ov.widthPercent}
                      height={ov.heightPercent}
                      fill={ov.color}
                      fillOpacity={Math.min(0.5, ov.opacity)}
                    />
                  );
                }
                if (ov.kind === "whiteout") {
                  return (
                    <rect
                      key={ov.id}
                      x={ov.xPercent}
                      y={ov.yPercent}
                      width={ov.widthPercent}
                      height={ov.heightPercent}
                      fill="#ffffff"
                      stroke={selectedOverlayId === ov.id ? "#ff5500" : "#e5e7eb"}
                      strokeWidth={0.18}
                    />
                  );
                }
                if (ov.kind === "rect") {
                  return (
                    <rect
                      key={ov.id}
                      x={ov.xPercent}
                      y={ov.yPercent}
                      width={ov.widthPercent}
                      height={ov.heightPercent}
                      fill="none"
                      stroke={ov.color}
                      strokeWidth={sw}
                      strokeOpacity={ov.opacity}
                    />
                  );
                }
                if (ov.kind === "ellipse") {
                  return (
                    <ellipse
                      key={ov.id}
                      cx={ov.xPercent + ov.widthPercent / 2}
                      cy={ov.yPercent + ov.heightPercent / 2}
                      rx={ov.widthPercent / 2}
                      ry={ov.heightPercent / 2}
                      fill="none"
                      stroke={ov.color}
                      strokeWidth={sw}
                      strokeOpacity={ov.opacity}
                    />
                  );
                }
                if (ov.kind === "line" || ov.kind === "arrow") {
                  const x1 = ov.xPercent;
                  const y1 = ov.yPercent;
                  const x2 = ov.x2Percent ?? ov.xPercent + ov.widthPercent;
                  const y2 = ov.y2Percent ?? ov.yPercent + ov.heightPercent;
                  const angle = Math.atan2(y2 - y1, x2 - x1);
                  const head = 1.6;
                  return (
                    <g key={ov.id} stroke={ov.color} strokeWidth={sw} strokeOpacity={ov.opacity}>
                      <line x1={x1} y1={y1} x2={x2} y2={y2} strokeLinecap="round" />
                      {ov.kind === "arrow" && (
                        <>
                          <line
                            x1={x2}
                            y1={y2}
                            x2={x2 - head * Math.cos(angle - Math.PI / 6)}
                            y2={y2 - head * Math.sin(angle - Math.PI / 6)}
                            strokeLinecap="round"
                          />
                          <line
                            x1={x2}
                            y1={y2}
                            x2={x2 - head * Math.cos(angle + Math.PI / 6)}
                            y2={y2 - head * Math.sin(angle + Math.PI / 6)}
                            strokeLinecap="round"
                          />
                        </>
                      )}
                    </g>
                  );
                }
                if (ov.kind === "pencil" && ov.points && ov.points.length > 1) {
                  const d = ov.points
                    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.xPercent} ${p.yPercent}`)
                    .join(" ");
                  return (
                    <path
                      key={ov.id}
                      d={d}
                      fill="none"
                      stroke={ov.color}
                      strokeWidth={sw}
                      strokeOpacity={ov.opacity}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  );
                }
                if (ov.kind === "checkmark") {
                  const x = ov.xPercent;
                  const y = ov.yPercent;
                  const w = ov.widthPercent;
                  const h = ov.heightPercent;
                  return (
                    <polyline
                      key={ov.id}
                      points={`${x + w * 0.14},${y + h * 0.52} ${x + w * 0.4},${y + h * 0.82} ${x + w * 0.88},${y + h * 0.18}`}
                      fill="none"
                      stroke={ov.color}
                      strokeWidth={Math.max(0.32, sw * 1.2)}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  );
                }
                if (ov.kind === "cross") {
                  const x = ov.xPercent;
                  const y = ov.yPercent;
                  const w = ov.widthPercent;
                  const h = ov.heightPercent;
                  return (
                    <g
                      key={ov.id}
                      stroke={ov.color}
                      strokeWidth={Math.max(0.32, sw * 1.2)}
                      strokeLinecap="round"
                    >
                      <line x1={x + w * 0.18} y1={y + h * 0.18} x2={x + w * 0.82} y2={y + h * 0.82} />
                      <line x1={x + w * 0.82} y1={y + h * 0.18} x2={x + w * 0.18} y2={y + h * 0.82} />
                    </g>
                  );
                }
                if (ov.kind === "dot") {
                  return (
                    <ellipse
                      key={ov.id}
                      cx={ov.xPercent + ov.widthPercent / 2}
                      cy={ov.yPercent + ov.heightPercent / 2}
                      rx={ov.widthPercent * 0.36}
                      ry={ov.heightPercent * 0.36}
                      fill={ov.color}
                    />
                  );
                }
                return null;
              })}
            </svg>

            {/* 5. INTERACTIVE OVERLAY HITBOXES + TEXT / SIGNATURE / IMAGE / NOTE RENDERING */}
            <div className="absolute inset-0 z-30 pointer-events-none">
              {currentPageOverlays.map((ov) => {
                const isSelected = selectedOverlayId === ov.id;
                const isEditing = editingOverlayId === ov.id;

                const leftPct =
                  ov.kind === "line" || ov.kind === "arrow"
                    ? Math.min(ov.xPercent, ov.x2Percent ?? ov.xPercent)
                    : ov.xPercent;
                const topPct =
                  ov.kind === "line" || ov.kind === "arrow"
                    ? Math.min(ov.yPercent, ov.y2Percent ?? ov.yPercent)
                    : ov.yPercent;
                const widthPct = Math.max(2, ov.widthPercent);
                const heightPct = Math.max(2, ov.heightPercent);

                return (
                  <div
                    key={ov.id}
                    style={{
                      position: "absolute",
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      width: `${widthPct}%`,
                      height: `${heightPct}%`,
                    }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      if (activeTool === "eraser") {
                        pushUndoSnapshot();
                        setOverlays((prev) => prev.filter((item) => item.id !== ov.id));
                        return;
                      }
                      setSelectedOverlayId(ov.id);
                      if (!isEditing) {
                        const pt = getPageCoords(e);
                        pushUndoSnapshot();
                        setDragState({
                          mode: "move",
                          id: ov.id,
                          startX: pt.xPercent,
                          startY: pt.yPercent,
                          origX: ov.xPercent,
                          origY: ov.yPercent,
                          origW: ov.widthPercent,
                          origH: ov.heightPercent,
                          origX2: ov.x2Percent,
                          origY2: ov.y2Percent,
                          origPoints: ov.points,
                        });
                      }
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      if (["text", "edit-text", "date", "note"].includes(ov.kind)) {
                        setEditingOverlayId(ov.id);
                      }
                    }}
                    className={`pointer-events-auto group ${
                      activeTool === "eraser"
                        ? "cursor-pointer hover:ring-2 hover:ring-red-500"
                        : isSelected
                          ? "ring-2 ring-[#ff5500] rounded-xs cursor-move"
                          : "hover:ring-1 hover:ring-[#ff5500]/60 rounded-xs cursor-move"
                    }`}
                  >
                    {/* TEXT / EDIT-TEXT / DATE */}
                    {(ov.kind === "text" || ov.kind === "edit-text" || ov.kind === "date") && (
                      <div
                        className={`w-full h-full px-1 flex items-start ${
                          ov.kind === "edit-text" ? "bg-white" : "bg-transparent"
                        }`}
                      >
                        {isEditing ? (
                          <textarea
                            autoFocus
                            value={ov.text || ""}
                            onPointerDown={(e) => e.stopPropagation()}
                            onChange={(e) =>
                              setOverlays((prev) =>
                                prev.map((it) =>
                                  it.id === ov.id ? { ...it, text: e.target.value } : it
                                )
                              )
                            }
                            onBlur={() => setEditingOverlayId(null)}
                            style={{
                              color: ov.color,
                              fontSize: `${Math.round((ov.fontSize || 13) * (zoom / 100))}px`,
                              fontWeight: ov.bold ? 700 : 500,
                              fontStyle: ov.italic ? "italic" : "normal",
                              fontFamily:
                                ov.fontFamily === "TimesRoman"
                                  ? "Georgia, serif"
                                  : ov.fontFamily === "Courier"
                                    ? "monospace"
                                    : "sans-serif",
                            }}
                            className="w-full h-full bg-white/95 outline-none resize-none leading-snug"
                          />
                        ) : (
                          <div
                            style={{
                              color: ov.color,
                              fontSize: `${Math.round((ov.fontSize || 13) * (zoom / 100))}px`,
                              fontWeight: ov.bold ? 700 : 500,
                              fontStyle: ov.italic ? "italic" : "normal",
                              fontFamily:
                                ov.fontFamily === "TimesRoman"
                                  ? "Georgia, serif"
                                  : ov.fontFamily === "Courier"
                                    ? "monospace"
                                    : "sans-serif",
                            }}
                            className="w-full h-full whitespace-pre-wrap break-words leading-snug"
                          >
                            {ov.text}
                          </div>
                        )}
                      </div>
                    )}

                    {/* SIGNATURE / IMAGE */}
                    {(ov.kind === "signature" || ov.kind === "image") && ov.imageDataUrl && (
                      <img
                        src={ov.imageDataUrl}
                        alt={ov.kind === "signature" ? "Signature" : "Inserted image"}
                        draggable={false}
                        className="w-full h-full object-contain pointer-events-none select-none"
                        style={{ opacity: ov.opacity }}
                      />
                    )}

                    {/* STICKY NOTE PIN + POPUP EDITOR */}
                    {ov.kind === "note" && (
                      <div className="relative w-full h-full">
                        <div
                          className="w-full h-full rounded-md flex items-center justify-center text-white shadow-md border-2 border-white"
                          style={{ backgroundColor: ov.color }}
                        >
                          <MessageSquarePlus className="w-[65%] h-[65%]" />
                        </div>
                        {(isSelected || isEditing) && (
                          <div
                            onPointerDown={(e) => e.stopPropagation()}
                            className="absolute left-full top-0 ml-2 z-50 w-56 rounded-xl border border-[#ff5500]/40 bg-white p-2 shadow-xl text-black"
                          >
                            <div className="text-[10px] font-extrabold text-[#ff5500] mb-1">
                              Sticky Note
                            </div>
                            <textarea
                              rows={3}
                              value={ov.text || ""}
                              onChange={(e) =>
                                setOverlays((prev) =>
                                  prev.map((it) =>
                                    it.id === ov.id ? { ...it, text: e.target.value } : it
                                  )
                                )
                              }
                              className="w-full text-xs border border-neutral-200 rounded-lg p-1.5 outline-none focus:border-[#ff5500]"
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {/* RESIZE HANDLE + FLOATING DELETE */}
                    {isSelected && ov.kind !== "line" && ov.kind !== "arrow" && ov.kind !== "pencil" && (
                      <button
                        type="button"
                        aria-label="Resize"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          const pt = getPageCoords(e);
                          pushUndoSnapshot();
                          setDragState({
                            mode: "resize",
                            id: ov.id,
                            startX: pt.xPercent,
                            startY: pt.yPercent,
                            origX: ov.xPercent,
                            origY: ov.yPercent,
                            origW: ov.widthPercent,
                            origH: ov.heightPercent,
                          });
                        }}
                        className="absolute -right-1.5 -bottom-1.5 h-3.5 w-3.5 rounded-full bg-[#ff5500] border-2 border-white shadow cursor-nwse-resize"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </main>
      </div>

      {/* ==================== SIGNATURE CREATOR MODAL ==================== */}
      {sigModalOpen && (
        <div
          className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          onClick={() => setSigModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg rounded-3xl border p-6 shadow-2xl ${
              isDark ? "bg-[#16161c] border-[#2c2c38] text-white" : "bg-white border-neutral-200 text-[#0a0a0a]"
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ff5500] text-white">
                  <PenTool className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold">Add Signature</h3>
                  <p className="text-[11px] opacity-65">Draw, type, or upload your signature</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSigModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Tabs */}
            <div
              className={`grid grid-cols-3 gap-1 rounded-2xl p-1 mb-4 ${
                isDark ? "bg-[#22222c]" : "bg-neutral-100"
              }`}
            >
              {(["draw", "type", "upload"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSigTab(tab)}
                  className={`rounded-xl py-2 text-xs font-extrabold capitalize transition cursor-pointer ${
                    sigTab === tab
                      ? "bg-[#ff5500] text-white shadow"
                      : "opacity-70 hover:opacity-100"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Color picker */}
            {sigTab !== "upload" && (
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold opacity-70">Ink Color:</span>
                  {["#111827", "#1d4ed8", "#ff5500", "#dc2626"].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setSigColor(c)}
                      className={`h-5 w-5 rounded-full border-2 cursor-pointer ${
                        sigColor === c ? "border-[#ff5500] scale-115" : "border-white/80"
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
                {sigTab === "draw" && (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold opacity-70">Pen:</span>
                    <input
                      type="range"
                      min={1.5}
                      max={6}
                      step={0.5}
                      value={sigPenWidth}
                      onChange={(e) => setSigPenWidth(Number(e.target.value))}
                      className="w-20 accent-[#ff5500]"
                    />
                    <button
                      type="button"
                      onClick={clearSigPad}
                      className="text-[11px] font-bold text-[#ff5500] hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Tab Content */}
            {sigTab === "draw" && (
              <div className="rounded-2xl border-2 border-dashed border-neutral-300 bg-white overflow-hidden">
                <canvas
                  ref={sigCanvasRef}
                  width={560}
                  height={180}
                  onPointerDown={sigStartDraw}
                  onPointerMove={sigMoveDraw}
                  onPointerUp={sigEndDraw}
                  onPointerLeave={sigEndDraw}
                  className="w-full h-44 touch-none cursor-crosshair block"
                />
              </div>
            )}

            {sigTab === "type" && (
              <div className="space-y-3">
                <input
                  type="text"
                  autoFocus
                  value={sigTypedText}
                  onChange={(e) => setSigTypedText(e.target.value)}
                  placeholder="Type your full name..."
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold outline-none focus:border-[#ff5500] ${
                    isDark ? "bg-[#22222c] border-white/15" : "bg-neutral-50 border-neutral-300"
                  }`}
                />
                <div className="grid grid-cols-2 gap-2">
                  {SIG_FONTS.map((f, idx) => (
                    <button
                      key={f.label}
                      type="button"
                      onClick={() => setSigFontIdx(idx)}
                      className={`rounded-xl border p-3 text-center bg-white text-black transition cursor-pointer ${
                        sigFontIdx === idx
                          ? "border-[#ff5500] ring-2 ring-[#ff5500]/25"
                          : "border-neutral-200 hover:border-neutral-400"
                      }`}
                    >
                      <div
                        className="text-2xl truncate italic"
                        style={{ fontFamily: f.css, color: sigColor }}
                      >
                        {sigTypedText.trim() || "Your Name"}
                      </div>
                      <div className="text-[10px] font-bold text-neutral-400 mt-1">{f.label}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {sigTab === "upload" && (
              <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-neutral-300 p-6 text-center bg-neutral-50 dark:bg-[#1e1e26]">
                {sigUploadedUrl ? (
                  <img
                    src={sigUploadedUrl}
                    alt="Uploaded signature"
                    className="max-h-32 object-contain mb-3"
                  />
                ) : (
                  <Upload className="h-8 w-8 text-[#ff5500] mb-2" />
                )}
                <button
                  type="button"
                  onClick={() => sigUploadInputRef.current?.click()}
                  className="rounded-xl bg-[#0a0a0a] text-white dark:bg-white dark:text-black px-4 py-2 text-xs font-extrabold cursor-pointer"
                >
                  {sigUploadedUrl ? "Choose Different Image" : "Upload Signature Image (PNG/JPG)"}
                </button>
              </div>
            )}

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSigModalOpen(false)}
                className="rounded-xl px-4 py-2 text-xs font-bold opacity-70 hover:opacity-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSignature}
                disabled={
                  (sigTab === "draw" && !hasDrawnSig) ||
                  (sigTab === "type" && !sigTypedText.trim()) ||
                  (sigTab === "upload" && !sigUploadedUrl)
                }
                className="inline-flex items-center gap-2 rounded-xl bg-[#ff5500] hover:bg-[#e04b00] disabled:opacity-40 text-white px-5 py-2.5 text-xs font-extrabold shadow-lg cursor-pointer"
              >
                <Check className="h-4 w-4 stroke-[2.8]" />
                <span>Insert Signature</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(studioContent, document.body);
}
