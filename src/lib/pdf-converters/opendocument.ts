// Spec-compliant OASIS OpenDocument 1.2 converters: PDF -> ODT (Writer), ODS (Calc), ODP (Impress).
import { buildZip } from "@/lib/workspace/pdf-and-word-renderer";
import {
  encodeUtf8,
  escapeXml,
  extractPdfStructuredPages,
  parseNumericCell,
  renderPdfPagesToBitmaps,
  sanitizeSheetName,
} from "./extract";
import type { PdfConversionOptions, PdfConversionResult } from "./types";

const PT_TO_CM = 0.0352778;

function buildOdfMetaXml(title: string): string {
  const nowIso = new Date().toISOString();
  return `<?xml version="1.0" encoding="UTF-8"?>
<office:document-meta xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:meta="urn:oasis:names:tc:opendocument:xmlns:meta:1.0" office:version="1.2">
  <office:meta>
    <meta:generator>bg.tools OpenDocument Converter</meta:generator>
    <dc:title>${escapeXml(title)}</dc:title>
    <meta:creation-date>${nowIso}</meta:creation-date>
    <dc:date>${nowIso}</dc:date>
  </office:meta>
</office:document-meta>`;
}

function buildOdfManifestXml(rootMime: string, extraFiles: { path: string; mime: string }[] = []): string {
  const extras = extraFiles
    .map((f) => `<manifest:file-entry manifest:full-path="${escapeXml(f.path)}" manifest:media-type="${escapeXml(f.mime)}"/>`)
    .join("\n  ");
  return `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">
  <manifest:file-entry manifest:full-path="/" manifest:version="1.2" manifest:media-type="${escapeXml(rootMime)}"/>
  <manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>
  <manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>
  <manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/>
  ${extras}
</manifest:manifest>`;
}

/**
 * 15. PDF to ODT (.odt — OpenDocument Text for LibreOffice Writer / OpenOffice / Word)
 */
