# Phase 4, Batch 4 — Claims Audit & Protected Pages Report (`seo-reports/batch4-claims.md`)

Audit date: 2026-12-17  
Scope (16 tools, `status: "draft"`): `create-invoice`, `pdf-invoice-to-einvoice`, `image-to-excel`, `binary-to-image`, `html-to-image`, `base64-to-image`, `image-to-powerpoint`, `word-to-image`, `ascii-to-image`, `image-to-binary`, `pdf-to-rtf`, `decimal-to-image`, `meme-generator`, `change-pdf-document-info`, `pdf-ocr`, `image-to-octal`.  
*(Note: `blur-face`, `upscale-image`, and `image-to-text-ocr` from the GSC list were already rewritten and approved in Batch 1; `/news/image-to-decimal` with 5 clicks @ pos 4.3 was left completely untouched.)*

---

## Forensic Audit: `/tools/create-electronic-invoice`
- **Git history (`01bca93b42a1a655a7c91f76d9b2270cc6b4325e`, Nov 19 2026 — `chore(tools): remove Create Electronic Invoice and Create Invoice Visually tools`):**
  - **Old SEO copy (`01bca93^:src/lib/tools-catalog/pdf-core-tools.ts`):** Title `"Create Electronic Invoice Online Free — E-Invoice Generator"`, outputs `"E-Invoice XML / PDF"`, copy claimed *"Generate structured electronic invoices in XML format compliant with major e-invoicing standards... Choose e-invoice standard. Download XML and PDF."*
  - **Old actual code (`01bca93^:src/components/PdfToolWorkspace.tsx`):** `create-electronic-invoice` was inside `isInvoiceTool`, which only called `generateInvoicePdf(invoiceData)` and output a plain `Invoice_INV-001.pdf` (no XML).
  - **Removal & old alias (`01bca93`):** The author removed `create-electronic-invoice` from the catalog and added `"create-electronic-invoice": "create-invoice"` to `LEGACY_TOOL_SLUG_ALIASES` in `src/lib/tools.ts`, later mirrored into `src/server.ts` in `12f14e1`.
- **Search Console intent match (`e invoice / e-invoicing / e invoice download`):**
  - **`/tools/pdf-invoice-to-einvoice`** is the ONLY live tool that genuinely produces structured e-invoice XML (OASIS UBL 2.1, Peppol BIS 3.0, XRechnung UBL/CII) and ZUGFeRD / Factur-X hybrid PDF/A-3 (`src/lib/pdf-engine.ts:3530-3728`).
  - **Interim action applied (until owner confirms):** Updated the 1-hop permanent 301 redirect in `src/server.ts:152`, `src/lib/tools.ts:59`, and `scripts/test-redirects.ts:228` from `/tools/create-invoice` → **`/tools/pdf-invoice-to-einvoice`** (and added a two-way `"Which one should I use?"` block between `pdf-invoice-to-einvoice` and `create-invoice`). `/tools/create-electronic-invoice` stays out of sitemap and internal links.

---

## Protected Click-Earning Pages: What Stayed vs What Changed

| Slug (GSC Clicks / Pos) | What Stayed Untouched (`keywordMap.ts` — 0 lines edited) | What Changed (`batchContent.ts` — `status: "draft"`) |
|---|---|---|
| `binary-to-image` (8 clicks, pos 24) | URL, `primaryKeyword` (`binary to image`), `title` (`Binary to Image Decoder Online Free \| bg.tools`), `h1` (`Binary to Image Decoder`), `metaDescription` | Rewrote intro, 4 steps, 3 benefits, 4 use cases, 5 FAQs around real 8-bit delimiter & magic-byte decoding (`decodeBinaryStringToImageUrl`) |
| `decimal-to-image` (5 clicks, pos 7.5) | URL, `primaryKeyword` (`decimal to image`), `title` (`Decimal to Image Decoder Online Free \| bg.tools`), `h1` (`Decimal to Image Decoder`), `metaDescription` | Rewrote intro, 4 steps, 3 benefits, 4 use cases, 5 FAQs around 0–255 numeric array decoding (Uint8Array / Python bytes) |
| `meme-generator` (4 clicks, pos 39) | URL, `primaryKeyword` (`meme generator`), `title` (`Meme Generator Online Free — Custom Captions \| bg.tools`), `h1` (`Online Meme Generator`), `metaDescription` | Rewrote intro, 4 steps, 3 benefits, 4 use cases, 5 FAQs citing real Impact/font selector, font size, stroke width & vertical positioning controls |
| `ascii-to-image` (3 clicks) | URL, `primaryKeyword` (`ascii to image`), `title` (`ASCII to Image Converter Online Free (PNG) \| bg.tools`), `h1` (`ASCII to Image Converter`), `metaDescription` | Rewrote intro, 4 steps, 3 benefits, 4 use cases, 5 FAQs citing `tryDecodeAsciiToOriginalImage` & monospace `renderAsciiToImage` |
| `html-to-image` (3 clicks) | URL, `primaryKeyword` (`html to image`), `title` (`HTML to Image Converter Online Free (PNG) \| bg.tools`), `h1` (`HTML to Image Converter`), `metaDescription` | Rewrote intro, 4 steps, 3 benefits, 4 use cases, 5 FAQs citing width/height/background controls, full-screen HTML editor, PNG/JPG toggle & CORS note |
| `/news/image-to-decimal` (5 clicks, pos 4.3) | Completely untouched | None |

