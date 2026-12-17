# Phase 4, Batch 2 — Code-Backed Claims Audit (`seo-reports/batch2-claims.md`)

Audit date: 2026-12-17  
Scope: `merge-pdf`, `split-pdf`, `compress-pdf`, `image-to-pdf`, `pdf-to-word`, `word-to-pdf`, `pdf-to-jpg`, `jpg-to-pdf`, `sign-pdf`, `edit-pdf`  
Rule: Every claim (processing location, formats, batch/size limits, engine options, free tier, no-watermark, twin-pair rules) is verified directly against `src/config/siteFacts.ts`, `src/lib/pricing-config.ts`, `src/lib/pdf-engine.ts`, `src/lib/to-pdf-converters/types.ts`, `src/lib/pdf-converters/types.ts`, and `src/components/PdfToolWorkspace.tsx` (read-only).

---

## Shared PDF Workspace Facts (All 10 Batch 2 Tools)
| Claim | Source Citation |
|---|---|
| `processingLocation === "browser"` (runs locally inside browser tab; zero remote uploads) | `getProcessingLocation(slug) === "browser"` (`src/config/siteFacts.ts:23-37`); `src/routes/privacy.tsx:126-128`; `PRIVACY_SUMMARY_TEXT` (`src/lib/pricing-config.ts:37-38`) |
| Max upload size `30 MB` per file | `SITE_FACTS.maxFileSizeLabel` (`src/config/siteFacts.ts:79-80`); enforced `file.size > 30 * 1024 * 1024` in `src/components/PdfToolWorkspace.tsx:2462-2465` |
| Max `10` files per selection for standard multi-file PDF tools (`merge-pdf`, `image-to-pdf`, `jpg-to-pdf`) | `maxBatchFiles = ... ? 25 : 10` in `src/components/PdfToolWorkspace.tsx:2444-2448` |
| Automatic password-protected PDF detection + local unlock prompt (and silent owner-restriction unlock) | `checkPdfEncryption` & `unlockPdfDocument` in `src/components/PdfToolWorkspace.tsx:2484-2530` |
| `5` free guest uses/day, `10` daily Bronze Tokens on free account, no watermarks | `SITE_FACTS.guestFreeUsesPerDay` (`5`), `SITE_FACTS.signedInDailyBronzeTokens` (`10`), `PRICING_CONFIG.free.features` (`src/lib/pricing-config.ts:26-27, 55`); default `creditCost = 1` in `src/admin/lib/admin-store.ts:1198-1201` |

---

## Twin-Pair & Canonical Group Compliance
| Pair | `canonicalGroup` | Differentiation Basis (Verified in Code) | Twin Protected? |
|---|---|---|---|
| `pdf-to-word` ↔ `pdf-to-docx` | `pdf-to-word-family` | Same `.docx` converter (`src/lib/pdf-converters/index.ts:76-78`). Differentiated strictly by user intent/audience (Microsoft Word resumes/contracts vs OOXML `.docx` cross-suite). Two-way `whichOneNote` links present. | `pdf-to-docx` untouched |
| `word-to-pdf` ↔ `docx-to-pdf` | `word-to-pdf-family` | Real input-scope difference in `TO_PDF_TOOL_REGISTRY` (`src/lib/to-pdf-converters/types.ts:58-79`): `word-to-pdf` accepts `.docx,.doc`, whereas `docx-to-pdf` accepts `.docx` only. Two-way `whichOneNote` links present. | `docx-to-pdf` untouched |
| `image-to-pdf` ↔ `jpg-to-pdf` | `image-to-pdf-family` *(newly added)* | Real input-scope difference in `TO_PDF_TOOL_REGISTRY` (`src/lib/to-pdf-converters/types.ts:212-233`): `image-to-pdf` accepts mixed formats (`.jpg,.jpeg,.png,.webp,.heic,.heif,.svg,.tif,.tiff,.bmp`), whereas `jpg-to-pdf` accepts `.jpg,.jpeg` only. Two-way `whichOneNote` links added. | Both drafted with `<50%` intro similarity |

