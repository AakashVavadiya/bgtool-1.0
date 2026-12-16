export type BlendMode =
  | "source-over"
  | "multiply"
  | "screen"
  | "overlay"
  | "soft-light"
  | "hard-light"
  | "darken"
  | "lighten"
  | "color-dodge"
  | "difference"
  | "exclusion";

export const BLEND_MODES: Array<{ value: BlendMode; label: string }> = [
  { value: "source-over", label: "Normal" },
  { value: "multiply", label: "Multiply" },
  { value: "screen", label: "Screen" },
  { value: "overlay", label: "Overlay" },
  { value: "soft-light", label: "Soft Light" },
  { value: "hard-light", label: "Hard Light" },
  { value: "darken", label: "Darken" },
  { value: "lighten", label: "Lighten" },
  { value: "color-dodge", label: "Color Dodge" },
  { value: "difference", label: "Difference" },
  { value: "exclusion", label: "Exclusion" },
];

export interface CurvePoint {
  x: number; // 0..255
  y: number; // 0..255
}

export interface CurveChannels {
  rgb: CurvePoint[];
  r: CurvePoint[];
  g: CurvePoint[];
  b: CurvePoint[];
}

export interface EditorAdjustments {
  // Light
  exposure: number; // -100..100
  brightness: number; // -100..100
  contrast: number; // -100..100
  highlights: number; // -100..100
  shadows: number; // -100..100
  whites: number; // -100..100
  blacks: number; // -100..100
  fade: number; // 0..100
  // Color
  temperature: number; // -100..100
  tint: number; // -100..100
  vibrance: number; // -100..100
  saturation: number; // -100..100
  hue: number; // -180..180
  grayscale: number; // 0..100
  sepia: number; // 0..100
  // Detail & Optics
  clarity: number; // -100..100
  sharpen: number; // 0..100
  blur: number; // 0..30
  vignette: number; // -100..100
  grain: number; // 0..100
  // Creative Effects
  duotoneEnabled: boolean;
  duotoneShadow: string;
  duotoneHighlight: string;
  duotoneIntensity: number; // 0..100
  chromaticAberration: number; // 0..25
  pixelate: number; // 0..40
  posterize: number; // 0 (off) or 2..24
  invert: boolean;
  solarize: number; // 0..100
  threshold: number; // 0 (off) or 1..254
  // Split Toning
  shadowTintColor: string;
  shadowTintAmount: number; // 0..100
  highlightTintColor: string;
  highlightTintAmount: number; // 0..100
  // Frame
  borderWidth: number; // 0..120
  borderColor: string;
  borderRadius: number; // 0..120
  // Tone Curves
  curves: CurveChannels;
}

export interface TransformState {
  rotate90: number; // 0, 90, 180, 270
  straighten: number; // -45..45
  flipH: boolean;
  flipV: boolean;
  crop: { x: number; y: number; w: number; h: number } | null; // normalized 0..1
}

export interface BrushStroke {
  id: string;
  mode: "brush" | "eraser" | "spot-blur";
  color: string;
  size: number; // normalized fraction of max(w, h) * 1000 (px at 1000px reference)
  opacity: number; // 0..1
  softness: number; // 0..1
  blendMode: BlendMode;
  points: Array<{ x: number; y: number }>; // normalized 0..1 of output canvas
}

export interface TextLayer {
  id: string;
  kind: "text";
  name: string;
  visible: boolean;
  opacity: number; // 0..1
  blendMode: BlendMode;
  x: number; // normalized 0..1 center
  y: number; // normalized 0..1 center
  rotation: number; // degrees
  text: string;
  fontFamily: string;
  fontSize: number; // px at 1000px reference width
  fontWeight: number;
  italic: boolean;
  color: string;
  strokeColor: string;
  strokeWidth: number;
  shadowBlur: number;
  shadowColor: string;
  bgColor: string;
  bgPadding: number;
  letterSpacing: number;
}

export interface ShapeLayer {
  id: string;
  kind: "shape";
  name: string;
  visible: boolean;
  opacity: number;
  blendMode: BlendMode;
  shapeType: "rect" | "rounded" | "ellipse" | "arrow" | "line";
  x: number; // normalized 0..1 center
  y: number;
  w: number; // normalized 0..1
  h: number;
  rotation: number;
  fillColor: string;
  fillEnabled: boolean;
  strokeColor: string;
  strokeWidth: number;
}

export interface ImageOverlayLayer {
  id: string;
  kind: "image";
  name: string;
  visible: boolean;
  opacity: number;
  blendMode: BlendMode;
  src: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
}

export type OverlayLayer = TextLayer | ShapeLayer | ImageOverlayLayer;

export interface EditorSnapshot {
  adjustments: EditorAdjustments;
  transform: TransformState;
  strokes: BrushStroke[];
  layers: OverlayLayer[];
  activePreset: string;
  presetIntensity: number;
}

export function createDefaultCurves(): CurveChannels {
  const linear = (): CurvePoint[] => [
    { x: 0, y: 0 },
    { x: 64, y: 64 },
    { x: 128, y: 128 },
    { x: 192, y: 192 },
    { x: 255, y: 255 },
  ];
  return { rgb: linear(), r: linear(), g: linear(), b: linear() };
}

export function createDefaultAdjustments(): EditorAdjustments {
  return {
    exposure: 0,
    brightness: 0,
    contrast: 0,
    highlights: 0,
    shadows: 0,
    whites: 0,
    blacks: 0,
    fade: 0,
    temperature: 0,
    tint: 0,
    vibrance: 0,
    saturation: 0,
    hue: 0,
    grayscale: 0,
    sepia: 0,
    clarity: 0,
    sharpen: 0,
    blur: 0,
    vignette: 0,
    grain: 0,
    duotoneEnabled: false,
    duotoneShadow: "#1e1b4b",
    duotoneHighlight: "#f97316",
    duotoneIntensity: 85,
    chromaticAberration: 0,
    pixelate: 0,
    posterize: 0,
    invert: false,
    solarize: 0,
    threshold: 0,
    shadowTintColor: "#1d4ed8",
    shadowTintAmount: 0,
    highlightTintColor: "#f59e0b",
    highlightTintAmount: 0,
    borderWidth: 0,
    borderColor: "#ffffff",
    borderRadius: 0,
    curves: createDefaultCurves(),
  };
}