export async function convertPdfToOdt(
  buffer: ArrayBuffer,
  baseName: string,
  options: PdfConversionOptions = {}
): Promise<PdfConversionResult> {
  const layoutMode = options.layoutMode || "editable";
  const { pages } = await extractPdfStructuredPages(buffer, options.pageNumbers);
  const firstPage = pages[0];
  const pageWcm = ((firstPage?.widthPt || 595.28) * PT_TO_CM).toFixed(2);
  const pageHcm = ((firstPage?.heightPt || 841.89) * PT_TO_CM).toFixed(2);
  const contentWcm = Math.max(8, (firstPage?.widthPt || 595.28) * PT_TO_CM - 3.0);
  const contentHcm = Math.max(10, (firstPage?.heightPt || 841.89) * PT_TO_CM - 3.0);

  const imagePageNums =
    layoutMode === "exact-visual"
      ? pages.map((p) => p.pageNumber)
      : pages.filter((p) => !p.hasText).map((p) => p.pageNumber);

  const renderedMap = new Map<number, { bytes: Uint8Array; widthPx: number; heightPx: number }>();
  if (imagePageNums.length > 0 && typeof document !== "undefined") {
    const { rendered } = await renderPdfPagesToBitmaps(buffer, {
      dpi: 160,
      format: "jpeg",
      quality: 0.9,
      pageNumbers: imagePageNums,
    });
    for (const r of rendered) {
      renderedMap.set(r.pageNumber, { bytes: r.bytes, widthPx: r.widthPx, heightPx: r.heightPx });
    }
  }

  const extraZipFiles: { name: string; data: Uint8Array }[] = [];
  const extraManifest: { path: string; mime: string }[] = [];
  const bodyParts: string[] = [];
  const previewLines: string[] = [];
  let tableCounter = 1;
  let totalWords = 0;

  for (let idx = 0; idx < pages.length; idx++) {
    const page = pages[idx]!;
    if (idx > 0) {
      bodyParts.push(`<text:p text:style-name="PageBreak"/>`);
    }

    const imgData = renderedMap.get(page.pageNumber);
    if ((layoutMode === "exact-visual" || !page.hasText) && imgData) {
      const picPath = `Pictures/page_${page.pageNumber}.jpg`;
      extraZipFiles.push({ name: picPath, data: imgData.bytes });
      extraManifest.push({ path: picPath, mime: "image/jpeg" });
      const aspect = imgData.widthPx / Math.max(1, imgData.heightPx);
      let wCm = contentWcm;
      let hCm = wCm / aspect;
      if (hCm > contentHcm) {
        hCm = contentHcm;
        wCm = hCm * aspect;
      }
      bodyParts.push(
        `<text:p text:style-name="Standard"><draw:frame draw:name="Page${page.pageNumber}" text:anchor-type="as-char" svg:width="${wCm.toFixed(2)}cm" svg:height="${hCm.toFixed(2)}cm"><draw:image xlink:href="${picPath}" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad"/></draw:frame></text:p>`
      );
      previewLines.push(`[Page ${page.pageNumber} — Embedded Page Graphic]`);
      continue;
    }

    for (const block of page.blocks) {
      if (block.kind === "table" && block.rows && block.rows.length > 0) {
        const cols = Math.max(1, block.rows[0]!.length);
        const rowsXml = block.rows
          .map((row, rIdx) => {
            const cellStyle = rIdx === 0 ? "HeaderCell" : "BodyCell";
            const cells = row
              .map((c) => {
                totalWords += c.split(/\s+/).filter(Boolean).length;
                return `<table:table-cell table:style-name="${cellStyle}" office:value-type="string"><text:p text:style-name="${rIdx === 0 ? "BoldPara" : "Standard"}">${escapeXml(c)}</text:p></table:table-cell>`;
              })
              .join("");
            return `<table:table-row>${cells}</table:table-row>`;
          })
          .join("");
        bodyParts.push(
          `<table:table table:name="Table${tableCounter++}"><table:table-column table:number-columns-repeated="${cols}"/>${rowsXml}</table:table><text:p text:style-name="Standard"/>`
        );
        previewLines.push(block.rows.map((r) => r.join(" | ")).join("\n"));
      } else if (block.kind === "heading1") {
        totalWords += block.text.split(/\s+/).filter(Boolean).length;
        bodyParts.push(`<text:h text:style-name="Heading1" text:outline-level="1">${escapeXml(block.text)}</text:h>`);
        previewLines.push(block.text);
      } else if (block.kind === "heading2") {
        totalWords += block.text.split(/\s+/).filter(Boolean).length;
        bodyParts.push(`<text:h text:style-name="Heading2" text:outline-level="2">${escapeXml(block.text)}</text:h>`);
        previewLines.push(block.text);
      } else if (block.kind === "list-item") {
        totalWords += block.text.split(/\s+/).filter(Boolean).length;
        bodyParts.push(`<text:p text:style-name="ListPara">•  ${escapeXml(block.text)}</text:p>`);
        previewLines.push(`• ${block.text}`);
      } else {
        totalWords += block.text.split(/\s+/).filter(Boolean).length;
        const pStyle = block.isBold ? "BoldPara" : "Standard";
        bodyParts.push(`<text:p text:style-name="${pStyle}">${escapeXml(block.text)}</text:p>`);
        previewLines.push(block.text);
      }
    }
  }

  const rootMime = "application/vnd.oasis.opendocument.text";
  const stylesXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" office:version="1.2">
  <office:styles>
    <style:style style:name="Standard" style:family="paragraph"><style:paragraph-properties fo:margin-bottom="0.22cm" fo:line-height="120%"/><style:text-properties fo:font-family="Liberation Sans" fo:font-size="11pt" fo:color="#111827"/></style:style>
    <style:style style:name="BoldPara" style:family="paragraph" style:parent-style-name="Standard"><style:text-properties fo:font-weight="bold"/></style:style>
    <style:style style:name="ListPara" style:family="paragraph" style:parent-style-name="Standard"><style:paragraph-properties fo:margin-left="0.7cm" fo:text-indent="-0.35cm"/></style:style>
    <style:style style:name="Heading1" style:family="paragraph" style:parent-style-name="Standard"><style:paragraph-properties fo:margin-top="0.45cm" fo:margin-bottom="0.22cm"/><style:text-properties fo:font-size="18pt" fo:font-weight="bold"/></style:style>
    <style:style style:name="Heading2" style:family="paragraph" style:parent-style-name="Standard"><style:paragraph-properties fo:margin-top="0.35cm" fo:margin-bottom="0.16cm"/><style:text-properties fo:font-size="14pt" fo:font-weight="bold"/></style:style>
  </office:styles>
  <office:automatic-styles>
    <style:page-layout style:name="pm1">
      <style:page-layout-properties fo:page-width="${pageWcm}cm" fo:page-height="${pageHcm}cm" fo:margin-top="1.5cm" fo:margin-bottom="1.5cm" fo:margin-left="1.5cm" fo:margin-right="1.5cm"/>
    </style:page-layout>
  </office:automatic-styles>
  <office:master-styles>
    <style:master-page style:name="Standard" style:page-layout-name="pm1"/>
  </office:master-styles>
</office:document-styles>`;

  const contentXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" office:version="1.2">
  <office:automatic-styles>
    <style:style style:name="PageBreak" style:family="paragraph"><style:paragraph-properties fo:break-before="page"/></style:style>
    <style:style style:name="HeaderCell" style:family="table-cell"><style:table-cell-properties fo:background-color="#F3F4F6" fo:border="0.02cm solid #D1D5DB" fo:padding="0.12cm"/></style:style>
    <style:style style:name="BodyCell" style:family="table-cell"><style:table-cell-properties fo:border="0.02cm solid #E5E7EB" fo:padding="0.12cm"/></style:style>
  </office:automatic-styles>
  <office:body>
    <office:text>
      ${bodyParts.join("\n      ")}
    </office:text>
  </office:body>
</office:document-content>`;

  // Entry 0 MUST be uncompressed mimetype for valid ODF
  const odtBytes = buildZip([
    { name: "mimetype", data: encodeUtf8(rootMime) },
    { name: "META-INF/manifest.xml", data: encodeUtf8(buildOdfManifestXml(rootMime, extraManifest)) },
    { name: "meta.xml", data: encodeUtf8(buildOdfMetaXml(baseName)) },
    { name: "styles.xml", data: encodeUtf8(stylesXml) },
    { name: "content.xml", data: encodeUtf8(contentXml) },
    ...extraZipFiles,
  ]);

  return {
    bytes: odtBytes,
    fileName: `${baseName}.odt`,
    mimeType: rootMime,
    extension: "odt",
    formatLabel: "OpenDocument Text (ODT)",
    pageCount: pages.length,
    previewKind: "office-summary",
    previewText: previewLines.join("\n\n").slice(0, 8000),
    summaryStats: {
      words: totalWords,
      tables: tableCounter - 1,
      mode: layoutMode === "exact-visual" ? "Exact Visual Layout" : "Editable Document",
    },
  };
}

