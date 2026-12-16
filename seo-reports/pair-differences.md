# Twin Tool Pair Technical Audit (`pair-differences.md`)

Audited on **2026-12-16** by reading the actual converter implementations, registries, and catalog configs in `src/lib/pdf-converters/*`, `src/lib/to-pdf-converters/*`, and `src/lib/tools-catalog/*`.

> **Important Finding:** Across all 7 pairs, both slugs currently invoke the **exact same converter function**, run **in-browser**, produce the **exact same output format**, carry the **same options/limits**, and have the **same credit/token cost**. No technical engine differences were invented. All 7 pairs are flagged under **NEEDS OWNER CONFIRMATION**.

---

## Pair-by-Pair Verified Code Facts

| # | Pair | Engine Function Called | Processing Location | Output Format | Input `accept` / Options Difference in Code | Real Technical Difference? |
|---|---|---|---|---|---|---|
| 1 | `pdf-to-word` vs `pdf-to-docx` | Both call `convertPdfToDocx(buffer, safeBase, options)` (`src/lib/pdf-converters/index.ts:76-78`) | Browser (client JS) | `.docx` (OOXML) | Identical (`supportsLayoutMode: true`, same MIME/ext in `src/lib/pdf-converters/types.ts:45-66`). Only UI label differs (`Microsoft Word (DOCX)` vs `Word Document (DOCX)`). | **None in code** |
| 2 | `pdf-to-excel` vs `pdf-to-xlsx` | Both call `convertPdfToXlsx(buffer, safeBase, options)` (`src/lib/pdf-converters/index.ts:80-82`) | Browser (client JS) | `.xlsx` (OOXML) | Identical (`supportsSheetMode: true`, same MIME/ext in `src/lib/pdf-converters/types.ts:67-88`). Only UI label differs (`Microsoft Excel (XLSX)` vs `Excel Workbook (XLSX)`). | **None in code** |
| 3 | `pdf-to-powerpoint` vs `pdf-to-pptx` | Both call `convertPdfToPptx(buffer, safeBase, options)` (`src/lib/pdf-converters/index.ts:84-86`) | Browser (client JS) | `.pptx` (OOXML) | Identical (`supportsLayoutMode: true`, same MIME/ext in `src/lib/pdf-converters/types.ts:89-110`). Only UI label differs (`PowerPoint Deck (PPTX)` vs `PowerPoint Presentation (PPTX)`). | **None in code** |
| 4 | `word-to-pdf` vs `docx-to-pdf` | Both call `convertDocxOrDocToPdf(primary.buffer, baseName, options)` (`src/lib/to-pdf-converters/index.ts:110-113`) | Browser (client JS) | `.pdf` | Both accept `.docx,.doc` (`src/lib/to-pdf-converters/types.ts:58-79`). Minor MIME-filter difference: `word-to-pdf` includes `application/msword` + OOXML MIME; `docx-to-pdf` lists OOXML MIME only (though `.doc` is still in `accept`). Same converter & limits (`multiFile: false`). | **Minor UI/MIME only (same engine)** |
| 5 | `excel-to-pdf` vs `xlsx-to-pdf` | Both call `convertXlsxOrXlsToPdf(primary.buffer, baseName, options)` (`src/lib/to-pdf-converters/index.ts:115-118`) | Browser (client JS) | `.pdf` | Both accept `.xlsx,.xls,.csv` (`src/lib/to-pdf-converters/types.ts:91-112`). Minor MIME-filter difference: `excel-to-pdf` includes `application/vnd.ms-excel`; `xlsx-to-pdf` lists OOXML MIME only. Same converter & limits (`multiFile: false`). | **Minor UI/MIME only (same engine)** |
| 6 | `powerpoint-to-pdf` vs `pptx-to-pdf` | Both call `convertPptxOrPptToPdf(primary.buffer, baseName, options)` (`src/lib/to-pdf-converters/index.ts:120-123`) | Browser (client JS) | `.pdf` | Both accept `.pptx,.ppt` (`src/lib/to-pdf-converters/types.ts:124-145`). Minor MIME-filter difference: `powerpoint-to-pdf` includes `application/vnd.ms-powerpoint`; `pptx-to-pdf` lists OOXML MIME only. Same converter & limits (`multiFile: false`). | **Minor UI/MIME only (same engine)** |
| 7 | `pub-to-pdf` vs `publisher-to-pdf` | Both call `convertPubToPdf(primary.buffer, baseName, options)` (`src/lib/to-pdf-converters/index.ts:159-161`) | Browser (client JS) | `.pdf` | Identical (`accept: ".pub,application/x-mspublisher"`, `multiFile: false`, same `sourceBadge: "PUB"` in `src/lib/to-pdf-converters/types.ts:333-354`). Only button label differs (`Convert PUB to PDF` vs `Convert Publisher to PDF`). | **None in code** |

---

## Implications for Phase 2–4 Differentiation (NEEDS OWNER CONFIRMATION)

Per your Confirmation 2, **none** of these 7 pairs will be 301-merged; all 14 URLs stay live, indexed, self-canonicalized, and in `sitemap-tools.xml`. Because the underlying engines are identical today, please confirm how you want us to frame the **"Which one should I use?"** block on each twin pair in Phases 2–4:

- **Option A (Honest Workflow/Format Framing — Recommended without code changes):** Explicitly state that both tools share the same browser conversion engine, while differentiating each page honestly by **user workflow & file-format focus** (e.g., `pdf-to-word` focuses on general Microsoft Word / Google Docs editing workflows & `.doc`/`.docx` compatibility; `pdf-to-docx` focuses on the OOXML `.docx` specification, layout fidelity modes, and cross-suite LibreOffice/Pages compatibility; `word-to-pdf` covers both legacy `.doc` and modern `.docx` Word files while `docx-to-pdf` focuses strictly on OOXML `.docx` files).
- **Option B (Add Real Default Preset Differences in Code later):** e.g., give `pdf-to-word` default editable-text mode and `pdf-to-docx` default exact-layout mode, or restrict `docx-to-pdf`/`xlsx-to-pdf`/`pptx-to-pdf` strictly to OOXML inputs.