---

## High-Impression 0-Click Pages: Sharpened Titles & Metas (`keywordMap.ts`)

| Slug (GSC Impr) | New Title (chars) | New Meta Description (chars) |
|---|---|---|
| `image-to-excel` (487) | `Image to Excel Converter — Table to XLSX Free \| bg.tools` (`56`) | `Convert image to Excel (.xlsx) free in your browser. Extract table rows from JPG, PNG, or WebP screenshots via OCR or embed cleanly into a sheet.` (`147`) |
| `base64-to-image` (287) | `Base64 to Image Decoder — Convert to PNG/JPG \| bg.tools` (`55`) | `Decode Base64 to image (PNG, JPG, or WebP) free in your browser. Paste a raw Base64 string or data URI, tune quality, preview live, and download.` (`146`) |
| `image-to-powerpoint` (266) | `Image to PowerPoint — Convert JPG/PNG to PPTX \| bg.tools` (`56`) | `Convert image to PowerPoint (.pptx) slides free in your browser. Turn JPG, PNG, and WebP photos or screenshots into editable slide decks locally.` (`146`) |
| `word-to-image` (200) | `Word to Image Converter — DOCX to PNG or JPG \| bg.tools` (`55`) | `Convert Word to image (PNG or JPG) free in your browser. Render multi-page .docx files locally with page selector and clean download—no Office app.` (`148`) |
| `pdf-to-rtf` (135) | `PDF to RTF Converter — Free Rich Text Export \| bg.tools` (`55`) | `Convert PDF to RTF (.rtf) free in your browser. Choose Editable or Exact-Visual layout to open extracted text cleanly in Word, WordPad, or Pages.` (`146`) |

---

## Per-Tool Code & `SITE_FACTS` Citations (All 16 Tools `processingLocation === "browser"`)

