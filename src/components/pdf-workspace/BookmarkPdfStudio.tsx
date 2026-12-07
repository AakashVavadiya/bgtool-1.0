// Full-Screen Bookmark PDF Studio modeled after PDF House layout in bg.tools White / Orange (#ff5500) / Black theme:
// - Top brand header with primary orange DOWNLOAD button + Day/Night toggle
// - Clean icon-above-label editing & bookmarking toolbar (Undo/Redo, Bookmark, Auto-Detect, TOC, Text, Highlight, Draw, Line/Rect, Image, Stamp, Link, Note, Manage Pages, Print, Search)
// - Left sidebar with "+ Add pages" + 2 tabs: Hierarchical Bookmarks Tree Editor & Pages Thumbnail Rail
// - Center full-page PDF canvas with bookmark margin flags, interactive overlays, and floating dark bottom Page/Zoom/Hand/Fit pill
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  BookMarked,
  BookmarkPlus,
  Sparkles,
  ListTree,
  Undo2,
  Redo2,
  Type,
  Highlighter,
  Pencil,
  Minus,
  Square,
  Image as ImageIcon,
  Stamp,
  Link2,
  MessageSquarePlus,
  Layers,
  Printer,
  Search,
  Check,
  X,
  Sun,
  Moon,
  Upload,
  Plus,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Hand,
  Maximize2,
  Trash2,
  RotateCw,
  Loader2,
  ArrowUp,
  ArrowDown,
  IndentIncrease,
  IndentDecrease,
  Bold,
  Italic,
  FilePlus2,
  Eye,
  EyeOff,
  GripVertical,
} from "lucide-react";
import {
  autoDetectPdfHeadings,
  extractPdfBookmarks,
  type BookmarkOverlayItem,
  type BookmarkStudioTool,
  type ExportBookmarkedPdfOptions,
  type PdfBookmarkItem,
} from "@/lib/pdf-bookmarks";
import { getPdfJs, renderPdfPage } from "@/lib/pdf-preview";

interface PageEntryState {
  id: string;
  sourcePage: number; // 1-indexed original page; 0 = inserted blank page
  rotationDelta: number;
}

interface BookmarkPdfStudioProps {
  file: {
    id: string;
    name: string;
    size: number;
    buffer: ArrayBuffer;
    pageCount?: number | undefined;
  };
  processing: boolean;
  onDownloadNow: (options: ExportBookmarkedPdfOptions) => void;
  onExportAndFinish: (options: ExportBookmarkedPdfOptions) => void;
  onUploadNewPdf: () => void;
  onClose: () => void;
}

interface StudioSnapshot {
  bookmarks: PdfBookmarkItem[];
  overlays: BookmarkOverlayItem[];
}

const BOOKMARK_COLORS = [
  { hex: "#111827", label: "Black" },
  { hex: "#ff5500", label: "Brand Orange" },
  { hex: "#1d4ed8", label: "Blue" },
  { hex: "#dc2626", label: "Red" },
  { hex: "#16a34a", label: "Green" },
];

const STAMP_LABELS = ["BOOKMARKED", "CHAPTER", "IMPORTANT", "REVIEWED", "APPROVED"];