export function createDefaultTransform(): TransformState {
  return {
    rotate90: 0,
    straighten: 0,
    flipH: false,
    flipV: false,
    crop: null,
  };
}

export interface StudioPreset {
  id: string;
  name: string;
  category: "Studio" | "Film" | "B&W" | "Creative";
  patch: Partial<EditorAdjustments>;
}

export const STUDIO_PRESETS: StudioPreset[] = [
  { id: "original", name: "Original", category: "Studio", patch: {} },
  {
    id: "vivid-studio",
    name: "Vivid Studio",
    category: "Studio",
    patch: { contrast: 18, vibrance: 32, clarity: 22, sharpen: 20, highlights: -10, shadows: 14 },
  },
  {
    id: "teal-orange",
    name: "Teal & Orange",
    category: "Film",
    patch: {
      contrast: 22,
      vibrance: 20,
      temperature: 14,
      shadowTintColor: "#0e7490",
      shadowTintAmount: 38,
      highlightTintColor: "#f97316",
      highlightTintAmount: 34,
      vignette: 26,
    },
  },
  {
    id: "kodak-portra",
    name: "Portra 400",
    category: "Film",
    patch: {
      exposure: 8,
      contrast: -6,
      highlights: -18,
      shadows: 20,
      temperature: 16,
      tint: 6,
      vibrance: 14,
      fade: 14,
      grain: 14,
    },
  },
  {
    id: "fuji-velvia",
    name: "Fuji Velvia",
    category: "Film",
    patch: { contrast: 26, saturation: 28, vibrance: 24, clarity: 16, tint: -8, blacks: -12 },
  },
  {
    id: "moody-noir",
    name: "Moody Noir",
    category: "B&W",
    patch: { grayscale: 100, contrast: 42, blacks: -22, highlights: 15, clarity: 35, vignette: 48, grain: 22 },
  },
  {
    id: "high-key-bw",
    name: "Silver High-Key",
    category: "B&W",
    patch: { grayscale: 100, exposure: 18, contrast: 14, shadows: 34, whites: 20, sharpen: 18 },
  },
  {
    id: "vintage-fade",
    name: "Vintage 1978",
    category: "Film",
    patch: {
      contrast: -10,
      temperature: 22,
      saturation: -18,
      sepia: 22,
      fade: 28,
      vignette: 32,
      grain: 24,
    },
  },
  {
    id: "golden-hour",
    name: "Golden Hour",
    category: "Studio",
    patch: {
      exposure: 10,
      temperature: 34,
      tint: 8,
      vibrance: 22,
      highlights: -14,
      shadows: 18,
      highlightTintColor: "#fbbf24",
      highlightTintAmount: 28,
      vignette: 18,
    },
  },
  {
    id: "arctic-cool",
    name: "Arctic Cool",
    category: "Studio",
    patch: {
      temperature: -30,
      tint: -6,
      contrast: 16,
      clarity: 18,
      highlights: 10,
      shadowTintColor: "#38bdf8",
      shadowTintAmount: 24,
    },
  },
  {
    id: "matte-editorial",
    name: "Matte Editorial",
    category: "Film",
    patch: {
      contrast: 12,
      saturation: -22,
      fade: 34,
      highlights: -20,
      shadows: 12,
      clarity: 15,
      vignette: 22,
    },
  },
  {
    id: "dramatic-hdr",
    name: "Dramatic HDR",
    category: "Creative",
    patch: {
      contrast: 30,
      highlights: -42,
      shadows: 46,
      clarity: 52,
      sharpen: 35,
      vibrance: 28,
      vignette: 24,
    },
  },
  {
    id: "cyberpunk",
    name: "Cyber Neon",
    category: "Creative",
    patch: {
      contrast: 28,
      saturation: 30,
      tint: 26,
      shadowTintColor: "#7c3aed",
      shadowTintAmount: 42,
      highlightTintColor: "#06b6d4",
      highlightTintAmount: 36,
      chromaticAberration: 6,
      vignette: 32,
    },
  },
  {
    id: "warm-espresso",
    name: "Warm Espresso",
    category: "Film",
    patch: {
      exposure: -6,
      contrast: 22,
      temperature: 26,
      saturation: -16,
      sepia: 18,
      blacks: -18,
      vignette: 36,
    },
  },
  {
    id: "pastel-dream",
    name: "Pastel Dream",
    category: "Creative",
    patch: {
      exposure: 16,
      contrast: -18,
      highlights: -15,
      shadows: 30,
      saturation: -12,
      tint: 14,
      fade: 22,
    },
  },
  {
    id: "duotone-sunset",
    name: "Duotone Sunset",
    category: "Creative",
    patch: {
      contrast: 16,
      duotoneEnabled: true,
      duotoneShadow: "#311068",
      duotoneHighlight: "#ff6b35",
      duotoneIntensity: 92,
    },
  },
];

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0]! + clean[0]!, 16);
    const g = parseInt(clean[1]! + clean[1]!, 16);
    const b = parseInt(clean[2]! + clean[2]!, 16);
    return [isNaN(r) ? 0 : r, isNaN(g) ? 0 : g, isNaN(b) ? 0 : b];
  }
  const n = parseInt(clean.slice(0, 6), 16);
  if (isNaN(n)) return [0, 0, 0];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Builds a 256-entry LUT from sorted control points using monotone cubic interpolation
 * (prevents overshoot rings like Photoshop's smooth curves).
 */
export function buildCurveLut(points: CurvePoint[]): Uint8Array {
  const lut = new Uint8Array(256);
  const pts = [...points].sort((a, b) => a.x - b.x);
  if (pts.length < 2) {
    for (let i = 0; i < 256; i++) lut[i] = i;
    return lut;
  }

  const n = pts.length;
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const dxs: number[] = [];
  const dys: number[] = [];
  const ms: number[] = [];

  for (let i = 0; i < n - 1; i++) {
    const dx = Math.max(1e-4, xs[i + 1]! - xs[i]!);
    const dy = ys[i + 1]! - ys[i]!;
    dxs.push(dx);
    dys.push(dy);
    ms.push(dy / dx);
  }

  const c1s: number[] = [ms[0]!];
  for (let i = 0; i < dxs.length - 1; i++) {
    const m = ms[i]!;
    const mNext = ms[i + 1]!;
    if (m * mNext <= 0) {
      c1s.push(0);
    } else {
      const dx = dxs[i]!;
      const dxNext = dxs[i + 1]!;
      const common = dx + dxNext;
      c1s.push((3 * common) / ((common + dxNext) / m + (common + dx) / mNext));
    }
  }
  c1s.push(ms[ms.length - 1]!);

  const c2s: number[] = [];
  const c3s: number[] = [];
  for (let i = 0; i < c1s.length - 1; i++) {
    const c1 = c1s[i]!;
    const m = ms[i]!;
    const invDx = 1 / dxs[i]!;
    const common = c1 + c1s[i + 1]! - m - m;
    c2s.push((m - c1 - common) * invDx);
    c3s.push(common * invDx * invDx);
  }

  for (let x = 0; x < 256; x++) {
    if (x <= xs[0]!) {
      lut[x] = clamp255(Math.round(ys[0]!));
      continue;
    }
    if (x >= xs[n - 1]!) {
      lut[x] = clamp255(Math.round(ys[n - 1]!));
      continue;
    }
    let idx = 0;
    while (idx < n - 2 && x > xs[idx + 1]!) idx++;
    const diff = x - xs[idx]!;
    const val = ys[idx]! + c1s[idx]! * diff + c2s[idx]! * diff * diff + c3s[idx]! * diff * diff * diff;
    lut[x] = clamp255(Math.round(val));
  }

  return lut;
}

function isLinearCurve(points: CurvePoint[]): boolean {
  return points.every((p) => Math.abs(p.x - p.y) < 0.5);
}

/**
 * Blend base adjustments with a preset patch at 0..100% intensity.
 */
export function blendPresetAdjustments(
  base: EditorAdjustments,
  presetId: string,
  intensity: number,
): EditorAdjustments {
  const preset = STUDIO_PRESETS.find((p) => p.id === presetId);
  if (!preset || presetId === "original" || intensity <= 0) return base;
  const t = Math.max(0, Math.min(1, intensity / 100));
  const merged: EditorAdjustments = { ...base };
  const patch = preset.patch;

  const numKeys: Array<keyof EditorAdjustments> = [
    "exposure",
    "brightness",
    "contrast",
    "highlights",
    "shadows",
    "whites",
    "blacks",
    "fade",
    "temperature",
    "tint",
    "vibrance",
    "saturation",
    "hue",
    "grayscale",
    "sepia",
    "clarity",
    "sharpen",
    "blur",
    "vignette",
    "grain",
    "chromaticAberration",
    "shadowTintAmount",
    "highlightTintAmount",
  ];

  for (const k of numKeys) {
    const pv = patch[k];
    if (typeof pv === "number") {
      (merged as unknown as Record<string, number>)[k] =
        (base[k] as number) + pv * t;
    }
  }

  if (patch.shadowTintColor && patch.shadowTintAmount) {
    merged.shadowTintColor = patch.shadowTintColor;
  }
  if (patch.highlightTintColor && patch.highlightTintAmount) {
    merged.highlightTintColor = patch.highlightTintColor;
  }
  if (patch.duotoneEnabled) {
    merged.duotoneEnabled = true;
    if (patch.duotoneShadow) merged.duotoneShadow = patch.duotoneShadow;
    if (patch.duotoneHighlight) merged.duotoneHighlight = patch.duotoneHighlight;
    merged.duotoneIntensity = Math.round((patch.duotoneIntensity ?? 85) * t);
  }

  return merged;
}

/**
 * Computes 256-bin R, G, B, and Luminance histogram arrays from a canvas.
 */
export interface HistogramData {
  r: number[];
  g: number[];
  b: number[];
  luma: number[];
  maxVal: number;
}

export function computeHistogram(canvas: HTMLCanvasElement): HistogramData {
  const w = Math.min(canvas.width, 320);
  const h = Math.max(1, Math.round((canvas.height / Math.max(1, canvas.width)) * w));
  const tmp = document.createElement("canvas");
  tmp.width = w;
  tmp.height = h;
  const ctx = tmp.getContext("2d", { willReadFrequently: true });
  const r = new Array<number>(256).fill(0);
  const g = new Array<number>(256).fill(0);
  const b = new Array<number>(256).fill(0);
  const luma = new Array<number>(256).fill(0);
  if (!ctx) return { r, g, b, luma, maxVal: 1 };

  ctx.drawImage(canvas, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3]! === 0) continue;
    const rv = data[i]!;
    const gv = data[i + 1]!;
    const bv = data[i + 2]!;
    const lv = Math.round(0.299 * rv + 0.587 * gv + 0.114 * bv);
    r[rv]!++;
    g[gv]!++;
    b[bv]!++;
    luma[lv]!++;
  }

  let maxVal = 1;
  // Ignore extreme 0 and 255 spikes when scaling visual height
  for (let i = 2; i < 254; i++) {
    if (r[i]! > maxVal) maxVal = r[i]!;
    if (g[i]! > maxVal) maxVal = g[i]!;
    if (b[i]! > maxVal) maxVal = b[i]!;
    if (luma[i]! > maxVal) maxVal = luma[i]!;
  }
  return { r, g, b, luma, maxVal };
}

