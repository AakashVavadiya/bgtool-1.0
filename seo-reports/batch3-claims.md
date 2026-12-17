# Phase 4, Batch 3 — Office/PDF Twin Cluster Claims Audit (`seo-reports/batch3-claims.md`)

Audit date: 2026-12-17  
Scope: `docx-to-pdf`, `pdf-to-docx`, `pptx-to-pdf`, `powerpoint-to-pdf`, `pdf-to-powerpoint`, `pdf-to-pptx`, `xlsx-to-pdf`, `excel-to-pdf`, `pdf-to-excel`, `pdf-to-xlsx`  
Rule: Every claim (input MIME filters, output format, layout/sheet options, processing location, file limits, free allowance, no-watermark, twin differentiation) is cited directly from `src/config/siteFacts.ts`, `src/lib/pricing-config.ts`, `src/lib/to-pdf-converters/types.ts`, `src/lib/pdf-converters/types.ts`, `src/lib/pdf-converters/index.ts`, and `src/components/PdfToolWorkspace.tsx` (read-only).

---

## High-Priority Search Console Preservation (`pdf-to-docx` & `docx-to-pdf`)

| Page | What Stays Untouched (Preserved in `src/seo/keywordMap.ts`) | What Changes (Upgraded in `src/seo/batchContent.ts`) |
|---|---|---|
| `docx-to-pdf` | Exact `title` (`DOCX to PDF Converter Online Free (.DOCX) \| bg.tools`), `metaDescription` (`144` chars), `h1` (`DOCX to PDF Converter (.DOCX Only)`), `primaryKeyword` (`docx to pdf`), `secondaryKeywords`, `inputFormats` (`.docx only (OOXML)`), `outputFormat`, `canonicalGroup`, `twinSlug` (`word-to-pdf`), and `whichOneNote` | Replaced generic template steps/benefits/useCases/FAQs with `.docx`-specific OOXML copy (`status: "draft"`), verified `A4`/`Letter`/`Fit` & orientation controls, and explicit `howToHeading` (`How to Convert DOCX to PDF Online`) |
| `pdf-to-docx` | Exact `title` (`PDF to DOCX Converter Online Free (OOXML) \| bg.tools`), `metaDescription` (`149` chars), `h1` (`PDF to DOCX Converter`), `primaryKeyword` (`pdf to docx`), `secondaryKeywords`, `inputFormats`, `outputFormat`, `canonicalGroup`, `twinSlug` (`pdf-to-word`), and `whichOneNote` | Replaced generic template steps/benefits/useCases/FAQs with OOXML `.docx` cross-suite copy (`status: "draft"`), verified `Editable`/`Exact-Visual` layout modes, honest twin FAQ (no quality superiority claims), and explicit `howToHeading` (`How to Convert PDF to DOCX Online`) |

---

## Twin-Pair Compliance Matrix (All 6 Office Pairs Complete Both Ways)

| Pair | `canonicalGroup` | Basis of Differentiation (Verified in Code) | Two-Way `"Which one should I use?"` |
|---|---|---|---|
| `word-to-pdf` ↔ `docx-to-pdf` | `word-to-pdf-family` | Real MIME filter difference in `src/lib/to-pdf-converters/types.ts:58-79` (`.docx,.doc` vs `.docx` only) | Both sides live & linked |
| `pdf-to-word` ↔ `pdf-to-docx` | `pdf-to-word-family` | Same `.docx` converter (`src/lib/pdf-converters/index.ts:76-78`); intent/audience only (Microsoft Word docs vs OOXML `.docx` cross-suite) | Both sides live & linked |
| `powerpoint-to-pdf` ↔ `pptx-to-pdf` | `powerpoint-to-pdf-family` | Real MIME filter difference in `src/lib/to-pdf-converters/types.ts:124-145` (`.pptx,.ppt` vs `.pptx` only) | Both sides live & linked |
| `pdf-to-powerpoint` ↔ `pdf-to-pptx` | `pdf-to-powerpoint-family` | Same `.pptx` converter (`src/lib/pdf-converters/index.ts:84-86`); intent/audience only (Microsoft PowerPoint decks vs OOXML `.pptx` cross-suite) | Both sides live & linked |
| `excel-to-pdf` ↔ `xlsx-to-pdf` | `excel-to-pdf-family` | Real MIME filter difference in `src/lib/to-pdf-converters/types.ts:91-112` (`.xlsx,.xls,.csv` vs `.xlsx` only) | Both sides live & linked |
| `pdf-to-excel` ↔ `pdf-to-xlsx` | `pdf-to-excel-family` | Same `.xlsx` converter (`src/lib/pdf-converters/index.ts:80-82`); intent/audience only (Microsoft Excel statements/invoices vs OOXML `.xlsx` cross-suite/BI) | Both sides live & linked |

---

## Shared Facts & Engine Citations (All 10 Batch 3 Tools)
| Claim | Source Citation |
|---|---|
| `processingLocation === "browser"` (local in-browser execution; zero remote uploads) | `getProcessingLocation(slug) === "browser"` (`src/config/siteFacts.ts:23-37`); `src/routes/privacy.tsx:126-128`; `PRIVACY_SUMMARY_TEXT` (`src/lib/pricing-config.ts:37-38`) |
| Max upload size `30 MB` per file; single-file intake for Office↔PDF tools (`multiFile: false`) | `SITE_FACTS.maxFileSizeLabel` (`src/config/siteFacts.ts:79-80`); `file.size > 30 * 1024 * 1024` (`src/components/PdfToolWorkspace.tsx:2462`); `multiFile: false` (`src/lib/to-pdf-converters/types.ts:74, 96, 107, 129, 140`) |
| `5` free guest uses/day, `10` daily Bronze Tokens on free account, zero watermarks | `SITE_FACTS.guestFreeUsesPerDay`, `SITE_FACTS.signedInDailyBronzeTokens`, `PRICING_CONFIG.free.features` (`src/lib/pricing-config.ts:26-27, 55`); default `creditCost = 1` (`src/admin/lib/admin-store.ts:1198-1201`) |
| Office→PDF layout options (`pageSize: "a4" \| "letter" \| "fit"`, `orientation: "portrait" \| "landscape" \| "auto"`, `marginPt`) | `ToPdfOptions` in `src/lib/to-pdf-converters/types.ts:373-375` |
| `pdf-to-docx`, `pdf-to-powerpoint`, `pdf-to-pptx` layout modes (`editable` vs `exact-visual`) | `supportsLayoutMode: true` & `layoutMode?: "editable" \| "exact-visual"` in `src/lib/pdf-converters/types.ts:65, 98, 109, 266` |
| `pdf-to-excel`, `pdf-to-xlsx` sheet modes (`per-page` vs `single-sheet`) | `supportsSheetMode: true` & `sheetMode?: "per-page" \| "single-sheet"` in `src/lib/pdf-converters/types.ts:76, 87, 268` |
| Exact input MIME filters: `docx-to-pdf` (`.docx`), `excel-to-pdf` (`.xlsx,.xls,.csv`), `xlsx-to-pdf` (`.xlsx`), `powerpoint-to-pdf` (`.pptx,.ppt`), `pptx-to-pdf` (`.pptx`) | `TO_PDF_TOOL_REGISTRY` in `src/lib/to-pdf-converters/types.ts:69-145` |