/**
 * 16. PDF to ODS (.ods — OpenDocument Spreadsheet for LibreOffice Calc / Excel)
 */
export async function convertPdfToOds(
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
      if (pages.length > 1) combined.push([`--- Page ${page.pageNumber} ---`]);
      combined.push(...(page.tableRows.length > 0 ? page.tableRows : [[`(No selectable text on Page ${page.pageNumber})`]]));
      if (pages.length > 1) combined.push([]);
    }
    sheets.push({ name: sanitizeSheetName(baseName, 1), rows: combined });
  } else {
    for (const page of pages) {
      sheets.push({
        name: `Page ${page.pageNumber}`,
        rows: page.tableRows.length > 0 ? page.tableRows : [[`(No selectable text on Page ${page.pageNumber})`]],
      });
    }
  }

  const tablesXml: string[] = [];
  const previewRows: string[] = [];

  for (let sIdx = 0; sIdx < sheets.length; sIdx++) {
    const sheet = sheets[sIdx]!;
    const maxCols = Math.max(1, ...sheet.rows.map((r) => r.length));
    if (sIdx < 3) previewRows.push(`[Sheet: ${sheet.name}]`);

    const rowsXml = sheet.rows
      .map((row, rIdx) => {
        if (sIdx < 3 && rIdx < 35 && row.some((c) => c.trim())) {
          previewRows.push(row.join("\t|\t"));
        }
        const isHeader = rIdx === 0 && sheet.rows.length > 1;
        const cells = row
          .map((cell) => {
            const val = cell.trim();
            if (!val) return `<table:table-cell/>`;
            const num = !isHeader ? parseNumericCell(val) : null;
            if (num !== null) {
              return `<table:table-cell office:value-type="float" office:value="${num}"><text:p>${escapeXml(val)}</text:p></table:table-cell>`;
            }
            const styleAttr = isHeader ? ` table:style-name="ceHeader"` : "";
            return `<table:table-cell${styleAttr} office:value-type="string"><text:p>${escapeXml(val)}</text:p></table:table-cell>`;
          })
          .join("");
        return `<table:table-row>${cells}</table:table-row>`;
      })
      .join("\n        ");

    tablesXml.push(
      `<table:table table:name="${escapeXml(sheet.name)}"><table:table-column table:style-name="co1" table:number-columns-repeated="${maxCols}"/>\n        ${rowsXml}\n      </table:table>`
    );
  }

  const rootMime = "application/vnd.oasis.opendocument.spreadsheet";
  const stylesXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" office:version="1.2">
  <office:styles>
    <style:default-style style:family="table-cell"><style:text-properties fo:font-family="Liberation Sans" fo:font-size="10pt"/></style:default-style>
  </office:styles>
