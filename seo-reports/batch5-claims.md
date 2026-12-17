# Phase 4, Batch 5 — Claims Audit (`seo-reports/batch5-claims.md`)

Audit date: 2026-12-17  
Scope (20 tools, `status: "draft"`):  
- **5(a) GSC Impressions (11 unwritten tools):** `pdf-to-tiff`, `pdf-to-odt`, `pdf-to-pdfa`, `powerpoint-to-image`, `excel-to-image`, `extract-pdf-images`, `change-pdf-page-size`, `set-pdf-viewer-preferences`, `image-to-hex`, `hex-to-image`, `octal-to-image`  
- **5(b) Remaining Image & Developer (9 unwritten tools):** `image-to-base64`, `image-to-ascii`, `image-to-decimal`, `color-picker-from-image`, `rotate-image`, `square-your-image`, `convert-from-jpg`, `watermark-image`, `generate-password`  
*(Tools from the owner's Batch 5 list already approved in earlier batches: `resize-image`, `compress-image`, `crop-image`, `convert-to-jpg`, `remove-watermark` in Batch 1; `decimal-to-image` in Batch 4.)*

---

## Code Mismatches Caught & Fixed Before Drafting
1. **`excel-to-image` (`src/seo/keywordMap.ts`):** Removed `.csv` from `inputFormats` and `metaDescription` because `InteractiveToolWorkspace.tsx:5133` accepts `.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` only (outputs PNG or JPG via `excelDocOutputFormat` at `:4455`).
2. **`generate-password` (`src/seo/keywordMap.ts`):** Replaced `"Set length, symbols, numbers, and case rules"` with exact real controls in `PdfActiveWorkspaceGrid.tsx:1418-1474` & `PdfToolWorkspace.tsx:2746` (one-click `Generate Strong Key` via `crypto.getRandomValues`, show/hide toggle, plus optional PDF encryption with `Allow Printing` and `Allow Copy Text`).
3. **`/news/image-to-decimal` (5 clicks, pos 4.3) & `image-to-decimal`:** Left `/news/image-to-decimal` completely untouched and preserved `image-to-decimal` title/H1/primaryKeyword/meta in `keywordMap.ts` untouched.

---

## Per-Tool Code & `SITE_FACTS` Citations (All 20 Tools `processingLocation === "browser"`)

| Slug | Verified Technical Claims Cited to Code / `SITE_FACTS` |
|---|---|
| All 20 tools | `getProcessingLocation(slug) === "browser"` (`src/config/siteFacts.ts:23-37`); `SITE_FACTS.maxFileSizeLabel` (`30 MB`); `SITE_FACTS.guestFreeUsesPerDay` (`5`); `SITE_FACTS.signedInDailyBronzeTokens` (`10`); zero watermarks (`src/lib/pricing-config.ts:26-27, 55`); default `creditCost = 1` (`src/admin/lib/admin-store.ts:1198-1201`) |
| `pdf-to-tiff` | Baseline TIFF 6.0, linked multi-page IFDs (`tiffMultiPage`), `PackBits` / `none` (`tiffCompression`), `rgb` / `grayscale` (`tiffColorMode`), `72`/`150`/`200`/`300` DPI (`src/lib/pdf-converters/types.ts:202-211, 270, 278-280`) |
| `pdf-to-odt` | OASIS OpenDocument Text `.odt`, `Editable` & `Exact-Visual` layout modes (`src/lib/pdf-converters/types.ts:214-223, 266`) |
| `pdf-to-pdfa` | ISO 19005 archival structure with embedded sRGB ICC OutputIntent & XMP `pdfaid` metadata, `pdfAStandard: "1b" \| "2b" \| "3b"` (`src/lib/pdf-converters/types.ts:155-165, 282`); neutral wording (recommends external validator for strict filings) |
| `powerpoint-to-image` | Accepts `.pptx` (`InteractiveToolWorkspace.tsx:5134`), exports `PNG` or `JPG` (`:4456`, `WorkspaceControlsDocuments.tsx:797+`) |
| `excel-to-image` | Accepts `.xlsx` (`InteractiveToolWorkspace.tsx:5133`), exports `PNG` or `JPG` (`:4455`, `WorkspaceControlsDocuments.tsx:590+`) |
| `extract-pdf-images` | Extracts embedded raster images as `"original" \| "png" \| "jpg" \| "webp"` (`src/lib/pdf-image-extractor.ts:18, 662-670`) plus page-render option (`ExtractPdfImagesWorkspace.tsx:306`) & ZIP export |
| `change-pdf-page-size` | 10 standard sizes (`A4`, `US Letter`, `US Legal`, `A3`, `A5`, `A6`, `B5`, `B4`, `Tabloid`, `Executive`) + custom dimensions (`src/lib/pdf-engine.ts:1442-1452`); up to `25` files/selection (`PdfToolWorkspace.tsx:2444`) |
| `set-pdf-viewer-preferences` | `pageLayout`, `pageMode`, `nonFullScreenPageMode`, `initialPage`, `zoomMode`, `customZoomPercent` (`25..400`), `direction` (`src/lib/pdf-viewer-preferences.ts:53-61`) |
| `image-to-hex` | `PNG, JPG, WebP, GIF, BMP` → base-16 hex bytes with `Space`/`Comma`/`None`/`Newline` delimiters (`InteractiveToolWorkspace.tsx:346, 3732`) |
| `hex-to-image` | Base-16 hex string decoder → `PNG, JPG, WebP` preview & download (`InteractiveToolWorkspace.tsx:2858`) |
| `octal-to-image` | Base-8 octal byte sequence decoder → `PNG, JPG` preview & download (`InteractiveToolWorkspace.tsx:2858`) |
| `image-to-base64` | `PNG, JPG, WebP, GIF, BMP` → raw Base64 & Data URI (`InteractiveToolWorkspace.tsx:3732`) |
| `image-to-ascii` | `PNG, JPG, WebP, GIF, BMP` → monospace ASCII text art (`InteractiveToolWorkspace.tsx:2337, 3736`) |
| `image-to-decimal` | `PNG, JPG, WebP, GIF, BMP` → 0–255 decimal byte arrays with `Space`/`Comma`/`None`/`Newline` delimiters (`InteractiveToolWorkspace.tsx:346, 3735`); `keywordMap.ts` & `/news/image-to-decimal` untouched |
| `color-picker-from-image` | Crosshair eyedropper (`cursor: "crosshair"` in `WorkspaceCanvasPreview.tsx:690`), HEX/RGB/HSL + palette extraction (`InteractiveToolWorkspace.tsx:1647-1915`, `WorkspaceControlsDocuments.tsx:992+`) |
| `rotate-image` | 90° left/right, custom angle, H/V flip, multi-image batch mode (`PNG`/`JPG`/`WEBP`), background fill (`color`/`gradient`/`blur`/`transparent`) (`WorkspaceControlsCore.tsx:663-745`; `InteractiveToolWorkspace.tsx:1409, 3148-3172`) |
| `square-your-image` | 5 framing modes (`blur`, `color`, `gradient`, `transparent`, `fit`) + `PNG`/`JPG`/`WebP` export (`WorkspaceControlsCreative.tsx:1276-1565`) |
| `convert-from-jpg` | `.jpg`/`.jpeg` → 7 formats: `JPEG`, `PNG`, `WebP`, `AVIF`, `GIF`, `BMP`, `TIFF` (`WorkspaceControlsCore.tsx:630-660`) |
| `watermark-image` | `Text` or `Logo` (`PNG, SVG, JPG, WebP`) mode, drag-and-drop positioning, opacity/tiling, multi-image bulk ZIP (`WorkspaceControlsCore.tsx:1080-1395`; `WorkspaceCompletedView.tsx:913-918`) |
| `generate-password` | `window.crypto.getRandomValues` (`PdfToolWorkspace.tsx:2746`), one-click `Generate Strong Key`, show/hide toggle, optional PDF encryption with `Allow Printing` & `Allow Copy Text` (`PdfActiveWorkspaceGrid.tsx:1418-1474`) |