/**
 * Analyzes an image's luminance spread and returns balanced Auto-Enhance slider values.
 */
export function computeAutoEnhance(img: HTMLImageElement): Partial<EditorAdjustments> {
  const c = document.createElement("canvas");
  c.width = 240;
  c.height = Math.max(1, Math.round((img.naturalHeight / Math.max(1, img.naturalWidth)) * 240));
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { contrast: 14, vibrance: 18, clarity: 14, sharpen: 12 };
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const data = ctx.getImageData(0, 0, c.width, c.height).data;

  const hist = new Array<number>(256).fill(0);
  let total = 0;
  let sumLuma = 0;
  let sumSat = 0;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]!;
    const g = data[i + 1]!;
    const b = data[i + 2]!;
    const l = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
    hist[l]!++;
    sumLuma += l;
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    sumSat += mx === 0 ? 0 : (mx - mn) / mx;
    total++;
  }

  if (total === 0) return { contrast: 14, vibrance: 18, clarity: 14 };

  const meanLuma = sumLuma / total;
  const meanSat = sumSat / total;

  // Find 2nd and 98th percentile luminance
  let p2 = 0;
  let p98 = 255;
  let acc = 0;
  for (let i = 0; i < 256; i++) {
    acc += hist[i]!;
    if (acc >= total * 0.02) {
      p2 = i;
      break;
    }
  }
  acc = 0;
  for (let i = 255; i >= 0; i--) {
    acc += hist[i]!;
    if (acc >= total * 0.02) {
      p98 = i;
      break;
    }
  }

  const spread = p98 - p2;
  const exposure = Math.round(Math.max(-30, Math.min(35, (128 - meanLuma) * 0.35)));
  const contrast = spread < 185 ? Math.round(Math.min(35, (200 - spread) * 0.28)) : 10;
  const shadows = p2 < 24 && meanLuma < 115 ? 22 : 10;
  const highlights = p98 > 238 ? -16 : -6;
  const vibrance = meanSat < 0.35 ? 24 : 14;

  return {
    exposure,
    contrast,
    shadows,
    highlights,
    vibrance,
    clarity: 16,
    sharpen: 15,
  };
}

