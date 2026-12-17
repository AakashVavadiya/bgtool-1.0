# Batch 8 Claims Audit (Final 18 Format Converters — Draft Status)

Audit date: 2026-12-17  
Scope: `convert-to-pdf`, `png-to-pdf`, `webp-to-pdf`, `heic-to-pdf`, `svg-to-pdf`, `tiff-to-pdf`, `doc-to-pdf`, `ppt-to-pdf`, `xls-to-pdf`, `odt-to-pdf`, `odg-to-pdf`, `ods-to-pdf`, `odp-to-pdf`, `rtf-to-pdf`, `pub-to-pdf`, `convert-pdf-to`, `pdf-to-ods`, `pdf-to-odp`.  
Status: **`approved`** (all 18 Batch 8 tools verified against source & `siteFacts`, OpenDocument/RTF max pairwise similarity `25.5%` intro / `33.7%` full copy, flipped to `approved` — **122 / 122 tools approved**).

## OpenDocument + RTF Pairwise Similarity Summary (28 Pairs Checked)
- Highest intro Jaccard similarity: **`25.5%`** (well under `60%` limit)
- Highest full-copy Jaccard similarity: **`33.7%`** (`odt-to-pdf` ↔ `rtf-to-pdf`), followed by `odt-to-pdf` ↔ `pdf-to-odt` (`31.0%`), `odp-to-pdf` ↔ `pdf-to-odp` (`30.8%`), `ods-to-pdf` ↔ `pdf-to-ods` (`30.5%`).
- Zero pairs exceed similarity limits; no merges required.
- Deliberately short, non-padded pages: `odt-to-pdf`, `odg-to-pdf`, `ods-to-pdf`, `odp-to-pdf`, `rtf-to-pdf`, `pdf-to-ods`, `pdf-to-odp`, `png-to-pdf`, `webp-to-pdf`, `svg-to-pdf`, `tiff-to-pdf`, `doc-to-pdf`, `ppt-to-pdf`, `xls-to-pdf`.

## Site-Wide Verified Constants (`src/config/siteFacts.ts`)
- `maxFileSizeLabel`: `30 MB` (`src/config/siteFacts.ts`)
- `guestFreeUsesPerDay`: `5` (`src/config/siteFacts.ts`, `DISABLE_IP_TOOL_LIMIT_FOR_TESTING = false`)
- `signedInDailyBronzeTokens`: `10` (`src/config/siteFacts.ts`)
- Watermark policy: zero bg.tools branding added to exports (`SITE_FACTS.noWatermarks`)
- Processing location for all 18 Batch 8 tools: `browser` (`getProcessingLocation(slug)` in `src/config/siteFacts.ts`)

## Differentiation & Merge Assessment (OpenDocument & Legacy Converters)
- **Can all 18 tools be made meaningfully distinct?** **Yes.** Each OpenDocument tool (`odt-to-pdf` Writer prose, `odg-to-pdf` Draw vector diagrams, `ods-to-pdf` Calc grids, `odp-to-pdf` Impress slides, `pdf-to-ods` Calc table extraction with Per-Page/Single-Sheet modes, `pdf-to-odp` Impress slide extraction with Editable/Exact-Visual modes) maps to a distinct OASIS MIME type, distinct LibreOffice application, and distinct user workflow—with zero reused sentences and intentionally concise copy.
- **No merges needed in Batch 8** (legacy `.doc`/`.ppt`/`.xls` tools were explicitly confirmed to stay live alongside modern `.docx`/`.pptx`/`.xlsx`, and `publisher-to-pdf` already 301s into `pub-to-pdf` which now naturally includes "Publisher to PDF").

---

## Per-Tool Code Citations