</office:document-styles>`;

  const contentXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" office:version="1.2">
  <office:automatic-styles>
    <style:style style:name="co1" style:family="table-column"><style:table-column-properties style:column-width="4.2cm"/></style:style>
    <style:style style:name="ceHeader" style:family="table-cell"><style:table-cell-properties fo:background-color="#F3F4F6"/><style:text-properties fo:font-weight="bold"/></style:style>
  </office:automatic-styles>
  <office:body>
    <office:spreadsheet>
      ${tablesXml.join("\n      ")}
    </office:spreadsheet>
  </office:body>
</office:document-content>`;

  const odsBytes = buildZip([
    { name: "mimetype", data: encodeUtf8(rootMime) },
    { name: "META-INF/manifest.xml", data: encodeUtf8(buildOdfManifestXml(rootMime)) },
    { name: "meta.xml", data: encodeUtf8(buildOdfMetaXml(baseName)) },
    { name: "styles.xml", data: encodeUtf8(stylesXml) },
    { name: "content.xml", data: encodeUtf8(contentXml) },
  ]);

  return {
    bytes: odsBytes,
    fileName: `${baseName}.ods`,
    mimeType: rootMime,
    extension: "ods",
    formatLabel: "OpenDocument Sheet (ODS)",
    pageCount: pages.length,
    previewKind: "office-summary",
    previewText: previewRows.join("\n").slice(0, 8000),
    previewSheets: sheets.map((s, idx) => ({
      name: sanitizeSheetName(s.name, idx + 1),
      rows: s.rows.slice(0, 300),
    })),
    summaryStats: {
      sheets: sheets.length,
      mode: sheetMode === "single-sheet" ? "Single Combined Sheet" : "One Sheet per Page",
    },
  };
}

/**
 * 17. PDF to ODP (.odp — OpenDocument Presentation for LibreOffice Impress / PowerPoint)
 */