/**
 * Pixel-level color & optical processing pass (Light, Color, Curves, Split Tone, Duotone,
 * Vignette, Grain, Chromatic Aberration, Posterize, Solarize, Threshold, Invert, Sharpen/Clarity).
 */
export function applyPixelPipeline(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  adj: EditorAdjustments,
): void {
  const needsPixelPass =
    adj.exposure !== 0 ||
    adj.brightness !== 0 ||
    adj.contrast !== 0 ||
    adj.highlights !== 0 ||
    adj.shadows !== 0 ||
    adj.whites !== 0 ||
    adj.blacks !== 0 ||
    adj.fade !== 0 ||
    adj.temperature !== 0 ||
    adj.tint !== 0 ||
    adj.vibrance !== 0 ||
    adj.saturation !== 0 ||
    adj.hue !== 0 ||
    adj.grayscale !== 0 ||
    adj.sepia !== 0 ||
    adj.clarity !== 0 ||
    adj.sharpen !== 0 ||
    adj.vignette !== 0 ||
    adj.grain !== 0 ||
    adj.duotoneEnabled ||
    adj.chromaticAberration !== 0 ||
    adj.posterize >= 2 ||
    adj.invert ||
    adj.solarize > 0 ||
    adj.threshold > 0 ||
    adj.shadowTintAmount > 0 ||
    adj.highlightTintAmount > 0 ||
    !isLinearCurve(adj.curves.rgb) ||
    !isLinearCurve(adj.curves.r) ||
    !isLinearCurve(adj.curves.g) ||
    !isLinearCurve(adj.curves.b);

  if (!needsPixelPass) return;

  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  // 1. Chromatic Aberration (RGB Channel Shift)
  if (adj.chromaticAberration > 0) {
    const shift = Math.max(1, Math.round((adj.chromaticAberration / 1000) * width));
    const copy = new Uint8ClampedArray(data);
    for (let y = 0; y < height; y++) {
      const row = y * width;
      for (let x = 0; x < width; x++) {
        const idx = (row + x) * 4;
        const rx = Math.min(width - 1, x + shift);
        const bx = Math.max(0, x - shift);
        data[idx] = copy[(row + rx) * 4]!;
        data[idx + 2] = copy[(row + bx) * 4 + 2]!;
      }
    }
  }

  // 2. Precompute Tone Curve LUTs
  const hasRgbCurve = !isLinearCurve(adj.curves.rgb);
  const hasRCurve = !isLinearCurve(adj.curves.r);
  const hasGCurve = !isLinearCurve(adj.curves.g);
  const hasBCurve = !isLinearCurve(adj.curves.b);
  const rgbLut = hasRgbCurve ? buildCurveLut(adj.curves.rgb) : null;
  const rLut = hasRCurve ? buildCurveLut(adj.curves.r) : null;
  const gLut = hasGCurve ? buildCurveLut(adj.curves.g) : null;
  const bLut = hasBCurve ? buildCurveLut(adj.curves.b) : null;

  // Precompute factors
  const expMul = Math.pow(2, adj.exposure / 55);
  const brightOffset = (adj.brightness / 100) * 95;
  const contrastFactor = Math.pow((adj.contrast + 100) / 100, 1.35);
  const highlightsAmt = adj.highlights / 100;
  const shadowsAmt = adj.shadows / 100;
  const whitesAmt = adj.whites / 100;
  const blacksAmt = adj.blacks / 100;
  const fadeLift = (adj.fade / 100) * 58;

  const tempR = adj.temperature * 0.65;
  const tempB = -adj.temperature * 0.65;
  const tintG = -adj.tint * 0.55;
  const tintRB = adj.tint * 0.25;

  const satMul = 1 + adj.saturation / 100;
  const vibAmt = adj.vibrance / 100;
  const grayAmt = adj.grayscale / 100;
  const sepiaAmt = adj.sepia / 100;

  // Hue rotation matrix
  const hasHue = Math.abs(adj.hue) > 0.1;
  const hueRad = (adj.hue * Math.PI) / 180;
  const cosH = Math.cos(hueRad);
  const sinH = Math.sin(hueRad);
  const hm00 = 0.213 + cosH * 0.787 - sinH * 0.213;
  const hm01 = 0.715 - cosH * 0.715 - sinH * 0.715;
  const hm02 = 0.072 - cosH * 0.072 + sinH * 0.928;
  const hm10 = 0.213 - cosH * 0.213 + sinH * 0.143;
  const hm11 = 0.715 + cosH * 0.285 + sinH * 0.14;
  const hm12 = 0.072 - cosH * 0.072 - sinH * 0.283;
  const hm20 = 0.213 - cosH * 0.213 - sinH * 0.787;
  const hm21 = 0.715 - cosH * 0.715 + sinH * 0.715;
  const hm22 = 0.072 + cosH * 0.928 + sinH * 0.072;

  const shadowTintRgb = adj.shadowTintAmount > 0 ? hexToRgb(adj.shadowTintColor) : null;
  const highlightTintRgb = adj.highlightTintAmount > 0 ? hexToRgb(adj.highlightTintColor) : null;
  const sTintF = (adj.shadowTintAmount / 100) * 0.45;
  const hTintF = (adj.highlightTintAmount / 100) * 0.45;

  const duoShadow = adj.duotoneEnabled ? hexToRgb(adj.duotoneShadow) : null;
  const duoHigh = adj.duotoneEnabled ? hexToRgb(adj.duotoneHighlight) : null;
  const duoF = adj.duotoneIntensity / 100;

  const posterLevels = adj.posterize >= 2 ? adj.posterize : 0;
  const solarizeThresh = adj.solarize > 0 ? 255 - (adj.solarize / 100) * 200 : 256;

  const vigAmt = adj.vignette / 100;
  const grainAmt = (adj.grain / 100) * 52;
  const cx = width * 0.5;
  const cy = height * 0.5;
  const invMaxDist = 1 / Math.max(1, Math.hypot(cx, cy));

  // Deterministic fast hash for grain so preview doesn't flicker wildly
  let seed = 1337;

  for (let y = 0; y < height; y++) {
    const dy = y - cy;
    const dy2 = dy * dy;
    const rowOffset = y * width;

    for (let x = 0; x < width; x++) {
      const i = (rowOffset + x) * 4;
      if (data[i + 3]! === 0) continue;

      let r = data[i]!;
      let g = data[i + 1]!;
      let b = data[i + 2]!;

      // Exposure & Brightness
      if (adj.exposure !== 0) {
        r *= expMul;
        g *= expMul;
        b *= expMul;
      }
      if (brightOffset !== 0) {
        r += brightOffset;
        g += brightOffset;
        b += brightOffset;
      }

      // Highlights / Shadows / Whites / Blacks
      if (highlightsAmt !== 0 || shadowsAmt !== 0 || whitesAmt !== 0 || blacksAmt !== 0) {
        const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const lClamped = luma < 0 ? 0 : luma > 1 ? 1 : luma;
        let delta = 0;
        if (shadowsAmt !== 0) {
          const sw = (1 - lClamped) * (1 - lClamped);
          delta += shadowsAmt * sw * 78;
        }
        if (highlightsAmt !== 0) {
          const hw = lClamped * lClamped;
          delta += highlightsAmt * hw * 78;
        }
        if (blacksAmt !== 0) {
          const bw = Math.pow(1 - lClamped, 4);
          delta += blacksAmt * bw * 72;
        }
        if (whitesAmt !== 0) {
          const ww = Math.pow(lClamped, 4);
          delta += whitesAmt * ww * 72;
        }
        r += delta;
        g += delta;
        b += delta;
      }

      // Contrast
      if (adj.contrast !== 0) {
        r = (r - 128) * contrastFactor + 128;
        g = (g - 128) * contrastFactor + 128;
        b = (b - 128) * contrastFactor + 128;
      }

      // Temperature & Tint
      if (adj.temperature !== 0 || adj.tint !== 0) {
        r += tempR + tintRB;
        g += tintG;
        b += tempB + tintRB;
      }

      // Hue Rotation
      if (hasHue) {
        const nr = r * hm00 + g * hm01 + b * hm02;
        const ng = r * hm10 + g * hm11 + b * hm12;
        const nb = r * hm20 + g * hm21 + b * hm22;
        r = nr;
        g = ng;
        b = nb;
      }

      // Vibrance (smart low-saturation boost) & Saturation
      if (vibAmt !== 0 || adj.saturation !== 0) {
        const avg = (r + g + b) / 3;
        const mx = Math.max(r, g, b);
        if (vibAmt !== 0) {
          const amt = ((Math.abs(mx - avg) * 2) / 255) * -vibAmt;
          const vBoost = vibAmt + amt * 0.5;
          r += (r - avg) * vBoost;
          g += (g - avg) * vBoost;
          b += (b - avg) * vBoost;
        }
        if (adj.saturation !== 0) {
          const l = 0.299 * r + 0.587 * g + 0.114 * b;
          r = l + (r - l) * satMul;
          g = l + (g - l) * satMul;
          b = l + (b - l) * satMul;
        }
      }

      // Tone Curves LUT
      if (rgbLut) {
        r = rgbLut[clamp255(Math.round(r))]!;
        g = rgbLut[clamp255(Math.round(g))]!;
        b = rgbLut[clamp255(Math.round(b))]!;
      }
      if (rLut) r = rLut[clamp255(Math.round(r))]!;
      if (gLut) g = gLut[clamp255(Math.round(g))]!;
      if (bLut) b = bLut[clamp255(Math.round(b))]!;

      // Split Toning
      if (shadowTintRgb || highlightTintRgb) {
        const l = Math.max(0, Math.min(1, (0.299 * r + 0.587 * g + 0.114 * b) / 255));
        if (shadowTintRgb) {
          const sw = (1 - l) * sTintF;
          r = r * (1 - sw) + shadowTintRgb[0] * sw;
          g = g * (1 - sw) + shadowTintRgb[1] * sw;
          b = b * (1 - sw) + shadowTintRgb[2] * sw;
        }
        if (highlightTintRgb) {
          const hw = l * hTintF;
          r = r * (1 - hw) + highlightTintRgb[0] * hw;
          g = g * (1 - hw) + highlightTintRgb[1] * hw;
          b = b * (1 - hw) + highlightTintRgb[2] * hw;
        }
      }

      // Sepia & Grayscale
      if (sepiaAmt > 0) {
        const sr = r * 0.393 + g * 0.769 + b * 0.189;
        const sg = r * 0.349 + g * 0.686 + b * 0.168;
        const sb = r * 0.272 + g * 0.534 + b * 0.131;
        r = r + (sr - r) * sepiaAmt;
        g = g + (sg - g) * sepiaAmt;
        b = b + (sb - b) * sepiaAmt;
      }
      if (grayAmt > 0) {
        const l = 0.299 * r + 0.587 * g + 0.114 * b;
        r = r + (l - r) * grayAmt;
        g = g + (l - g) * grayAmt;
        b = b + (l - b) * grayAmt;
      }

      // Duotone Gradient Map
      if (duoShadow && duoHigh && duoF > 0) {
        const l = Math.max(0, Math.min(1, (0.299 * r + 0.587 * g + 0.114 * b) / 255));
        const dr = duoShadow[0] + (duoHigh[0] - duoShadow[0]) * l;
        const dg = duoShadow[1] + (duoHigh[1] - duoShadow[1]) * l;
        const db = duoShadow[2] + (duoHigh[2] - duoShadow[2]) * l;
        r = r + (dr - r) * duoF;
        g = g + (dg - g) * duoF;
        b = b + (db - b) * duoF;
      }

      // Fade (lifted matte blacks)
      if (fadeLift > 0) {
        r = fadeLift + r * (1 - fadeLift / 255);
        g = fadeLift + g * (1 - fadeLift / 255);
        b = fadeLift + b * (1 - fadeLift / 255);
      }

      // Posterize
      if (posterLevels >= 2) {
        const step = 255 / (posterLevels - 1);
        r = Math.round(r / step) * step;
        g = Math.round(g / step) * step;
        b = Math.round(b / step) * step;
      }

      // Solarize
      if (adj.solarize > 0) {
        if (r > solarizeThresh) r = 255 - r;
        if (g > solarizeThresh) g = 255 - g;
        if (b > solarizeThresh) b = 255 - b;
      }

      // Invert
      if (adj.invert) {
        r = 255 - r;
        g = 255 - g;
        b = 255 - b;
      }

      // Threshold
      if (adj.threshold > 0) {
        const l = 0.299 * r + 0.587 * g + 0.114 * b;
        const v = l >= adj.threshold ? 255 : 0;
        r = v;
        g = v;
        b = v;
      }

      // Vignette (positive = darken edges, negative = brighten edges)
      if (vigAmt !== 0) {
        const dx = x - cx;
        const d = Math.sqrt(dx * dx + dy2) * invMaxDist;
        const v = Math.pow(Math.max(0, d - 0.35) / 0.65, 1.9);
        const factor = vigAmt > 0 ? 1 - v * vigAmt * 0.85 : 1 + v * -vigAmt * 0.65;
        r *= factor;
        g *= factor;
        b *= factor;
      }

      // Film Grain
      if (grainAmt > 0) {
        seed = (seed * 1664525 + 1013904223) | 0;
        const noise = (((seed >>> 16) & 255) / 255 - 0.5) * 2 * grainAmt;
        r += noise;
        g += noise;
        b += noise;
      }

      data[i] = clamp255(r);
      data[i + 1] = clamp255(g);
      data[i + 2] = clamp255(b);
    }
  }

  // 3. Sharpen / Clarity 3x3 Unsharp Mask Convolution
  const sharpWeight = adj.sharpen / 100 + (adj.clarity > 0 ? (adj.clarity / 100) * 0.55 : 0);
  const softenWeight = adj.clarity < 0 ? (-adj.clarity / 100) * 0.45 : 0;

  if (sharpWeight > 0.01 || softenWeight > 0.01) {
    const src = new Uint8ClampedArray(data);
    const amount = sharpWeight > 0.01 ? sharpWeight * 1.15 : -softenWeight;
    for (let y = 1; y < height - 1; y++) {
      const row = y * width;
      for (let x = 1; x < width - 1; x++) {
        const idx = (row + x) * 4;
        const top = ((y - 1) * width + x) * 4;
        const bot = ((y + 1) * width + x) * 4;
        const lft = (row + x - 1) * 4;
        const rgt = (row + x + 1) * 4;

        for (let c = 0; c < 3; c++) {
          const center = src[idx + c]!;
          const avg = (src[top + c]! + src[bot + c]! + src[lft + c]! + src[rgt + c]!) * 0.25;
          data[idx + c] = clamp255(center + (center - avg) * amount);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Renders the full Photoshop composite onto `targetCanvas`:
 *   Base Image -> Transform/Crop -> Blur/Pixelate -> Pixel Pipeline -> Paint & Spot-Blur -> Overlay Layers -> Border
 */
export function renderCompositeCanvas(
  targetCanvas: HTMLCanvasElement,
  sourceImage: HTMLImageElement,
  snapshot: EditorSnapshot,
  overlayImageCache: Map<string, HTMLImageElement>,
  maxDimension?: number,
): { width: number; height: number } {
  const { transform, strokes, layers, activePreset, presetIntensity } = snapshot;
  const adj = blendPresetAdjustments(snapshot.adjustments, activePreset, presetIntensity);

  // 1. Compute base transformed canvas dimensions (rotate90 + straighten)
  const rot90 = ((transform.rotate90 % 360) + 360) % 360;
  const swap = rot90 === 90 || rot90 === 270;
  const fullW = swap ? sourceImage.naturalHeight : sourceImage.naturalWidth;
  const fullH = swap ? sourceImage.naturalWidth : sourceImage.naturalHeight;

  const crop = transform.crop || { x: 0, y: 0, w: 1, h: 1 };
  let outW = Math.max(1, Math.round(fullW * crop.w));
  let outH = Math.max(1, Math.round(fullH * crop.h));

  let scale = 1;
  if (maxDimension && Math.max(outW, outH) > maxDimension) {
    scale = maxDimension / Math.max(outW, outH);
    outW = Math.max(1, Math.round(outW * scale));
    outH = Math.max(1, Math.round(outH * scale));
  }

  const borderPx = Math.round((adj.borderWidth / 1000) * Math.max(outW, outH));
  const totalW = outW + borderPx * 2;
  const totalH = outH + borderPx * 2;

  targetCanvas.width = totalW;
  targetCanvas.height = totalH;
  const ctx = targetCanvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { width: totalW, height: totalH };

  ctx.clearRect(0, 0, totalW, totalH);

  // Optional outer frame/border fill
  if (borderPx > 0) {
    ctx.fillStyle = adj.borderColor;
    ctx.fillRect(0, 0, totalW, totalH);
  }

  // Work canvas for the cropped & transformed base image
  const work = document.createElement("canvas");
  work.width = outW;
  work.height = outH;
  const wctx = work.getContext("2d", { willReadFrequently: true })!;

  const scaledFullW = fullW * scale;
  const scaledFullH = fullH * scale;
  const cropOffsetX = crop.x * scaledFullW;
  const cropOffsetY = crop.y * scaledFullH;

  wctx.save();
  if (adj.blur > 0) {
    const blurPx = (adj.blur / 1000) * Math.max(outW, outH);
    wctx.filter = `blur(${blurPx.toFixed(2)}px)`;
  }

  // Translate to center of full transformed space relative to crop window
  wctx.translate(scaledFullW / 2 - cropOffsetX, scaledFullH / 2 - cropOffsetY);

  // Auto-scale up when straightening so no empty corners appear
  const rad = (transform.straighten * Math.PI) / 180;
  if (Math.abs(transform.straighten) > 0.05) {
    const absCos = Math.abs(Math.cos(rad));
    const absSin = Math.abs(Math.sin(rad));
    const coverScale = Math.max(
      (scaledFullW * absCos + scaledFullH * absSin) / Math.max(1, scaledFullW),
      (scaledFullW * absSin + scaledFullH * absCos) / Math.max(1, scaledFullH),
    );
    wctx.scale(coverScale, coverScale);
  }

  wctx.rotate(((rot90 + transform.straighten) * Math.PI) / 180);
  wctx.scale(transform.flipH ? -1 : 1, transform.flipV ? -1 : 1);

  const drawW = sourceImage.naturalWidth * scale;
  const drawH = sourceImage.naturalHeight * scale;
  wctx.drawImage(sourceImage, -drawW / 2, -drawH / 2, drawW, drawH);
  wctx.restore();

  // Optional Mosaic / Pixelate effect
  if (adj.pixelate > 0) {
    const block = Math.max(2, Math.round((adj.pixelate / 500) * Math.max(outW, outH)));
    const sw = Math.max(1, Math.round(outW / block));
    const sh = Math.max(1, Math.round(outH / block));
    const small = document.createElement("canvas");
    small.width = sw;
    small.height = sh;
    const sctx = small.getContext("2d")!;
    sctx.drawImage(work, 0, 0, sw, sh);
    wctx.save();
    wctx.imageSmoothingEnabled = false;
    wctx.clearRect(0, 0, outW, outH);
    wctx.drawImage(small, 0, 0, sw, sh, 0, 0, outW, outH);
    wctx.restore();
  }

  // 2. Pixel-level color/tone/optics/effects pipeline
  applyPixelPipeline(wctx, outW, outH, adj);

  // 3. Spot-blur brush strokes (localized privacy blur painted on top of processed base)
  const spotBlurStrokes = strokes.filter((s) => s.mode === "spot-blur");
  if (spotBlurStrokes.length > 0) {
    const blurred = document.createElement("canvas");
    blurred.width = outW;
    blurred.height = outH;
    const bctx = blurred.getContext("2d")!;
    const blurAmt = Math.max(8, Math.round(Math.max(outW, outH) * 0.02));
    bctx.filter = `blur(${blurAmt}px)`;
    bctx.drawImage(work, 0, 0);

    const mask = document.createElement("canvas");
    mask.width = outW;
    mask.height = outH;
    const mctx = mask.getContext("2d")!;
    mctx.lineCap = "round";
    mctx.lineJoin = "round";
    for (const s of spotBlurStrokes) {
      if (s.points.length === 0) continue;
      mctx.strokeStyle = "#ffffff";
      mctx.lineWidth = (s.size / 1000) * Math.max(outW, outH);
      mctx.beginPath();
      s.points.forEach((pt, idx) => {
        const px = pt.x * outW;
        const py = pt.y * outH;
        if (idx === 0) mctx.moveTo(px, py);
        else mctx.lineTo(px, py);
      });
      if (s.points.length === 1) {
        const pt = s.points[0]!;
        mctx.lineTo(pt.x * outW + 0.1, pt.y * outH + 0.1);
      }
      mctx.stroke();
    }
    bctx.globalCompositeOperation = "destination-in";
    bctx.filter = "none";
    bctx.drawImage(mask, 0, 0);
    wctx.drawImage(blurred, 0, 0);
  }

  // 4. Paint layer (brush + eraser strokes)
  const paintStrokes = strokes.filter((s) => s.mode === "brush" || s.mode === "eraser");
  if (paintStrokes.length > 0) {
    const paintCanvas = document.createElement("canvas");
    paintCanvas.width = outW;
    paintCanvas.height = outH;
    const pctx = paintCanvas.getContext("2d")!;
    pctx.lineCap = "round";
    pctx.lineJoin = "round";

    for (const s of paintStrokes) {
      if (s.points.length === 0) continue;
      pctx.save();
      const pxSize = Math.max(1, (s.size / 1000) * Math.max(outW, outH));
      pctx.lineWidth = pxSize;
      pctx.globalAlpha = s.opacity;
      if (s.mode === "eraser") {
        pctx.globalCompositeOperation = "destination-out";
        pctx.strokeStyle = "rgba(0,0,0,1)";
      } else {
        pctx.globalCompositeOperation = s.blendMode;
        pctx.strokeStyle = s.color;
        if (s.softness > 0) {
          pctx.shadowColor = s.color;
          pctx.shadowBlur = pxSize * s.softness * 0.7;
        }
      }
      pctx.beginPath();
      s.points.forEach((pt, idx) => {
        const px = pt.x * outW;
        const py = pt.y * outH;
        if (idx === 0) pctx.moveTo(px, py);
        else pctx.lineTo(px, py);
      });
      if (s.points.length === 1) {
        const pt = s.points[0]!;
        pctx.lineTo(pt.x * outW + 0.1, pt.y * outH + 0.1);
      }
      pctx.stroke();
      pctx.restore();
    }

    wctx.drawImage(paintCanvas, 0, 0);
  }

  // 5. Render visible overlay layers (bottom-to-top order in array)
  const refUnit = Math.max(outW, outH) / 1000;
  for (const layer of layers) {
    if (!layer.visible) continue;
    wctx.save();
    wctx.globalAlpha = layer.opacity;
    wctx.globalCompositeOperation = layer.blendMode;
    const cx = layer.x * outW;
    const cy = layer.y * outH;
    wctx.translate(cx, cy);
    wctx.rotate((layer.rotation * Math.PI) / 180);

    if (layer.kind === "text") {
      const fontSizePx = Math.max(8, layer.fontSize * refUnit);
      const fontStr = `${layer.italic ? "italic " : ""}${layer.fontWeight} ${fontSizePx}px ${layer.fontFamily}`;
      wctx.font = fontStr;
      wctx.textAlign = "center";
      wctx.textBaseline = "middle";

      const lines = (layer.text || " ").split("\n");
      const lineHeight = fontSizePx * 1.25;
      const maxLineW = Math.max(...lines.map((l) => wctx.measureText(l).width), fontSizePx);
      const totalTextH = lines.length * lineHeight;

      if (layer.bgColor && layer.bgColor !== "transparent") {
        const pad = layer.bgPadding * refUnit;
        wctx.fillStyle = layer.bgColor;
        const rx = -maxLineW / 2 - pad;
        const ry = -totalTextH / 2 - pad * 0.6;
        const rw = maxLineW + pad * 2;
        const rh = totalTextH + pad * 1.2;
        wctx.beginPath();
        wctx.roundRect(rx, ry, rw, rh, 10 * refUnit);
        wctx.fill();
      }

      if (layer.shadowBlur > 0) {
        wctx.shadowColor = layer.shadowColor;
        wctx.shadowBlur = layer.shadowBlur * refUnit;
        wctx.shadowOffsetY = 2 * refUnit;
      }

      lines.forEach((line, idx) => {
        const ly = (idx - (lines.length - 1) / 2) * lineHeight;
        if (layer.strokeWidth > 0) {
          wctx.strokeStyle = layer.strokeColor;
          wctx.lineWidth = layer.strokeWidth * refUnit * 2;
          wctx.lineJoin = "round";
          wctx.strokeText(line, 0, ly);
        }
        wctx.fillStyle = layer.color;
        wctx.fillText(line, 0, ly);
      });
    } else if (layer.kind === "shape") {
      const sw = layer.w * outW;
      const sh = layer.h * outH;
      const strokePx = layer.strokeWidth * refUnit;
      wctx.fillStyle = layer.fillColor;
      wctx.strokeStyle = layer.strokeColor;
      wctx.lineWidth = strokePx;
      wctx.lineCap = "round";
      wctx.lineJoin = "round";

      if (layer.shapeType === "rect") {
        if (layer.fillEnabled) wctx.fillRect(-sw / 2, -sh / 2, sw, sh);
        if (strokePx > 0) wctx.strokeRect(-sw / 2, -sh / 2, sw, sh);
      } else if (layer.shapeType === "rounded") {
        wctx.beginPath();
        wctx.roundRect(-sw / 2, -sh / 2, sw, sh, Math.min(sw, sh) * 0.18);
        if (layer.fillEnabled) wctx.fill();
        if (strokePx > 0) wctx.stroke();
      } else if (layer.shapeType === "ellipse") {
        wctx.beginPath();
        wctx.ellipse(0, 0, Math.max(1, sw / 2), Math.max(1, sh / 2), 0, 0, Math.PI * 2);
        if (layer.fillEnabled) wctx.fill();
        if (strokePx > 0) wctx.stroke();
      } else if (layer.shapeType === "line" || layer.shapeType === "arrow") {
        wctx.beginPath();
        wctx.moveTo(-sw / 2, 0);
        wctx.lineTo(sw / 2, 0);
        wctx.stroke();
        if (layer.shapeType === "arrow") {
          const head = Math.max(10 * refUnit, strokePx * 3.5);
          wctx.beginPath();
          wctx.moveTo(sw / 2, 0);
          wctx.lineTo(sw / 2 - head, -head * 0.65);
          wctx.moveTo(sw / 2, 0);
          wctx.lineTo(sw / 2 - head, head * 0.65);
          wctx.stroke();
        }
      }
    } else if (layer.kind === "image") {
      const ovImg = overlayImageCache.get(layer.src);
      if (ovImg && ovImg.complete && ovImg.naturalWidth > 0) {
        const sw = layer.w * outW;
        const sh = layer.h * outH;
        wctx.drawImage(ovImg, -sw / 2, -sh / 2, sw, sh);
      }
    }

    wctx.restore();
  }

  // 6. Composite onto targetCanvas with optional rounded corners inside border
  ctx.save();
  const radiusPx = (adj.borderRadius / 1000) * Math.min(outW, outH);
  if (radiusPx > 0) {
    ctx.beginPath();
    ctx.roundRect(borderPx, borderPx, outW, outH, radiusPx);
    ctx.clip();
  }
  ctx.drawImage(work, borderPx, borderPx);
  ctx.restore();

  return { width: totalW, height: totalH };
}
