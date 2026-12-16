import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Upload,
  Download,
  Undo2,
  Redo2,
  RotateCcw,
  RotateCw,
  FlipHorizontal2,
  FlipVertical2,
  Crop,
  SlidersHorizontal,
  Sparkles,
  Layers,
  Wand2,
  Brush,
  Eraser,
  Droplet,
  Type,
  Square,
  Hand,
  MousePointer2,
  Pipette,
  ZoomIn,
  ZoomOut,
  Eye,
  EyeOff,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  SplitSquareHorizontal,
  ImagePlus,
  Check,
  X,
  Palette,
  SunMedium,
  Maximize2,
  Minimize2,
  Maximize,
  CheckCircle2,
} from "lucide-react";
import {
  BLEND_MODES,
  STUDIO_PRESETS,
  computeAutoEnhance,
  computeHistogram,
  createDefaultAdjustments,
  createDefaultCurves,
  createDefaultTransform,
  renderCompositeCanvas,
  type BlendMode,
  type BrushStroke,
  type CurveChannels,
  type EditorAdjustments,
  type EditorSnapshot,
  type HistogramData,
  type ImageOverlayLayer,
  type OverlayLayer,
  type ShapeLayer,
  type TextLayer,
  type TransformState,
} from "@/lib/photo-editor-engine";

type ActiveTool =
  | "select"
  | "pan"
  | "crop"
  | "brush"
  | "eraser"
  | "spot-blur"
  | "text"
  | "shape"
  | "eyedropper";

type RightTab = "adjust" | "presets" | "effects" | "layers";
type CurveChannelKey = keyof CurveChannels;

const FONT_OPTIONS = [
  { label: "Outfit (Modern)", value: "'Outfit', sans-serif" },
  { label: "DM Sans (Clean)", value: "'DM Sans', sans-serif" },
  { label: "Georgia (Editorial)", value: "Georgia, serif" },
  { label: "Impact (Poster)", value: "Impact, 'Arial Black', sans-serif" },
  { label: "Monospace (Code)", value: "'Courier New', monospace" },
];

const CROP_RATIOS: Array<{ label: string; ratio: number | null }> = [
  { label: "Free", ratio: null },
  { label: "1:1", ratio: 1 },
  { label: "4:5", ratio: 4 / 5 },
  { label: "3:2", ratio: 3 / 2 },
  { label: "4:3", ratio: 4 / 3 },
  { label: "16:9", ratio: 16 / 9 },
  { label: "9:16", ratio: 9 / 16 },
];

const DUOTONE_SWATCHES = [
  { name: "Sunset", shadow: "#311068", highlight: "#ff6b35" },
  { name: "Cyber", shadow: "#0f172a", highlight: "#22d3ee" },
  { name: "Emerald", shadow: "#052e16", highlight: "#4ade80" },
  { name: "Rose Gold", shadow: "#4c0519", highlight: "#fda4af" },
  { name: "Cobalt", shadow: "#172554", highlight: "#facc15" },
];

const QUICK_COLORS = [
  "#ffffff",
  "#000000",
  "#ff5500",
  "#ef4444",
  "#f59e0b",
  "#22c55e",
  "#06b6d4",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
];

