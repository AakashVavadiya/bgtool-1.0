import React, { useEffect, useRef, useState } from "react";
import { Pipette, Check, X } from "lucide-react";

interface RGB {
  r: number;
  g: number;
  b: number;
}

interface HSV {
  h: number; // 0..360
  s: number; // 0..100
  v: number; // 0..100
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function hexToRgb(hex: string): RGB {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const num = parseInt(full, 16);
  if (isNaN(num)) return { r: 107, g: 114, b: 128 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex({ r, g, b }: RGB): string {
  const toHex = (v: number) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function rgbToHsv({ r, g, b }: RGB): HSV {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : (d / max) * 100;
  const v = max * 100;
  return { h, s, v };
}

function hsvToRgb({ h, s, v }: HSV): RGB {
  const sn = clamp(s, 0, 100) / 100;
  const vn = clamp(v, 0, 100) / 100;
  const c = vn * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = vn - c;
  let r1 = 0,
    g1 = 0,
    b1 = 0;

  if (h >= 0 && h < 60) [r1, g1, b1] = [c, x, 0];
  else if (h >= 60 && h < 120) [r1, g1, b1] = [x, c, 0];
  else if (h >= 120 && h < 180) [r1, g1, b1] = [0, c, x];
  else if (h >= 180 && h < 240) [r1, g1, b1] = [0, x, c];
  else if (h >= 240 && h < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

export interface CustomColorPickerProps {
  value: string;
  onChange: (hex: string) => void;
  swatches?: Array<{ hex: string; label: string }>;
}

export function CustomColorPicker({ value, onChange, swatches = [] }: CustomColorPickerProps) {
  const [open, setOpen] = useState(false);
  const [hsv, setHsv] = useState<HSV>(() => rgbToHsv(hexToRgb(value)));
  const [hexDraft, setHexDraft] = useState<string>(value.toUpperCase());

  const wrapperRef = useRef<HTMLDivElement>(null);
  const svBoxRef = useRef<HTMLDivElement>(null);
  const hueBarRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<"sv" | "hue" | null>(null);

  // Sync external color updates (e.g. clicking a preset swatch)
  useEffect(() => {
    const rgb = hexToRgb(value);
    const nextHsv = rgbToHsv(rgb);
    setHsv((prev) => ({
      h: nextHsv.s === 0 ? prev.h : nextHsv.h,
      s: nextHsv.s,
      v: nextHsv.v,
    }));
    setHexDraft(value.toUpperCase());
  }, [value]);

  // Close popover on outside click or Escape
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const applyHsv = (next: HSV) => {
    setHsv(next);
    const hex = rgbToHex(hsvToRgb(next));
    setHexDraft(hex.toUpperCase());
    onChange(hex);
  };

  const updateSvFromClient = (clientX: number, clientY: number) => {
    const box = svBoxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const s = clamp(((clientX - rect.left) / rect.width) * 100, 0, 100);
    const v = clamp((1 - (clientY - rect.top) / rect.height) * 100, 0, 100);
    applyHsv({ h: hsv.h, s, v });
  };

  const updateHueFromClient = (clientX: number) => {
    const bar = hueBarRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    if (rect.width <= 0) return;
    const h = clamp(((clientX - rect.left) / rect.width) * 360, 0, 359.9);
    applyHsv({ h, s: hsv.s, v: hsv.v });
  };

  const handleSvPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    draggingRef.current = "sv";
    updateSvFromClient(e.clientX, e.clientY);
  };

  const handleSvPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingRef.current !== "sv") return;
    updateSvFromClient(e.clientX, e.clientY);
  };

  const handleHuePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    draggingRef.current = "hue";
    updateHueFromClient(e.clientX);
  };

  const handleHuePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingRef.current !== "hue") return;
    updateHueFromClient(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
  };

  const currentRgb = hsvToRgb(hsv);
  const pureHueHex = rgbToHex(hsvToRgb({ h: hsv.h, s: 100, v: 100 }));
  const isCustomColor = !swatches.some((s) => s.hex.toLowerCase() === value.toLowerCase());
  const supportsEyeDropper = typeof window !== "undefined" && "EyeDropper" in window;

  const handleEyeDropper = async () => {
    try {
      const EyeDropperCtor = (window as any).EyeDropper;
      if (!EyeDropperCtor) return;
      const dropper = new EyeDropperCtor();
      const res = await dropper.open();
      if (res?.sRGBHex) {
        onChange(res.sRGBHex);
      }
    } catch {
      // user cancelled eyedropper
    }
  };

  const handleRgbChange = (channel: "r" | "g" | "b", raw: string) => {
    const num = clamp(parseInt(raw, 10) || 0, 0, 255);
    const nextRgb = { ...currentRgb, [channel]: num };
    const hex = rgbToHex(nextRgb);
    setHsv(rgbToHsv(nextRgb));
    setHexDraft(hex.toUpperCase());
    onChange(hex);
  };

  const handleHexInput = (raw: string) => {
    const cleaned = raw.startsWith("#") ? raw : `#${raw}`;
    setHexDraft(cleaned.toUpperCase());
    if (/^#[0-9a-fA-F]{6}$/.test(cleaned)) {
      const rgb = hexToRgb(cleaned);
      setHsv(rgbToHsv(rgb));
      onChange(cleaned.toLowerCase());
    }
  };

  return (
    <div ref={wrapperRef} className="relative space-y-2">
      {/* Swatches Row — generous padding prevents any ring/scale clipping on edges */}
      <div className="flex items-center gap-2 flex-wrap px-1.5 py-1.5">
        {swatches.map((swatch) => {
          const isSelected = value.toLowerCase() === swatch.hex.toLowerCase();
          return (
            <button
              key={swatch.hex}
              type="button"
              onClick={() => onChange(swatch.hex)}
              style={{ backgroundColor: swatch.hex }}
              className={`relative h-6 w-6 rounded-full cursor-pointer transition-all flex items-center justify-center shrink-0 ${
                isSelected
                  ? "ring-2 ring-[#ff5500] ring-offset-2 ring-offset-card scale-105 shadow-xs"
                  : "border border-black/15 dark:border-white/20 hover:scale-110"
              }`}
              title={`${swatch.label} (${swatch.hex})`}
            >
              {isSelected && (
                <Check className="h-3 w-3 text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)] stroke-[3]" />
              )}
            </button>
          );
        })}

        {/* Custom Color Picker Trigger Button */}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className={`h-7 pl-1.5 pr-2.5 rounded-full border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all shrink-0 ${
            open || isCustomColor
              ? "border-[#ff5500] bg-[#ff5500]/10 text-[#ff5500] shadow-xs"
              : "border-border bg-secondary/70 hover:border-[#ff5500]/60 text-foreground"
          }`}
          title="Open Custom Color Picker"
        >
          <span
            style={{
              background: isCustomColor
                ? value
                : "conic-gradient(from 0deg, #ef4444, #f59e0b, #10b981, #3b82f6, #8b5cf6, #ec4899, #ef4444)",
            }}
            className="h-4 w-4 rounded-full border border-black/15 dark:border-white/25 shrink-0"
          />
          <span>Custom</span>
        </button>
      </div>

      {/* Inline Custom Color Picker Panel (Never clipped by parent overflow) */}
      {open && (
        <div className="rounded-2xl border-2 border-border bg-card p-3.5 shadow-xl space-y-3 animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                style={{ backgroundColor: value }}
                className="h-5 w-5 rounded-lg border border-black/15 dark:border-white/20 shadow-inner"
              />
              <span className="text-[11px] font-black uppercase tracking-wider text-foreground">
                Custom Watermark Color
              </span>
            </div>
            <div className="flex items-center gap-1">
              {supportsEyeDropper && (
                <button
                  type="button"
                  onClick={handleEyeDropper}
                  className="p-1.5 rounded-lg border border-border bg-secondary/70 hover:border-[#ff5500] hover:text-[#ff5500] text-muted-foreground cursor-pointer transition-colors"
                  title="Pick color from screen"
                >
                  <Pipette className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
                title="Close color picker"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* 2D Saturation / Brightness Gradient Pad */}
          <div
            ref={svBoxRef}
            onPointerDown={handleSvPointerDown}
            onPointerMove={handleSvPointerMove}
            onPointerUp={handlePointerUp}
            style={{
              backgroundColor: pureHueHex,
              touchAction: "none",
            }}
            className="relative w-full h-32 rounded-xl overflow-hidden cursor-crosshair border border-black/10 dark:border-white/15 select-none shadow-inner"
          >
            {/* White horizontal gradient */}
            <div
              style={{ background: "linear-gradient(to right, #ffffff, rgba(255,255,255,0))" }}
              className="absolute inset-0 pointer-events-none"
            />
            {/* Black vertical gradient */}
            <div
              style={{ background: "linear-gradient(to top, #000000, rgba(0,0,0,0))" }}
              className="absolute inset-0 pointer-events-none"
            />
            {/* Active Reticle Thumb */}
            <div
              style={{
                left: `${hsv.s}%`,
                top: `${100 - hsv.v}%`,
                backgroundColor: value,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 h-4 w-4 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.6),0_2px_6px_rgba(0,0,0,0.35)] pointer-events-none"
            />
          </div>

          {/* Hue Rainbow Bar */}
          <div className="space-y-1">
            <div
              ref={hueBarRef}
              onPointerDown={handleHuePointerDown}
              onPointerMove={handleHuePointerMove}
              onPointerUp={handlePointerUp}
              style={{
                background:
                  "linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)",
                touchAction: "none",
              }}
              className="relative w-full h-3.5 rounded-full cursor-pointer border border-black/10 dark:border-white/15 select-none shadow-inner"
            >
              <div
                style={{
                  left: `${(hsv.h / 360) * 100}%`,
                  backgroundColor: pureHueHex,
                }}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-5 w-5 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.45),0_2px_5px_rgba(0,0,0,0.3)] pointer-events-none"
              />
            </div>
          </div>

          {/* HEX + R G B Precision Inputs */}
          <div className="grid grid-cols-12 gap-1.5 items-end">
            <div className="col-span-5 space-y-0.5">
              <label className="text-[9px] font-black uppercase tracking-wider text-muted-foreground block">
                HEX
              </label>
              <input
                type="text"
                value={hexDraft}
                onChange={(e) => handleHexInput(e.target.value)}
                maxLength={7}
                className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-[11px] font-mono font-bold uppercase focus:outline-none focus:border-[#ff5500]"
              />
            </div>
            <div className="col-span-2 space-y-0.5">
              <label className="text-[9px] font-black uppercase tracking-wider text-muted-foreground block text-center">
                R
              </label>
              <input
                type="number"
                min={0}
                max={255}
                value={currentRgb.r}
                onChange={(e) => handleRgbChange("r", e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-1 py-1.5 text-[11px] font-mono font-bold text-center focus:outline-none focus:border-[#ff5500]"
              />
            </div>
            <div className="col-span-2 space-y-0.5">
              <label className="text-[9px] font-black uppercase tracking-wider text-muted-foreground block text-center">
                G
              </label>
              <input
                type="number"
                min={0}
                max={255}
                value={currentRgb.g}
                onChange={(e) => handleRgbChange("g", e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-1 py-1.5 text-[11px] font-mono font-bold text-center focus:outline-none focus:border-[#ff5500]"
              />
            </div>
            <div className="col-span-3 space-y-0.5 flex items-end gap-1">
              <div className="flex-1 space-y-0.5">
                <label className="text-[9px] font-black uppercase tracking-wider text-muted-foreground block text-center">
                  B
                </label>
                <input
                  type="number"
                  min={0}
                  max={255}
                  value={currentRgb.b}
                  onChange={(e) => handleRgbChange("b", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-1 py-1.5 text-[11px] font-mono font-bold text-center focus:outline-none focus:border-[#ff5500]"
                />
              </div>
            </div>
          </div>

          {/* Done Button */}
          <div className="flex justify-end pt-0.5">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-xl bg-[#ff5500] hover:bg-[#e64d00] px-3.5 py-1.5 text-[11px] font-extrabold text-white shadow-xs cursor-pointer transition-colors"
            >
              Apply Color
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