export function BookmarkPdfStudio({
  file,
  processing,
  onDownloadNow,
  onExportAndFinish,
  onUploadNewPdf,
  onClose,
}: BookmarkPdfStudioProps) {
  const [isDark, setIsDark] = useState<boolean>(false);

  // Pages state
  const initPages = Math.max(1, file.pageCount || 1);
  const [pageEntries, setPageEntries] = useState<PageEntryState[]>(() =>
    Array.from({ length: initPages }, (_, i) => ({
      id: `p-${i + 1}`,
      sourcePage: i + 1,
      rotationDelta: 0,
    }))
  );
  const [currentIdx, setCurrentIdx] = useState<number>(0); // 0-indexed into pageEntries
  const currentPageNum = currentIdx + 1; // 1-indexed logical page number
  const totalPages = pageEntries.length;

  // Sidebar
  const [sidebarTab, setSidebarTab] = useState<"bookmarks" | "pages">("bookmarks");
  const [managePagesMode, setManagePagesMode] = useState<boolean>(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);

  // Page preview & thumbs
  const [pageImageUrl, setPageImageUrl] = useState<string | null>(null);
  const [pageAspect, setPageAspect] = useState<number>(595.28 / 841.89);
  const [isLoadingPage, setIsLoadingPage] = useState<boolean>(false);
  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const [zoom, setZoom] = useState<number>(100);

  // Bookmarks + TOC options
  const [bookmarks, setBookmarks] = useState<PdfBookmarkItem[]>([]);
  const [selectedBookmarkId, setSelectedBookmarkId] = useState<string | null>(null);
  const [newBookmarkTitle, setNewBookmarkTitle] = useState<string>("");
  const [insertTocPage, setInsertTocPage] = useState<boolean>(false);
  const [tocTitle, setTocTitle] = useState<string>("Table of Contents");
  const [openOutlinesOnLoad, setOpenOutlinesOnLoad] = useState<boolean>(true);
  const [showBookmarkLines, setShowBookmarkLines] = useState<boolean>(true);
  const [isDetectingHeadings, setIsDetectingHeadings] = useState<boolean>(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [draggingBookmark, setDraggingBookmark] = useState<
    | null
    | {
        id: string;
        startClientY: number;
        origYPercent: number;
        moved: boolean;
      }
  >(null);

  // Visual overlays + Undo/Redo
  const [overlays, setOverlays] = useState<BookmarkOverlayItem[]>([]);
  const [undoStack, setUndoStack] = useState<StudioSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<StudioSnapshot[]>([]);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);
  const [editingOverlayId, setEditingOverlayId] = useState<string | null>(null);

  // Active tool & popovers
  const [activeTool, setActiveTool] = useState<BookmarkStudioTool>("select");
  const [activeColor, setActiveColor] = useState<string>("#ff5500");
  const [activeStamp, setActiveStamp] = useState<string>("BOOKMARKED");
  const [openPopover, setOpenPopover] = useState<null | "shapes" | "stamp" | "search" | "addpages">(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [pageTexts, setPageTexts] = useState<Record<number, string>>({});
  const [isIndexingSearch, setIsIndexingSearch] = useState<boolean>(false);

  // Drag / Draw / Resize
  const viewportRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [draftOverlay, setDraftOverlay] = useState<BookmarkOverlayItem | null>(null);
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
        origPoints?: Array<{ xPercent: number; yPercent: number }> | undefined;
      }
  >(null);

  // Lock body scroll while full-screen studio is open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Import existing bookmarks & initialize pages on file change
  useEffect(() => {
    let alive = true;
    setBookmarks([]);
    setOverlays([]);
    setUndoStack([]);
    setRedoStack([]);
    setSelectedBookmarkId(null);
    setSelectedOverlayId(null);
    setCurrentIdx(0);
    setPageTexts({});
    setThumbs({});

    extractPdfBookmarks(file.buffer)
      .then(({ bookmarks: imported, pageCount }) => {
        if (!alive) return;
        const safeCount = Math.max(1, pageCount);
        setPageEntries(
          Array.from({ length: safeCount }, (_, i) => ({
            id: `p-${file.id}-${i + 1}`,
            sourcePage: i + 1,
            rotationDelta: 0,
          }))
        );
        if (imported.length > 0) {
          setBookmarks(imported);
          setBannerMsg(`Imported ${imported.length} existing bookmark${imported.length === 1 ? "" : "s"} from PDF!`);
          setTimeout(() => {
            if (alive) setBannerMsg(null);
          }, 4000);
        }
      })
      .catch(() => {
        // ignore
      });

    return () => {
      alive = false;
    };
  }, [file.id, file.buffer]);

  // Render active page image
  const currentEntry = pageEntries[currentIdx] || { id: "p-1", sourcePage: 1, rotationDelta: 0 };

  useEffect(() => {
    if (currentEntry.sourcePage === 0) {
      setPageImageUrl(null);
      setIsLoadingPage(false);
      return;
    }
    let alive = true;
    setIsLoadingPage(true);
    renderPdfPage(file.buffer, currentEntry.sourcePage, 1.9)
      .then((res) => {
        if (!alive) return;
        setPageImageUrl(res.dataUrl);
        if (res.width > 0 && res.height > 0) {
          setPageAspect(res.width / res.height);
        }
        setIsLoadingPage(false);
      })
      .catch(() => {
        if (alive) setIsLoadingPage(false);
      });
    return () => {
      alive = false;
    };
  }, [file.id, file.buffer, currentEntry.sourcePage]);

  // Lazy load page thumbnails
  useEffect(() => {
    let alive = true;
    const origPages = Array.from(
      new Set(pageEntries.map((e) => e.sourcePage).filter((p) => p > 0))
    ).slice(0, 40);
    const load = async () => {
      for (const p of origPages) {
        if (!alive) return;
        if (thumbs[p]) continue;
        try {
          const res = await renderPdfPage(file.buffer, p, 0.35);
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
  }, [file.id, file.buffer, pageEntries.length]);

  // Lazy index PDF text for Search popover
  useEffect(() => {
    if (openPopover !== "search" || Object.keys(pageTexts).length > 0 || isIndexingSearch) return;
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
          map[p] = tc.items.map((i: any) => (typeof i.str === "string" ? i.str : "")).join(" ");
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
  }, [openPopover, file.id, file.buffer]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const list: Array<{ pageIdx: number; pageNum: number; count: number; snippet: string }> = [];
    pageEntries.forEach((entry, idx) => {
      if (entry.sourcePage === 0) return;
      const txt = pageTexts[entry.sourcePage] || "";
      const lower = txt.toLowerCase();
      let pos = lower.indexOf(q);
      if (pos === -1) return;
      const first = pos;
      let count = 0;
      while (pos !== -1) {
        count++;
        pos = lower.indexOf(q, pos + q.length);
      }
      const s = Math.max(0, first - 25);
      const e = Math.min(txt.length, first + q.length + 40);
      list.push({
        pageIdx: idx,
        pageNum: idx + 1,
        count,
        snippet: `${s > 0 ? "…" : ""}${txt.slice(s, e)}${e < txt.length ? "…" : ""}`,
      });
    });
    return list;
  }, [searchQuery, pageTexts, pageEntries]);

  // Undo / Redo helpers
  const pushUndo = () => {
    setUndoStack((prev) => [...prev.slice(-40), { bookmarks: [...bookmarks], overlays: [...overlays] }]);
    setRedoStack([]);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1]!;
    setRedoStack((r) => [...r, { bookmarks: [...bookmarks], overlays: [...overlays] }]);
    setUndoStack((u) => u.slice(0, -1));
    setBookmarks(prev.bookmarks);
    setOverlays(prev.overlays);
    setSelectedOverlayId(null);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1]!;
    setUndoStack((u) => [...u, { bookmarks: [...bookmarks], overlays: [...overlays] }]);
    setRedoStack((r) => r.slice(0, -1));
    setBookmarks(next.bookmarks);
    setOverlays(next.overlays);
    setSelectedOverlayId(null);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || "").toLowerCase();
      const isTyping = tag === "input" || tag === "textarea" || tag === "select";
      if (e.key === "Escape") {
        if (openPopover) setOpenPopover(null);
        else if (editingOverlayId) setEditingOverlayId(null);
        else if (selectedOverlayId) setSelectedOverlayId(null);
        else if (activeTool !== "select") setActiveTool("select");
      } else if ((e.key === "Delete" || e.key === "Backspace") && !isTyping && selectedOverlayId) {
        e.preventDefault();
        pushUndo();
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
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openPopover, editingOverlayId, selectedOverlayId, activeTool, undoStack, redoStack, bookmarks, overlays]);

  // Smoothly scroll the page viewport to a bookmark's exact vertical line
  const scrollToBookmarkLine = (yPercent: number) => {
    requestAnimationFrame(() => {
      const vp = viewportRef.current;
      const st = stageRef.current;
      if (!vp || !st) return;
      const lineOffsetInsideStage = (Math.max(0, Math.min(100, yPercent)) / 100) * st.offsetHeight;
      const targetScrollTop = Math.max(0, st.offsetTop + lineOffsetInsideStage - vp.clientHeight * 0.35);
      vp.scrollTo({ top: targetScrollTop, behavior: "smooth" });
    });
  };

  // Bookmark CRUD actions
  const handleAddBookmark = (customTitle?: string, pageNum?: number, customYPercent?: number) => {
    pushUndo();
    const targetPage = pageNum ?? currentPageNum;
    const title =
      (customTitle ?? newBookmarkTitle).trim() || `Chapter ${bookmarks.length + 1} (Page ${targetPage})`;
    const id = `bm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    // Pick a clean non-overlapping default line position on this page if none specified
    let defaultY = customYPercent;
    if (defaultY === undefined) {
      const existingYs = bookmarks
        .filter((b) => b.pageNumber === targetPage)
        .map((b) => b.yPercent ?? 6);
      const slots = [8, 22, 36, 50, 64, 78, 88];
      defaultY =
        slots.find((slot) => existingYs.every((ey) => Math.abs(ey - slot) >= 6)) ??
        Math.min(92, 8 + ((existingYs.length * 11) % 82));
    }

    const newItem: PdfBookmarkItem = {
      id,
      title,
      pageNumber: targetPage,
      level: 0,
      yPercent: Math.max(0, Math.min(98, Math.round(defaultY))),
      color: "#ff5500",
      bold: true,
      italic: false,
      expanded: true,
    };
    setBookmarks((prev) => [...prev, newItem]);
    setSelectedBookmarkId(id);
    setNewBookmarkTitle("");
    setSidebarTab("bookmarks");
    setSidebarOpen(true);
    setShowBookmarkLines(true);
    scrollToBookmarkLine(newItem.yPercent ?? 8);
  };

  const handleAutoDetectHeadings = async () => {
    setIsDetectingHeadings(true);
    try {
      const detected = await autoDetectPdfHeadings(file.buffer);
      if (detected.length > 0) {
        pushUndo();
        setBookmarks(detected);
        setSidebarTab("bookmarks");
        setSidebarOpen(true);
        setBannerMsg(
          `Auto-detected ${detected.length} heading bookmark${detected.length === 1 ? "" : "s"}!`
        );
      } else {
        setBannerMsg("No text headings found — add bookmarks manually for any page!");
      }
      setTimeout(() => setBannerMsg(null), 4000);
    } catch {
      setBannerMsg("Could not scan headings on this PDF.");
      setTimeout(() => setBannerMsg(null), 3500);
    } finally {
      setIsDetectingHeadings(false);
    }
  };

  const updateBookmark = (id: string, patch: Partial<PdfBookmarkItem>) => {
    setBookmarks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const moveBookmark = (idx: number, dir: -1 | 1) => {
    const to = idx + dir;
    if (to < 0 || to >= bookmarks.length) return;
    pushUndo();
    setBookmarks((prev) => {
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      if (moved) next.splice(to, 0, moved);
      return next;
    });
  };

  const deleteBookmark = (id: string) => {
    pushUndo();
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
    if (selectedBookmarkId === id) setSelectedBookmarkId(null);
  };

  // Page management actions
  const handleInsertBlankPage = () => {
    const newEntry: PageEntryState = {
      id: `blank-${Date.now()}`,
      sourcePage: 0,
      rotationDelta: 0,
    };
    setPageEntries((prev) => {
      const next = [...prev];
      next.splice(currentIdx + 1, 0, newEntry);
      return next;
    });
    setCurrentIdx((i) => i + 1);
    setOpenPopover(null);
  };

  const handleRotatePageEntry = (idx: number) => {
    setPageEntries((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, rotationDelta: (p.rotationDelta + 90) % 360 } : p))
    );
  };

  const handleDeletePageEntry = (idx: number) => {
    if (pageEntries.length <= 1) return;
    setPageEntries((prev) => prev.filter((_, i) => i !== idx));
    setCurrentIdx((cur) => Math.max(0, Math.min(cur, pageEntries.length - 2)));
  };

  // Print original PDF cleanly
  const handlePrintPdf = () => {
    const blob = new Blob([file.buffer], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.src = url;
    document.body.appendChild(iframe);
    iframe.onload = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        window.open(url, "_blank");
      }
      setTimeout(() => {
        iframe.remove();
        URL.revokeObjectURL(url);
      }, 60000);
    };
  };

  // Stage coordinates helper
  const getCoords = (e: React.PointerEvent | PointerEvent) => {
    const el = stageRef.current;
    if (!el) return { xPercent: 0, yPercent: 0 };
    const rect = el.getBoundingClientRect();
    return {
      xPercent: Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)),
      yPercent: Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)),
    };
  };

  const makeOverlayId = () => `bov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    setOpenPopover(null);
    if (activeTool === "select" || activeTool === "pan") {
      setSelectedOverlayId(null);
      setEditingOverlayId(null);
      return;
    }

    const pt = getCoords(e);

    if (activeTool === "text" || activeTool === "stamp" || activeTool === "note") {
      pushUndo();
      const id = makeOverlayId();
      const item: BookmarkOverlayItem =
        activeTool === "text"
          ? {
              id,
              pageNumber: currentPageNum,
              kind: "text",
              xPercent: Math.max(1, Math.min(72, pt.xPercent)),
              yPercent: Math.max(1, Math.min(92, pt.yPercent - 1)),
              widthPercent: 25,
              heightPercent: 4.5,
              text: "Add text here",
              color: activeColor,
              strokeWidth: 2,
              opacity: 1,
              fontSize: 13,
            }
          : activeTool === "stamp"
            ? {
                id,
                pageNumber: currentPageNum,
                kind: "stamp",
                xPercent: Math.max(1, Math.min(70, pt.xPercent - 12)),
                yPercent: Math.max(1, Math.min(90, pt.yPercent - 3)),
                widthPercent: 24,
                heightPercent: 6,
                text: activeStamp,
                color: activeColor,
                strokeWidth: 2,
                opacity: 0.9,
              }
            : {
                id,
                pageNumber: currentPageNum,
                kind: "note",
                xPercent: Math.max(1, Math.min(94, pt.xPercent - 1.5)),
                yPercent: Math.max(1, Math.min(94, pt.yPercent - 1.5)),
                widthPercent: 3.5,
                heightPercent: 3.5 * pageAspect,
                text: "Bookmark note...",
                color: "#ff5500",
                strokeWidth: 2,
                opacity: 1,
              };
      setOverlays((prev) => [...prev, item]);
      setSelectedOverlayId(id);
      if (activeTool === "text" || activeTool === "note") setEditingOverlayId(id);
      setActiveTool("select");
      return;
    }

    if (activeTool === "image") {
      imageInputRef.current?.click();
      return;
    }

    // Drag-to-draw: highlight, draw, line, rect, link
    const id = makeOverlayId();
    const isHighlight = activeTool === "highlight";
    setDraftOverlay({
      id,
      pageNumber: currentPageNum,
      kind: activeTool,
      xPercent: pt.xPercent,
      yPercent: pt.yPercent,
      widthPercent: 0.5,
      heightPercent: 0.5,
      x2Percent: pt.xPercent,
      y2Percent: pt.yPercent,
      points: activeTool === "draw" ? [pt] : undefined,
      color: isHighlight ? "#facc15" : activeTool === "link" ? "#ff5500" : activeColor,
      strokeWidth: 2.2,
      opacity: isHighlight ? 0.38 : 1,
      linkTargetPage: activeTool === "link" ? Math.min(totalPages, currentPageNum + 1) : undefined,
    });
    setSelectedOverlayId(null);
  };

  useEffect(() => {
    if (!draftOverlay && !dragState) return;

    const onMove = (e: PointerEvent) => {
      const pt = getCoords(e);
      if (draftOverlay) {
        setDraftOverlay((prev) => {
          if (!prev) return null;
          if (prev.kind === "draw") {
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
          if (prev.kind === "line") {
            return {
              ...prev,
              x2Percent: pt.xPercent,
              y2Percent: pt.yPercent,
              widthPercent: Math.abs(pt.xPercent - prev.xPercent),
              heightPercent: Math.abs(pt.yPercent - prev.yPercent),
            };
          }
          const sx = prev.x2Percent ?? prev.xPercent;
          const sy = prev.y2Percent ?? prev.yPercent;
          return {
            ...prev,
            xPercent: Math.min(sx, pt.xPercent),
            yPercent: Math.min(sy, pt.yPercent),
            widthPercent: Math.max(0.6, Math.abs(pt.xPercent - sx)),
            heightPercent: Math.max(0.6, Math.abs(pt.yPercent - sy)),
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
              if (o.kind === "line") {
                return {
                  ...o,
                  xPercent: Math.max(0, Math.min(100, dragState.origX + dx)),
                  yPercent: Math.max(0, Math.min(100, dragState.origY + dy)),
                  x2Percent: Math.max(0, Math.min(100, (dragState.origX2 ?? dragState.origX) + dx)),
                  y2Percent: Math.max(0, Math.min(100, (dragState.origY2 ?? dragState.origY) + dy)),
                };
              }
              if (o.kind === "draw" && dragState.origPoints) {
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
            }
            return {
              ...o,
              widthPercent: Math.max(2, Math.min(100 - o.xPercent, dragState.origW + dx)),
              heightPercent: Math.max(1.8, Math.min(100 - o.yPercent, dragState.origH + dy)),
            };
          })
        );
      }
    };

    const onUp = () => {
      if (draftOverlay) {
        const tiny =
          draftOverlay.kind === "draw"
            ? (draftOverlay.points?.length || 0) < 2
            : draftOverlay.widthPercent < 1 && draftOverlay.heightPercent < 1;
        if (!tiny) {
          pushUndo();
          const finalOv: BookmarkOverlayItem =
            draftOverlay.kind === "line"
              ? draftOverlay
              : { ...draftOverlay, x2Percent: undefined, y2Percent: undefined };
          setOverlays((prev) => [...prev, finalOv]);
          setSelectedOverlayId(finalOv.id);
          if (finalOv.kind === "link") setActiveTool("select");
        }
        setDraftOverlay(null);
      }
      if (dragState) setDragState(null);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [draftOverlay, dragState]);

  const handleImageFilePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        pushUndo();
        const id = makeOverlayId();
        setOverlays((prev) => [
          ...prev,
          {
            id,
            pageNumber: currentPageNum,
            kind: "image",
            xPercent: 34,
            yPercent: 34,
            widthPercent: 28,
            heightPercent: 20,
            imageDataUrl: reader.result as string,
            color: "#111827",
            strokeWidth: 1,
            opacity: 1,
          },
        ]);
        setSelectedOverlayId(id);
        setActiveTool("select");
      }
    };
    reader.readAsDataURL(f);
  };

  const buildExportOptions = (): ExportBookmarkedPdfOptions => ({
    bookmarks,
    overlays,
    insertTocPage,
    tocTitle,
    openOutlinesOnLoad,
    pageEntries: pageEntries.map((p) => ({
      sourcePage: p.sourcePage,
      rotationDelta: p.rotationDelta,
    })),
  });

  // Vertical drag handler for repositioning bookmark marker lines directly on the page
  useEffect(() => {
    if (!draggingBookmark) return;

    const onMove = (e: PointerEvent) => {
      const st = stageRef.current;
      if (!st) return;
      const rect = st.getBoundingClientRect();
      const deltaPx = e.clientY - draggingBookmark.startClientY;
      if (!draggingBookmark.moved && Math.abs(deltaPx) < 3) return;
      const nextY = Math.max(
        0,
        Math.min(98, Math.round(draggingBookmark.origYPercent + (deltaPx / Math.max(1, rect.height)) * 100))
      );
      if (!draggingBookmark.moved) {
        pushUndo();
        setDraggingBookmark((prev) => (prev ? { ...prev, moved: true } : null));
      }
      setBookmarks((prev) =>
        prev.map((b) => (b.id === draggingBookmark.id ? { ...b, yPercent: nextY } : b))
      );
    };

    const onUp = () => {
      setDraggingBookmark(null);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [draggingBookmark]);

  const currentPageBookmarks = useMemo(
    () => bookmarks.filter((b) => b.pageNumber === currentPageNum),
    [bookmarks, currentPageNum]
  );

  // Compute non-overlapping flag pill positions while keeping each horizontal line at its exact yPercent
  const positionedPageBookmarks = useMemo(() => {
    const sorted = [...currentPageBookmarks]
      .map((bm, idx) => ({
        bm,
        lineY: Math.max(0.5, Math.min(98, bm.yPercent ?? Math.min(90, 6 + idx * 8))),
      }))
      .sort((a, b) => a.lineY - b.lineY);

    let lastFlagY = -10;
    return sorted.map((entry) => {
      const flagY = Math.min(97, Math.max(entry.lineY, lastFlagY + 3.8));
      lastFlagY = flagY;
      const accent =
        entry.bm.color &&
        entry.bm.color.toLowerCase() !== "#111827" &&
        entry.bm.color.toLowerCase() !== "#000000"
          ? entry.bm.color
          : "#ff5500";
      return { ...entry, flagY, accent };
    });
  }, [currentPageBookmarks]);

  const currentPageOverlays = useMemo(
    () => overlays.filter((o) => o.pageNumber === currentPageNum),
    [overlays, currentPageNum]
  );

  const visibleOverlays = useMemo(
    () =>
      draftOverlay && draftOverlay.pageNumber === currentPageNum
        ? [...currentPageOverlays, draftOverlay]
        : currentPageOverlays,
    [currentPageOverlays, draftOverlay, currentPageNum]
  );

  const stageWidthPx = Math.round(760 * (zoom / 100));
  const stageHeightPx = Math.round(stageWidthPx / Math.max(0.35, pageAspect));

  const bgShell = isDark ? "bg-[#0e0e12] text-white" : "bg-[#f1f3f6] text-[#0a0a0a]";
  const bgBar = isDark
    ? "bg-[#15151a] border-[#272730] text-white"
    : "bg-white border-neutral-200 text-[#0a0a0a]";

  const ribbonBtn = (active: boolean) =>
    `inline-flex shrink-0 flex-col items-center justify-center gap-0.5 px-2 py-1.5 rounded-xl border text-[10px] leading-tight font-bold transition cursor-pointer select-none whitespace-nowrap ${
      active
        ? "bg-[#ff5500]/12 text-[#ff5500] border-[#ff5500]/45"
        : isDark
          ? "border-transparent text-neutral-300 hover:bg-white/8 hover:text-white"
          : "border-transparent text-neutral-700 hover:bg-neutral-100 hover:text-black"
    }`;

  const content = (
    <div className={`fixed inset-0 z-[99990] flex flex-col overflow-hidden select-none ${bgShell}`}>
      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/*"
        onChange={handleImageFilePicked}
        className="hidden"
      />

      {/* ==================== ROW 1: TOP BRAND HEADER (PDF House style) ==================== */}
      <header className={`flex items-center justify-between gap-3 border-b px-4 py-2 ${bgBar}`}>
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#ff5500] text-white shadow-sm">
              <BookMarked className="h-4 w-4" />
            </div>
            <span className="font-display text-lg font-black tracking-tight">
              bg<span className="text-[#ff5500]">.</span>
            </span>
          </div>
          <span className="hidden sm:inline-block rounded-lg bg-[#ff5500]/10 text-[#ff5500] px-2 py-0.5 text-[11px] font-extrabold">
            Bookmark PDF
          </span>
          <span className="hidden md:inline-block text-xs font-semibold opacity-65 truncate max-w-[260px]">
            {file.name}
          </span>
          <button
            type="button"
            onClick={onUploadNewPdf}
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
              isDark ? "border-white/15 hover:bg-white/10" : "border-neutral-200 hover:bg-neutral-100"
            }`}
          >
            <Upload className="h-3.5 w-3.5 text-[#ff5500]" />
            <span className="hidden sm:inline">Change PDF</span>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            title={isDark ? "Day Mode" : "Night Mode"}
            className={`p-2 rounded-xl transition cursor-pointer ${
              isDark ? "hover:bg-white/10 text-amber-400" : "hover:bg-neutral-100 text-neutral-700"
            }`}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            disabled={processing}
            onClick={() => onExportAndFinish(buildExportOptions())}
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold uppercase tracking-wide transition cursor-pointer disabled:opacity-40 ${
              isDark
                ? "border-white/15 bg-white/5 hover:bg-white/10 text-white"
                : "border-neutral-200 bg-neutral-100 hover:bg-neutral-200 text-neutral-800"
            }`}
          >
            <span>Save &amp; Preview</span>
          </button>

          <button
            type="button"
            disabled={processing}
            onClick={() => onDownloadNow(buildExportOptions())}
            className="inline-flex items-center gap-2 rounded-xl bg-[#ff5500] hover:bg-[#e04b00] disabled:opacity-50 text-white px-5 py-2 text-xs sm:text-sm font-black uppercase tracking-wider shadow-lg shadow-[#ff5500]/25 transition hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            {processing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <span>Download</span>
                <Check className="h-4 w-4 stroke-[3]" />
              </>
            )}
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
      </header>

      {/* ==================== ROW 2: ICON-ABOVE-LABEL TOOLBAR (PDF House style) ==================== */}
      <div className={`relative z-30 flex items-center justify-between gap-2 border-b px-3 py-1.5 ${bgBar}`}>
        {/* Left: Add Pages button (matches screenshot top-left "+ Add pages") + Undo/Redo */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setOpenPopover((p) => (p === "addpages" ? null : "addpages"))}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-extrabold whitespace-nowrap transition cursor-pointer ${
              isDark
                ? "border-white/15 bg-white/5 hover:bg-white/10 text-white"
                : "border-neutral-200 bg-neutral-50 hover:bg-neutral-100 text-neutral-800"
            }`}
          >
            <Plus className="h-3.5 w-3.5 text-[#ff5500]" />
            <span>Add pages</span>
            <ChevronDown className="h-3 w-3 opacity-60" />
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={undoStack.length === 0}
              onClick={handleUndo}
              className={`${ribbonBtn(false)} disabled:opacity-35`}
              title="Undo (Ctrl+Z)"
            >
              <Undo2 className="h-4 w-4" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              disabled={redoStack.length === 0}
              onClick={handleRedo}
              className={`${ribbonBtn(false)} disabled:opacity-35`}
              title="Redo (Ctrl+Y)"
            >
              <Redo2 className="h-4 w-4" />
              <span>Redo</span>
            </button>
          </div>
        </div>

        {/* Center: Bookmark + PDF Editing Ribbon */}
        <div className="flex-1 min-w-0 flex items-center justify-start xl:justify-center gap-1 overflow-x-auto no-scrollbar py-0.5 px-1">
          <button
            type="button"
            onClick={() => handleAddBookmark()}
            className={`inline-flex shrink-0 flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 rounded-xl border text-[10px] leading-tight font-extrabold whitespace-nowrap transition cursor-pointer ${
              isDark
                ? "border-[#ff5500]/30 bg-[#ff5500]/18 text-[#ff884d] hover:bg-[#ff5500]/28"
                : "border-[#ff5500]/25 bg-[#ff5500]/10 text-[#ff5500] hover:bg-[#ff5500]/18"
            }`}
            title="Add Bookmark for current page"
          >
            <BookmarkPlus className="h-4 w-4" />
            <span>Add Bookmark</span>
          </button>

          <button
            type="button"
            disabled={isDetectingHeadings}
            onClick={handleAutoDetectHeadings}
            className={ribbonBtn(false)}
            title="Auto-detect headings across PDF to build bookmarks"
          >
            {isDetectingHeadings ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#ff5500]" />
            ) : (
              <Sparkles className="h-4 w-4 text-[#ff5500]" />
            )}
            <span>Auto-Detect</span>
          </button>

          <button
            type="button"
            onClick={() => setInsertTocPage((v) => !v)}
            className={ribbonBtn(insertTocPage)}
            title="Toggle clickable Table of Contents page on page 1"
          >
            <ListTree className="h-4 w-4" />
            <span>{insertTocPage ? "TOC: On" : "Add TOC"}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowBookmarkLines((v) => !v)}
            className={ribbonBtn(showBookmarkLines)}
            title="Show or hide bookmark guide lines on the page"
          >
            {showBookmarkLines ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            <span>{showBookmarkLines ? "Lines: On" : "Lines: Off"}</span>
          </button>

          <div className={`mx-1 h-7 w-px shrink-0 ${isDark ? "bg-white/10" : "bg-neutral-200"}`} />

          <button
            type="button"
            onClick={() => setActiveTool("text")}
            className={ribbonBtn(activeTool === "text")}
          >
            <Type className="h-4 w-4" />
            <span>Add text</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTool("highlight")}
            className={ribbonBtn(activeTool === "highlight")}
          >
            <Highlighter className="h-4 w-4" />
            <span>Highlight</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTool("draw")}
            className={ribbonBtn(activeTool === "draw")}
          >
            <Pencil className="h-4 w-4" />
            <span>Draw</span>
          </button>

          <button
            type="button"
            onClick={() => setOpenPopover((p) => (p === "shapes" ? null : "shapes"))}
            className={ribbonBtn(activeTool === "line" || activeTool === "rect")}
          >
            <div className="flex items-center gap-0.5">
              <Minus className="h-4 w-4 -rotate-45" />
              <ChevronDown className="h-3 w-3 opacity-60" />
            </div>
            <span>Line</span>
          </button>

          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            className={ribbonBtn(activeTool === "image")}
          >
            <ImageIcon className="h-4 w-4" />
            <span>Image</span>
          </button>

          <button
            type="button"
            onClick={() => setOpenPopover((p) => (p === "stamp" ? null : "stamp"))}
            className={ribbonBtn(activeTool === "stamp")}
          >
            <Stamp className="h-4 w-4" />
            <span>Stamp</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTool("link")}
            className={ribbonBtn(activeTool === "link")}
            title="Draw clickable internal page link or external URL area"
          >
            <Link2 className="h-4 w-4" />
            <span>Link</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTool("note")}
            className={ribbonBtn(activeTool === "note")}
          >
            <MessageSquarePlus className="h-4 w-4" />
            <span>Note</span>
          </button>
        </div>

        {/* Right: Manage Pages, Print, Search */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              setSidebarTab("pages");
              setSidebarOpen(true);
              setManagePagesMode((m) => !m);
            }}
            className={ribbonBtn(managePagesMode && sidebarTab === "pages")}
          >
            <Layers className="h-4 w-4" />
            <span className="hidden lg:inline">Manage pages</span>
          </button>

          <button type="button" onClick={handlePrintPdf} className={ribbonBtn(false)}>
            <Printer className="h-4 w-4" />
            <span className="hidden lg:inline">Print</span>
          </button>

          <button
            type="button"
            onClick={() => setOpenPopover((p) => (p === "search" ? null : "search"))}
            className={ribbonBtn(openPopover === "search")}
          >
            <Search className="h-4 w-4" />
            <span className="hidden lg:inline">Search</span>
          </button>
        </div>

        {/* Popovers */}
        {openPopover === "addpages" && (
          <div
            className={`absolute top-full left-3 mt-1.5 z-50 w-52 rounded-2xl border p-2 shadow-2xl ${
              isDark ? "bg-[#1a1a22] border-white/15" : "bg-white border-neutral-200"
            }`}
          >
            <button
              type="button"
              onClick={handleInsertBlankPage}
              className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold hover:bg-[#ff5500]/10 hover:text-[#ff5500] cursor-pointer"
            >
              <FilePlus2 className="h-4 w-4 text-[#ff5500]" />
              <span>Insert Blank Page After #{currentPageNum}</span>
            </button>
          </div>
        )}

        {openPopover === "shapes" && (
          <div
            className={`absolute top-full left-1/2 -translate-x-1/2 mt-1.5 z-50 w-44 rounded-2xl border p-2 shadow-2xl space-y-1 ${
              isDark ? "bg-[#1a1a22] border-white/15" : "bg-white border-neutral-200"
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setActiveTool("line");
                setOpenPopover(null);
              }}
              className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold hover:bg-[#ff5500]/10 hover:text-[#ff5500] cursor-pointer"
            >
              <Minus className="h-4 w-4 -rotate-45 text-[#ff5500]" />
              <span>Straight Line</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTool("rect");
                setOpenPopover(null);
              }}
              className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold hover:bg-[#ff5500]/10 hover:text-[#ff5500] cursor-pointer"
            >
              <Square className="h-4 w-4 text-[#ff5500]" />
              <span>Rectangle Box</span>
            </button>
          </div>
        )}

        {openPopover === "stamp" && (
          <div
            className={`absolute top-full left-1/2 -translate-x-1/2 mt-1.5 z-50 w-48 rounded-2xl border p-2 shadow-2xl space-y-1 ${
              isDark ? "bg-[#1a1a22] border-white/15" : "bg-white border-neutral-200"
            }`}
          >
            {STAMP_LABELS.map((lbl) => (
              <button
                key={lbl}
                type="button"
                onClick={() => {
                  setActiveStamp(lbl);
                  setActiveTool("stamp");
                  setOpenPopover(null);
                }}
                className="w-full text-left rounded-xl px-3 py-1.5 text-xs font-black tracking-wide hover:bg-[#ff5500]/10 hover:text-[#ff5500] cursor-pointer"
              >
                {lbl}
              </button>
            ))}
          </div>
        )}

        {openPopover === "search" && (
          <div
            className={`absolute top-full right-3 mt-1.5 z-50 w-80 rounded-2xl border p-3 shadow-2xl ${
              isDark ? "bg-[#1a1a22] border-white/15" : "bg-white border-neutral-200"
            }`}
          >
            <div className="flex items-center gap-2 rounded-xl border border-neutral-300 dark:border-white/15 px-2.5 py-1.5">
              <Search className="h-4 w-4 text-[#ff5500]" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search PDF text & jump..."
                className="w-full bg-transparent text-xs font-medium outline-none"
              />
            </div>
            <div className="mt-2 max-h-56 overflow-y-auto space-y-1">
              {isIndexingSearch ? (
                <div className="py-4 flex items-center justify-center gap-2 text-xs opacity-60">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Indexing pages...</span>
                </div>
              ) : !searchQuery.trim() ? (
                <div className="py-3 text-center text-[11px] opacity-60">
                  Search across all {totalPages} pages
                </div>
              ) : searchResults.length === 0 ? (
                <div className="py-3 text-center text-[11px] opacity-60">No matches found</div>
              ) : (
                searchResults.map((r) => (
                  <button
                    key={r.pageIdx}
                    type="button"
                    onClick={() => {
                      setCurrentIdx(r.pageIdx);
                      setOpenPopover(null);
                    }}
                    className="w-full text-left rounded-xl p-2 hover:bg-[#ff5500]/10 transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-[#ff5500]">Page {r.pageNum}</span>
                      <span className="opacity-60">{r.count} match{r.count === 1 ? "" : "es"}</span>
                    </div>
                    <div className="text-[11px] opacity-75 line-clamp-2">{r.snippet}</div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Transient Toast Banner */}
      {bannerMsg && (
        <div className="pointer-events-none fixed top-28 left-1/2 -translate-x-1/2 z-[99995] rounded-full bg-[#0a0a0a] text-white px-4 py-2 text-xs font-bold shadow-2xl border border-[#ff5500]/50 flex items-center gap-2">
          <BookMarked className="h-3.5 w-3.5 text-[#ff5500]" />
          <span>{bannerMsg}</span>
        </div>
      )}

      {/* ==================== MAIN SPLIT: LEFT SIDEBAR + CENTER FULL-PAGE CANVAS ==================== */}
      <div className="relative flex flex-1 min-h-0 overflow-hidden">
        {/* LEFT SIDEBAR: Bookmarks Tree & Pages Rail */}
        <aside
          className={`flex flex-col border-r transition-all duration-200 shrink-0 ${bgBar} ${
            sidebarOpen ? "w-72 sm:w-80" : "w-0 border-r-0 overflow-hidden"
          }`}
        >
          {/* Sidebar Tabs */}
          <div className="grid grid-cols-2 border-b border-neutral-200 dark:border-white/10 p-1.5 gap-1">
            <button
              type="button"
              onClick={() => setSidebarTab("bookmarks")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition cursor-pointer ${
                sidebarTab === "bookmarks"
                  ? "bg-[#ff5500] text-white shadow-sm"
                  : "opacity-70 hover:opacity-100"
              }`}
            >
              <BookMarked className="h-3.5 w-3.5" />
              <span>Bookmarks ({bookmarks.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSidebarTab("pages")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition cursor-pointer ${
                sidebarTab === "pages"
                  ? "bg-[#ff5500] text-white shadow-sm"
                  : "opacity-70 hover:opacity-100"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Pages ({totalPages})</span>
            </button>
          </div>

          {sidebarTab === "bookmarks" ? (
            <div className="flex-1 flex flex-col min-h-0">
              {/* Quick Add Bookmark Bar */}
              <div className="p-3 border-b border-neutral-200/80 dark:border-white/10 space-y-2">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAddBookmark();
                  }}
                  className="flex gap-1.5"
                >
                  <input
                    type="text"
                    value={newBookmarkTitle}
                    onChange={(e) => setNewBookmarkTitle(e.target.value)}
                    placeholder={`Bookmark title for Page ${currentPageNum}...`}
                    className={`flex-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium outline-none focus:border-[#ff5500] ${
                      isDark ? "bg-[#202028] border-white/15" : "bg-neutral-50 border-neutral-200"
                    }`}
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#ff5500] hover:bg-[#e04b00] text-white px-3 py-1.5 text-xs font-extrabold cursor-pointer shrink-0"
                  >
                    + Add
                  </button>
                </form>

                <button
                  type="button"
                  disabled={isDetectingHeadings}
                  onClick={handleAutoDetectHeadings}
                  className={`w-full inline-flex items-center justify-center gap-1.5 rounded-xl border py-1.5 text-[11px] font-extrabold transition cursor-pointer ${
                    isDark
                      ? "border-[#ff5500]/40 bg-[#ff5500]/10 text-[#ff884d] hover:bg-[#ff5500]/20"
                      : "border-[#ff5500]/30 bg-[#ff5500]/8 text-[#ff5500] hover:bg-[#ff5500]/15"
                  }`}
                >
                  {isDetectingHeadings ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>Auto-Detect Headings from PDF</span>
                </button>
              </div>

              {/* Hierarchical Bookmarks Tree */}
              <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
                {bookmarks.length === 0 ? (
                  <div className="py-10 px-4 text-center space-y-2">
                    <BookMarked className="h-8 w-8 mx-auto text-[#ff5500]/50" />
                    <div className="text-xs font-extrabold">No Bookmarks Yet</div>
                    <p className="text-[11px] opacity-65 leading-relaxed">
                      Type a title above to bookmark Page {currentPageNum}, or click{" "}
                      <strong>Auto-Detect Headings</strong> to generate a chapter tree automatically.
                    </p>
                  </div>
                ) : (
                  bookmarks.map((bm, idx) => {
                    const isSel = selectedBookmarkId === bm.id;
                    return (
                      <div
                        key={bm.id}
                        style={{ marginLeft: `${bm.level * 14}px` }}
                        onClick={() => {
                          setSelectedBookmarkId(bm.id);
                          setCurrentIdx(Math.max(0, Math.min(totalPages - 1, bm.pageNumber - 1)));
                          setShowBookmarkLines(true);
                          scrollToBookmarkLine(bm.yPercent ?? 4);
                        }}
                        className={`rounded-xl border p-2 transition cursor-pointer ${
                          isSel
                            ? "border-[#ff5500] bg-[#ff5500]/8 shadow-xs"
                            : isDark
                              ? "border-white/10 bg-[#1b1b22] hover:border-white/25"
                              : "border-neutral-200 bg-neutral-50/70 hover:border-neutral-300"
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: bm.color || "#ff5500" }}
                          />
                          <input
                            type="text"
                            value={bm.title}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => updateBookmark(bm.id, { title: e.target.value })}
                            className={`flex-1 min-w-0 bg-transparent text-xs outline-none ${
                              bm.bold ? "font-extrabold" : "font-medium"
                            } ${bm.italic ? "italic" : ""}`}
                          />
                          <span className="rounded-md bg-[#ff5500]/15 text-[#ff5500] px-1.5 py-0.5 text-[10px] font-mono font-extrabold shrink-0">
                            p.{bm.pageNumber}
                          </span>
                        </div>

                        {isSel && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="mt-2 pt-2 border-t border-neutral-200/70 dark:border-white/10 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <label className="inline-flex items-center gap-1 text-[10px] font-bold opacity-75">
                                <span>Target Page:</span>
                                <input
                                  type="number"
                                  min={1}
                                  max={totalPages}
                                  value={bm.pageNumber}
                                  onChange={(e) => {
                                    const p = Math.max(
                                      1,
                                      Math.min(totalPages, parseInt(e.target.value || "1", 10) || 1)
                                    );
                                    updateBookmark(bm.id, { pageNumber: p });
                                    setCurrentIdx(p - 1);
                                  }}
                                  className="w-12 rounded-md border border-neutral-300 dark:border-white/15 bg-transparent px-1.5 py-0.5 text-center font-mono text-[11px] font-bold"
                                />
                              </label>

                              <div className="flex items-center gap-0.5">
                                <button
                                  type="button"
                                  disabled={bm.level === 0}
                                  onClick={() =>
                                    updateBookmark(bm.id, {
                                      level: Math.max(0, bm.level - 1) as 0 | 1 | 2,
                                    })
                                  }
                                  title="Outdent (Promote Level)"
                                  className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                                >
                                  <IndentDecrease className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={bm.level >= 2}
                                  onClick={() =>
                                    updateBookmark(bm.id, {
                                      level: Math.min(2, bm.level + 1) as 0 | 1 | 2,
                                    })
                                  }
                                  title="Indent (Make Sub-section)"
                                  className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                                >
                                  <IndentIncrease className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => moveBookmark(idx, -1)}
                                  title="Move Up"
                                  className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === bookmarks.length - 1}
                                  onClick={() => moveBookmark(idx, 1)}
                                  title="Move Down"
                                  className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Bookmark Vertical Line Position on Page */}
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[10px] font-bold opacity-75">
                                <span>Line Position on Page</span>
                                <span className="font-mono text-[#ff5500] font-extrabold">
                                  {Math.round(bm.yPercent ?? 0)}%
                                </span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={98}
                                step={1}
                                value={Math.round(bm.yPercent ?? 0)}
                                onChange={(e) =>
                                  updateBookmark(bm.id, { yPercent: Number(e.target.value) })
                                }
                                className="w-full h-1.5 accent-[#ff5500] cursor-pointer"
                                title="Adjust vertical bookmark line position (or drag line on the page)"
                              />
                            </div>

                            <div className="flex items-center justify-between gap-1">
                              <div className="flex items-center gap-1">
                                {BOOKMARK_COLORS.map((c) => (
                                  <button
                                    key={c.hex}
                                    type="button"
                                    title={c.label}
                                    onClick={() => updateBookmark(bm.id, { color: c.hex })}
                                    className={`h-4 w-4 rounded-full border cursor-pointer ${
                                      bm.color === c.hex ? "ring-2 ring-[#ff5500]" : "border-white/70"
                                    }`}
                                    style={{ backgroundColor: c.hex }}
                                  />
                                ))}
                              </div>

                              <div className="flex items-center gap-0.5">
                                <button
                                  type="button"
                                  onClick={() => updateBookmark(bm.id, { bold: !bm.bold })}
                                  className={`p-1 rounded cursor-pointer ${
                                    bm.bold ? "bg-[#ff5500] text-white" : "hover:bg-black/5 dark:hover:bg-white/10"
                                  }`}
                                  title="Bold bookmark label"
                                >
                                  <Bold className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updateBookmark(bm.id, { italic: !bm.italic })}
                                  className={`p-1 rounded cursor-pointer ${
                                    bm.italic ? "bg-[#ff5500] text-white" : "hover:bg-black/5 dark:hover:bg-white/10"
                                  }`}
                                  title="Italic bookmark label"
                                >
                                  <Italic className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteBookmark(bm.id)}
                                  className="p-1 rounded text-red-500 hover:bg-red-500/10 cursor-pointer"
                                  title="Delete bookmark"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* TOC & Reader Options Footer */}
              <div className="p-3 border-t border-neutral-200 dark:border-white/10 space-y-2.5 text-xs">
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span className="font-bold">Insert Clickable TOC Page</span>
                  <input
                    type="checkbox"
                    checked={insertTocPage}
                    onChange={(e) => setInsertTocPage(e.target.checked)}
                    className="h-4 w-4 accent-[#ff5500] cursor-pointer"
                  />
                </label>
                {insertTocPage && (
                  <input
                    type="text"
                    value={tocTitle}
                    onChange={(e) => setTocTitle(e.target.value)}
                    placeholder="Table of Contents"
                    className={`w-full rounded-xl border px-2.5 py-1.5 text-xs font-bold outline-none focus:border-[#ff5500] ${
                      isDark ? "bg-[#202028] border-white/15" : "bg-neutral-50 border-neutral-200"
                    }`}
                  />
                )}
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span className="text-[11px] opacity-80">Auto-open Bookmarks in Reader</span>
                  <input
                    type="checkbox"
                    checked={openOutlinesOnLoad}
                    onChange={(e) => setOpenOutlinesOnLoad(e.target.checked)}
                    className="h-4 w-4 accent-[#ff5500] cursor-pointer"
                  />
                </label>
              </div>
            </div>
          ) : (
            /* PAGES THUMBNAIL RAIL */
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {pageEntries.map((entry, idx) => {
                const pNum = idx + 1;
                const isActive = idx === currentIdx;
                const bmCount = bookmarks.filter((b) => b.pageNumber === pNum).length;

                return (
                  <div key={entry.id} className="flex flex-col items-center gap-1">
                    <div className="relative w-full max-w-[160px]">
                      <button
                        type="button"
                        onClick={() => setCurrentIdx(idx)}
                        className={`w-full overflow-hidden rounded-xl border-2 bg-white shadow-xs transition cursor-pointer ${
                          isActive
                            ? "border-[#ff5500] ring-2 ring-[#ff5500]/25"
                            : isDark
                              ? "border-white/15 hover:border-white/35"
                              : "border-neutral-200 hover:border-neutral-400"
                        }`}
                      >
                        {entry.sourcePage === 0 ? (
                          <div className="aspect-[1/1.35] flex flex-col items-center justify-center text-neutral-400 text-[10px] font-bold">
                            <FilePlus2 className="h-5 w-5 mb-1 opacity-50" />
                            <span>Blank Page</span>
                          </div>
                        ) : thumbs[entry.sourcePage] ? (
                          <img
                            src={thumbs[entry.sourcePage]}
                            alt={`Page ${pNum}`}
                            className="w-full h-auto block"
                            style={{
                              transform: entry.rotationDelta
                                ? `rotate(${entry.rotationDelta}deg)`
                                : undefined,
                            }}
                          />
                        ) : (
                          <div className="aspect-[1/1.35] flex items-center justify-center bg-neutral-100">
                            <Loader2 className="h-4 w-4 animate-spin text-neutral-400" />
                          </div>
                        )}
                      </button>

                      {bmCount > 0 && (
                        <>
                          {/* Mini horizontal bookmark indicator ticks on page thumbnail */}
                          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
                            {bookmarks
                              .filter((b) => b.pageNumber === pNum)
                              .map((b) => (
                                <div
                                  key={b.id}
                                  style={{ top: `${Math.max(2, Math.min(96, b.yPercent ?? 6))}%` }}
                                  className="absolute inset-x-0 h-[2px] bg-[#ff5500]/80 shadow-[0_0_4px_rgba(255,85,0,0.5)]"
                                />
                              ))}
                          </div>
                          <span className="absolute top-1.5 right-1.5 inline-flex items-center gap-0.5 rounded-full bg-[#ff5500] text-white px-1.5 py-0.5 text-[9px] font-black shadow">
                            <BookMarked className="h-2.5 w-2.5" />
                            {bmCount}
                          </span>
                        </>
                      )}

                      {managePagesMode && (
                        <div className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-center gap-1 rounded-lg bg-black/75 p-1">
                          <button
                            type="button"
                            onClick={() => handleRotatePageEntry(idx)}
                            className="p-1 text-white hover:text-[#ff5500] cursor-pointer"
                            title="Rotate 90°"
                          >
                            <RotateCw className="h-3.5 w-3.5" />
                          </button>
                          {pageEntries.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleDeletePageEntry(idx)}
                              className="p-1 text-red-400 hover:text-red-300 cursor-pointer"
                              title="Delete page"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                    <span
                      className={`text-[11px] font-bold ${
                        isActive ? "text-[#ff5500] font-black" : "opacity-65"
                      }`}
                    >
                      {pNum}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </aside>

        {/* Sidebar Collapse Toggle */}
        <button
          type="button"
          onClick={() => setSidebarOpen((o) => !o)}
          className={`absolute top-1/2 -translate-y-1/2 z-20 flex h-12 w-5 items-center justify-center rounded-r-lg border border-l-0 shadow-md transition-all cursor-pointer ${
            sidebarOpen ? "left-72 sm:left-80" : "left-0"
          } ${isDark ? "bg-[#1a1a22] border-white/15 text-neutral-300" : "bg-white border-neutral-200 text-neutral-500"}`}
        >
          {sidebarOpen ? <ChevronLeft className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
        </button>

        {/* CENTER DOCUMENT VIEWPORT */}
        <main
          ref={viewportRef}
          className="relative flex-1 overflow-auto p-8 sm:p-12 pb-24 flex justify-center items-start"
          onClick={() => setOpenPopover(null)}
        >
          <div
            ref={stageRef}
            onPointerDown={handleStagePointerDown}
            className={`relative bg-white shadow-2xl border shrink-0 ${
              isDark ? "border-white/15 shadow-black/60" : "border-neutral-300/80 shadow-neutral-400/25"
            } ${
              activeTool === "pan"
                ? "cursor-grab"
                : activeTool === "select"
                  ? "cursor-default"
                  : activeTool === "text"
                    ? "cursor-text"
                    : "cursor-crosshair"
            }`}
            style={{
              width: `${stageWidthPx}px`,
              height: `${stageHeightPx}px`,
              transform: currentEntry.rotationDelta
                ? `rotate(${currentEntry.rotationDelta}deg)`
                : undefined,
            }}
          >
            {isLoadingPage ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white text-neutral-500">
                <Loader2 className="h-7 w-7 animate-spin text-[#ff5500]" />
                <span className="text-xs font-bold">Rendering Page {currentPageNum}...</span>
              </div>
            ) : currentEntry.sourcePage === 0 ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-neutral-300">
                <FilePlus2 className="h-10 w-10 mb-2" />
                <span className="text-sm font-bold">Blank Page #{currentPageNum}</span>
              </div>
            ) : pageImageUrl ? (
              <img
                src={pageImageUrl}
                alt={`Page ${currentPageNum}`}
                draggable={false}
                className="w-full h-full object-fill block pointer-events-none select-none"
              />
            ) : null}

            {/* Interactive Horizontal Bookmark Marker Lines & Edge Ribbons at exact Y positions */}
            {showBookmarkLines && positionedPageBookmarks.length > 0 && (
              <div className="absolute inset-0 z-25 pointer-events-none">
                {positionedPageBookmarks.map(({ bm, lineY, flagY, accent }) => {
                  const isSel = selectedBookmarkId === bm.id;
                  const isDraggingThis = draggingBookmark?.id === bm.id;
                  const isHighlighted = isSel || isDraggingThis;

                  const startDrag = (e: React.PointerEvent) => {
                    e.stopPropagation();
                    setSelectedBookmarkId(bm.id);
                    setSidebarTab("bookmarks");
                    setSidebarOpen(true);
                    setDraggingBookmark({
                      id: bm.id,
                      startClientY: e.clientY,
                      origYPercent: bm.yPercent ?? lineY,
                      moved: false,
                    });
                  };

                  return (
                    <React.Fragment key={bm.id}>
                      {/* Full-width horizontal marker line across the page at exact bookmark Y */}
                      <div
                        style={{ top: `${lineY}%` }}
                        onPointerDown={startDrag}
                        title={`Bookmark "${bm.title}" (Line ${Math.round(lineY)}%) — Drag up/down to reposition`}
                        className={`group pointer-events-auto absolute left-0 right-0 -translate-y-1/2 h-4 flex items-center cursor-ns-resize transition-opacity ${
                          isHighlighted ? "z-35 opacity-100" : "z-25 opacity-75 hover:opacity-100"
                        }`}
                      >
                        {/* Soft highlight band behind the bookmarked line when active */}
                        {isHighlighted && (
                          <div
                            className="pointer-events-none absolute inset-x-0 h-5 rounded-xs"
                            style={{ backgroundColor: accent, opacity: 0.12 }}
                          />
                        )}

                        {/* Left margin anchor pin */}
                        <span
                          className={`pointer-events-none absolute -left-1.5 rounded-full border-2 border-white shadow-sm transition-transform ${
                            isHighlighted ? "h-3.5 w-3.5 scale-110" : "h-2.5 w-2.5 group-hover:scale-110"
                          }`}
                          style={{ backgroundColor: accent }}
                        />

                        {/* Horizontal line spanning edge to edge */}
                        {isHighlighted ? (
                          <div
                            className="w-full h-[2px] shadow-[0_0_8px_rgba(255,85,0,0.45)]"
                            style={{ backgroundColor: accent }}
                          />
                        ) : (
                          <div
                            className="w-full h-0 border-t-[1.5px] border-dashed"
                            style={{ borderColor: accent }}
                          />
                        )}

                        {/* Live drag position readout pill on left edge while dragging */}
                        {isDraggingThis && (
                          <div
                            className="pointer-events-none absolute left-3 -top-6 rounded-full px-2.5 py-0.5 text-[10px] font-mono font-extrabold text-white shadow-lg whitespace-nowrap"
                            style={{ backgroundColor: accent }}
                          >
                            Line {Math.round(lineY)}% · Release to place
                          </div>
                        )}
                      </div>

                      {/* Subtle vertical connector if flag pill shifted slightly to avoid pill collision */}
                      {Math.abs(flagY - lineY) > 0.6 && (
                        <div
                          style={{
                            top: `${Math.min(lineY, flagY)}%`,
                            height: `${Math.abs(flagY - lineY)}%`,
                            backgroundColor: accent,
                          }}
                          className="pointer-events-none absolute right-0 w-[2px] opacity-60"
                        />
                      )}

                      {/* Right-edge bookmark flag pill anchored to this bookmark's line */}
                      <button
                        type="button"
                        style={{
                          top: `${flagY}%`,
                          backgroundColor: accent,
                        }}
                        onPointerDown={startDrag}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedBookmarkId(bm.id);
                          setSidebarTab("bookmarks");
                          setSidebarOpen(true);
                        }}
                        className={`pointer-events-auto absolute -right-3 -translate-y-1/2 inline-flex items-center gap-1 rounded-l-full rounded-r-md text-white px-2.5 py-1 text-[11px] font-extrabold shadow-lg transition cursor-ns-resize max-w-[210px] ${
                          isHighlighted
                            ? "z-40 ring-2 ring-white scale-[1.03] shadow-xl"
                            : "z-30 opacity-90 hover:opacity-100 hover:scale-[1.02]"
                        }`}
                        title={`${bm.title} (Page ${bm.pageNumber}, Line ${Math.round(lineY)}%) — Drag vertically to move line`}
                      >
                        <GripVertical className="h-3 w-3 opacity-75 shrink-0" />
                        <BookMarked className="h-3 w-3 shrink-0" />
                        <span className="truncate">{bm.title}</span>
                        {isHighlighted && (
                          <span className="ml-0.5 rounded-full bg-black/25 px-1.5 py-0.2 text-[9px] font-mono font-bold shrink-0">
                            {Math.round(lineY)}%
                          </span>
                        )}
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>
            )}

            {/* Vector SVG Overlays */}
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
                      fillOpacity={0.38}
                    />
                  );
                }
                if (ov.kind === "rect" || ov.kind === "link") {
                  return (
                    <rect
                      key={ov.id}
                      x={ov.xPercent}
                      y={ov.yPercent}
                      width={ov.widthPercent}
                      height={ov.heightPercent}
                      fill={ov.kind === "link" ? "#ff5500" : "none"}
                      fillOpacity={ov.kind === "link" ? 0.1 : 0}
                      stroke={ov.color}
                      strokeWidth={sw}
                      strokeDasharray={ov.kind === "link" ? "1.2 0.8" : undefined}
                    />
                  );
                }
                if (ov.kind === "line") {
                  return (
                    <line
                      key={ov.id}
                      x1={ov.xPercent}
                      y1={ov.yPercent}
                      x2={ov.x2Percent ?? ov.xPercent + ov.widthPercent}
                      y2={ov.y2Percent ?? ov.yPercent + ov.heightPercent}
                      stroke={ov.color}
                      strokeWidth={sw}
                      strokeLinecap="round"
                    />
                  );
                }
                if (ov.kind === "draw" && ov.points && ov.points.length > 1) {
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
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  );
                }
                return null;
              })}
            </svg>

            {/* Interactive Overlay Hitboxes */}
            <div className="absolute inset-0 z-30 pointer-events-none">
              {currentPageOverlays.map((ov) => {
                const isSel = selectedOverlayId === ov.id;
                const isEd = editingOverlayId === ov.id;
                const leftPct =
                  ov.kind === "line"
                    ? Math.min(ov.xPercent, ov.x2Percent ?? ov.xPercent)
                    : ov.xPercent;
                const topPct =
                  ov.kind === "line"
                    ? Math.min(ov.yPercent, ov.y2Percent ?? ov.yPercent)
                    : ov.yPercent;

                return (
                  <div
                    key={ov.id}
                    style={{
                      position: "absolute",
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      width: `${Math.max(2, ov.widthPercent)}%`,
                      height: `${Math.max(2, ov.heightPercent)}%`,
                    }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedOverlayId(ov.id);
                      if (!isEd) {
                        const pt = getCoords(e);
                        pushUndo();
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
                      if (ov.kind === "text" || ov.kind === "note") setEditingOverlayId(ov.id);
                    }}
                    className={`pointer-events-auto cursor-move ${
                      isSel ? "ring-2 ring-[#ff5500] rounded-xs" : "hover:ring-1 hover:ring-[#ff5500]/60"
                    }`}
                  >
                    {ov.kind === "text" &&
                      (isEd ? (
                        <textarea
                          autoFocus
                          value={ov.text || ""}
                          onPointerDown={(e) => e.stopPropagation()}
                          onChange={(e) =>
                            setOverlays((prev) =>
                              prev.map((it) => (it.id === ov.id ? { ...it, text: e.target.value } : it))
                            )
                          }
                          onBlur={() => setEditingOverlayId(null)}
                          style={{
                            color: ov.color,
                            fontSize: `${Math.round((ov.fontSize || 13) * (zoom / 100))}px`,
                          }}
                          className="w-full h-full bg-white/95 outline-none resize-none px-1"
                        />
                      ) : (
                        <div
                          style={{
                            color: ov.color,
                            fontSize: `${Math.round((ov.fontSize || 13) * (zoom / 100))}px`,
                          }}
                          className="w-full h-full font-medium px-1 whitespace-pre-wrap"
                        >
                          {ov.text}
                        </div>
                      ))}

                    {ov.kind === "stamp" && (
                      <div
                        className="w-full h-full flex items-center justify-center border-2 rounded-sm font-black uppercase tracking-wider text-xs"
                        style={{ borderColor: ov.color, color: ov.color }}
                      >
                        {ov.text}
                      </div>
                    )}

                    {ov.kind === "image" && ov.imageDataUrl && (
                      <img
                        src={ov.imageDataUrl}
                        alt="Overlay"
                        draggable={false}
                        className="w-full h-full object-contain pointer-events-none"
                      />
                    )}

                    {ov.kind === "note" && (
                      <div className="relative w-full h-full">
                        <div className="w-full h-full rounded-md bg-[#ff5500] text-white flex items-center justify-center border-2 border-white shadow">
                          <MessageSquarePlus className="w-[65%] h-[65%]" />
                        </div>
                        {(isSel || isEd) && (
                          <div
                            onPointerDown={(e) => e.stopPropagation()}
                            className="absolute left-full top-0 ml-2 z-50 w-52 rounded-xl border border-[#ff5500]/40 bg-white p-2 shadow-xl text-black"
                          >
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

                    {ov.kind === "link" && isSel && (
                      <div
                        onPointerDown={(e) => e.stopPropagation()}
                        className="absolute left-0 top-full mt-1.5 z-50 w-60 rounded-xl border border-[#ff5500]/40 bg-white p-2.5 shadow-xl text-black space-y-1.5 text-xs"
                      >
                        <div className="font-extrabold text-[#ff5500] flex items-center gap-1">
                          <Link2 className="h-3.5 w-3.5" />
                          <span>Clickable PDF Link</span>
                        </div>
                        <label className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold">Jump to Page:</span>
                          <input
                            type="number"
                            min={1}
                            max={totalPages}
                            value={ov.linkTargetPage ?? 1}
                            onChange={(e) =>
                              setOverlays((prev) =>
                                prev.map((it) =>
                                  it.id === ov.id
                                    ? {
                                        ...it,
                                        linkTargetPage: Math.max(
                                          1,
                                          Math.min(totalPages, parseInt(e.target.value || "1", 10) || 1)
                                        ),
                                        linkUrl: "",
                                      }
                                    : it
                                )
                              )
                            }
                            className="w-16 rounded border border-neutral-300 px-1.5 py-0.5 text-center font-mono font-bold"
                          />
                        </label>
                        <input
                          type="url"
                          value={ov.linkUrl || ""}
                          onChange={(e) =>
                            setOverlays((prev) =>
                              prev.map((it) =>
                                it.id === ov.id ? { ...it, linkUrl: e.target.value } : it
                              )
                            )
                          }
                          placeholder="Or external URL (https://...)"
                          className="w-full rounded border border-neutral-300 px-2 py-1 text-[11px] outline-none focus:border-[#ff5500]"
                        />
                      </div>
                    )}

                    {isSel && ov.kind !== "line" && ov.kind !== "draw" && (
                      <button
                        type="button"
                        aria-label="Resize"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          const pt = getCoords(e);
                          pushUndo();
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

          {/* FLOATING DARK BOTTOM NAVIGATION PILL (signature PDF House visual!) */}
          <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 inline-flex items-center gap-2 rounded-full bg-[#1f2230]/95 text-white px-4 py-2 shadow-2xl border border-white/10 backdrop-blur-md">
            <span className="text-xs font-semibold text-neutral-300">Page:</span>
            <button
              type="button"
              disabled={currentIdx <= 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="p-1 rounded-full hover:bg-white/10 disabled:opacity-30 cursor-pointer"
              title="Previous Page"
            >
              <ChevronUp className="h-3.5 w-3.5" />
            </button>
            <span className="text-xs font-mono font-extrabold min-w-[38px] text-center">
              {currentPageNum}/{totalPages}
            </span>
            <button
              type="button"
              disabled={currentIdx >= totalPages - 1}
              onClick={() => setCurrentIdx((i) => Math.min(totalPages - 1, i + 1))}
              className="p-1 rounded-full hover:bg-white/10 disabled:opacity-30 cursor-pointer"
              title="Next Page"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>

            <div className="h-4 w-px bg-white/15 mx-0.5" />

            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(180, z + 15))}
              className="p-1 rounded-full hover:bg-white/10 cursor-pointer"
              title="Zoom In"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(55, z - 15))}
              className="p-1 rounded-full hover:bg-white/10 cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveTool((t) => (t === "pan" ? "select" : "pan"))}
              className={`p-1 rounded-full cursor-pointer ${
                activeTool === "pan" ? "bg-[#ff5500] text-white" : "hover:bg-white/10"
              }`}
              title="Hand / Pan Tool"
            >
              <Hand className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(100)}
              className="p-1 rounded-full hover:bg-white/10 cursor-pointer"
              title="Reset Zoom to 100%"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </main>
      </div>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(content, document.body);
}
