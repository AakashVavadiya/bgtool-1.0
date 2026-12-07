// Spec-compliant Office Open XML converters: PDF -> DOCX (Word), XLSX (Excel), PPTX (PowerPoint).
import { buildZip } from "@/lib/workspace/pdf-and-word-renderer";
import {
  encodeUtf8,
  escapeXml,
  extractPdfStructuredPages,
  getExcelColumnLetter,
  parseNumericCell,
  renderPdfPagesToBitmaps,
  sanitizeSheetName,
} from "./extract";
import type { ExtractedPdfPage, PdfConversionOptions, PdfConversionResult } from "./types";

function buildDocxDrawingXml(rId: string, docPrId: number, cxEmu: number, cyEmu: number, name: string): string {
  return `<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="${cxEmu}" cy="${cyEmu}"/><wp:docPr id="${docPrId}" name="${escapeXml(name)}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${docPrId}" name="${escapeXml(name)}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cxEmu}" cy="${cyEmu}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
}

/**
 * 1 & 12. PDF to Word / PDF to DOCX (.docx)
 * Builds a valid OOXML WordprocessingML package with headings, paragraphs, bullet items,
 * native Word tables (<w:tbl>), and automatic high-DPI page image embedding for scanned pages
 * or Exact Visual mode.
 */
export async function convertPdfToDocx(
  buffer: ArrayBuffer,
  baseName: string,
  options: PdfConversionOptions = {}
): Promise<PdfConversionResult> {
  const layoutMode = options.layoutMode || "editable";
  const { pages } = await extractPdfStructuredPages(buffer, options.pageNumbers);
  const firstPage = pages[0];
  const pageWidthPt = firstPage?.widthPt || 595.28;
  const pageHeightPt = firstPage?.heightPt || 841.89;

  // Determine which pages need rasterized JPEG images (all in exact-visual, or scanned pages with no text)
  const imagePageNumbers =
    layoutMode === "exact-visual"
      ? pages.map((p) => p.pageNumber)
      : pages.filter((p) => !p.hasText).map((p) => p.pageNumber);

  const renderedMap = new Map<number, { bytes: Uint8Array; widthPx: number; heightPx: number }>();
  if (imagePageNumbers.length > 0 && typeof document !== "undefined") {
    const { rendered } = await renderPdfPagesToBitmaps(buffer, {
      dpi: layoutMode === "exact-visual" ? 180 : 150,
      format: "jpeg",
      quality: 0.9,
      pageNumbers: imagePageNumbers,
    });
    for (const r of rendered) {
      renderedMap.set(r.pageNumber, { bytes: r.bytes, widthPx: r.widthPx, heightPx: r.heightPx });
    }
  }

  const zipEntries: { name: string; data: Uint8Array }[] = [];
  const docRels: string[] = [
    `<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`,
  ];

  const bodyParts: string[] = [];
  let docPrCounter = 1;
  let totalWords = 0;
  let totalTables = 0;
  const previewLines: string[] = [];

  // Printable area in twips/EMUs (0.65in margin on each side for editable, 0.25in for visual)
  const marginTwips = layoutMode === "exact-visual" ? 360 : 936;
  const pgWidthTwips = Math.max(4000, Math.round(pageWidthPt * 20));
  const pgHeightTwips = Math.max(4000, Math.round(pageHeightPt * 20));
  const contentWidthEmu = Math.max(1000000, (pgWidthTwips - marginTwips * 2) * 635);
  const contentHeightEmu = Math.max(1000000, (pgHeightTwips - marginTwips * 2) * 635);

  for (let idx = 0; idx < pages.length; idx++) {
    const page = pages[idx]!;
    if (idx > 0) {
      bodyParts.push(`<w:p><w:r><w:br w:type="page"/></w:r></w:p>`);
    }

    const imgData = renderedMap.get(page.pageNumber);
    if (layoutMode === "exact-visual" && imgData) {
      const rId = `rIdImg${page.pageNumber}`;
      const mediaPath = `media/page_${page.pageNumber}.jpg`;
      docRels.push(
        `<Relationship Id="${rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${mediaPath}"/>`
      );
      zipEntries.push({ name: `word/${mediaPath}`, data: imgData.bytes });

      const aspect = imgData.widthPx / Math.max(1, imgData.heightPx);
      let cx = contentWidthEmu;
      let cy = Math.round(cx / aspect);
      if (cy > contentHeightEmu) {
        cy = contentHeightEmu;
        cx = Math.round(cy * aspect);
      }
      bodyParts.push(buildDocxDrawingXml(rId, docPrCounter++, cx, cy, `Page ${page.pageNumber}`));
      previewLines.push(`[Page ${page.pageNumber} — Visual Layout Image]`);
      continue;
    }

    if (!page.hasText) {
      if (imgData) {
        const rId = `rIdImg${page.pageNumber}`;
        const mediaPath = `media/page_${page.pageNumber}.jpg`;
        docRels.push(
          `<Relationship Id="${rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${mediaPath}"/>`
        );
        zipEntries.push({ name: `word/${mediaPath}`, data: imgData.bytes });
        const aspect = imgData.widthPx / Math.max(1, imgData.heightPx);
        let cx = contentWidthEmu;
        let cy = Math.round(cx / aspect);
        if (cy > contentHeightEmu) {
          cy = contentHeightEmu;
          cx = Math.round(cy * aspect);
        }
        bodyParts.push(buildDocxDrawingXml(rId, docPrCounter++, cx, cy, `Scanned Page ${page.pageNumber}`));
        previewLines.push(`[Page ${page.pageNumber} — Scanned Image Embedded]`);
      } else {
        bodyParts.push(`<w:p><w:r><w:t xml:space="preserve"> </w:t></w:r></w:p>`);
      }
      continue;
    }

    for (const block of page.blocks) {
      if (block.kind === "table" && block.rows && block.rows.length > 0) {
        totalTables++;
        const cols = Math.max(1, block.rows[0]!.length);
        const colTwips = Math.max(900, Math.floor((pgWidthTwips - marginTwips * 2) / cols));
        const gridCols = Array.from({ length: cols }, () => `<w:gridCol w:w="${colTwips}"/>`).join("");

        const rowsXml = block.rows
          .map((row, rIdx) => {
            const isHeader = rIdx === 0;
            const cellsXml = row
              .map((cell) => {
                totalWords += cell.split(/\s+/).filter(Boolean).length;
                const shd = isHeader ? `<w:shd w:val="clear" w:color="auto" w:fill="F3F4F6"/>` : "";
                const rPr = isHeader
                  ? `<w:rPr><w:b/><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr>`
                  : `<w:rPr><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr>`;
                return `<w:tc><w:tcPr><w:tcW w:w="${colTwips}" w:type="dxa"/>${shd}</w:tcPr><w:p><w:pPr><w:spacing w:before="40" w:after="40"/></w:pPr><w:r>${rPr}<w:t xml:space="preserve">${escapeXml(cell)}</w:t></w:r></w:p></w:tc>`;
              })
              .join("");
            return `<w:tr>${cellsXml}</w:tr>`;
          })
          .join("");

        bodyParts.push(
          `<w:tbl><w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="5000" w:type="pct"/><w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="D1D5DB"/><w:left w:val="single" w:sz="4" w:space="0" w:color="D1D5DB"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="D1D5DB"/><w:right w:val="single" w:sz="4" w:space="0" w:color="D1D5DB"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="E5E7EB"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="E5E7EB"/></w:tblBorders><w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${gridCols}</w:tblGrid>${rowsXml}</w:tbl><w:p/>`
        );
        previewLines.push(block.rows.map((r) => r.join(" | ")).join("\n"));
      } else if (block.kind === "heading1" || block.kind === "heading2") {
        totalWords += block.text.split(/\s+/).filter(Boolean).length;
        const styleId = block.kind === "heading1" ? "Heading1" : "Heading2";
        const halfPt = Math.max(24, Math.min(48, Math.round(block.fontSize * 2)));
        bodyParts.push(
          `<w:p><w:pPr><w:pStyle w:val="${styleId}"/><w:spacing w:before="200" w:after="100"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="${halfPt}"/><w:szCs w:val="${halfPt}"/></w:rPr><w:t xml:space="preserve">${escapeXml(block.text)}</w:t></w:r></w:p>`
        );
        previewLines.push(block.text);
      } else if (block.kind === "list-item") {
        totalWords += block.text.split(/\s+/).filter(Boolean).length;
        const halfPt = Math.max(18, Math.min(28, Math.round(block.fontSize * 2)));
        bodyParts.push(
          `<w:p><w:pPr><w:ind w:left="420" w:hanging="240"/><w:spacing w:before="40" w:after="60"/></w:pPr><w:r><w:rPr><w:sz w:val="${halfPt}"/><w:szCs w:val="${halfPt}"/></w:rPr><w:t xml:space="preserve">•  ${escapeXml(block.text)}</w:t></w:r></w:p>`
        );
        previewLines.push(`• ${block.text}`);
      } else {
        totalWords += block.text.split(/\s+/).filter(Boolean).length;
        const halfPt = Math.max(18, Math.min(32, Math.round(block.fontSize * 2)));
        const rPrFlags = `${block.isBold ? "<w:b/>" : ""}${block.isItalic ? "<w:i/>" : ""}`;
        bodyParts.push(
          `<w:p><w:pPr><w:spacing w:before="60" w:after="120" w:line="276" w:lineRule="auto"/></w:pPr><w:r><w:rPr>${rPrFlags}<w:sz w:val="${halfPt}"/><w:szCs w:val="${halfPt}"/></w:rPr><w:t xml:space="preserve">${escapeXml(block.text)}</w:t></w:r></w:p>`
        );
        previewLines.push(block.text);
      }
    }
  }

  const nowIso = new Date().toISOString();
  const orientAttr = pgWidthTwips > pgHeightTwips ? ` w:orient="landscape"` : "";

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="jpg" ContentType="image/jpeg"/>
  <Default Extension="jpeg" ContentType="image/jpeg"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
  <Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>`;

  const docRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${docRels.join("\n  ")}
</Relationships>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:color w:val="111827"/></w:rPr></w:rPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
  <w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:color w:val="111827"/><w:sz w:val="34"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:color w:val="1F2937"/><w:sz w:val="28"/></w:rPr></w:style>
  <w:style w:type="table" w:styleId="TableGrid"><w:name w:val="Table Grid"/></w:style>
</w:styles>`;

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    ${bodyParts.join("\n    ")}
    <w:sectPr>
      <w:pgSz w:w="${pgWidthTwips}" w:h="${pgHeightTwips}"${orientAttr}/>
      <w:pgMar w:top="${marginTwips}" w:right="${marginTwips}" w:bottom="${marginTwips}" w:left="${marginTwips}" w:header="720" w:footer="720" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  const coreXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:title>${escapeXml(baseName)}</dc:title>
  <dc:creator>bg.tools PDF Converter</dc:creator>
  <dcterms:created xsi:type="dcterms:W3CDTF">${nowIso}</dcterms:created>
  <dcterms:modified xsi:type="dcterms:W3CDTF">${nowIso}</dcterms:modified>
</cp:coreProperties>`;

  const appXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">
  <Application>bg.tools PDF to Word Converter</Application>
  <Pages>${pages.length}</Pages>
</Properties>`;

  const allEntries: { name: string; data: Uint8Array }[] = [
    { name: "[Content_Types].xml", data: encodeUtf8(contentTypesXml) },
    { name: "_rels/.rels", data: encodeUtf8(rootRelsXml) },
    { name: "word/document.xml", data: encodeUtf8(documentXml) },
    { name: "word/styles.xml", data: encodeUtf8(stylesXml) },
    { name: "word/_rels/document.xml.rels", data: encodeUtf8(docRelsXml) },
    { name: "docProps/core.xml", data: encodeUtf8(coreXml) },
    { name: "docProps/app.xml", data: encodeUtf8(appXml) },
    ...zipEntries,
  ];

  const docxBytes = buildZip(allEntries);
  return {
    bytes: docxBytes,
    fileName: `${baseName}.docx`,
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    extension: "docx",
    formatLabel: "Microsoft Word (DOCX)",
    pageCount: pages.length,
    previewKind: "office-summary",
    previewText: previewLines.join("\n\n").slice(0, 8000),
    summaryStats: {
      words: totalWords,
      tables: totalTables,
      mode: layoutMode === "exact-visual" ? "Exact Visual Layout" : "Editable Document",
    },
  };
}

/**
 * 2 & 14. PDF to Excel / PDF to XLSX (.xlsx)
 * Builds a genuine OOXML SpreadsheetML workbook with sharedStrings, column widths,
 * bold header styling, and true numeric values for formulas.
 */
export async function convertPdfToXlsx(
  buffer: ArrayBuffer,
  baseName: string,
  options: PdfConversionOptions = {}
): Promise<PdfConversionResult> {
  const sheetMode = options.sheetMode || "per-page";
  const { pages } = await extractPdfStructuredPages(buffer, options.pageNumbers);

  const sheets: { name: string; rows: string[][] }[] = [];
  if (sheetMode === "single-sheet") {
    const combined: string[][] = [];
    for (const page of pages) {
      if (pages.length > 1) {
        combined.push([`--- Page ${page.pageNumber} ---`]);
      }
      if (page.tableRows.length > 0) {
        combined.push(...page.tableRows);
      } else {
        combined.push([`(No selectable text found on Page ${page.pageNumber})`]);
      }
      if (pages.length > 1) combined.push([]);
    }
    sheets.push({ name: sanitizeSheetName(baseName, 1), rows: combined });
  } else {
    for (const page of pages) {
      const rows =
        page.tableRows.length > 0
          ? page.tableRows
          : [[`(No selectable text found on Page ${page.pageNumber})`]];
      sheets.push({ name: `Page ${page.pageNumber}`, rows });
    }
  }

  // Shared string table for efficient valid XLSX
  const sharedStrings: string[] = [];
  const sharedIndexMap = new Map<string, number>();
  let totalStringRefs = 0;

  const internString = (val: string): number => {
    totalStringRefs++;
    const existing = sharedIndexMap.get(val);
    if (existing !== undefined) return existing;
    const idx = sharedStrings.length;
    sharedStrings.push(val);
    sharedIndexMap.set(val, idx);
    return idx;
  };

  const worksheetEntries: { name: string; data: Uint8Array }[] = [];
  const workbookSheetsXml: string[] = [];
  const workbookRelsXml: string[] = [
    `<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`,
    `<Relationship Id="rIdSharedStrings" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/>`,
  ];
  const contentTypeOverrides: string[] = [];
  const previewRows: string[] = [];

  for (let sIdx = 0; sIdx < sheets.length; sIdx++) {
    const sheet = sheets[sIdx]!;
    const sheetNum = sIdx + 1;
    const rId = `rIdSheet${sheetNum}`;
    const safeName = sanitizeSheetName(sheet.name, sheetNum);

    workbookSheetsXml.push(`<sheet name="${escapeXml(safeName)}" sheetId="${sheetNum}" r:id="${rId}"/>`);
    workbookRelsXml.push(
      `<Relationship Id="${rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${sheetNum}.xml"/>`
    );
    contentTypeOverrides.push(
      `<Override PartName="/xl/worksheets/sheet${sheetNum}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    );

    const maxCols = Math.max(1, ...sheet.rows.map((r) => r.length));
    const colWidths = new Array<number>(maxCols).fill(14);
    const rowXmlParts: string[] = [];

    if (sIdx < 3) {
      previewRows.push(`[Sheet: ${safeName}]`);
    }

    for (let rIdx = 0; rIdx < sheet.rows.length; rIdx++) {
      const row = sheet.rows[rIdx]!;
      const excelRowNum = rIdx + 1;
      const isHeaderRow = rIdx === 0 && sheet.rows.length > 1;
      const cellXmlParts: string[] = [];

      if (sIdx < 3 && rIdx < 35 && row.some((c) => c.trim())) {
        previewRows.push(row.join("\t|\t"));
      }

      for (let cIdx = 0; cIdx < row.length; cIdx++) {
        const rawVal = (row[cIdx] || "").trim();
        if (!rawVal) continue;
        colWidths[cIdx] = Math.min(54, Math.max(colWidths[cIdx] || 14, rawVal.length + 4));
        const ref = `${getExcelColumnLetter(cIdx)}${excelRowNum}`;
        const numVal = !isHeaderRow ? parseNumericCell(rawVal) : null;

        if (numVal !== null) {
          cellXmlParts.push(`<c r="${ref}" s="2"><v>${numVal}</v></c>`);
        } else {
          const sstIdx = internString(rawVal);
          const styleIdx = isHeaderRow ? "1" : "0";
          cellXmlParts.push(`<c r="${ref}" t="s" s="${styleIdx}"><v>${sstIdx}</v></c>`);
        }
      }

      if (cellXmlParts.length > 0) {
        rowXmlParts.push(`<row r="${excelRowNum}">${cellXmlParts.join("")}</row>`);
      }
    }

    const colsXml = colWidths
      .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
      .join("");

    const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <cols>${colsXml}</cols>
  <sheetData>
    ${rowXmlParts.join("\n    ")}
  </sheetData>
</worksheet>`;

    worksheetEntries.push({
      name: `xl/worksheets/sheet${sheetNum}.xml`,
      data: encodeUtf8(sheetXml),
    });
  }

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  <Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>
  ${contentTypeOverrides.join("\n  ")}
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    ${workbookSheetsXml.join("\n    ")}
  </sheets>
</workbook>`;

  const xlRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${workbookRelsXml.join("\n  ")}
</Relationships>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF111827"/><name val="Calibri"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF3F4F6"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="1">
    <border><left/><right/><top/><bottom/><diagonal/></border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="3">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="right"/></xf>
  </cellXfs>
</styleSheet>`;

  const sharedStringsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${totalStringRefs}" uniqueCount="${sharedStrings.length}">
  ${sharedStrings.map((s) => `<si><t xml:space="preserve">${escapeXml(s)}</t></si>`).join("\n  ")}
</sst>`;

  const xlsxBytes = buildZip([
    { name: "[Content_Types].xml", data: encodeUtf8(contentTypesXml) },
    { name: "_rels/.rels", data: encodeUtf8(rootRelsXml) },
    { name: "xl/workbook.xml", data: encodeUtf8(workbookXml) },
    { name: "xl/_rels/workbook.xml.rels", data: encodeUtf8(xlRelsXml) },
    { name: "xl/styles.xml", data: encodeUtf8(stylesXml) },
    { name: "xl/sharedStrings.xml", data: encodeUtf8(sharedStringsXml) },
    ...worksheetEntries,
  ]);

  return {
    bytes: xlsxBytes,
    fileName: `${baseName}.xlsx`,
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    extension: "xlsx",
    formatLabel: "Microsoft Excel (XLSX)",
    pageCount: pages.length,
    previewKind: "office-summary",
    previewText: previewRows.join("\n").slice(0, 8000),
    previewSheets: sheets.map((s, idx) => ({
      name: sanitizeSheetName(s.name, idx + 1),
      rows: s.rows.slice(0, 300),
    })),
    summaryStats: {
      sheets: sheets.length,
      tables: pages.reduce((acc, p) => acc + (p.tableRows.length > 0 ? 1 : 0), 0),
      mode: sheetMode === "single-sheet" ? "Single Combined Sheet" : "One Sheet per Page",
    },
  };
}