| Slug | Key Technical Claims Cited to Code / `SITE_FACTS` |
|---|---|
| All 16 tools | `getProcessingLocation(slug) === "browser"` (`src/config/siteFacts.ts:23-37`); `SITE_FACTS.maxFileSizeLabel` (`30 MB`); `SITE_FACTS.guestFreeUsesPerDay` (`5`); `SITE_FACTS.signedInDailyBronzeTokens` (`10`); zero watermarks (`src/lib/pricing-config.ts:26-27, 55`); default `creditCost = 1` (`src/admin/lib/admin-store.ts:1198-1201`) |
| `create-invoice` | Visual A4 PDF via `generateInvoicePdf()` (`src/lib/pdf-engine.ts:1848`, `src/components/PdfToolWorkspace.tsx:3251`); logo, biller/client details, line items, discounts, GST/VAT tax, currency (`src/components/pdf-workspace/RefrensInvoiceStudio.tsx`). Zero `"legally compliant"` claims; `"Which one should I use?"` ↔ `pdf-invoice-to-einvoice`. |
| `pdf-invoice-to-einvoice` | `extractInvoiceDataFromPdfBuffer`, `convertInvoiceDataToUblXml`, `generateZugferdHybridPdf` (`src/lib/pdf-engine.ts:3530-3728`, `PdfToolWorkspace.tsx:4333-4345`); exact 4 UI output formats (`zugferd-en16931` hybrid PDF/A-3 with `factur-x.xml`, `xrechnung-ubl` XRechnung 3.0 UBL 2.1, `ubl-2.1` OASIS UBL 2.1, `peppol-bis` Peppol BIS Billing 3.0 — removed `xrechnung-cii` since it is not in the UI dropdown!), EN/DE/FR language selector, 12 structured cards, built-in completeness check, and JSON profile export (`PdfToEInvoiceStudio.tsx:358-408, 572-620, 1788-1830`). Includes `"e-invoice"`, `"e-invoicing"`, `"electronic invoice"` naturally; zero `"legally compliant"` or `"EN 16931 valid"` claims; `"Which one should I use?"` ↔ `create-invoice`. |
| `image-to-excel` | `buildEditableXlsxFromOcr` & `buildXlsxFromImage` (`src/components/InteractiveToolWorkspace.tsx:3595, 4306`, `src/lib/ocrEngine.ts`). |
| `binary-to-image` | `decodeBinaryStringToImageUrl` (`src/components/InteractiveToolWorkspace.tsx:1214, 2792, 2910`). |
| `html-to-image` | `renderHtmlToImage(code, htmlRenderWidth, htmlRenderHeight, htmlBgColor, htmlOutputFormat)` + full-screen editor + PNG/JPG toggle (`InteractiveToolWorkspace.tsx:504, 2574`; `WorkspaceControlsDecoders.tsx:66-69, 1067-1080`). |
| `base64-to-image` | Raw Base64 / Data URI / `.txt`/`.b64` upload, `PNG`/`JPG`/`WEBP` export + quality slider + `copyBase64DecodedImage` (`InteractiveToolWorkspace.tsx:1024-1025, 2531-2555`; `WorkspaceControlsDecoders.tsx:50-73, 411-431`). |
| `image-to-powerpoint` | `buildPptxFromOcrAndImage` & `buildPptxFromImage` (`src/components/InteractiveToolWorkspace.tsx:3625, 3636, 4308`). |
| `word-to-image` | `.docx` multi-page render, `wordDocPage`, `wordDocShowHeader`, `PNG`/`JPG` toggle (`InteractiveToolWorkspace.tsx:736, 1084, 2652`; `WorkspaceControlsDocuments.tsx:80-87, 548-563`). |
| `ascii-to-image` | `tryDecodeAsciiToOriginalImage` & `renderAsciiToImage` (`src/components/InteractiveToolWorkspace.tsx:36, 2821-2830`). |
| `image-to-binary` | `encodeBinaryStreamPayload` + `Space`/`Comma`/`None`/`Newline` delimiters (`src/components/InteractiveToolWorkspace.tsx:346, 2298, 3731`). |
| `pdf-to-rtf` | `PDF_CONVERTER_REGISTRY["pdf-to-rtf"]` (`supportsLayoutMode: true`, Unicode, headings, tables, page breaks in `src/lib/pdf-converters/types.ts:255-257, 266`). |
| `decimal-to-image` | `decimal-to-image` 0–255 byte parser → `decodeBinaryStringToImageUrl` (`src/components/InteractiveToolWorkspace.tsx:1324, 2858-2895`). |
| `meme-generator` | `drawMemeCaptionsOnCanvas`, `MEME_FONTS` (Impact + modern), `memeFontSize`, `memeStrokeWidth`, `memeTopPosPercent`, `memeBottomPosPercent` (`InteractiveToolWorkspace.tsx:3502-3505`; `WorkspaceControlsCreative.tsx:42-57, 577-745`). |
| `change-pdf-document-info` | `EditDocumentInfoPayload` (`title`, `author`, `subject`, `keywords`, `creator`, `producer`, `creationDateIso`, `modificationDateIso`, `language`, `customEntries`, `syncXmpPacket`) (`src/lib/pdf-metadata.ts:68-81`). |
| `pdf-ocr` | `TO_PDF_TOOL_REGISTRY["pdf-ocr"]` (browser Tesseract.js → `.txt`, `ocrDpi: 150 \| 200 \| 300`) (`src/lib/to-pdf-converters/types.ts:47-57, 381`; `PdfToolWorkspace.tsx:4286-4306`). |
| `image-to-octal` | `encodeBinaryStreamPayload` base-8 octal output + `Space`/`Comma`/`None`/`Newline` delimiters (`src/components/InteractiveToolWorkspace.tsx:346, 2334, 3733`). |
