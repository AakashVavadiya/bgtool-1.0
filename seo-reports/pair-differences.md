# Twin Tool Pair Technical Audit & Final Differentiation Plan (`pair-differences.md`)

Audited on **2026-12-16** by inspecting the actual converter implementations, registries, and catalog configs in `src/lib/pdf-converters/*`, `src/lib/to-pdf-converters/*`, and `src/lib/tools-catalog/*`.
Updated with **Owner Confirmed Hybrid Decision (2026-12-16)**.

---

## Ground Rules (Binding for Phases 2–4)

1. **Never invent differences:** Never claim differences in conversion quality, layout fidelity, speed, or engine that do not exist in code.
2. **Honest framing (no defensive headline):** Do NOT write *"both pages use the same converter"* as a headline. State what is factually true: e.g., *"Both tools produce a .docx file. This page is built for people working with `<format/workflow>`."*
3. **Strict self-referencing canonicals:** Every live page has its own self-referencing HTTPS canonical (`https://bg.tools/tools/<slug>`). Never canonicalise a twin to its pair.
4. **Twin intro similarity < 50%:** Enforced by `npm run seo:validate` in Phase 2+.
5. **Protected files untouched:** Any input-filter differentiation is implemented strictly in route-level config or `src/lib/to-pdf-converters/types.ts` (never inside `InteractiveToolWorkspace.tsx` or `PdfToolWorkspace.tsx`).

---

## Pair-by-Pair Audit & Confirmed Approach