function cloneSnapshot(s: EditorSnapshot): EditorSnapshot {
  return JSON.parse(JSON.stringify(s)) as EditorSnapshot;
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/* -------------------------------------------------------------------------- */
/*  Compact Pro Slider Control                                                */
/* -------------------------------------------------------------------------- */
function ProSlider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  defaultValue = 0,
  onChange,
  onCommit,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  defaultValue?: number;
  onChange: (val: number) => void;
  onCommit?: () => void;
}) {
  const isModified = Math.abs(value - defaultValue) > 0.001;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <button
          type="button"
          title="Double-click to reset"
          onDoubleClick={() => {
            onChange(defaultValue);
            onCommit?.();
          }}
          className={`font-medium transition-colors cursor-pointer ${
            isModified ? "text-foreground" : "text-muted-foreground"
          }`}
        >
          {label}
        </button>
        <span
          className={`font-mono text-[10px] tabular-nums ${
            isModified ? "text-accent font-bold" : "text-muted-foreground"
          }`}
        >
          {value > 0 && min < 0 ? `+${Math.round(value)}` : Math.round(value)}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        onMouseUp={() => onCommit?.()}
        onTouchEnd={() => onCommit?.()}
        className="w-full h-1.5 rounded-full appearance-none bg-secondary accent-accent cursor-pointer"
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Live RGB + Luminance Histogram Widget                                     */
/* -------------------------------------------------------------------------- */
function HistogramWidget({ data }: { data: HistogramData | null }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !data) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const w = c.width;
    const h = c.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle quarter grid lines
    ctx.strokeStyle = "rgba(128,128,128,0.16)";
    ctx.lineWidth = 1;
    for (const frac of [0.25, 0.5, 0.75]) {
      ctx.beginPath();
      ctx.moveTo(w * frac, 0);
      ctx.lineTo(w * frac, h);
      ctx.stroke();
    }

    const drawChannel = (bins: number[], fill: string) => {
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let i = 0; i < 256; i++) {
        const x = (i / 255) * w;
        const norm = Math.min(1, bins[i]! / Math.max(1, data.maxVal));
        const y = h - norm * (h - 4);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };

    ctx.globalCompositeOperation = "screen";
    drawChannel(data.r, "rgba(239, 68, 68, 0.45)");
    drawChannel(data.g, "rgba(34, 197, 94, 0.45)");
    drawChannel(data.b, "rgba(59, 130, 246, 0.45)");
    ctx.globalCompositeOperation = "source-over";
    drawChannel(data.luma, "rgba(161, 161, 170, 0.25)");
  }, [data]);

  return (
    <div className="rounded-xl border border-border bg-zinc-950/90 p-2">
      <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1 px-0.5">
        <span>Histogram</span>
        <span>RGB / Luma</span>
      </div>
      <canvas ref={canvasRef} width={256} height={62} className="w-full h-[56px] rounded" />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Interactive 5-Point Photoshop Tone Curve Editor                           */
/* -------------------------------------------------------------------------- */
function ToneCurveEditor({
  curves,
  onChange,
  onCommit,
}: {
  curves: CurveChannels;
  onChange: (next: CurveChannels) => void;
  onCommit: () => void;
}) {
  const [channel, setChannel] = useState<CurveChannelKey>("rgb");
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const pts = curves[channel];
  const strokeColor =
    channel === "r"
      ? "#ef4444"
      : channel === "g"
        ? "#22c55e"
        : channel === "b"
          ? "#3b82f6"
          : "#ff5500";

  const updatePointFromClient = useCallback(
    (clientX: number, clientY: number, idx: number) => {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const nx = Math.max(0, Math.min(255, Math.round(((clientX - rect.left) / rect.width) * 255)));
      const ny = Math.max(0, Math.min(255, Math.round((1 - (clientY - rect.top) / rect.height) * 255)));

      const nextPts = pts.map((p, i) => {
        if (i !== idx) return p;
        // Keep endpoints pinned horizontally on x=0 / x=255; inner points stay between neighbors
        if (i === 0) return { x: 0, y: ny };
        if (i === pts.length - 1) return { x: 255, y: ny };
        const minX = (pts[i - 1]?.x ?? 0) + 8;
        const maxX = (pts[i + 1]?.x ?? 255) - 8;
        return { x: Math.max(minX, Math.min(maxX, nx)), y: ny };
      });
      onChange({ ...curves, [channel]: nextPts });
    },
    [channel, curves, onChange, pts],
  );

  useEffect(() => {
    if (dragIdx === null) return;
    const onMove = (e: MouseEvent) => updatePointFromClient(e.clientX, e.clientY, dragIdx);
    const onUp = () => {
      setDragIdx(null);
      onCommit();
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [dragIdx, onCommit, updatePointFromClient]);

  // Smooth SVG path preview
  const svgPoints = pts.map((p) => ({
    sx: (p.x / 255) * 200,
    sy: (1 - p.y / 255) * 140,
  }));
  const pathD = svgPoints
    .map((p, i) => {
      if (i === 0) return `M ${p.sx} ${p.sy}`;
      const prev = svgPoints[i - 1]!;
      const mx = (prev.sx + p.sx) / 2;
      return `C ${mx} ${prev.sy}, ${mx} ${p.sy}, ${p.sx} ${p.sy}`;
    })
    .join(" ");

  return (
    <div className="space-y-2 rounded-xl border border-border bg-secondary/30 p-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-foreground">
          Tone Curves
        </span>
        <div className="flex items-center gap-1">
          {(["rgb", "r", "g", "b"] as CurveChannelKey[]).map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setChannel(ch)}
              className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase cursor-pointer transition-colors ${
                channel === ch
                  ? ch === "r"
                    ? "bg-red-500 text-white"
                    : ch === "g"
                      ? "bg-emerald-500 text-white"
                      : ch === "b"
                        ? "bg-blue-500 text-white"
                        : "bg-foreground text-background"
                  : "bg-card text-muted-foreground hover:text-foreground border border-border"
              }`}
            >
              {ch}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              onChange({ ...curves, [channel]: createDefaultCurves()[channel] });
              onCommit();
            }}
            className="ml-1 text-[10px] text-muted-foreground hover:text-accent cursor-pointer"
            title="Reset channel curve"
          >
            Reset
          </button>
        </div>
      </div>

      <svg
        ref={svgRef}
        viewBox="0 0 200 140"
        className="w-full h-[130px] rounded-lg border border-border bg-zinc-950 select-none touch-none"
      >
        {/* Grid */}
        {[0.25, 0.5, 0.75].map((f) => (
          <g key={f} stroke="rgba(255,255,255,0.08)" strokeWidth="1">
            <line x1={200 * f} y1={0} x2={200 * f} y2={140} />
            <line x1={0} y1={140 * f} x2={200} y2={140 * f} />
          </g>
        ))}
        {/* Baseline diagonal */}
        <line x1={0} y1={140} x2={200} y2={0} stroke="rgba(255,255,255,0.18)" strokeDasharray="3 3" />
        {/* Curve */}
        <path d={pathD} fill="none" stroke={strokeColor} strokeWidth="2.2" />
        {/* Draggable Handles */}
        {svgPoints.map((p, idx) => (
          <circle
            key={idx}
            cx={p.sx}
            cy={p.sy}
            r={dragIdx === idx ? 6.5 : 5}
            fill="#ffffff"
            stroke={strokeColor}
            strokeWidth="2"
            className="cursor-grab active:cursor-grabbing"
            onMouseDown={(e) => {
              e.preventDefault();
              setDragIdx(idx);
            }}
          />
        ))}
      </svg>

      {/* Quick Curve Presets */}
      <div className="flex flex-wrap gap-1">
        {[
          {
            label: "Linear",
            pts: [0, 64, 128, 192, 255],
          },
          {
            label: "S-Contrast",
            pts: [0, 46, 128, 210, 255],
          },
          {
            label: "Fade Matte",
            pts: [28, 74, 128, 194, 245],
          },
          {
            label: "Lift Mid",
            pts: [0, 82, 152, 208, 255],
          },
        ].map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => {
              const xs = [0, 64, 128, 192, 255];
              onChange({
                ...curves,
                [channel]: xs.map((x, i) => ({ x, y: preset.pts[i]! })),
              });
              onCommit();
            }}
            className="rounded-md border border-border bg-card px-2 py-0.5 text-[10px] font-medium text-muted-foreground hover:text-foreground hover:border-accent/50 cursor-pointer"
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Main PhotoEditorStudio Component                                          */
/* -------------------------------------------------------------------------- */
export function PhotoEditorStudio() {
  const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null);
  const [sourceName, setSourceName] = useState<string>("edited-photo");
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  // Core editable snapshot + Undo/Redo History
  const [snapshot, setSnapshot] = useState<EditorSnapshot>(() => ({
    adjustments: createDefaultAdjustments(),
    transform: createDefaultTransform(),
    strokes: [],
    layers: [],
    activePreset: "original",
    presetIntensity: 100,
  }));
  const [history, setHistory] = useState<EditorSnapshot[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  // Studio UI states
  const [activeTool, setActiveTool] = useState<ActiveTool>("select");
  const [rightTab, setRightTab] = useState<RightTab>("adjust");
  const [presetCategory, setPresetCategory] = useState<"All" | "Studio" | "Film" | "B&W" | "Creative">("All");
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [compareSplit, setCompareSplit] = useState<boolean>(false);
  const [splitPos, setSplitPos] = useState<number>(50);
  const [holdingCompare, setHoldingCompare] = useState<boolean>(false);
  const [histogram, setHistogram] = useState<HistogramData | null>(null);
  const [sampledColor, setSampledColor] = useState<string | null>(null);

  // Brush / Paint settings
  const [brushColor, setBrushColor] = useState<string>("#ff5500");
  const [brushSize, setBrushSize] = useState<number>(22);
  const [brushOpacity, setBrushOpacity] = useState<number>(1);
  const [brushSoftness, setBrushSoftness] = useState<number>(0.25);
  const [brushBlend, setBrushBlend] = useState<BlendMode>("source-over");

  // Pending Crop rectangle (normalized 0..1 on current preview)
  const [draftCrop, setDraftCrop] = useState<{ x: number; y: number; w: number; h: number }>({
    x: 0.08,
    y: 0.08,
    w: 0.84,
    h: 0.84,
  });
  const [cropAspect, setCropAspect] = useState<number | null>(null);

  // Export panel
  const [showExportPanel, setShowExportPanel] = useState<boolean>(false);
  const [exportFormat, setExportFormat] = useState<"image/png" | "image/jpeg" | "image/webp">("image/png");
  const [exportQuality, setExportQuality] = useState<number>(92);
  const [exportScale, setExportScale] = useState<number>(1);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(true);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState<boolean>(false);
  const [mobilePanelOpen, setMobilePanelOpen] = useState<boolean>(true);

  // Refs
  const studioRootRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const overlayInputRef = useRef<HTMLInputElement | null>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const originalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const snapshotRef = useRef<EditorSnapshot>(snapshot);
  snapshotRef.current = snapshot;

  // Interactive pointer drag refs
  const activeStrokeRef = useRef<BrushStroke | null>(null);
  const dragLayerRef = useRef<{
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const panDragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const cropDragRef = useRef<{
    handle: "move" | "nw" | "ne" | "sw" | "se";
    startX: number;
    startY: number;
    orig: { x: number; y: number; w: number; h: number };
  } | null>(null);
  const [canvasDims, setCanvasDims] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const [overlayCacheVersion, setOverlayCacheVersion] = useState(0);

  // Commit current state into history stack
  const pushHistory = useCallback((next: EditorSnapshot) => {
    const snap = cloneSnapshot(next);
    setHistory((prev) => {
      const sliced = prev.slice(0, historyIndex + 1);
      const updated = [...sliced, snap].slice(-30);
      setHistoryIndex(updated.length - 1);
      return updated;
    });
  }, [historyIndex]);

  const commitCurrentSnapshot = useCallback(() => {
    pushHistory(snapshotRef.current);
  }, [pushHistory]);

  const undo = useCallback(() => {
    if (historyIndex <= 0) return;
    const prevIdx = historyIndex - 1;
    const target = history[prevIdx];
    if (!target) return;
    setHistoryIndex(prevIdx);
    setSnapshot(cloneSnapshot(target));
  }, [history, historyIndex]);

  const redo = useCallback(() => {
    if (historyIndex >= history.length - 1) return;
    const nextIdx = historyIndex + 1;
    const target = history[nextIdx];
    if (!target) return;
    setHistoryIndex(nextIdx);
    setSnapshot(cloneSnapshot(target));
  }, [history, historyIndex]);

  // Load uploaded or pasted image file
  const loadImageFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file (PNG, JPG, WebP, GIF, AVIF).");
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const initial: EditorSnapshot = {
        adjustments: createDefaultAdjustments(),
        transform: createDefaultTransform(),
        strokes: [],
        layers: [],
        activePreset: "original",
        presetIntensity: 100,
      };
      setSourceImage(img);
      setSourceName(file.name.replace(/\.[^.]+$/, "") || "edited-photo");
      setSnapshot(initial);
      setHistory([cloneSnapshot(initial)]);
      setHistoryIndex(0);
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setSelectedLayerId(null);
      setActiveTool("select");
      setIsFullscreen(true);
      toast.success(`Loaded ${file.name} (${img.naturalWidth}×${img.naturalHeight} px)`);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      toast.error("Could not decode image file.");
    };
    img.src = url;
  }, []);

  // Support Ctrl+V paste from clipboard
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const f = item.getAsFile();
          if (f) {
            loadImageFile(f);
            break;
          }
        }
      }
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [loadImageFile]);

  // Lock page scroll while full-screen studio overlay is active
  useEffect(() => {
    if (!sourceImage || !isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [sourceImage, isFullscreen]);

  // Sync native browser fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      setIsNativeFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleNativeFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        setIsFullscreen(true);
        if (studioRootRef.current?.requestFullscreen) {
          await studioRootRef.current.requestFullscreen();
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      setIsFullscreen((v) => !v);
    }
  }, []);

  // Keyboard shortcuts (Photoshop style)
  useEffect(() => {
    if (!sourceImage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
        return;
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedLayerId) {
          e.preventDefault();
          const next = {
            ...snapshotRef.current,
            layers: snapshotRef.current.layers.filter((l) => l.id !== selectedLayerId),
          };
          setSnapshot(next);
          pushHistory(next);
          setSelectedLayerId(null);
        }
        return;
      }

      const lower = e.key.toLowerCase();
      if (e.key === "Escape" && isFullscreen) {
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
        setIsFullscreen(false);
        return;
      }
      if (lower === "f") {
        setIsFullscreen((v) => !v);
        return;
      }
      if (lower === "v") setActiveTool("select");
      else if (lower === "h") setActiveTool("pan");
      else if (lower === "c") setActiveTool("crop");
      else if (lower === "b") setActiveTool("brush");
      else if (lower === "e") setActiveTool("eraser");
      else if (lower === "r") setActiveTool("spot-blur");
      else if (lower === "t") setActiveTool("text");
      else if (lower === "u") setActiveTool("shape");
      else if (lower === "i") setActiveTool("eyedropper");
      else if (e.key === "=" || e.key === "+") setZoom((z) => Math.min(4, Number((z + 0.25).toFixed(2))));
      else if (e.key === "-") setZoom((z) => Math.max(0.25, Number((z - 0.25).toFixed(2))));
      else if (e.key === "0") {
        setZoom(1);
        setPan({ x: 0, y: 0 });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sourceImage, selectedLayerId, undo, redo, pushHistory]);

  // Render preview canvas whenever snapshot or sourceImage changes
  useEffect(() => {
    if (!sourceImage || !displayCanvasRef.current) return;
    const rafId = requestAnimationFrame(() => {
      if (!displayCanvasRef.current) return;
      const dims = renderCompositeCanvas(
        displayCanvasRef.current,
        sourceImage,
        snapshot,
        overlayCacheRef.current,
        1280,
      );
      setCanvasDims(dims);

      // Also render clean original reference (transformed only) for split Before/After & Hold compare
      if (originalCanvasRef.current) {
        renderCompositeCanvas(
          originalCanvasRef.current,
          sourceImage,
          {
            adjustments: createDefaultAdjustments(),
            transform: snapshot.transform,
            strokes: [],
            layers: [],
            activePreset: "original",
            presetIntensity: 0,
          },
          overlayCacheRef.current,
          1280,
        );
      }

      // Update live histogram
      setHistogram(computeHistogram(displayCanvasRef.current));
    });
    return () => cancelAnimationFrame(rafId);
  }, [sourceImage, snapshot, overlayCacheVersion]);

  // Helper updaters
  const patchAdjustments = useCallback((patch: Partial<EditorAdjustments>) => {
    setSnapshot((prev) => ({
      ...prev,
      adjustments: { ...prev.adjustments, ...patch },
    }));
  }, []);

  const patchTransform = useCallback(
    (patch: Partial<TransformState>, commit = true) => {
      setSnapshot((prev) => {
        const next: EditorSnapshot = {
          ...prev,
          transform: { ...prev.transform, ...patch },
        };
        if (commit) pushHistory(next);
        return next;
      });
    },
    [pushHistory],
  );

  // Layer creation helpers
  const addTextLayer = useCallback(
    (nx = 0.5, ny = 0.5) => {
      const layer: TextLayer = {
        id: makeId("txt"),
        kind: "text",
        name: `Text ${snapshotRef.current.layers.filter((l) => l.kind === "text").length + 1}`,
        visible: true,
        opacity: 1,
        blendMode: "source-over",
        x: nx,
        y: ny,
        rotation: 0,
        text: "STUDIO HEADLINE",
        fontFamily: "'Outfit', sans-serif",
        fontSize: 64,
        fontWeight: 800,
        italic: false,
        color: "#ffffff",
        strokeColor: "#000000",
        strokeWidth: 0,
        shadowBlur: 12,
        shadowColor: "rgba(0,0,0,0.55)",
        bgColor: "transparent",
        bgPadding: 14,
        letterSpacing: 0,
      };
      const next = { ...snapshotRef.current, layers: [...snapshotRef.current.layers, layer] };
      setSnapshot(next);
      pushHistory(next);
      setSelectedLayerId(layer.id);
      setRightTab("layers");
      setActiveTool("select");
    },
    [pushHistory],
  );

  const addShapeLayer = useCallback(
    (shapeType: ShapeLayer["shapeType"] = "rounded", nx = 0.5, ny = 0.5) => {
      const layer: ShapeLayer = {
        id: makeId("shp"),
        kind: "shape",
        name: `${shapeType.charAt(0).toUpperCase() + shapeType.slice(1)} ${
          snapshotRef.current.layers.filter((l) => l.kind === "shape").length + 1
        }`,
        visible: true,
        opacity: 0.9,
        blendMode: "source-over",
        shapeType,
        x: nx,
        y: ny,
        w: shapeType === "line" || shapeType === "arrow" ? 0.28 : 0.24,
        h: shapeType === "line" || shapeType === "arrow" ? 0.06 : 0.18,
        rotation: 0,
        fillColor: "#ff5500",
        fillEnabled: shapeType !== "line" && shapeType !== "arrow",
        strokeColor: "#ffffff",
        strokeWidth: shapeType === "line" || shapeType === "arrow" ? 8 : 4,
      };
      const next = { ...snapshotRef.current, layers: [...snapshotRef.current.layers, layer] };
      setSnapshot(next);
      pushHistory(next);
      setSelectedLayerId(layer.id);
      setRightTab("layers");
      setActiveTool("select");
    },
    [pushHistory],
  );

  const handleAddImageOverlay = useCallback(
    (file: File) => {
      if (!file.type.startsWith("image/")) {
        toast.error("Select a PNG, JPG, WebP, or SVG image to add as a layer.");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || "");
        const ovImg = new Image();
        ovImg.onload = () => {
          overlayCacheRef.current.set(dataUrl, ovImg);
          setOverlayCacheVersion((v) => v + 1);
          const aspect = ovImg.naturalWidth / Math.max(1, ovImg.naturalHeight);
          const baseW = 0.28;
          const canvasAspect = canvasDims.width / Math.max(1, canvasDims.height || 1);
          const baseH = Math.min(0.7, (baseW * canvasAspect) / Math.max(0.1, aspect));
          const layer: ImageOverlayLayer = {
            id: makeId("img"),
            kind: "image",
            name: file.name.slice(0, 22),
            visible: true,
            opacity: 1,
            blendMode: "source-over",
            src: dataUrl,
            x: 0.5,
            y: 0.5,
            w: baseW,
            h: baseH,
            rotation: 0,
          };
          const next = { ...snapshotRef.current, layers: [...snapshotRef.current.layers, layer] };
          setSnapshot(next);
          pushHistory(next);
          setSelectedLayerId(layer.id);
          setRightTab("layers");
          setActiveTool("select");
          toast.success(`Added layer "${file.name}"`);
        };
        ovImg.src = dataUrl;
      };
      reader.readAsDataURL(file);
    },
    [canvasDims.height, canvasDims.width, pushHistory],
  );

  const updateLayer = useCallback((id: string, patch: Partial<OverlayLayer>) => {
    setSnapshot((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => (l.id === id ? ({ ...l, ...patch } as OverlayLayer) : l)),
    }));
  }, []);

  const moveLayerOrder = useCallback(
    (id: string, dir: "up" | "down") => {
      const list = [...snapshotRef.current.layers];
      const idx = list.findIndex((l) => l.id === id);
      if (idx === -1) return;
      const targetIdx = dir === "up" ? idx + 1 : idx - 1;
      if (targetIdx < 0 || targetIdx >= list.length) return;
      const [item] = list.splice(idx, 1);
      list.splice(targetIdx, 0, item!);
      const next = { ...snapshotRef.current, layers: list };
      setSnapshot(next);
      pushHistory(next);
    },
    [pushHistory],
  );

  const duplicateLayer = useCallback(
    (id: string) => {
      const orig = snapshotRef.current.layers.find((l) => l.id === id);
      if (!orig) return;
      const copy = {
        ...JSON.parse(JSON.stringify(orig)),
        id: makeId(orig.kind),
        name: `${orig.name} Copy`,
        x: Math.min(0.92, orig.x + 0.04),
        y: Math.min(0.92, orig.y + 0.04),
      } as OverlayLayer;
      const next = { ...snapshotRef.current, layers: [...snapshotRef.current.layers, copy] };
      setSnapshot(next);
      pushHistory(next);
      setSelectedLayerId(copy.id);
    },
    [pushHistory],
  );

  const deleteLayer = useCallback(
    (id: string) => {
      const next = {
        ...snapshotRef.current,
        layers: snapshotRef.current.layers.filter((l) => l.id !== id),
      };
      setSnapshot(next);
      pushHistory(next);
      if (selectedLayerId === id) setSelectedLayerId(null);
    },
    [pushHistory, selectedLayerId],
  );

  // Convert pointer event to normalized 0..1 coordinates on the display canvas
  const getNormalizedCanvasPos = (clientX: number, clientY: number) => {
    const c = displayCanvasRef.current;
    if (!c) return { x: 0.5, y: 0.5 };
    const rect = c.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height))),
    };
  };

  // Canvas pointer handlers (Brush, Eraser, Spot-Blur, Select/Drag Layer, Pan, Text/Shape Click, Eyedropper)
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!sourceImage || !displayCanvasRef.current) return;
    const pos = getNormalizedCanvasPos(e.clientX, e.clientY);

    if (activeTool === "pan") {
      panDragRef.current = { startX: e.clientX, startY: e.clientY, origX: pan.x, origY: pan.y };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (activeTool === "eyedropper") {
      const c = displayCanvasRef.current;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      if (ctx) {
        const px = Math.min(c.width - 1, Math.max(0, Math.floor(pos.x * c.width)));
        const py = Math.min(c.height - 1, Math.max(0, Math.floor(pos.y * c.height)));
        const [r, g, b] = ctx.getImageData(px, py, 1, 1).data;
        const hex = `#${[r, g, b].map((v) => (v ?? 0).toString(16).padStart(2, "0")).join("")}`;
        setSampledColor(hex);
        setBrushColor(hex);
        if (navigator.clipboard) navigator.clipboard.writeText(hex).catch(() => {});
        toast.success(`Sampled ${hex.toUpperCase()} (copied & set as brush color)`);
      }
      return;
    }

    if (activeTool === "text") {
      addTextLayer(pos.x, pos.y);
      return;
    }

    if (activeTool === "shape") {
      addShapeLayer("rounded", pos.x, pos.y);
      return;
    }

    if (activeTool === "brush" || activeTool === "eraser" || activeTool === "spot-blur") {
      const stroke: BrushStroke = {
        id: makeId("stk"),
        mode: activeTool,
        color: brushColor,
        size: brushSize,
        opacity: brushOpacity,
        softness: brushSoftness,
        blendMode: brushBlend,
        points: [pos],
      };
      activeStrokeRef.current = stroke;
      setSnapshot((prev) => ({ ...prev, strokes: [...prev.strokes, stroke] }));
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (activeTool === "select") {
      // Hit-test layers top-to-bottom
      const layers = snapshotRef.current.layers;
      for (let i = layers.length - 1; i >= 0; i--) {
        const l = layers[i]!;
        if (!l.visible) continue;
        const halfW = l.kind === "text" ? 0.16 : Math.max(0.08, l.w / 2);
        const halfH = l.kind === "text" ? 0.08 : Math.max(0.06, l.h / 2);
        if (Math.abs(pos.x - l.x) <= halfW && Math.abs(pos.y - l.y) <= halfH) {
          setSelectedLayerId(l.id);
          setRightTab("layers");
          dragLayerRef.current = {
            id: l.id,
            startClientX: e.clientX,
            startClientY: e.clientY,
            origX: l.x,
            origY: l.y,
          };
          e.currentTarget.setPointerCapture(e.pointerId);
          return;
        }
      }
      setSelectedLayerId(null);
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (panDragRef.current) {
      setPan({
        x: panDragRef.current.origX + (e.clientX - panDragRef.current.startX),
        y: panDragRef.current.origY + (e.clientY - panDragRef.current.startY),
      });
      return;
    }

    if (activeStrokeRef.current) {
      const pos = getNormalizedCanvasPos(e.clientX, e.clientY);
      const st = activeStrokeRef.current;
      const last = st.points[st.points.length - 1];
      if (!last || Math.hypot(pos.x - last.x, pos.y - last.y) > 0.002) {
        st.points = [...st.points, pos];
        setSnapshot((prev) => ({
          ...prev,
          strokes: prev.strokes.map((s) => (s.id === st.id ? { ...st } : s)),
        }));
      }
      return;
    }

    if (dragLayerRef.current && displayCanvasRef.current) {
      const rect = displayCanvasRef.current.getBoundingClientRect();
      const dx = (e.clientX - dragLayerRef.current.startClientX) / Math.max(1, rect.width);
      const dy = (e.clientY - dragLayerRef.current.startClientY) / Math.max(1, rect.height);
      const nx = Math.max(0.02, Math.min(0.98, dragLayerRef.current.origX + dx));
      const ny = Math.max(0.02, Math.min(0.98, dragLayerRef.current.origY + dy));
      updateLayer(dragLayerRef.current.id, { x: nx, y: ny });
    }
  };

  const handleCanvasPointerUp = () => {
    if (panDragRef.current) {
      panDragRef.current = null;
      return;
    }
    if (activeStrokeRef.current) {
      activeStrokeRef.current = null;
      commitCurrentSnapshot();
      return;
    }
    if (dragLayerRef.current) {
      dragLayerRef.current = null;
      commitCurrentSnapshot();
    }
  };

  // Crop overlay dragging
  const startCropDrag = (
    handle: "move" | "nw" | "ne" | "sw" | "se",
    e: React.PointerEvent,
  ) => {
    e.stopPropagation();
    cropDragRef.current = {
      handle,
      startX: e.clientX,
      startY: e.clientY,
      orig: { ...draftCrop },
    };

    const onMove = (ev: PointerEvent) => {
      if (!cropDragRef.current || !displayCanvasRef.current) return;
      const rect = displayCanvasRef.current.getBoundingClientRect();
      const dx = (ev.clientX - cropDragRef.current.startX) / Math.max(1, rect.width);
      const dy = (ev.clientY - cropDragRef.current.startY) / Math.max(1, rect.height);
      const o = cropDragRef.current.orig;
      let { x, y, w, h } = o;

      if (cropDragRef.current.handle === "move") {
        x = Math.max(0, Math.min(1 - w, o.x + dx));
        y = Math.max(0, Math.min(1 - h, o.y + dy));
      } else {
        if (cropDragRef.current.handle.includes("e")) {
          w = Math.max(0.08, Math.min(1 - o.x, o.w + dx));
        }
        if (cropDragRef.current.handle.includes("s")) {
          h = Math.max(0.08, Math.min(1 - o.y, o.h + dy));
        }
        if (cropDragRef.current.handle.includes("w")) {
          const nextX = Math.max(0, Math.min(o.x + o.w - 0.08, o.x + dx));
          w = o.w + (o.x - nextX);
          x = nextX;
        }
        if (cropDragRef.current.handle.includes("n")) {
          const nextY = Math.max(0, Math.min(o.y + o.h - 0.08, o.y + dy));
          h = o.h + (o.y - nextY);
          y = nextY;
        }
        if (cropAspect && rect.width > 0 && rect.height > 0) {
          const canvasRatio = rect.width / rect.height;
          h = Math.min(1 - y, (w * canvasRatio) / cropAspect);
          w = Math.min(1 - x, (h * cropAspect) / canvasRatio);
        }
      }

      setDraftCrop({ x, y, w, h });
    };

    const onUp = () => {
      cropDragRef.current = null;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const applyCropAspect = (ratio: number | null) => {
    setCropAspect(ratio);
    if (!ratio || !displayCanvasRef.current) return;
    const rect = displayCanvasRef.current.getBoundingClientRect();
    const canvasRatio = rect.width / Math.max(1, rect.height);
    let w = 0.8;
    let h = (w * canvasRatio) / ratio;
    if (h > 0.85) {
      h = 0.85;
      w = (h * ratio) / canvasRatio;
    }
    setDraftCrop({ x: (1 - w) / 2, y: (1 - h) / 2, w, h });
  };

  const commitCrop = () => {
    const existing = snapshot.transform.crop || { x: 0, y: 0, w: 1, h: 1 };
    const nextCrop = {
      x: existing.x + draftCrop.x * existing.w,
      y: existing.y + draftCrop.y * existing.h,
      w: draftCrop.w * existing.w,
      h: draftCrop.h * existing.h,
    };
    patchTransform({ crop: nextCrop }, true);
    setDraftCrop({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
    setActiveTool("select");
    toast.success("Crop applied");
  };

  // Auto Enhance
  const handleAutoEnhance = () => {
    if (!sourceImage) return;
    const patch = computeAutoEnhance(sourceImage);
    const next: EditorSnapshot = {
      ...snapshotRef.current,
      adjustments: { ...snapshotRef.current.adjustments, ...patch },
    };
    setSnapshot(next);
    pushHistory(next);
    toast.success("Auto Enhance balanced exposure, contrast & vibrance");
  };

  // Reset all
  const handleResetAll = () => {
    const fresh: EditorSnapshot = {
      adjustments: createDefaultAdjustments(),
      transform: createDefaultTransform(),
      strokes: [],
      layers: [],
      activePreset: "original",
      presetIntensity: 100,
    };
    setSnapshot(fresh);
    pushHistory(fresh);
    setSelectedLayerId(null);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    toast.success("Reset all edits to original");
  };

  // Full-resolution export & clipboard copy
  const renderFullExportCanvas = () => {
    if (!sourceImage) return null;
    const out = document.createElement("canvas");
    renderCompositeCanvas(out, sourceImage, snapshotRef.current, overlayCacheRef.current);
    if (exportScale !== 1) {
      const scaled = document.createElement("canvas");
      scaled.width = Math.max(1, Math.round(out.width * exportScale));
      scaled.height = Math.max(1, Math.round(out.height * exportScale));
      const sctx = scaled.getContext("2d")!;
      sctx.imageSmoothingQuality = "high";
      sctx.drawImage(out, 0, 0, scaled.width, scaled.height);
      return scaled;
    }
    return out;
  };

  const handleDownload = async () => {
    if (!sourceImage) return;
    setIsExporting(true);
    try {
      const canvas = renderFullExportCanvas();
      if (!canvas) return;
      const ext = exportFormat === "image/jpeg" ? "jpg" : exportFormat === "image/webp" ? "webp" : "png";
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, exportFormat, exportFormat === "image/png" ? undefined : exportQuality / 100),
      );
      if (!blob) throw new Error("Export encoding failed");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${sourceName}-bgtools.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${canvas.width}×${canvas.height} ${ext.toUpperCase()} (${(blob.size / 1024).toFixed(0)} KB)`);
    } catch {
      toast.error("Failed to export image.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyClipboard = async () => {
    if (!sourceImage) return;
    try {
      const canvas = renderFullExportCanvas();
      if (!canvas) return;
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob || !navigator.clipboard || typeof ClipboardItem === "undefined") {
        toast.error("Clipboard image copy is not supported in this browser.");
        return;
      }
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      toast.success("Copied full-resolution PNG to clipboard");
    } catch {
      toast.error("Could not copy image to clipboard.");
    }
  };

  const selectedLayer = useMemo(
    () => snapshot.layers.find((l) => l.id === selectedLayerId) || null,
    [snapshot.layers, selectedLayerId],
  );

  const filteredPresets = useMemo(
    () =>
      presetCategory === "All"
        ? STUDIO_PRESETS
        : STUDIO_PRESETS.filter((p) => p.category === presetCategory),
    [presetCategory],
  );

  // Full output dimensions estimate
  const fullOutputDims = useMemo(() => {
    if (!sourceImage) return { w: 0, h: 0 };
    const rot90 = ((snapshot.transform.rotate90 % 360) + 360) % 360;
    const swap = rot90 === 90 || rot90 === 270;
    const fw = swap ? sourceImage.naturalHeight : sourceImage.naturalWidth;
    const fh = swap ? sourceImage.naturalWidth : sourceImage.naturalHeight;
    const crop = snapshot.transform.crop || { x: 0, y: 0, w: 1, h: 1 };
    const ow = Math.round(fw * crop.w * exportScale);
    const oh = Math.round(fh * crop.h * exportScale);
    return { w: ow, h: oh };
  }, [sourceImage, snapshot.transform, exportScale]);

  const toolButtons: Array<{ id: ActiveTool; label: string; keyHint: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "select", label: "Move / Select Layer", keyHint: "V", icon: MousePointer2 },
    { id: "pan", label: "Hand / Pan", keyHint: "H", icon: Hand },
    { id: "crop", label: "Crop & Straighten", keyHint: "C", icon: Crop },
    { id: "brush", label: "Brush Paint", keyHint: "B", icon: Brush },
    { id: "eraser", label: "Eraser", keyHint: "E", icon: Eraser },
    { id: "spot-blur", label: "Spot Privacy Blur", keyHint: "R", icon: Droplet },
    { id: "text", label: "Add Text Layer", keyHint: "T", icon: Type },
    { id: "shape", label: "Add Shape / Arrow", keyHint: "U", icon: Square },
    { id: "eyedropper", label: "Eyedropper Color Sampler", keyHint: "I", icon: Pipette },
  ];

  // Hidden file inputs
  const hiddenInputs = (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) loadImageFile(f);
          e.target.value = "";
        }}
      />
      <input
        ref={overlayInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleAddImageOverlay(f);
          e.target.value = "";
        }}
      />
    </>
  );

  /* ------------------------------------------------------------------------ */
  /*  Empty State: Studio Dropzone                                            */
  /* ------------------------------------------------------------------------ */
  if (!sourceImage) {
    return (
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingFile(true);
        }}
        onDragLeave={() => setIsDraggingFile(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDraggingFile(false);
          const f = e.dataTransfer.files?.[0];
          if (f) loadImageFile(f);
        }}
        className={`w-full rounded-3xl border-2 border-dashed transition-all p-8 sm:p-14 text-center ${
          isDraggingFile
            ? "border-accent bg-accent/10 scale-[1.005]"
            : "border-border bg-card/60 hover:border-accent/50"
        }`}
      >
        {hiddenInputs}
        <div className="mx-auto max-w-2xl space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/10 text-accent border border-accent/20 shadow-sm">
            <SlidersHorizontal className="h-8 w-8" />
          </div>

          <div className="space-y-2">
            <p className="font-display text-2xl sm:text-3xl font-bold text-foreground">
              Drop a photo to open the Pro Photo Editor Studio
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Full Photoshop-style workspace in your browser: RGB Tone Curves, Exposure/Highlights/Shadows, 16 Film &amp; Studio LUT Presets, Layers &amp; 11 Blend Modes, Brush/Eraser/Spot-Blur, Text &amp; Shapes, Duotone, Chromatic Aberration, Crop &amp; Straighten, and Live Histogram.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-2xl bg-foreground px-7 py-3.5 text-sm font-bold text-background shadow-lg hover:opacity-90 transition-all cursor-pointer"
            >
              <Upload className="h-4 w-4" />
              <span>Select Photo (PNG, JPG, WebP)</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-2 text-[11px] text-muted-foreground">
            {[
              "RGB Tone Curves",
              "Layers & Blend Modes",
              "16 Film Presets",
              "Brush & Spot Blur",
              "Split Before/After",
              "Live Histogram",
              "100% Browser Private",
            ].map((pill) => (
              <span
                key={pill}
                className="rounded-full border border-border bg-background/80 px-3 py-1 font-medium"
              >
                {pill}
              </span>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Tip: You can also press <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px]">Ctrl+V</kbd> anywhere to paste an image directly from your clipboard.
          </p>
        </div>
      </div>
    );
  }

  /* ------------------------------------------------------------------------ */
  /*  Active Photoshop-Grade Studio Layout (Full-Screen or Embedded)          */
  /* ------------------------------------------------------------------------ */
  return (
    <div
      ref={studioRootRef}
      className={
        isFullscreen
          ? "fixed inset-0 z-[100] h-[100dvh] w-screen bg-card flex flex-col overflow-hidden"
          : "w-full rounded-3xl border border-border bg-card shadow-xl overflow-hidden flex flex-col"
      }
    >
      {hiddenInputs}

      {/* TOP STUDIO TOOLBAR (single compact row on mobile, full 3-group bar on desktop) */}
      <div className="shrink-0 flex items-center justify-between gap-1.5 sm:gap-2 border-b border-border bg-secondary/40 px-2 py-1.5 sm:px-4 sm:py-2 overflow-x-auto scrollbar-none">
        {/* Left: Brand (in Fullscreen) + File + Undo/Redo + Quick Enhance */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {isFullscreen && (
            <div className="hidden lg:flex items-center gap-1.5 pr-2 mr-1 border-r border-border">
              <span className="font-display text-sm font-black tracking-tight text-foreground">
                bg<span className="text-accent">.</span>
              </span>
              <span className="text-[11px] font-bold text-muted-foreground">Photo Studio</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg sm:rounded-xl border border-border bg-card px-2 py-1.5 sm:px-3 text-xs font-semibold hover:border-accent/50 cursor-pointer"
            title="Open another photo"
          >
            <Upload className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Open</span>
          </button>

          <button
            type="button"
            onClick={undo}
            disabled={historyIndex <= 0}
            className="rounded-lg sm:rounded-xl border border-border bg-card p-1.5 text-foreground disabled:opacity-35 hover:border-accent/50 cursor-pointer disabled:cursor-not-allowed"
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
          >
            <Undo2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={historyIndex >= history.length - 1}
            className="rounded-lg sm:rounded-xl border border-border bg-card p-1.5 text-foreground disabled:opacity-35 hover:border-accent/50 cursor-pointer disabled:cursor-not-allowed"
            title="Redo (Ctrl+Shift+Z)"
            aria-label="Redo"
          >
            <Redo2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>

          <button
            type="button"
            onClick={handleAutoEnhance}
            className="inline-flex items-center gap-1 rounded-lg sm:rounded-xl bg-accent/15 border border-accent/30 text-accent px-2 py-1.5 sm:px-3 text-xs font-bold hover:bg-accent/25 transition-colors cursor-pointer"
            title="Auto-balance exposure, contrast & vibrance from histogram"
          >
            <Wand2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Auto Enhance</span>
          </button>

          <button
            type="button"
            onClick={handleResetAll}
            className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
            title="Reset all adjustments, crops, strokes, and layers"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Reset</span>
          </button>
        </div>

        {/* Center: Zoom & Before/After Compare */}
        <div className="hidden md:flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.25, Number((z - 0.25).toFixed(2))))}
            className="rounded-lg border border-border bg-card p-1.5 hover:border-accent/50 cursor-pointer"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            className="rounded-lg border border-border bg-card px-2 py-1 text-[11px] font-mono font-bold tabular-nums hover:border-accent/50 cursor-pointer"
            title="Reset zoom to Fit (0)"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(4, Number((z + 0.25).toFixed(2))))}
            className="rounded-lg border border-border bg-card p-1.5 hover:border-accent/50 cursor-pointer"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>

          <div className="h-5 w-px bg-border mx-0.5" />

          <button
            type="button"
            onClick={() => setCompareSplit((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              compareSplit
                ? "border-accent bg-accent text-white"
                : "border-border bg-card text-foreground hover:border-accent/50"
            }`}
            title="Toggle Split Before / After Wipe"
          >
            <SplitSquareHorizontal className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Split</span>
          </button>

          <button
            type="button"
            onMouseDown={() => setHoldingCompare(true)}
            onMouseUp={() => setHoldingCompare(false)}
            onMouseLeave={() => setHoldingCompare(false)}
            onTouchStart={() => setHoldingCompare(true)}
            onTouchEnd={() => setHoldingCompare(false)}
            className="rounded-xl border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer select-none"
            title="Press & hold to view original photo"
          >
            Before
          </button>
        </div>

        {/* Right: Split (mobile) + Quick Export & Fullscreen */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setCompareSplit((v) => !v)}
            className={`md:hidden inline-flex items-center rounded-lg border p-1.5 text-xs font-semibold cursor-pointer ${
              compareSplit
                ? "border-accent bg-accent text-white"
                : "border-border bg-card text-foreground"
            }`}
            title="Split Before / After"
            aria-label="Split Before and After"
          >
            <SplitSquareHorizontal className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleCopyClipboard}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-2.5 py-1.5 text-xs font-semibold hover:border-accent/50 cursor-pointer"
            title="Copy PNG to clipboard"
          >
            <Copy className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Copy</span>
          </button>
          <button
            type="button"
            onClick={() => setShowExportPanel((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg sm:rounded-xl border px-2 py-1.5 sm:px-3 text-xs font-semibold cursor-pointer ${
              showExportPanel
                ? "border-accent bg-accent/10 text-accent"
                : "border-border bg-card hover:border-accent/50"
            }`}
          >
            <span>Format</span>
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={handleDownload}
            className="inline-flex items-center gap-1 sm:gap-1.5 rounded-lg sm:rounded-xl bg-foreground px-2.5 py-1.5 sm:px-4 text-xs font-bold text-background shadow-md hover:opacity-90 transition-all cursor-pointer disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{isExporting ? "..." : "Export"}</span>
          </button>

          <button
            type="button"
            onClick={toggleNativeFullscreen}
            className="hidden sm:inline-flex rounded-xl border border-border bg-card p-1.5 text-muted-foreground hover:text-foreground hover:border-accent/50 cursor-pointer"
            title={isNativeFullscreen ? "Exit browser fullscreen" : "True monitor fullscreen (hide browser bar)"}
            aria-label="Toggle browser fullscreen"
          >
            <Maximize className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (isFullscreen && document.fullscreenElement && document.exitFullscreen) {
                document.exitFullscreen().catch(() => {});
              }
              setIsFullscreen((v) => !v);
            }}
            className={`inline-flex items-center gap-1 rounded-lg sm:rounded-xl border px-2 py-1.5 sm:px-2.5 text-xs font-semibold cursor-pointer ${
              isFullscreen
                ? "border-border bg-card text-foreground hover:border-destructive/50 hover:text-destructive"
                : "border-accent/40 bg-accent/10 text-accent hover:bg-accent/20"
            }`}
            title={isFullscreen ? "Exit Full-Screen Studio (Esc)" : "Expand Full-Screen Studio (F)"}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Exit</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Full Screen</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* EXPORT OPTIONS BAR (when toggled) */}
      {showExportPanel && (
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-accent/5 px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 font-semibold">
              <span className="text-muted-foreground">Format:</span>
              <select
                value={exportFormat}
                onChange={(e) => setExportFormat(e.target.value as typeof exportFormat)}
                className="rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-semibold"
              >
                <option value="image/png">PNG (Lossless)</option>
                <option value="image/jpeg">JPEG (Photo)</option>
                <option value="image/webp">WebP (Modern)</option>
              </select>
            </label>

            {exportFormat !== "image/png" && (
              <label className="flex items-center gap-2 font-semibold">
                <span className="text-muted-foreground">Quality: {exportQuality}%</span>
                <input
                  type="range"
                  min={20}
                  max={100}
                  value={exportQuality}
                  onChange={(e) => setExportQuality(Number(e.target.value))}
                  className="w-24 accent-accent"
                />
              </label>
            )}

            <label className="flex items-center gap-2 font-semibold">
              <span className="text-muted-foreground">Scale:</span>
              <select
                value={exportScale}
                onChange={(e) => setExportScale(Number(e.target.value))}
                className="rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-semibold"
              >
                <option value={0.5}>0.5x</option>
                <option value={1}>1x (Original)</option>
                <option value={1.5}>1.5x</option>
                <option value={2}>2x Hi-Res</option>
              </select>
            </label>
          </div>

          <div className="flex items-center gap-3 font-mono text-[11px] text-muted-foreground">
            <span>
              Output: <strong className="text-foreground">{fullOutputDims.w}×{fullOutputDims.h} px</strong>
            </span>
            <button
              type="button"
              onClick={() => setShowExportPanel(false)}
              className="text-muted-foreground hover:text-foreground cursor-pointer"
              aria-label="Close export options"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* CONTEXTUAL TOOL OPTIONS BAR (Crop / Brush / Eraser / Spot Blur / Eyedropper) */}
      {(activeTool === "crop" ||
        activeTool === "brush" ||
        activeTool === "eraser" ||
        activeTool === "spot-blur" ||
        activeTool === "eyedropper") && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-2 text-xs">
          {activeTool === "crop" ? (
            <>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-bold text-muted-foreground mr-1">Ratio:</span>
                {CROP_RATIOS.map((r) => (
                  <button
                    key={r.label}
                    type="button"
                    onClick={() => applyCropAspect(r.ratio)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer border ${
                      cropAspect === r.ratio
                        ? "border-accent bg-accent text-white"
                        : "border-border bg-secondary/40 text-foreground hover:border-accent/50"
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
                <div className="h-4 w-px bg-border mx-1" />
                <button
                  type="button"
                  onClick={() => patchTransform({ rotate90: (snapshot.transform.rotate90 + 270) % 360 })}
                  className="rounded-lg border border-border bg-secondary/40 p-1.5 hover:border-accent/50 cursor-pointer"
                  title="Rotate 90° Left"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => patchTransform({ rotate90: (snapshot.transform.rotate90 + 90) % 360 })}
                  className="rounded-lg border border-border bg-secondary/40 p-1.5 hover:border-accent/50 cursor-pointer"
                  title="Rotate 90° Right"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => patchTransform({ flipH: !snapshot.transform.flipH })}
                  className="rounded-lg border border-border bg-secondary/40 p-1.5 hover:border-accent/50 cursor-pointer"
                  title="Flip Horizontal"
                >
                  <FlipHorizontal2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => patchTransform({ flipV: !snapshot.transform.flipV })}
                  className="rounded-lg border border-border bg-secondary/40 p-1.5 hover:border-accent/50 cursor-pointer"
                  title="Flip Vertical"
                >
                  <FlipVertical2 className="h-3.5 w-3.5" />
                </button>
                <div className="flex items-center gap-2 ml-2">
                  <span className="text-[11px] text-muted-foreground">Straighten:</span>
                  <input
                    type="range"
                    min={-45}
                    max={45}
                    step={0.5}
                    value={snapshot.transform.straighten}
                    onChange={(e) => patchTransform({ straighten: parseFloat(e.target.value) }, false)}
                    onMouseUp={() => commitCurrentSnapshot()}
                    className="w-24 accent-accent"
                  />
                  <span className="font-mono text-[10px] w-9">{snapshot.transform.straighten.toFixed(1)}°</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {snapshot.transform.crop && (
                  <button
                    type="button"
                    onClick={() => patchTransform({ crop: null }, true)}
                    className="rounded-lg border border-border px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    Uncrop
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveTool("select")}
                  className="rounded-lg border border-border px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={commitCrop}
                  className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1 text-[11px] font-bold text-white cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  Apply Crop
                </button>
              </div>
            </>
          ) : activeTool === "eyedropper" ? (
            <div className="flex items-center gap-3">
              <span className="font-semibold text-muted-foreground">
                Click any pixel on the canvas to sample its exact color:
              </span>
              {sampledColor && (
                <span className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/40 px-3 py-1 font-mono text-xs font-bold">
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-border"
                    style={{ backgroundColor: sampledColor }}
                  />
                  {sampledColor.toUpperCase()}
                </span>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-4 w-full">
              <span className="font-bold uppercase tracking-wider text-[11px] text-accent">
                {activeTool === "brush"
                  ? "Brush Tool"
                  : activeTool === "eraser"
                    ? "Paint Eraser"
                    : "Spot Privacy Blur"}
              </span>
              <label className="flex items-center gap-2">
                <span className="text-muted-foreground">Size {brushSize}px</span>
                <input
                  type="range"
                  min={4}
                  max={140}
                  value={brushSize}
                  onChange={(e) => setBrushSize(Number(e.target.value))}
                  className="w-24 accent-accent"
                />
              </label>
              {activeTool === "brush" && (
                <>
                  <label className="flex items-center gap-1.5">
                    <span className="text-muted-foreground">Color</span>
                    <input
                      type="color"
                      value={brushColor}
                      onChange={(e) => setBrushColor(e.target.value)}
                      className="h-6 w-8 rounded border border-border cursor-pointer"
                    />
                  </label>
                  <div className="hidden md:flex items-center gap-1">
                    {QUICK_COLORS.slice(0, 7).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setBrushColor(c)}
                        className={`h-4 w-4 rounded-full border cursor-pointer ${
                          brushColor.toLowerCase() === c ? "ring-2 ring-accent border-white" : "border-border"
                        }`}
                        style={{ backgroundColor: c }}
                        aria-label={`Set brush color ${c}`}
                      />
                    ))}
                  </div>
                  <label className="flex items-center gap-2">
                    <span className="text-muted-foreground">Opacity {Math.round(brushOpacity * 100)}%</span>
                    <input
                      type="range"
                      min={0.05}
                      max={1}
                      step={0.05}
                      value={brushOpacity}
                      onChange={(e) => setBrushOpacity(parseFloat(e.target.value))}
                      className="w-20 accent-accent"
                    />
                  </label>
                  <label className="flex items-center gap-2">
                    <span className="text-muted-foreground">Softness</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={brushSoftness}
                      onChange={(e) => setBrushSoftness(parseFloat(e.target.value))}
                      className="w-20 accent-accent"
                    />
                  </label>
                  <select
                    value={brushBlend}
                    onChange={(e) => setBrushBlend(e.target.value as BlendMode)}
                    className="rounded-lg border border-border bg-secondary/40 px-2 py-1 text-[11px] font-semibold"
                  >
                    {BLEND_MODES.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </>
              )}
              {snapshot.strokes.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const next = { ...snapshotRef.current, strokes: [] };
                    setSnapshot(next);
                    pushHistory(next);
                    toast.success("Cleared all brush & blur strokes");
                  }}
                  className="ml-auto rounded-lg border border-border px-2.5 py-1 text-[11px] font-semibold text-muted-foreground hover:text-destructive cursor-pointer"
                >
                  Clear Strokes ({snapshot.strokes.length})
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* MAIN WORKSPACE: Responsive Mobile Flex Column -> Desktop 3-Column Photoshop Grid */}
      <div
        className={
          isFullscreen
            ? "flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-[60px_1fr_380px] overflow-hidden"
            : "flex flex-col lg:grid lg:grid-cols-[58px_1fr_360px] lg:min-h-[680px]"
        }
      >
        {/* LEFT PHOTOSHOP TOOL RAIL (compact horizontal strip on mobile) */}
        <aside className="shrink-0 flex lg:flex-col items-center justify-start gap-1 lg:gap-1.5 border-b lg:border-b-0 lg:border-r border-border bg-secondary/30 px-2 py-1.5 lg:p-2 overflow-x-auto lg:overflow-visible scrollbar-none">
          {toolButtons.map((t) => {
            const Icon = t.icon;
            const isActive = activeTool === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setActiveTool(t.id);
                  if (t.id === "crop" || t.id === "brush" || t.id === "eraser" || t.id === "spot-blur") {
                    setMobilePanelOpen(false);
                  }
                  if (t.id === "text") toast.info("Tap anywhere on the photo to place a text layer");
                  if (t.id === "shape") toast.info("Tap anywhere on the photo to place a shape layer");
                }}
                title={`${t.label} (${t.keyHint})`}
                aria-label={t.label}
                className={`relative flex h-8 w-8 lg:h-10 lg:w-10 shrink-0 items-center justify-center rounded-lg lg:rounded-xl transition-all cursor-pointer ${
                  isActive
                    ? "bg-accent text-white shadow-md"
                    : "text-muted-foreground hover:bg-card hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden lg:block absolute bottom-0.5 right-1 text-[8px] font-mono opacity-65">
                  {t.keyHint}
                </span>
              </button>
            );
          })}

          <div className="h-5 w-px lg:h-px lg:w-6 bg-border mx-0.5 lg:my-1 shrink-0" />

          <button
            type="button"
            onClick={() => overlayInputRef.current?.click()}
            title="Add Overlay Image / Logo Layer"
            aria-label="Add Overlay Image Layer"
            className="flex h-8 w-8 lg:h-10 lg:w-10 shrink-0 items-center justify-center rounded-lg lg:rounded-xl text-muted-foreground hover:bg-card hover:text-foreground transition-all cursor-pointer"
          >
            <ImagePlus className="h-4 w-4" />
          </button>
        </aside>

        {/* CENTER INTERACTIVE CANVAS VIEWPORT */}
        <div
          className={`relative flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden bg-zinc-900/95 dark:bg-zinc-950 p-3 sm:p-5 select-none ${
            isFullscreen ? "lg:h-full" : "min-h-[340px] lg:min-h-[680px]"
          }`}
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.06) 1px, transparent 0)",
            backgroundSize: "18px 18px",
          }}
        >
          <div
            className="relative inline-flex max-h-full max-w-full items-center justify-center shadow-2xl transition-transform duration-75"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: "center center",
              backgroundImage:
                "linear-gradient(45deg, #27272a 25%, transparent 25%), linear-gradient(-45deg, #27272a 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #27272a 75%), linear-gradient(-45deg, transparent 75%, #27272a 75%)",
              backgroundSize: "16px 16px",
              backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0",
              backgroundColor: "#18181b",
            }}
          >
            {/* Processed Live Canvas */}
            <canvas
              ref={displayCanvasRef}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              className={`block max-w-full w-auto h-auto object-contain touch-none ${
                isFullscreen
                  ? mobilePanelOpen
                    ? "max-h-[42dvh] lg:max-h-[calc(100dvh-132px)]"
                    : "max-h-[calc(100dvh-160px)] lg:max-h-[calc(100dvh-132px)]"
                  : "max-h-[55dvh] lg:max-h-[600px]"
              } ${
                activeTool === "pan"
                  ? "cursor-grab active:cursor-grabbing"
                  : activeTool === "brush" || activeTool === "eraser" || activeTool === "spot-blur" || activeTool === "eyedropper"
                    ? "cursor-crosshair"
                    : activeTool === "text"
                      ? "cursor-text"
                      : "cursor-default"
              }`}
            />

            {/* Original Reference Canvas (for Split Before/After & Hold-to-Compare) */}
            <canvas
              ref={originalCanvasRef}
              className="pointer-events-none absolute inset-0 w-full h-full"
              style={{
                opacity: holdingCompare || compareSplit ? 1 : 0,
                clipPath: holdingCompare
                  ? "inset(0 0 0 0)"
                  : compareSplit
                    ? `inset(0 ${100 - splitPos}% 0 0)`
                    : "inset(0 100% 0 0)",
              }}
            />

            {/* Split Comparison Handle */}
            {compareSplit && !holdingCompare && (
              <>
                <div
                  className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_12px_rgba(0,0,0,0.85)]"
                  style={{ left: `${splitPos}%` }}
                />
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={splitPos}
                  onChange={(e) => setSplitPos(Number(e.target.value))}
                  aria-label="Before and after split position"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
                />
                <span className="pointer-events-none absolute top-2 left-2 rounded-full bg-black/70 px-2.5 py-0.5 text-[10px] font-bold text-white">
                  BEFORE
                </span>
                <span className="pointer-events-none absolute top-2 right-2 rounded-full bg-accent px-2.5 py-0.5 text-[10px] font-bold text-white">
                  AFTER
                </span>
              </>
            )}

            {/* Selected Layer Bounding Indicator */}
            {selectedLayer && selectedLayer.visible && activeTool === "select" && !compareSplit && (
              <div
                className="pointer-events-none absolute border-2 border-accent border-dashed rounded-md shadow-[0_0_0_1px_rgba(0,0,0,0.5)]"
                style={{
                  left: `${(selectedLayer.x - (selectedLayer.kind === "text" ? 0.14 : selectedLayer.w / 2)) * 100}%`,
                  top: `${(selectedLayer.y - (selectedLayer.kind === "text" ? 0.06 : selectedLayer.h / 2)) * 100}%`,
                  width: `${(selectedLayer.kind === "text" ? 0.28 : selectedLayer.w) * 100}%`,
                  height: `${(selectedLayer.kind === "text" ? 0.12 : selectedLayer.h) * 100}%`,
                }}
              >
                <span className="absolute -top-5 left-0 rounded bg-accent px-1.5 py-0.5 text-[9px] font-bold text-white whitespace-nowrap">
                  {selectedLayer.name} (drag to move)
                </span>
              </div>
            )}

            {/* Interactive Crop Box with Rule-of-Thirds Grid */}
            {activeTool === "crop" && (
              <div className="absolute inset-0 bg-black/55">
                <div
                  onPointerDown={(e) => startCropDrag("move", e)}
                  className="absolute border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] cursor-move"
                  style={{
                    left: `${draftCrop.x * 100}%`,
                    top: `${draftCrop.y * 100}%`,
                    width: `${draftCrop.w * 100}%`,
                    height: `${draftCrop.h * 100}%`,
                  }}
                >
                  {/* Rule of thirds grid */}
                  <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                    {Array.from({ length: 9 }).map((_, idx) => (
                      <div key={idx} className="border border-white/25" />
                    ))}
                  </div>
                  {/* Corner handles */}
                  {(["nw", "ne", "sw", "se"] as const).map((corner) => (
                    <div
                      key={corner}
                      onPointerDown={(e) => startCropDrag(corner, e)}
                      className={`absolute h-4 w-4 rounded-sm bg-accent border-2 border-white shadow ${
                        corner === "nw"
                          ? "-left-2 -top-2 cursor-nwse-resize"
                          : corner === "ne"
                            ? "-right-2 -top-2 cursor-nesw-resize"
                            : corner === "sw"
                              ? "-left-2 -bottom-2 cursor-nesw-resize"
                              : "-right-2 -bottom-2 cursor-nwse-resize"
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Bottom-left live dimensions & active tool HUD */}
          <div className="pointer-events-none absolute bottom-2 left-2 sm:bottom-3 sm:left-3 flex items-center gap-1.5 sm:gap-2 rounded-full bg-black/70 backdrop-blur-md px-2.5 py-1 text-[10px] font-mono text-zinc-200 border border-white/10">
            <span>{fullOutputDims.w}×{fullOutputDims.h}</span>
            <span className="text-zinc-500">|</span>
            <span>{snapshot.layers.length}L</span>
            {snapshot.activePreset !== "original" && (
              <>
                <span className="text-zinc-500">|</span>
                <span className="text-accent font-bold truncate max-w-[95px] sm:max-w-none">
                  {STUDIO_PRESETS.find((p) => p.id === snapshot.activePreset)?.name}
                </span>
              </>
            )}
          </div>

          {/* Mobile quick Before + Reset pills (bottom-right of canvas) */}
          <div className="lg:hidden absolute bottom-2 right-2 flex items-center gap-1.5">
            <button
              type="button"
              onTouchStart={() => setHoldingCompare(true)}
              onTouchEnd={() => setHoldingCompare(false)}
              onMouseDown={() => setHoldingCompare(true)}
              onMouseUp={() => setHoldingCompare(false)}
              onMouseLeave={() => setHoldingCompare(false)}
              className="rounded-full bg-black/75 border border-white/15 px-2.5 py-1 text-[10px] font-bold text-white select-none cursor-pointer"
            >
              Hold Before
            </button>
            <button
              type="button"
              onClick={handleResetAll}
              className="rounded-full bg-black/75 border border-white/15 p-1.5 text-zinc-200 cursor-pointer"
              aria-label="Reset all edits"
              title="Reset all"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* RIGHT INSPECTOR (Desktop Side Panel / Mobile Collapsible Bottom Drawer) */}
        <aside
          className={`shrink-0 flex flex-col border-t lg:border-t-0 lg:border-l border-border bg-card transition-all ${
            isFullscreen
              ? `${mobilePanelOpen ? "h-[38dvh]" : "h-auto"} lg:h-full lg:min-h-0 overflow-hidden`
              : `${mobilePanelOpen ? "max-h-[420px]" : "h-auto"} lg:max-h-[720px]`
          }`}
        >
          {/* Inspector Tabs + Mobile Collapse Toggle */}
          <div className="shrink-0 flex items-center border-b border-border bg-secondary/30 p-1 gap-1">
            <div className="flex-1 grid grid-cols-4 gap-1">
              {(
                [
                  { id: "adjust", label: "Adjust", icon: SunMedium },
                  { id: "presets", label: "Presets", icon: Sparkles },
                  { id: "effects", label: "Effects", icon: Palette },
                  { id: "layers", label: `Layers${snapshot.layers.length ? ` (${snapshot.layers.length})` : ""}`, icon: Layers },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = rightTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setRightTab(tab.id);
                      setMobilePanelOpen(true);
                    }}
                    className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 lg:py-2 text-[10px] font-bold transition-all cursor-pointer ${
                      active && mobilePanelOpen
                        ? "bg-card text-foreground shadow-xs border border-border"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Icon className={`h-3.5 w-3.5 ${active ? "text-accent" : ""}`} />
                    <span className="truncate max-w-full px-0.5">{tab.label}</span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setMobilePanelOpen((v) => !v)}
              className="lg:hidden shrink-0 flex flex-col items-center justify-center rounded-xl border border-border bg-card px-2.5 py-2 text-[10px] font-bold text-muted-foreground hover:text-foreground cursor-pointer"
              aria-label={mobilePanelOpen ? "Collapse settings panel" : "Expand settings panel"}
              title={mobilePanelOpen ? "Hide panel for full photo view" : "Show settings panel"}
            >
              <span>{mobilePanelOpen ? "▾" : "▴"}</span>
            </button>
          </div>

          {/* Scrollable Inspector Body (collapsible on mobile, always open on desktop) */}
          <div
            className={`${
              mobilePanelOpen ? "block" : "hidden lg:block"
            } flex-1 min-h-0 overflow-y-auto p-3 lg:p-3.5 space-y-3.5`}
          >
            {/* Live Histogram (Desktop always visible; hidden on compact mobile drawer to save space) */}
            {(rightTab === "adjust" || rightTab === "presets") && (
              <div className="hidden lg:block">
                <HistogramWidget data={histogram} />
              </div>
            )}

            {/* ==================== TAB 1: ADJUST ==================== */}
            {rightTab === "adjust" && (
              <div className="space-y-4">
                {/* LIGHT */}
                <details open className="group rounded-2xl border border-border bg-secondary/20 p-3">
                  <summary className="cursor-pointer list-none flex items-center justify-between text-xs font-bold uppercase tracking-wider text-foreground">
                    <span>Light &amp; Exposure</span>
                    <span className="text-muted-foreground group-open:rotate-180 transition-transform">▾</span>
                  </summary>
                  <div className="mt-3 space-y-2.5">
                    <ProSlider label="Exposure" value={snapshot.adjustments.exposure} min={-100} max={100} onChange={(v) => patchAdjustments({ exposure: v })} onCommit={commitCurrentSnapshot} />
                    <ProSlider label="Brightness" value={snapshot.adjustments.brightness} min={-100} max={100} onChange={(v) => patchAdjustments({ brightness: v })} onCommit={commitCurrentSnapshot} />
                    <ProSlider label="Contrast" value={snapshot.adjustments.contrast} min={-100} max={100} onChange={(v) => patchAdjustments({ contrast: v })} onCommit={commitCurrentSnapshot} />
                    <ProSlider label="Highlights" value={snapshot.adjustments.highlights} min={-100} max={100} onChange={(v) => patchAdjustments({ highlights: v })} onCommit={commitCurrentSnapshot} />
                    <ProSlider label="Shadows" value={snapshot.adjustments.shadows} min={-100} max={100} onChange={(v) => patchAdjustments({ shadows: v })} onCommit={commitCurrentSnapshot} />
                    <ProSlider label="Whites" value={snapshot.adjustments.whites} min={-100} max={100} onChange={(v) => patchAdjustments({ whites: v })} onCommit={commitCurrentSnapshot} />
                    <ProSlider label="Blacks" value={snapshot.adjustments.blacks} min={-100} max={100} onChange={(v) => patchAdjustments({ blacks: v })} onCommit={commitCurrentSnapshot} />
                    <ProSlider label="Matte Fade" value={snapshot.adjustments.fade} min={0} max={100} onChange={(v) => patchAdjustments({ fade: v })} onCommit={commitCurrentSnapshot} />
                  </div>
                </details>

                {/* COLOR */}
                <details open className="group rounded-2xl border border-border bg-secondary/20 p-3">
                  <summary className="cursor-pointer list-none flex items-center justify-between text-xs font-bold uppercase tracking-wider text-foreground">
                    <span>Color &amp; White Balance</span>
                    <span className="text-muted-foreground group-open:rotate-180 transition-transform">▾</span>
                  </summary>
                  <div className="mt-3 space-y-2.5">
                    <ProSlider label="Temperature" value={snapshot.adjustments.temperature} min={-100} max={100} onChange={(v) => patchAdjustments({ temperature: v })} onCommit={commitCurrentSnapshot} />
                    <ProSlider label="Tint (Green / Magenta)" value={snapshot.adjustments.tint} min={-100} max={100} onChange={(v) => patchAdjustments({ tint: v })} onCommit={commitCurrentSnapshot} />
                    <ProSlider label="Vibrance" value={snapshot.adjustments.vibrance} min={-100} max={100} onChange={(v) => patchAdjustments({ vibrance: v })} onCommit={commitCurrentSnapshot} />
                    <ProSlider label="Saturation" value={snapshot.adjustments.saturation} min={-100} max={100} onChange={(v) => patchAdjustments({ saturation: v })} onCommit={commitCurrentSnapshot} />
                    <ProSlider label="Hue Shift" value={snapshot.adjustments.hue} min={-180} max={180} unit="°" onChange={(v) => patchAdjustments({ hue: v })} onCommit={commitCurrentSnapshot} />
                    <ProSlider label="Black & White" value={snapshot.adjustments.grayscale} min={0} max={100} unit="%" onChange={(v) => patchAdjustments({ grayscale: v })} onCommit={commitCurrentSnapshot} />
                    <ProSlider label="Sepia" value={snapshot.adjustments.sepia} min={0} max={100} unit="%" onChange={(v) => patchAdjustments({ sepia: v })} onCommit={commitCurrentSnapshot} />
                  </div>
                </details>

                {/* INTERACTIVE TONE CURVES */}
                <ToneCurveEditor
                  curves={snapshot.adjustments.curves}
                  onChange={(curves) => patchAdjustments({ curves })}
                  onCommit={commitCurrentSnapshot}
                />

                {/* DETAIL & OPTICS */}
                <details open className="group rounded-2xl border border-border bg-secondary/20 p-3">
                  <summary className="cursor-pointer list-none flex items-center justify-between text-xs font-bold uppercase tracking-wider text-foreground">
                    <span>Detail, Optics &amp; Grain</span>
                    <span className="text-muted-foreground group-open:rotate-180 transition-transform">▾</span>
                  </summary>
                  <div className="mt-3 space-y-2.5">
                    <ProSlider label="Clarity" value={snapshot.adjustments.clarity} min={-100} max={100} onChange={(v) => patchAdjustments({ clarity: v })} onCommit={commitCurrentSnapshot} />
                    <ProSlider label="Sharpen (Unsharp Mask)" value={snapshot.adjustments.sharpen} min={0} max={100} onChange={(v) => patchAdjustments({ sharpen: v })} onCommit={commitCurrentSnapshot} />
                    <ProSlider label="Gaussian Blur" value={snapshot.adjustments.blur} min={0} max={30} onChange={(v) => patchAdjustments({ blur: v })} onCommit={commitCurrentSnapshot} />
                    <ProSlider label="Vignette" value={snapshot.adjustments.vignette} min={-100} max={100} onChange={(v) => patchAdjustments({ vignette: v })} onCommit={commitCurrentSnapshot} />
                    <ProSlider label="Film Grain" value={snapshot.adjustments.grain} min={0} max={100} onChange={(v) => patchAdjustments({ grain: v })} onCommit={commitCurrentSnapshot} />
                  </div>
                </details>

                {/* SPLIT TONING */}
                <details open className="group rounded-2xl border border-border bg-secondary/20 p-3">
                  <summary className="cursor-pointer list-none flex items-center justify-between text-xs font-bold uppercase tracking-wider text-foreground">
                    <span>Color Grading / Split Tone</span>
                    <span className="text-muted-foreground group-open:rotate-180 transition-transform">▾</span>
                  </summary>
                  <div className="mt-3 space-y-3">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-muted-foreground">Shadows Tint</span>
                      <input
                        type="color"
                        value={snapshot.adjustments.shadowTintColor}
                        onChange={(e) => patchAdjustments({ shadowTintColor: e.target.value })}
                        className="h-6 w-8 rounded border border-border cursor-pointer"
                      />
                    </div>
                    <ProSlider label="Shadows Strength" value={snapshot.adjustments.shadowTintAmount} min={0} max={100} unit="%" onChange={(v) => patchAdjustments({ shadowTintAmount: v })} onCommit={commitCurrentSnapshot} />
                    <div className="flex items-center justify-between text-[11px] pt-1">
                      <span className="font-medium text-muted-foreground">Highlights Tint</span>
                      <input
                        type="color"
                        value={snapshot.adjustments.highlightTintColor}
                        onChange={(e) => patchAdjustments({ highlightTintColor: e.target.value })}
                        className="h-6 w-8 rounded border border-border cursor-pointer"
                      />
                    </div>
                    <ProSlider label="Highlights Strength" value={snapshot.adjustments.highlightTintAmount} min={0} max={100} unit="%" onChange={(v) => patchAdjustments({ highlightTintAmount: v })} onCommit={commitCurrentSnapshot} />
                  </div>
                </details>

                {/* TRANSFORM & ORIENTATION */}
                <details open className="group rounded-2xl border border-border bg-secondary/20 p-3">
                  <summary className="cursor-pointer list-none flex items-center justify-between text-xs font-bold uppercase tracking-wider text-foreground">
                    <span>Transform &amp; Orientation</span>
                    <span className="text-muted-foreground group-open:rotate-180 transition-transform">▾</span>
                  </summary>
                  <div className="mt-3 space-y-3">
                    <div className="grid grid-cols-4 gap-1.5">
                      <button
                        type="button"
                        onClick={() => patchTransform({ rotate90: (snapshot.transform.rotate90 + 270) % 360 })}
                        className="flex flex-col items-center justify-center gap-1 rounded-xl border border-border bg-card py-2 text-[10px] font-semibold hover:border-accent/60 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>-90°</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => patchTransform({ rotate90: (snapshot.transform.rotate90 + 90) % 360 })}
                        className="flex flex-col items-center justify-center gap-1 rounded-xl border border-border bg-card py-2 text-[10px] font-semibold hover:border-accent/60 cursor-pointer"
                      >
                        <RotateCw className="h-3.5 w-3.5" />
                        <span>+90°</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => patchTransform({ flipH: !snapshot.transform.flipH })}
                        className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2 text-[10px] font-semibold cursor-pointer ${
                          snapshot.transform.flipH ? "border-accent bg-accent/10 text-accent" : "border-border bg-card hover:border-accent/60"
                        }`}
                      >
                        <FlipHorizontal2 className="h-3.5 w-3.5" />
                        <span>Flip H</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => patchTransform({ flipV: !snapshot.transform.flipV })}
                        className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2 text-[10px] font-semibold cursor-pointer ${
                          snapshot.transform.flipV ? "border-accent bg-accent/10 text-accent" : "border-border bg-card hover:border-accent/60"
                        }`}
                      >
                        <FlipVertical2 className="h-3.5 w-3.5" />
                        <span>Flip V</span>
                      </button>
                    </div>
                    <ProSlider
                      label="Straighten Angle"
                      value={snapshot.transform.straighten}
                      min={-45}
                      max={45}
                      step={0.5}
                      unit="°"
                      onChange={(v) => patchTransform({ straighten: v }, false)}
                      onCommit={commitCurrentSnapshot}
                    />
                  </div>
                </details>
              </div>
            )}

            {/* ==================== TAB 2: PRESETS ==================== */}
            {rightTab === "presets" && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1">
                  {(["All", "Studio", "Film", "B&W", "Creative"] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setPresetCategory(cat)}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-bold cursor-pointer border ${
                        presetCategory === cat
                          ? "bg-foreground text-background border-foreground"
                          : "bg-secondary/40 text-muted-foreground border-border hover:text-foreground"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {snapshot.activePreset !== "original" && (
                  <div className="rounded-xl border border-accent/30 bg-accent/5 p-3">
                    <ProSlider
                      label="Preset Strength"
                      value={snapshot.presetIntensity}
                      min={0}
                      max={100}
                      unit="%"
                      defaultValue={100}
                      onChange={(v) => setSnapshot((prev) => ({ ...prev, presetIntensity: v }))}
                      onCommit={commitCurrentSnapshot}
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  {filteredPresets.map((preset) => {
                    const active = snapshot.activePreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          const next: EditorSnapshot = {
                            ...snapshotRef.current,
                            activePreset: preset.id,
                            presetIntensity: preset.id === "original" ? 100 : snapshotRef.current.presetIntensity || 100,
                          };
                          setSnapshot(next);
                          pushHistory(next);
                        }}
                        className={`relative rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                          active
                            ? "border-accent bg-accent/10 ring-1 ring-accent"
                            : "border-border bg-secondary/20 hover:border-accent/40"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-foreground truncate">{preset.name}</span>
                          {active && <CheckCircle2 className="h-3.5 w-3.5 text-accent shrink-0" />}
                        </div>
                        <span className="text-[10px] text-muted-foreground">{preset.category}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ==================== TAB 3: EFFECTS & FRAME ==================== */}
            {rightTab === "effects" && (
              <div className="space-y-4">
                {/* Duotone */}
                <div className="rounded-2xl border border-border bg-secondary/20 p-3 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider">Duotone Gradient Map</span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = {
                          ...snapshotRef.current,
                          adjustments: {
                            ...snapshotRef.current.adjustments,
                            duotoneEnabled: !snapshotRef.current.adjustments.duotoneEnabled,
                          },
                        };
                        setSnapshot(next);
                        pushHistory(next);
                      }}
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold cursor-pointer ${
                        snapshot.adjustments.duotoneEnabled
                          ? "bg-accent text-white"
                          : "bg-card border border-border text-muted-foreground"
                      }`}
                    >
                      {snapshot.adjustments.duotoneEnabled ? "ON" : "OFF"}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {DUOTONE_SWATCHES.map((sw) => (
                      <button
                        key={sw.name}
                        type="button"
                        onClick={() => {
                          const next = {
                            ...snapshotRef.current,
                            adjustments: {
                              ...snapshotRef.current.adjustments,
                              duotoneEnabled: true,
                              duotoneShadow: sw.shadow,
                              duotoneHighlight: sw.highlight,
                            },
                          };
                          setSnapshot(next);
                          pushHistory(next);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2 py-0.5 text-[10px] font-semibold hover:border-accent/50 cursor-pointer"
                      >
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ background: `linear-gradient(135deg, ${sw.shadow}, ${sw.highlight})` }}
                        />
                        {sw.name}
                      </button>
                    ))}
                  </div>

                  {snapshot.adjustments.duotoneEnabled && (
                    <div className="space-y-2.5 pt-1">
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <label className="flex items-center justify-between rounded-lg border border-border bg-card px-2 py-1">
                          <span>Shadow</span>
                          <input
                            type="color"
                            value={snapshot.adjustments.duotoneShadow}
                            onChange={(e) => patchAdjustments({ duotoneShadow: e.target.value })}
                            className="h-5 w-6 cursor-pointer"
                          />
                        </label>
                        <label className="flex items-center justify-between rounded-lg border border-border bg-card px-2 py-1">
                          <span>Highlight</span>
                          <input
                            type="color"
                            value={snapshot.adjustments.duotoneHighlight}
                            onChange={(e) => patchAdjustments({ duotoneHighlight: e.target.value })}
                            className="h-5 w-6 cursor-pointer"
                          />
                        </label>
                      </div>
                      <ProSlider
                        label="Duotone Intensity"
                        value={snapshot.adjustments.duotoneIntensity}
                        min={0}
                        max={100}
                        unit="%"
                        defaultValue={85}
                        onChange={(v) => patchAdjustments({ duotoneIntensity: v })}
                        onCommit={commitCurrentSnapshot}
                      />
                    </div>
                  )}
                </div>

                {/* Stylize & Glitch */}
                <div className="rounded-2xl border border-border bg-secondary/20 p-3 space-y-3">
                  <span className="text-xs font-bold uppercase tracking-wider block">Stylize &amp; Optical FX</span>
                  <ProSlider label="Chromatic Aberration (RGB Split)" value={snapshot.adjustments.chromaticAberration} min={0} max={25} onChange={(v) => patchAdjustments({ chromaticAberration: v })} onCommit={commitCurrentSnapshot} />
                  <ProSlider label="Mosaic / Pixelate" value={snapshot.adjustments.pixelate} min={0} max={40} onChange={(v) => patchAdjustments({ pixelate: v })} onCommit={commitCurrentSnapshot} />
                  <ProSlider label="Posterize Levels (0 = Off)" value={snapshot.adjustments.posterize} min={0} max={20} onChange={(v) => patchAdjustments({ posterize: v === 1 ? 2 : v })} onCommit={commitCurrentSnapshot} />
                  <ProSlider label="Solarize" value={snapshot.adjustments.solarize} min={0} max={100} onChange={(v) => patchAdjustments({ solarize: v })} onCommit={commitCurrentSnapshot} />
                  <ProSlider label="B&W Threshold (0 = Off)" value={snapshot.adjustments.threshold} min={0} max={254} onChange={(v) => patchAdjustments({ threshold: v })} onCommit={commitCurrentSnapshot} />

                  <button
                    type="button"
                    onClick={() => {
                      const next = {
                        ...snapshotRef.current,
                        adjustments: {
                          ...snapshotRef.current.adjustments,
                          invert: !snapshotRef.current.adjustments.invert,
                        },
                      };
                      setSnapshot(next);
                      pushHistory(next);
                    }}
                    className={`w-full rounded-xl border py-2 text-xs font-bold cursor-pointer transition-colors ${
                      snapshot.adjustments.invert
                        ? "border-accent bg-accent text-white"
                        : "border-border bg-card text-foreground hover:border-accent/50"
                    }`}
                  >
                    {snapshot.adjustments.invert ? "Invert Colors: ON" : "Invert Colors (Negative)"}
                  </button>
                </div>

                {/* Border & Rounded Corners */}
                <div className="rounded-2xl border border-border bg-secondary/20 p-3 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider">Frame &amp; Corners</span>
                    <input
                      type="color"
                      value={snapshot.adjustments.borderColor}
                      onChange={(e) => patchAdjustments({ borderColor: e.target.value })}
                      className="h-6 w-8 rounded border border-border cursor-pointer"
                      title="Frame border color"
                    />
                  </div>
                  <ProSlider label="Border Thickness" value={snapshot.adjustments.borderWidth} min={0} max={120} onChange={(v) => patchAdjustments({ borderWidth: v })} onCommit={commitCurrentSnapshot} />
                  <ProSlider label="Corner Radius" value={snapshot.adjustments.borderRadius} min={0} max={120} onChange={(v) => patchAdjustments({ borderRadius: v })} onCommit={commitCurrentSnapshot} />
                </div>
              </div>
            )}

            {/* ==================== TAB 4: LAYERS ==================== */}
            {rightTab === "layers" && (
              <div className="space-y-4">
                {/* Quick Add Layer Bar */}
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => addTextLayer()}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-border bg-secondary/40 py-2 text-[11px] font-bold hover:border-accent/60 cursor-pointer"
                  >
                    <Type className="h-3.5 w-3.5 text-accent" />
                    <span>+ Text</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => addShapeLayer("rounded")}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-border bg-secondary/40 py-2 text-[11px] font-bold hover:border-accent/60 cursor-pointer"
                  >
                    <Square className="h-3.5 w-3.5 text-accent" />
                    <span>+ Shape</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => overlayInputRef.current?.click()}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-border bg-secondary/40 py-2 text-[11px] font-bold hover:border-accent/60 cursor-pointer"
                  >
                    <ImagePlus className="h-3.5 w-3.5 text-accent" />
                    <span>+ Image</span>
                  </button>
                </div>

                {/* Selected Layer Properties Inspector */}
                {selectedLayer && (
                  <div className="rounded-2xl border border-accent/30 bg-accent/5 p-3 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-foreground truncate">
                        Edit: {selectedLayer.name}
                      </span>
                      <span className="text-[10px] uppercase font-mono text-accent">
                        {selectedLayer.kind}
                      </span>
                    </div>

                    {/* Common: Opacity, Blend Mode, Rotation */}
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <label className="space-y-1">
                        <span className="text-muted-foreground block">Blend Mode</span>
                        <select
                          value={selectedLayer.blendMode}
                          onChange={(e) => {
                            updateLayer(selectedLayer.id, { blendMode: e.target.value as BlendMode });
                            commitCurrentSnapshot();
                          }}
                          className="w-full rounded-lg border border-border bg-card px-2 py-1 text-[11px] font-semibold"
                        >
                          {BLEND_MODES.map((m) => (
                            <option key={m.value} value={m.value}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className="pt-1">
                        <ProSlider
                          label="Opacity"
                          value={Math.round(selectedLayer.opacity * 100)}
                          min={5}
                          max={100}
                          unit="%"
                          defaultValue={100}
                          onChange={(v) => updateLayer(selectedLayer.id, { opacity: v / 100 })}
                          onCommit={commitCurrentSnapshot}
                        />
                      </div>
                    </div>

                    <ProSlider
                      label="Rotation"
                      value={selectedLayer.rotation}
                      min={-180}
                      max={180}
                      unit="°"
                      onChange={(v) => updateLayer(selectedLayer.id, { rotation: v })}
                      onCommit={commitCurrentSnapshot}
                    />

                    {/* Text-specific controls */}
                    {selectedLayer.kind === "text" && (
                      <div className="space-y-2.5 pt-1 border-t border-border/60">
                        <textarea
                          rows={2}
                          value={selectedLayer.text}
                          onChange={(e) => updateLayer(selectedLayer.id, { text: e.target.value })}
                          onBlur={commitCurrentSnapshot}
                          className="w-full rounded-xl border border-border bg-card px-2.5 py-1.5 text-xs font-medium"
                          placeholder="Enter overlay text..."
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={selectedLayer.fontFamily}
                            onChange={(e) => {
                              updateLayer(selectedLayer.id, { fontFamily: e.target.value });
                              commitCurrentSnapshot();
                            }}
                            className="rounded-lg border border-border bg-card px-2 py-1 text-[11px]"
                          >
                            {FONT_OPTIONS.map((f) => (
                              <option key={f.value} value={f.value}>
                                {f.label}
                              </option>
                            ))}
                          </select>
                          <select
                            value={selectedLayer.fontWeight}
                            onChange={(e) => {
                              updateLayer(selectedLayer.id, { fontWeight: Number(e.target.value) });
                              commitCurrentSnapshot();
                            }}
                            className="rounded-lg border border-border bg-card px-2 py-1 text-[11px]"
                          >
                            <option value={400}>Regular</option>
                            <option value={600}>SemiBold</option>
                            <option value={800}>ExtraBold</option>
                            <option value={900}>Black</option>
                          </select>
                        </div>
                        <ProSlider
                          label="Font Size"
                          value={selectedLayer.fontSize}
                          min={16}
                          max={220}
                          unit="px"
                          defaultValue={64}
                          onChange={(v) => updateLayer(selectedLayer.id, { fontSize: v })}
                          onCommit={commitCurrentSnapshot}
                        />
                        <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                          <label className="flex items-center justify-between rounded-lg border border-border bg-card px-2 py-1">
                            <span>Fill</span>
                            <input
                              type="color"
                              value={selectedLayer.color}
                              onChange={(e) => updateLayer(selectedLayer.id, { color: e.target.value })}
                              className="h-4 w-5 cursor-pointer"
                            />
                          </label>
                          <label className="flex items-center justify-between rounded-lg border border-border bg-card px-2 py-1">
                            <span>Outline</span>
                            <input
                              type="color"
                              value={selectedLayer.strokeColor}
                              onChange={(e) => updateLayer(selectedLayer.id, { strokeColor: e.target.value })}
                              className="h-4 w-5 cursor-pointer"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              updateLayer(selectedLayer.id, {
                                bgColor: selectedLayer.bgColor === "transparent" ? "rgba(0,0,0,0.65)" : "transparent",
                              });
                              commitCurrentSnapshot();
                            }}
                            className={`rounded-lg border px-2 py-1 font-bold cursor-pointer ${
                              selectedLayer.bgColor !== "transparent"
                                ? "border-accent bg-accent text-white"
                                : "border-border bg-card text-muted-foreground"
                            }`}
                          >
                            Badge
                          </button>
                        </div>
                        <ProSlider
                          label="Outline Width"
                          value={selectedLayer.strokeWidth}
                          min={0}
                          max={14}
                          onChange={(v) => updateLayer(selectedLayer.id, { strokeWidth: v })}
                          onCommit={commitCurrentSnapshot}
                        />
                        <ProSlider
                          label="Drop Shadow"
                          value={selectedLayer.shadowBlur}
                          min={0}
                          max={36}
                          defaultValue={12}
                          onChange={(v) => updateLayer(selectedLayer.id, { shadowBlur: v })}
                          onCommit={commitCurrentSnapshot}
                        />
                      </div>
                    )}

                    {/* Shape-specific controls */}
                    {selectedLayer.kind === "shape" && (
                      <div className="space-y-2.5 pt-1 border-t border-border/60">
                        <div className="flex flex-wrap gap-1">
                          {(["rect", "rounded", "ellipse", "arrow", "line"] as ShapeLayer["shapeType"][]).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => {
                                updateLayer(selectedLayer.id, { shapeType: st });
                                commitCurrentSnapshot();
                              }}
                              className={`rounded-lg border px-2 py-1 text-[10px] font-bold capitalize cursor-pointer ${
                                selectedLayer.shapeType === st
                                  ? "border-accent bg-accent text-white"
                                  : "border-border bg-card text-muted-foreground"
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                        <ProSlider label="Width" value={Math.round(selectedLayer.w * 100)} min={4} max={95} unit="%" defaultValue={24} onChange={(v) => updateLayer(selectedLayer.id, { w: v / 100 })} onCommit={commitCurrentSnapshot} />
                        <ProSlider label="Height" value={Math.round(selectedLayer.h * 100)} min={4} max={95} unit="%" defaultValue={18} onChange={(v) => updateLayer(selectedLayer.id, { h: v / 100 })} onCommit={commitCurrentSnapshot} />
                        <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                          <label className="flex items-center justify-between rounded-lg border border-border bg-card px-2 py-1">
                            <span>Fill</span>
                            <input type="color" value={selectedLayer.fillColor} onChange={(e) => updateLayer(selectedLayer.id, { fillColor: e.target.value })} className="h-4 w-5 cursor-pointer" />
                          </label>
                          <label className="flex items-center justify-between rounded-lg border border-border bg-card px-2 py-1">
                            <span>Stroke</span>
                            <input type="color" value={selectedLayer.strokeColor} onChange={(e) => updateLayer(selectedLayer.id, { strokeColor: e.target.value })} className="h-4 w-5 cursor-pointer" />
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              updateLayer(selectedLayer.id, { fillEnabled: !selectedLayer.fillEnabled });
                              commitCurrentSnapshot();
                            }}
                            className={`rounded-lg border px-2 py-1 font-bold cursor-pointer ${
                              selectedLayer.fillEnabled ? "border-accent bg-accent text-white" : "border-border bg-card text-muted-foreground"
                            }`}
                          >
                            {selectedLayer.fillEnabled ? "Filled" : "Outline"}
                          </button>
                        </div>
                        <ProSlider label="Stroke Width" value={selectedLayer.strokeWidth} min={0} max={24} onChange={(v) => updateLayer(selectedLayer.id, { strokeWidth: v })} onCommit={commitCurrentSnapshot} />
                      </div>
                    )}

                    {/* Image overlay size control */}
                    {selectedLayer.kind === "image" && (
                      <div className="space-y-2 pt-1 border-t border-border/60">
                        <ProSlider
                          label="Scale"
                          value={Math.round(selectedLayer.w * 100)}
                          min={5}
                          max={100}
                          unit="%"
                          defaultValue={28}
                          onChange={(v) => {
                            const ratio = selectedLayer.h / Math.max(0.01, selectedLayer.w);
                            updateLayer(selectedLayer.id, { w: v / 100, h: (v / 100) * ratio });
                          }}
                          onCommit={commitCurrentSnapshot}
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Layer Stack (Top-to-Bottom like Photoshop) */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Layer Stack (Top → Bottom)
                  </span>

                  {[...snapshot.layers].reverse().map((layer) => {
                    const isSel = selectedLayerId === layer.id;
                    return (
                      <div
                        key={layer.id}
                        onClick={() => setSelectedLayerId(layer.id)}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-xs cursor-pointer transition-colors ${
                          isSel
                            ? "border-accent bg-accent/10"
                            : "border-border bg-secondary/20 hover:border-accent/40"
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              updateLayer(layer.id, { visible: !layer.visible });
                              commitCurrentSnapshot();
                            }}
                            className="text-muted-foreground hover:text-foreground cursor-pointer"
                            aria-label={layer.visible ? "Hide layer" : "Show layer"}
                          >
                            {layer.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5 opacity-40" />}
                          </button>
                          <div className="min-w-0">
                            <div className="font-semibold truncate">{layer.name}</div>
                            <div className="text-[10px] text-muted-foreground">
                              {BLEND_MODES.find((b) => b.value === layer.blendMode)?.label} · {Math.round(layer.opacity * 100)}%
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveLayerOrder(layer.id, "up");
                            }}
                            className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                            title="Move layer up"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveLayerOrder(layer.id, "down");
                            }}
                            className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                            title="Move layer down"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              duplicateLayer(layer.id);
                            }}
                            className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                            title="Duplicate layer"
                          >
                            <Copy className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteLayer(layer.id);
                            }}
                            className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                            title="Delete layer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Paint Strokes Layer entry if strokes exist */}
                  {snapshot.strokes.length > 0 && (
                    <div className="flex items-center justify-between rounded-xl border border-border bg-secondary/20 px-2.5 py-2 text-xs">
                      <div className="flex items-center gap-2">
                        <Brush className="h-3.5 w-3.5 text-accent" />
                        <div>
                          <div className="font-semibold">Paint &amp; Spot-Blur Layer</div>
                          <div className="text-[10px] text-muted-foreground">
                            {snapshot.strokes.length} stroke{snapshot.strokes.length === 1 ? "" : "s"}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const next = { ...snapshotRef.current, strokes: [] };
                          setSnapshot(next);
                          pushHistory(next);
                        }}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                        title="Clear paint layer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  {/* Locked Base Photo Layer */}
                  <div className="flex items-center justify-between rounded-xl border border-border bg-card px-2.5 py-2 text-xs">
                    <div className="flex items-center gap-2">
                      <Maximize2 className="h-3.5 w-3.5 text-muted-foreground" />
                      <div>
                        <div className="font-semibold">Background Photo</div>
                        <div className="text-[10px] text-muted-foreground">
                          {sourceImage.naturalWidth}×{sourceImage.naturalHeight} px · Base Layer
                        </div>
                      </div>
                    </div>
                    <span className="rounded bg-secondary px-1.5 py-0.5 text-[9px] font-mono text-muted-foreground">
                      BASE
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