---

## Per-Tool Engine Claims

### 1. `merge-pdf`
- **Client-side `pdf-lib` page assembly preserving selectable text/vectors:** `mergePdfDocuments()` (`PDFDocument.create()` + `copyPages()`) in `src/lib/pdf-engine.ts:123-136`.
- **Up to 10 PDFs per selection (`30 MB` each), reorderable, password unlock prompt:** `src/components/PdfToolWorkspace.tsx:301, 2444, 2462, 2484-2525, 3273`.

### 2. `split-pdf`
- **Three split modes (`ranges`, `all`, `halve`):** `splitMode: "ranges" | "all" | "halve"` in `src/components/PdfToolWorkspace.tsx:319-320, 3285`.
- **Comma-separated & hyphenated range parsing (`1-3, 5, 8-10`) via `pdf-lib`:** `splitPdfDocument()` in `src/lib/pdf-engine.ts:141-155`.

### 3. `compress-pdf`
- **Two compression modes (`target` KB/MB size vs `preset`):** `compressMode: "target" | "preset"` in `src/components/PdfToolWorkspace.tsx:627, 3298-3315`.
- **Three preset levels (`extreme`, `recommended`, `high`) + exact `originalSize` / `compressedSize` reporting:** `compressLevel: "extreme" | "recommended" | "high"` (`src/components/PdfToolWorkspace.tsx:628`); `compressPdfDocument()` return shape (`src/lib/pdf-engine.ts:927-941`).

### 4. `image-to-pdf`
- **Mixed-format multi-file intake (`JPG, JPEG, PNG, WebP, HEIC, HEIF, SVG, TIFF, BMP`, up to 10 files):** `TO_PDF_TOOL_REGISTRY["image-to-pdf"]` (`accept: ".jpg,.jpeg,.png,.webp,.heic,.heif,.svg,.tif,.tiff,.bmp,image/*"`, `multiFile: true`) in `src/lib/to-pdf-converters/types.ts:223-233`; `maxBatchFiles = 10` in `src/components/PdfToolWorkspace.tsx:2444`.
- **Page size (`a4`, `letter`, `fit`), orientation (`portrait`, `landscape`, `auto`), margins (`marginPt`):** `ToPdfOptions` in `src/lib/to-pdf-converters/types.ts:373-375`; `convertImagesToPdf()` in `src/lib/pdf-engine.ts:2749-2758`.

### 5. `jpg-to-pdf`
- **Dedicated JPEG-only multi-file intake (`.jpg`, `.jpeg`, `image/jpeg`, up to 10 files):** `TO_PDF_TOOL_REGISTRY["jpg-to-pdf"]` (`accept: ".jpg,.jpeg,image/jpeg"`, `multiFile: true`) in `src/lib/to-pdf-converters/types.ts:212-222`; `maxBatchFiles = 10` in `src/components/PdfToolWorkspace.tsx:2444`.
- **Page size (`a4`, `letter`, `fit`), orientation (`portrait`, `landscape`, `auto`), margins (`marginPt`):** `ToPdfOptions` in `src/lib/to-pdf-converters/types.ts:373-375`; `convertImagesToPdf()` in `src/lib/pdf-engine.ts:2749-2758`.

### 6. `pdf-to-word`
- **Outputs `.docx` locally in browser:** `convertPdfToDocx()` in `src/lib/pdf-converters/index.ts:76-78`.
- **Two layout modes (`editable` vs `exact-visual`):** `supportsLayoutMode: true` & `layoutMode?: "editable" | "exact-visual"` in `src/lib/pdf-converters/types.ts:54, 266`.
- **Honest scanned-PDF caveat pointing to `/tools/pdf-ocr`:** native text extraction works on digital PDFs; scanned PDFs need `pdf-ocr` (`src/lib/to-pdf-converters/types.ts:47-57`).