/**
 * 3 & 13. PDF to PowerPoint / PDF to PPTX (.pptx)
 * Builds a valid OOXML PresentationML deck matching the PDF's exact aspect ratio.
 * Supports Editable Text Slides (proportional text boxes + scanned fallback) and Exact Visual Slides.
 */
export async function convertPdfToPptx(
  buffer: ArrayBuffer,
  baseName: string,
  options: PdfConversionOptions = {}
): Promise<PdfConversionResult> {
  const layoutMode = options.layoutMode || "editable";
  const { pages } = await extractPdfStructuredPages(buffer, options.pageNumbers);
  const firstPage = pages[0];
  const slideWidthPt = firstPage?.widthPt || 960;
  const slideHeightPt = firstPage?.heightPt || 540;

  // Convert PDF points to EMUs (1 pt = 12700 EMU)
  const slideCx = Math.max(4572000, Math.round(slideWidthPt * 12700));
  const slideCy = Math.max(3429000, Math.round(slideHeightPt * 12700));

  const imagePageNumbers =
    layoutMode === "exact-visual"
      ? pages.map((p) => p.pageNumber)
      : pages.filter((p) => !p.hasText).map((p) => p.pageNumber);

  const renderedMap = new Map<number, { bytes: Uint8Array; widthPx: number; heightPx: number }>();
  if (imagePageNumbers.length > 0 && typeof document !== "undefined") {
    const { rendered } = await renderPdfPagesToBitmaps(buffer, {
      dpi: 180,
      format: "jpeg",
      quality: 0.92,
      pageNumbers: imagePageNumbers,
    });
    for (const r of rendered) {
      renderedMap.set(r.pageNumber, { bytes: r.bytes, widthPx: r.widthPx, heightPx: r.heightPx });
    }
  }

  const zipEntries: { name: string; data: Uint8Array }[] = [];
  const sldIdLstParts: string[] = [];
  const presRelsParts: string[] = [
    `<Relationship Id="rIdMaster1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>`,
  ];
  const contentTypeSlideOverrides: string[] = [];
  const previewLines: string[] = [];

  for (let idx = 0; idx < pages.length; idx++) {
    const page: ExtractedPdfPage = pages[idx]!;
    const slideNum = idx + 1;
    const sldId = 256 + idx;
    const presRelId = `rIdSlide${slideNum}`;

    sldIdLstParts.push(`<p:sldId id="${sldId}" r:id="${presRelId}"/>`);
    presRelsParts.push(
      `<Relationship Id="${presRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${slideNum}.xml"/>`
    );
    contentTypeSlideOverrides.push(
      `<Override PartName="/ppt/slides/slide${slideNum}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`
    );

    const slideRels: string[] = [
      `<Relationship Id="rIdLayout" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>`,
    ];

    const shapesXml: string[] = [];
    let spId = 2;
    const imgData = renderedMap.get(page.pageNumber);

    if ((layoutMode === "exact-visual" || !page.hasText) && imgData) {
      const mediaFile = `slide_${slideNum}.jpg`;
      slideRels.push(
        `<Relationship Id="rIdImg" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/${mediaFile}"/>`
      );
      zipEntries.push({ name: `ppt/media/${mediaFile}`, data: imgData.bytes });

      // Fit image proportionally inside slide
      const aspect = imgData.widthPx / Math.max(1, imgData.heightPx);
      let w = slideCx;
      let h = Math.round(w / aspect);
      if (h > slideCy) {
        h = slideCy;
        w = Math.round(h * aspect);
      }
      const offX = Math.max(0, Math.round((slideCx - w) / 2));
      const offY = Math.max(0, Math.round((slideCy - h) / 2));

      shapesXml.push(
        `<p:pic><p:nvPicPr><p:cNvPr id="${spId++}" name="Slide Image ${slideNum}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rIdImg"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="${offX}" y="${offY}"/><a:ext cx="${w}" cy="${h}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`
      );
      previewLines.push(`Slide ${slideNum}: Visual Full-Resolution Slide`);
    } else {
      // Editable text boxes positioned proportionally from PDF coordinates
      const scaleX = slideCx / Math.max(1, page.widthPt);
      const scaleY = slideCy / Math.max(1, page.heightPt);
      const slidePreview: string[] = [];

      // Group nearby lines into clean slide text boxes so PowerPoint stays easy to edit
      const lines = page.lines.slice(0, 60);
      for (const line of lines) {
        const text = line.text.trim();
        if (!text) continue;
        slidePreview.push(text);
        const xEmu = Math.max(0, Math.min(slideCx - 600000, Math.round(line.x * scaleX)));
        const yEmu = Math.max(0, Math.min(slideCy - 300000, Math.round(Math.max(0, line.y - line.fontSize) * scaleY)));
        const estWidthPt = Math.max(140, Math.min(page.widthPt - line.x - 16, text.length * line.fontSize * 0.62 + 40));
        const wEmu = Math.max(900000, Math.min(slideCx - xEmu, Math.round(estWidthPt * scaleX)));
        const hEmu = Math.max(280000, Math.round(line.fontSize * 1.65 * scaleY));
        const fontHundredths = Math.max(800, Math.min(5400, Math.round(line.fontSize * 100)));
        const boldAttr = line.isBold ? ` b="1"` : "";
        const italicAttr = line.isItalic ? ` i="1"` : "";

        shapesXml.push(
          `<p:sp><p:nvSpPr><p:cNvPr id="${spId++}" name="TextBox ${spId}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${xEmu}" y="${yEmu}"/><a:ext cx="${wEmu}" cy="${hEmu}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr wrap="square" lIns="36000" tIns="18000" rIns="36000" bIns="18000"/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" sz="${fontHundredths}"${boldAttr}${italicAttr} dirty="0"><a:solidFill><a:srgbClr val="111827"/></a:solidFill><a:latin typeface="Calibri"/></a:rPr><a:t>${escapeXml(text)}</a:t></a:r></a:p></p:txBody></p:sp>`
        );
      }

      previewLines.push(`Slide ${slideNum}: ${slidePreview.slice(0, 3).join(" — ") || "(Blank Slide)"}`);
    }

    const slideXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:bg><p:bgPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
      ${shapesXml.join("\n      ")}
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>`;

    const slideRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${slideRels.join("\n  ")}
</Relationships>`;

    zipEntries.push({ name: `ppt/slides/slide${slideNum}.xml`, data: encodeUtf8(slideXml) });
    zipEntries.push({ name: `ppt/slides/_rels/slide${slideNum}.xml.rels`, data: encodeUtf8(slideRelsXml) });
  }

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="jpg" ContentType="image/jpeg"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
  ${contentTypeSlideOverrides.join("\n  ")}
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`;

  const presentationXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rIdMaster1"/></p:sldMasterIdLst>
  <p:sldIdLst>${sldIdLstParts.join("")}</p:sldIdLst>
  <p:sldSz cx="${slideCx}" cy="${slideCy}"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`;

  const presRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${presRelsParts.join("\n  ")}
</Relationships>`;

  const slideMasterXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rIdLayout1"/></p:sldLayoutIdLst>
</p:sldMaster>`;

  const slideMasterRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rIdLayout1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rIdTheme1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`;

  const slideLayoutXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank" preserve="1">
  <p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sldLayout>`;

  const slideLayoutRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rIdMaster" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`;

  const themeXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="bg.tools Theme">
  <a:themeElements>
    <a:clrScheme name="bg.tools"><a:dk1><a:srgbClr val="111827"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="374151"/></a:dk2><a:lt2><a:srgbClr val="F3F4F6"/></a:lt2><a:accent1><a:srgbClr val="FF5500"/></a:accent1><a:accent2><a:srgbClr val="111827"/></a:accent2><a:accent3><a:srgbClr val="10B981"/></a:accent3><a:accent4><a:srgbClr val="F59E0B"/></a:accent4><a:accent5><a:srgbClr val="6B7280"/></a:accent5><a:accent6><a:srgbClr val="1F2937"/></a:accent6><a:hlink><a:srgbClr val="FF5500"/></a:hlink><a:folHlink><a:srgbClr val="9A3412"/></a:folHlink></a:clrScheme>
    <a:fontScheme name="Standard"><a:majorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme>
    <a:fmtScheme name="Standard"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme>
  </a:themeElements>
</a:theme>`;

  const pptxBytes = buildZip([
    { name: "[Content_Types].xml", data: encodeUtf8(contentTypesXml) },
    { name: "_rels/.rels", data: encodeUtf8(rootRelsXml) },
    { name: "ppt/presentation.xml", data: encodeUtf8(presentationXml) },
    { name: "ppt/_rels/presentation.xml.rels", data: encodeUtf8(presRelsXml) },
    { name: "ppt/slideMasters/slideMaster1.xml", data: encodeUtf8(slideMasterXml) },
    { name: "ppt/slideMasters/_rels/slideMaster1.xml.rels", data: encodeUtf8(slideMasterRelsXml) },
    { name: "ppt/slideLayouts/slideLayout1.xml", data: encodeUtf8(slideLayoutXml) },
    { name: "ppt/slideLayouts/_rels/slideLayout1.xml.rels", data: encodeUtf8(slideLayoutRelsXml) },
    { name: "ppt/theme/theme1.xml", data: encodeUtf8(themeXml) },
    ...zipEntries,
  ]);

  return {
    bytes: pptxBytes,
    fileName: `${baseName}.pptx`,
    mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    extension: "pptx",
    formatLabel: "PowerPoint Presentation (PPTX)",
    pageCount: pages.length,
    previewKind: "office-summary",
    previewText: previewLines.join("\n").slice(0, 8000),
    summaryStats: {
      slides: pages.length,
      mode: layoutMode === "exact-visual" ? "Exact Visual Slides" : "Editable Text Slides",
    },
  };
}
