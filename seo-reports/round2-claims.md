# Batch 1, Round 2 — Code-Backed Claims Audit (`seo-reports/round2-claims.md`)

Audit date: 2026-12-17  
Scope: `compress-image`, `resize-image`, `crop-image`, `convert-to-jpg`, `image-to-text-ocr`, `blur-face`, `photo-editor`  
Rule: Every claim in title, meta description, H1, intro, steps, benefits, use cases, specs table, FAQ, and pricing CTA is verified against `src/config/siteFacts.ts`, `src/lib/pricing-config.ts`, or the live tool implementation.

---

## Mismatches Found & Fixed Before Approval
1. **`photo-editor` meta description & fallback intro:** Replaced `"HSL"` with `"color sliders"` (`144` chars, keeps `"online photo editor"`). Verified `EditorAdjustments` (`src/lib/photo-editor-engine.ts:51-57`) exposes global `temperature`, `tint`, `vibrance`, `saturation`, `hue`, `grayscale`, and `sepia` sliders rather than per-hue-band HSL wheels.
2. **`image-to-text-ocr` processing wording:** Updated copy to accurately reflect `performAdvancedOcr()` (`src/lib/ocrEngine.ts:486-570`), which attempts `/api/ocr` when available and runs client-side `tesseract.js` in the browser—matching `getProcessingLocation("image-to-text-ocr") === "hybrid"` (`src/config/siteFacts.ts:28-31`) and `PRIVACY_SUMMARY_TEXT` (`src/lib/pricing-config.ts:37-38`).
3. **`blur-face` meta description (fixed in prior commit `48b6389`):** Replaced `"manual brush controls"` with `"draggable mask regions"` (`141` chars) to match draggable/resizable oval and rectangular face masks (`src/components/workspace/WorkspaceControlsCreative.tsx:568-571`).

---

## Per-Tool Claims Table

### 1. `compress-image` (`processingLocation: "browser"`)
| Claim in Copy | Source Citation |
|---|---|
| Runs locally in browser (no remote upload) | `getProcessingLocation("compress-image") === "browser"` (`src/config/siteFacts.ts:33-37`); client-side Canvas pipeline in `src/components/InteractiveToolWorkspace.tsx:3750-3880`; `src/routes/privacy.tsx:126-128` |
| Accepts & exports JPG, PNG, WebP | `compressFormat` state (`"auto" \| "image/webp" \| "image/jpeg" \| "image/png"`) in `src/components/InteractiveToolWorkspace.tsx:100, 3755-3766` |
| Max upload size `30 MB` | `SITE_FACTS.maxFileSizeLabel` (`src/config/siteFacts.ts:79-80`); enforced `selected.size > 30 * 1024 * 1024` in `src/components/InteractiveToolWorkspace.tsx:1019-1020` |
| Quality slider `5%–98%` (High Fidelity `>=80%`, Balanced Size `>=50%`, Max Savings `<50%`) | `src/components/workspace/WorkspaceControlsCore.tsx:160-212` |
| Target KB/MB mode + smart presets strictly below original file size | `compressMode === "size"`, `targetSizeInput`, `targetSizeUnit`, `smartTargetPresets` in `src/components/workspace/WorkspaceControlsCore.tsx:137, 307-325` |
| `5` guest uses/day, `10` daily Bronze Tokens, no watermark | `SITE_FACTS.guestFreeUsesPerDay` (`5`), `SITE_FACTS.signedInDailyBronzeTokens` (`10`), `PRICING_CONFIG.free.features` (`src/lib/pricing-config.ts:26-27, 55`); default `creditCost = 1` in `src/admin/lib/admin-store.ts:1198-1201` |

### 2. `resize-image` (`processingLocation: "browser"`)
| Claim in Copy | Source Citation |
|---|---|
| Runs locally in browser via Canvas resampling | `getProcessingLocation("resize-image") === "browser"` (`src/config/siteFacts.ts:33-37`); `src/components/InteractiveToolWorkspace.tsx:3109, 3903-3922`; `src/routes/privacy.tsx:126-128` |
| Exact pixel Width/Height inputs + Maintain Aspect Ratio lock + Percentage Scale Presets | `targetWidth`, `targetHeight`, `maintainAspect`, `Percentage Scale Presets` in `src/components/workspace/WorkspaceControlsCore.tsx:438-516` |
| `Same Quality` vs `Quality Improvement` (multi-step HD sharpening) modes | `resizeQualityMode` (`"same" \| "improved"`) in `src/components/workspace/WorkspaceControlsCore.tsx:399-435`; `applyHDResizingEnhancement` in `src/components/InteractiveToolWorkspace.tsx:3314, 3408` |
| Live Output Size Summary (dimensions + estimated/actual bytes) | `Output Size Summary` card in `src/components/workspace/WorkspaceControlsCore.tsx:518-566` |
| PNG, JPG, WebP up to `30 MB`; `5` guest uses/day; `10` daily Bronze Tokens; no watermark | `SITE_FACTS.maxFileSizeLabel`, `SITE_FACTS.guestFreeUsesPerDay`, `SITE_FACTS.signedInDailyBronzeTokens`, `src/components/InteractiveToolWorkspace.tsx:1019, 3903-3922` |