| # | Pair | `canonicalGroup` | Verified Engine in Code | What Is Genuinely Different | Format / Intent Angle Only | Confirmed Status |
|---|---|---|---|---|---|---|
| 1 | `word-to-pdf` vs `docx-to-pdf` | `word-to-pdf-family` | Both call `convertDocxOrDocToPdf` (`src/lib/to-pdf-converters/index.ts:110-113`), browser-side, `.pdf` output | **Input scope (real filter in `src/lib/to-pdf-converters/types.ts`):** `word-to-pdf` accepts `.doc` + `.docx` (plus legacy Word MIME `application/msword`); `docx-to-pdf` tightened in Phase 2 to accept **`.docx` only** (`application/vnd.openxmlformats-officedocument.wordprocessingml.document`). | Modern OOXML `.docx` vs mixed legacy `.doc`/`.docx` Word workflows; `"Which one should I use?"` two-way link block. | **DIFFERENTIATE (Hybrid: real input scope + copy)** |
| 2 | `excel-to-pdf` vs `xlsx-to-pdf` | `excel-to-pdf-family` | Both call `convertXlsxOrXlsToPdf` (`src/lib/to-pdf-converters/index.ts:115-118`), browser-side, `.pdf` output | **Input scope (real filter in `src/lib/to-pdf-converters/types.ts`):** `excel-to-pdf` accepts `.xlsx`, `.xls`, and `.csv`; `xlsx-to-pdf` tightened in Phase 2 to accept **`.xlsx` only**. | Modern `.xlsx` workbooks vs mixed legacy `.xls`/`.csv`/`.xlsx` Excel files; `"Which one should I use?"` two-way link block. | **DIFFERENTIATE (Hybrid: real input scope + copy)** |
| 3 | `powerpoint-to-pdf` vs `pptx-to-pdf` | `powerpoint-to-pdf-family` | Both call `convertPptxOrPptToPdf` (`src/lib/to-pdf-converters/index.ts:120-123`), browser-side, `.pdf` output | **Input scope (real filter in `src/lib/to-pdf-converters/types.ts`):** `powerpoint-to-pdf` accepts `.pptx` + `.ppt`; `pptx-to-pdf` tightened in Phase 2 to accept **`.pptx` only**. | Modern `.pptx` decks vs mixed legacy `.ppt`/`.pptx` PowerPoint decks; `"Which one should I use?"` two-way link block. | **DIFFERENTIATE (Hybrid: real input scope + copy)** |
| 4 | `pdf-to-word` vs `pdf-to-docx` | `pdf-to-word-family` | Both call `convertPdfToDocx` (`src/lib/pdf-converters/index.ts:76-78`), browser-side, `.docx` output | **None in engine/output.** Both output `.docx` with identical options (`supportsLayoutMode: true`). | **Intent & audience only:** `pdf-to-word` = general Microsoft Word editing workflows (resumes, contracts, reports, school work); `pdf-to-docx` = `.docx` OOXML format focus (Google Docs, LibreOffice, Apple Pages, cross-suite compatibility & file-extension help). No false claims of better layout/accuracy/speed. | **DIFFERENTIATE (Intent angle; review at 8–12 weeks)** |
| 5 | `pdf-to-excel` vs `pdf-to-xlsx` | `pdf-to-excel-family` | Both call `convertPdfToXlsx` (`src/lib/pdf-converters/index.ts:80-82`), browser-side, `.xlsx` output | **None in engine/output.** Both output `.xlsx` with identical options (`supportsSheetMode: true`). | **Intent & audience only:** `pdf-to-excel` = general Excel spreadsheet workflows (invoices, bank statements, financial tables); `pdf-to-xlsx` = `.xlsx` OOXML workbook format (Google Sheets, LibreOffice Calc, Numbers, workbook compatibility). | **DIFFERENTIATE (Intent angle; review at 8–12 weeks)** |
| 6 | `pdf-to-powerpoint` vs `pdf-to-pptx` | `pdf-to-powerpoint-family` | Both call `convertPdfToPptx` (`src/lib/pdf-converters/index.ts:84-86`), browser-side, `.pptx` output | **None in engine/output.** Both output `.pptx` with identical options (`supportsLayoutMode: true`). | **Intent & audience only:** `pdf-to-powerpoint` = general PowerPoint slide-deck workflows (pitch decks, lecture handouts); `pdf-to-pptx` = `.pptx` OOXML format (Google Slides, Keynote, LibreOffice Impress, cross-platform slide compatibility). | **DIFFERENTIATE (Intent angle; review at 8–12 weeks)** |
| 7 | `pub-to-pdf` vs `publisher-to-pdf` | `pub-to-pdf-family` | Both call `convertPubToPdf` (`src/lib/to-pdf-converters/index.ts:159-161`), browser-side, `.pdf` output | **None** (identical `.pub` input, identical `.pdf` output, identical `multiFile: false` limit). | Merged into `/tools/pub-to-pdf`; `"Publisher to PDF"` added naturally to H2 and FAQ on `/tools/pub-to-pdf`. | **MERGED — 301 ENABLED (`/tools/publisher-to-pdf` → `/tools/pub-to-pdf` & `/news/publisher-to-pdf` → `/news/pub-to-pdf`)** |

*(Legacy single-format tools `doc-to-pdf`, `xls-to-pdf`, and `ppt-to-pdf` remain separate, indexed pages with self-referencing canonicals as confirmed.)*

---

## 8–12 Week Search Console Review Checkpoints

Track the 3 PDF-to-Office `canonicalGroup` pairs (`pdf-to-word-family`, `pdf-to-excel-family`, `pdf-to-powerpoint-family`) in Google Search Console **8–12 weeks after Phase 4 goes live**:
- Compare impressions, clicks, average position, and overlapping queries for each twin pair.
- If Google consistently splits queries cleanly (e.g., `"pdf to word"` → `/tools/pdf-to-word` and `"pdf to docx"` → `/tools/pdf-to-docx`), keep both pages.
- If one URL cannibalises or gets zero impressions while competing on identical queries, re-evaluate merging with a 1-hop 301 at that review.
- `publisher-to-pdf` → `pub-to-pdf` merge **ENABLED** (1-hop 301 on both `/tools/publisher-to-pdf` and `/news/publisher-to-pdf`; removed from catalog, sitemaps, guides, and internal links). The other 6 twin pairs (12 URLs) remain live with self-referencing canonicals.