| # | Slug | Processing Location | Verified Capabilities & Limits (Code Citations) | Guardrails Applied |
|---|---|---|---|---|
| 1 | `convert-to-pdf` | `browser` (`siteFacts.ts`) | `TO_PDF_TOOL_REGISTRY["convert-to-pdf"]` (`src/lib/to-pdf-converters/types.ts:355-365`): `multiFile: true`, exact 25 accepted extensions (`.docx`, `.doc`, `.xlsx`, `.xls`, `.pptx`, `.ppt`, `.odt`, `.odg`, `.ods`, `.odp`, `.rtf`, `.epub`, `.md`, `.txt`, `.tex`, `.pub`, `.png`, `.jpg`, `.jpeg`, `.webp`, `.svg`, `.tif`, `.tiff`, `.heic`, `.heif`). | Universal hub role linking cleanly to dedicated converters. |
| 2 | `png-to-pdf` | `browser` (`siteFacts.ts`) | `TO_PDF_TOOL_REGISTRY["png-to-pdf"]` (`types.ts:157-167`): `.png` (`image/png`), `multiFile: true`, A4/Letter/Fit sizing via `ToPdfOptions`. | Concise, non-padded; explains transparent PNG regions over white PDF page. |
| 3 | `webp-to-pdf` | `browser` (`siteFacts.ts`) | `TO_PDF_TOOL_REGISTRY["webp-to-pdf"]` (`types.ts:168-178`): `.webp` (`image/webp`), `multiFile: true`, full native resolution decoding. | Concise; no unverified compression claims. |
| 4 | `heic-to-pdf` | `browser` (`siteFacts.ts`) | `TO_PDF_TOOL_REGISTRY["heic-to-pdf"]` (`types.ts:179-189`) + `tools-catalog`: `.heic`, `.heif`, `multiFile: true`, up to 10 files per selection. | Explicitly states the 10-file selection cap verified in catalog. |
| 5 | `svg-to-pdf` | `browser` (`siteFacts.ts`) | `TO_PDF_TOOL_REGISTRY["svg-to-pdf"]` (`types.ts:190-200`): `.svg` (`image/svg+xml`), `multiFile: true`, print-sharp rendering. | Notes CORS caveat for SVGs referencing remote fonts/images. |
| 6 | `tiff-to-pdf` | `browser` (`siteFacts.ts`) | `TO_PDF_TOOL_REGISTRY["tiff-to-pdf"]` (`types.ts:201-211`): `.tif`, `.tiff` (`image/tiff`), `multiFile: true`, single & multi-page Baseline TIFF (Uncompressed, PackBits, LZW). | Exact supported TIFF compressions cited verbatim from line 209. |
| 7 | `doc-to-pdf` | `browser` (`siteFacts.ts`) | `TO_PDF_TOOL_REGISTRY["doc-to-pdf"]` (`types.ts:80-90`): `.doc`, `.docx`, `.rtf`, extracts legacy OLE2 Word 97–2003 text streams locally. | Differentiated honestly from `docx-to-pdf` (`.docx` only); clarifies macros/WordArt aren't executed. |
| 8 | `ppt-to-pdf` | `browser` (`siteFacts.ts`) | `TO_PDF_TOOL_REGISTRY["ppt-to-pdf"]` (`types.ts:146-156`): `.ppt`, `.pptx`, extracts legacy OLE2 PowerPoint 97–2003 slides locally. | Differentiated honestly from `pptx-to-pdf`; clarifies animations aren't exported. |
| 9 | `xls-to-pdf` | `browser` (`siteFacts.ts`) | `TO_PDF_TOOL_REGISTRY["xls-to-pdf"]` (`types.ts:113-123`): `.xls`, `.xlsx`, `.csv`, parses legacy BIFF8 Excel 97–2003 binary worksheets into PDF tables. | Differentiated honestly from `xlsx-to-pdf`. |
| 10 | `odt-to-pdf` | `browser` (`siteFacts.ts`) | `TO_PDF_TOOL_REGISTRY["odt-to-pdf"]` (`types.ts:245-255`): `.odt` (`application/vnd.oasis.opendocument.text`), headings, tables & images. | Short, unique copy — zero recycled sentences with other OpenDocument pages. |
| 11 | `odg-to-pdf` | `browser` (`siteFacts.ts`) | `TO_PDF_TOOL_REGISTRY["odg-to-pdf"]` (`types.ts:256-266`): `.odg` (`application/vnd.oasis.opendocument.graphics`), shapes, diagrams, text frames & images. | Short, unique copy focused on LibreOffice Draw diagrams. |
| 12 | `ods-to-pdf` | `browser` (`siteFacts.ts`) | `TO_PDF_TOOL_REGISTRY["ods-to-pdf"]` (`types.ts:267-277`): `.ods` (`application/vnd.oasis.opendocument.spreadsheet`), aligned columns & headers. | Short, unique copy focused on LibreOffice Calc worksheets. |
| 13 | `odp-to-pdf` | `browser` (`siteFacts.ts`) | `TO_PDF_TOOL_REGISTRY["odp-to-pdf"]` (`types.ts:278-288`): `.odp` (`application/vnd.oasis.opendocument.presentation`), slides & graphics. | Short, unique copy focused on LibreOffice Impress slides. |
| 14 | `rtf-to-pdf` | `browser` (`siteFacts.ts`) | `TO_PDF_TOOL_REGISTRY["rtf-to-pdf"]` (`types.ts:300-310`): `.rtf` (`application/rtf`, `text/rtf`), headings, bold/italic runs, tables & Unicode. | Short, unique copy focused on TextEdit/WordPad/legal `.rtf` workflows. |
| 15 | `pub-to-pdf` | `browser` (`siteFacts.ts`) | `TO_PDF_TOOL_REGISTRY["pub-to-pdf"]` (`types.ts:333-343`): `.pub` (`application/x-mspublisher`), extracts OLE2 text frames & embedded images. | Includes "Publisher to PDF" naturally in `howToHeading` and FAQ (post-301 from `publisher-to-pdf`); honestly notes complex desktop layers may reflow. |
| 16 | `convert-pdf-to` | `browser` (`siteFacts.ts`) | `PDF_CONVERTER_REGISTRY` (`src/lib/pdf-converters/types.ts`) & `ConvertPdfToWorkspace.tsx`: 16 export targets (DOCX, XLSX, PPTX, JPG, PNG, SVG, TIFF, HTML, TXT, MD, EPUB, ODT, ODS, ODP, RTF, PDF/A). | Universal hub role; directs scanned PDFs to `pdf-ocr` for editable text. |
| 17 | `pdf-to-ods` | `browser` (`siteFacts.ts`) | `PDF_CONVERTER_REGISTRY["pdf-to-ods"]` (`types.ts:225-235,268`): OASIS `.ods` (`application/vnd.oasis.opendocument.spreadsheet`), `sheetMode: "per-page" | "single-sheet"`. | Short, unique copy; exact two sheet modes cited from `PdfConversionOptions`. |
| 18 | `pdf-to-odp` | `browser` (`siteFacts.ts`) | `PDF_CONVERTER_REGISTRY["pdf-to-odp"]` (`types.ts:236-246,266`): OASIS `.odp` (`application/vnd.oasis.opendocument.presentation`), `layoutMode: "editable" | "exact-visual"`. | Short, unique copy; exact two layout modes cited from `PdfConversionOptions`. |