### 3. `crop-image` (`processingLocation: "browser"`)
| Claim in Copy | Source Citation |
|---|---|
| Runs locally in browser | `getProcessingLocation("crop-image") === "browser"` (`src/config/siteFacts.ts:33-37`); `src/components/InteractiveToolWorkspace.tsx:3091, 3312` |
| Aspect ratio presets: `Free`, `1:1`, `4:3`, `16:9`, `9:16` | `(["free", "1:1", "4:3", "16:9", "9:16"] as const)` in `src/components/workspace/WorkspaceControlsCore.tsx:576-589` |
| Interactive draggable corner/edge crop box + live pixel readout (`cropPixelWidth × cropPixelHeight px`) | `src/components/workspace/WorkspaceControlsCore.tsx:592-603` |
| PNG, JPG, WebP up to `30 MB`; `5` guest uses/day; `10` daily Bronze Tokens; no watermark | `SITE_FACTS.maxFileSizeLabel`, `SITE_FACTS.guestFreeUsesPerDay`, `SITE_FACTS.signedInDailyBronzeTokens`, `src/components/InteractiveToolWorkspace.tsx:1019` |

### 4. `convert-to-jpg` (`processingLocation: "browser"`)
| Claim in Copy | Source Citation |
|---|---|
| Runs locally in browser | `getProcessingLocation("convert-to-jpg") === "browser"` (`src/config/siteFacts.ts:33-37`); `src/components/InteractiveToolWorkspace.tsx:3139, 3894` |
| Accepts PNG, WebP, GIF, BMP, AVIF; exports full-quality `.jpg` | `src/components/InteractiveToolWorkspace.tsx:147-151, 1261-1265`; `Full Quality JPEG (.jpg)` in `src/components/workspace/WorkspaceControlsCore.tsx:608-627`; `src/seo/keywordMap.ts` |
| Automatically fills transparent pixels with solid white (`#FFFFFF`) before JPEG encoding | `ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, canvas.width, canvas.height);` in `src/components/InteractiveToolWorkspace.tsx:3137-3146` |
| Companion tool Convert From JPG supports PNG, WebP, AVIF, GIF, BMP, TIFF | `src/components/workspace/WorkspaceControlsCore.tsx:636-644` |
| Max `30 MB`; `5` guest uses/day; `10` daily Bronze Tokens; no watermark | `SITE_FACTS.maxFileSizeLabel`, `SITE_FACTS.guestFreeUsesPerDay`, `SITE_FACTS.signedInDailyBronzeTokens` |

### 5. `image-to-text-ocr` (`processingLocation: "hybrid"`)
| Claim in Copy | Source Citation |
|---|---|
| Hybrid pipeline: browser-side Tesseract.js + optional `/api/ocr` server RAM pass discarded immediately | `getProcessingLocation("image-to-text-ocr") === "hybrid"` (`src/config/siteFacts.ts:28-31`); `performAdvancedOcr()` in `src/lib/ocrEngine.ts:149-150, 486-570`; `PRIVACY_SUMMARY_TEXT` (`src/lib/pricing-config.ts:37-38`) |
| `79` built-in OCR languages (including English, Hindi, Gujarati, Spanish, French, German, Simplified & Traditional Chinese) + custom Tesseract language code | `OCR_SUPPORTED_LANGUAGES.length === 79` (`src/lib/workspace/pixel-and-barcode-engines.ts:1073`); custom code support in `src/components/workspace/WorkspaceControlsDecoders.tsx:561-575` & `src/components/InteractiveToolWorkspace.tsx:3667` |
| Embedded QR code & barcode detection + structured/plain/JSON formatting + clipboard copy / TXT download | `detectBarcodesAndQRs(canvas)` (`src/components/InteractiveToolWorkspace.tsx:3673`), `assembleOcrOutputText(..., structure: "structured" \| "plain" \| "json")` (`src/lib/workspace/pixel-and-barcode-engines.ts:1079-1088`) |
| Transparent images flattened onto white canvas before OCR | `src/components/InteractiveToolWorkspace.tsx:3141-3145` |
| Max `30 MB`; `5` guest uses/day; `10` daily Bronze Tokens; Silver plans from `₹499` (`40` tokens); Gold packs from `₹199` | `SITE_FACTS.maxFileSizeLabel`, `SITE_FACTS.guestFreeUsesPerDay`, `SITE_FACTS.signedInDailyBronzeTokens`, `SITE_FACTS.plans.lite`, `SITE_FACTS.minGoldPackPriceInr` |