### 7. `word-to-pdf`
- **Accepts both `.docx` and legacy `.doc` (`application/msword`, OOXML MIME):** `TO_PDF_TOOL_REGISTRY["word-to-pdf"]` (`accept: ".docx,.doc,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"`) in `src/lib/to-pdf-converters/types.ts:58-68`.
- **Preserves headings, paragraphs, lists, tables, and embedded images onto `A4`, `Letter`, or `Fit` PDF pages:** `TO_PDF_TOOL_REGISTRY["word-to-pdf"].description` (`:66`) & `ToPdfOptions` (`:373-375`).

### 8. `pdf-to-jpg`
- **Configurable DPI (`72`, `150`, `200`, `300`) and JPEG quality (`50–100`) + single JPG or multi-page ZIP export:** `PDF_CONVERTER_REGISTRY["pdf-to-jpg"]` (`supportsDpi: true`, `supportsImageQuality: true`, description `:174-176`) & `PdfConversionOptions` (`dpi?: 72 | 150 | 200 | 300`, `imageQuality?: number`) in `src/lib/pdf-converters/types.ts:174-176, 269-272`; `convertPdfToJpg()` in `src/lib/pdf-converters/index.ts:103-104`.

### 9. `sign-pdf`
- **Three signature input methods (Draw, Type cursive, Upload image):** `src/components/PdfToolWorkspace.tsx:271-272, 2951-3009, 4377`.
- **Drag/resize coordinates, `signAllPages`, optional `includeDate`/`dateText`, optional `signerName`:** `SignPdfOptions` in `src/lib/pdf-engine.ts:3939-3950`.
- **Honest legal distinction:** visual electronic signature stamp via `pdf-lib` (`signPdfDocument`), not a cryptographic PKI/Aadhaar/eIDAS certificate (`src/lib/pdf-engine.ts:3953`).

### 10. `edit-pdf`
- **Seven element kinds (`text`, `whiteout`, `highlight`, `rect`, `circle`, `line`, `image`) + 5 image shapes (`rect`, `rounded`, `circle`, `pill`, `diamond`):** `PdfEditElementKind` & `PdfImageShape` in `src/lib/pdf-engine.ts:2881-2896`.
- **12 standard PostScript PDF fonts + extracted-element replacement (`sourceId`) + Undo/Redo:** `applyEditsToPdf()` (`src/lib/pdf-engine.ts:2898-2912, 3084-3098`); `editUndoStack`/`editRedoStack` (`src/components/PdfToolWorkspace.tsx:690-699`).

---

## Line-by-Line Compliance Verification (Approval Gate)
| Page | Forbidden / Restricted Claims Checked | Result |
|---|---|---|
| `compress-pdf` | No promised `%` reductions (e.g. `"reduce by 90%"`); explicitly states *"Actual compression results depend on the file's structure and embedded images"* | PASS |
| `merge-pdf` / `split-pdf` | Only code-enforced limits stated (`10` files/selection for `merge-pdf`, `30 MB` per file from `PdfToolWorkspace.tsx:2444, 2462` & `SITE_FACTS.maxFileSizeLabel`); zero invented page limits | PASS |
| `sign-pdf` | Zero occurrences of `"legally binding"`, `"certified"`, `"bank-grade"`, `"eIDAS"`, or `"ESIGN"`; strictly describes placing a drawn/typed/uploaded signature image + optional date & signer name onto PDF pages | PASS |
| All 10 tools | Zero `"no sign-up"` claims; all `processingLocation === "browser"` aligned with homepage & `/privacy`; all twin pairs (`pdf-to-word`↔`pdf-to-docx`, `word-to-pdf`↔`docx-to-pdf`, `image-to-pdf`↔`jpg-to-pdf`) verified `<50%` intro similarity | PASS |