export async function convertPdfToOdp(
  buffer: ArrayBuffer,
  baseName: string,
  options: PdfConversionOptions = {}
): Promise<PdfConversionResult> {
  const layoutMode = options.layoutMode || "editable";
  const { pages } = await extractPdfStructuredPages(buffer, options.pageNumbers);
  const firstPage = pages[0];
  const slideWpt = firstPage?.widthPt || 960;
  const slideHpt = firstPage?.heightPt || 540;
  const slideWcm = Math.max(12, slideWpt * PT_TO_CM);
  const slideHcm = Math.max(9, slideHpt * PT_TO_CM);

  const imagePageNums =
    layoutMode === "exact-visual"
      ? pages.map((p) => p.pageNumber)
      : pages.filter((p) => !p.hasText).map((p) => p.pageNumber);

  const renderedMap = new Map<number, { bytes: Uint8Array; widthPx: number; heightPx: number }>();
  if (imagePageNums.length > 0 && typeof document !== "undefined") {
    const { rendered } = await renderPdfPagesToBitmaps(buffer, {
      dpi: 160,
      format: "jpeg",
      quality: 0.9,
      pageNumbers: imagePageNums,
    });
    for (const r of rendered) {
      renderedMap.set(r.pageNumber, { bytes: r.bytes, widthPx: r.widthPx, heightPx: r.heightPx });
    }
  }

  const extraZipFiles: { name: string; data: Uint8Array }[] = [];
  const extraManifest: { path: string; mime: string }[] = [];
  const slidesXml: string[] = [];
  const previewLines: string[] = [];

  for (let idx = 0; idx < pages.length; idx++) {
    const page = pages[idx]!;
    const slideNum = idx + 1;
    const imgData = renderedMap.get(page.pageNumber);
    const frames: string[] = [];

    if ((layoutMode === "exact-visual" || !page.hasText) && imgData) {
      const picPath = `Pictures/slide_${slideNum}.jpg`;
      extraZipFiles.push({ name: picPath, data: imgData.bytes });
      extraManifest.push({ path: picPath, mime: "image/jpeg" });
      const aspect = imgData.widthPx / Math.max(1, imgData.heightPx);
      let w = slideWcm;
      let h = w / aspect;
      if (h > slideHcm) {
        h = slideHcm;
        w = h * aspect;
      }
      const x = Math.max(0, (slideWcm - w) / 2);
      const y = Math.max(0, (slideHcm - h) / 2);
      frames.push(
        `<draw:frame draw:layer="layout" svg:width="${w.toFixed(2)}cm" svg:height="${h.toFixed(2)}cm" svg:x="${x.toFixed(2)}cm" svg:y="${y.toFixed(2)}cm"><draw:image xlink:href="${picPath}" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad"/></draw:frame>`
      );
      previewLines.push(`Slide ${slideNum}: Full-Resolution Slide Graphic`);
    } else {
      const scaleX = slideWcm / Math.max(1, page.widthPt);
      const scaleY = slideHcm / Math.max(1, page.heightPt);
      const slidePreview: string[] = [];

      for (const line of page.lines.slice(0, 60)) {
        const text = line.text.trim();
        if (!text) continue;
        slidePreview.push(text);
        const xCm = Math.max(0.2, Math.min(slideWcm - 2, line.x * scaleX));
        const yCm = Math.max(0.2, Math.min(slideHcm - 1, Math.max(0, line.y - line.fontSize) * scaleY));
        const wCm = Math.max(3.5, Math.min(slideWcm - xCm - 0.2, (text.length * line.fontSize * 0.62 + 30) * scaleX));
        const hCm = Math.max(0.75, line.fontSize * 1.7 * scaleY);
        const styleName = line.isBold ? "SlideTextBold" : "SlideText";

        frames.push(
          `<draw:frame draw:layer="layout" svg:width="${wCm.toFixed(2)}cm" svg:height="${hCm.toFixed(2)}cm" svg:x="${xCm.toFixed(2)}cm" svg:y="${yCm.toFixed(2)}cm"><draw:text-box><text:p text:style-name="${styleName}">${escapeXml(text)}</text:p></draw:text-box></draw:frame>`
        );
      }
      previewLines.push(`Slide ${slideNum}: ${slidePreview.slice(0, 3).join(" — ") || "(Blank Slide)"}`);
    }

    slidesXml.push(
      `<draw:page draw:name="Slide ${slideNum}" draw:style-name="dp1" draw:master-page-name="Default">\n        ${frames.join("\n        ")}\n      </draw:page>`
    );
  }

  const rootMime = "application/vnd.oasis.opendocument.presentation";
  const stylesXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" office:version="1.2">
  <office:styles>
    <style:style style:name="SlideText" style:family="paragraph"><style:text-properties fo:font-family="Liberation Sans" fo:font-size="14pt" fo:color="#111827"/></style:style>
    <style:style style:name="SlideTextBold" style:family="paragraph"><style:text-properties fo:font-family="Liberation Sans" fo:font-size="16pt" fo:font-weight="bold" fo:color="#111827"/></style:style>
  </office:styles>
  <office:automatic-styles>
    <style:page-layout style:name="PM1">
      <style:page-layout-properties fo:page-width="${slideWcm.toFixed(2)}cm" fo:page-height="${slideHcm.toFixed(2)}cm" fo:margin-top="0cm" fo:margin-bottom="0cm" fo:margin-left="0cm" fo:margin-right="0cm" style:print-orientation="${slideWcm >= slideHcm ? "landscape" : "portrait"}"/>
    </style:page-layout>
    <style:style style:name="dp1" style:family="drawing-page"><style:drawing-page-properties draw:fill="solid" draw:fill-color="#FFFFFF"/></style:style>
  </office:automatic-styles>
  <office:master-styles>
    <style:master-page style:name="Default" style:page-layout-name="PM1"/>
  </office:master-styles>
</office:document-styles>`;

  const contentXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" office:version="1.2">
  <office:body>
    <office:presentation>
      ${slidesXml.join("\n      ")}
    </office:presentation>
  </office:body>
</office:document-content>`;

  const odpBytes = buildZip([
    { name: "mimetype", data: encodeUtf8(rootMime) },
    { name: "META-INF/manifest.xml", data: encodeUtf8(buildOdfManifestXml(rootMime, extraManifest)) },
    { name: "meta.xml", data: encodeUtf8(buildOdfMetaXml(baseName)) },
    { name: "styles.xml", data: encodeUtf8(stylesXml) },
    { name: "content.xml", data: encodeUtf8(contentXml) },
    ...extraZipFiles,
  ]);

  return {
    bytes: odpBytes,
    fileName: `${baseName}.odp`,
    mimeType: rootMime,
    extension: "odp",
    formatLabel: "OpenDocument Slides (ODP)",
    pageCount: pages.length,
    previewKind: "office-summary",
    previewText: previewLines.join("\n").slice(0, 8000),
    summaryStats: {
      slides: pages.length,
      mode: layoutMode === "exact-visual" ? "Exact Visual Slides" : "Editable Slides",
    },
  };
}