### 6. `blur-face` (`processingLocation: "server"`)
| Claim in Copy | Source Citation |
|---|---|
| Processes over HTTPS on bg.tools server CPU workers in volatile server RAM, discarded immediately | `getProcessingLocation("blur-face") === "server"` (`src/config/siteFacts.ts:23-26`); `/api/detect-faces` & `/api/blur-face` proxy in `src/server.ts:588-645`; `PRIVACY_SUMMARY_TEXT` (`src/lib/pricing-config.ts:37-38`) |
| Auto face detection on upload + manual add, delete, drag, and resize mask controls | Auto-detect effect in `src/components/InteractiveToolWorkspace.tsx:2191-2195`; `handleAddFaceBox`, `handleDeleteFace`, `handleAutoDetectFaces` in `src/components/workspace/WorkspaceControlsCreative.tsx:286, 297, 358, 384, 568-571` |
| Styles: `Blur` (Gaussian), `Pixel` (Mosaic), `Black` (Blackout); Shapes: `Oval / Ellipse` & `Rectangle` | `src/components/workspace/WorkspaceControlsCreative.tsx:475-519` |
| Strength slider `5%–50%` with `15%`, `25%`, `40%` presets | `min="5" max="50"` and presets `[15, 25, 40]` in `src/components/workspace/WorkspaceControlsCreative.tsx:535-562` |
| Max `30 MB` & `6000×6000 px (36 MP)`; `5` guest uses/day; `10` daily Bronze Tokens; Silver plans from `₹499`; Gold packs from `₹199`; no watermark | `SITE_FACTS.maxFileSizeLabel`, `SITE_FACTS.maxResolutionLabel`, `SITE_FACTS.guestFreeUsesPerDay`, `SITE_FACTS.signedInDailyBronzeTokens`, `SITE_FACTS.plans.lite`, `SITE_FACTS.minGoldPackPriceInr` |

### 7. `photo-editor` (`processingLocation: "browser"`)
| Claim in Copy | Source Citation |
|---|---|
| Runs locally inside browser using HTML5 Canvas compositing | `getProcessingLocation("photo-editor") === "browser"` (`src/config/siteFacts.ts:33-37`); `renderCompositeCanvas` in `src/components/PhotoEditorStudio.tsx:53, 1212-1246`; `src/routes/privacy.tsx:126-128` |
| Light sliders: Exposure, Brightness, Contrast, Highlights, Shadows, Whites, Blacks, Fade | `EditorAdjustments` in `src/lib/photo-editor-engine.ts:41-49` |
| Color sliders: Temperature, Tint, Vibrance, Saturation, Hue, Grayscale, Sepia | `EditorAdjustments` in `src/lib/photo-editor-engine.ts:51-57` |
| Detail, Optics & Creative: Clarity, Sharpen, Vignette, Grain, Duotone, Split Toning, RGB/R/G/B Tone Curves | `EditorAdjustments` & `CurveChannels` in `src/lib/photo-editor-engine.ts:28-38, 59-85`; `Tone Curves` widget in `src/components/PhotoEditorStudio.tsx:256-436` |
| Live RGB + Luminance Histogram, Auto Enhance, Split & Before comparison, Studio Presets | `HistogramWidget` (`src/components/PhotoEditorStudio.tsx:196-245`), `computeAutoEnhance` (`:48, 1180-1190`), `compareSplit` (`:473, 735`), `STUDIO_PRESETS` (`:47`) |
| Tools & shortcuts (`V, H, C, B, E, R, T, U, I`): Select, Pan, Crop, Brush, Eraser, Spot-Blur, Text, Shape, Eyedropper | `ActiveTool` & keydown handler in `src/components/PhotoEditorStudio.tsx:67-76, 701-709` |
| Text/Shape/Image layers with `11` blend modes | `BLEND_MODES` (`11` entries) in `src/lib/photo-editor-engine.ts:14-26`; `OverlayLayer` in `src/components/PhotoEditorStudio.tsx:60-63` |
| Accepts PNG, JPG, WebP (plus GIF/AVIF) up to `30 MB`; exports PNG, JPG, or WebP with no watermark | `accept="image/png,image/jpeg,image/webp,image/gif,image/avif"` (`src/components/PhotoEditorStudio.tsx:1314`); `exportFormat` (`"image/png" \| "image/jpeg" \| "image/webp"`) (`:497, 1234`); `SITE_FACTS.maxFileSizeLabel` |
| Responsive mobile tabbed layout (`Adjust`, `Presets`, `Effects`, `Layers`) | `RightTab = "adjust" \| "presets" \| "effects" \| "layers"` in `src/components/PhotoEditorStudio.tsx:78` |
