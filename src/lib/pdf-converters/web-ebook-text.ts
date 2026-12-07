// Spec-compliant Web, E-Book, Plain Text, Markdown, and Rich Text Format converters:
// PDF -> HTML, TXT, Markdown (.md), EPUB 3.0 (.epub), RTF 1.6 (.rtf).
import { buildZip } from "@/lib/workspace/pdf-and-word-renderer";
import {
  bytesToBase64,
  encodeUtf8,
  escapeHtml,
  escapeXml,
  extractPdfStructuredPages,
  renderPdfPagesToBitmaps,
} from "./extract";
import type { ExtractedPdfPage, PdfConversionOptions, PdfConversionResult } from "./types";

/**
 * 4. PDF to HTML (.html)
 * Generates a clean, self-contained, responsive HTML5 document with embedded CSS.
 * Supports Semantic Structured HTML and Exact Visual Fixed-Layout HTML (with selectable text overlay).
 */
export async function convertPdfToHtml(
  buffer: ArrayBuffer,
  baseName: string,
  options: PdfConversionOptions = {}
): Promise<PdfConversionResult> {
  const layoutMode = options.layoutMode || "editable";
  const { pages } = await extractPdfStructuredPages(buffer, options.pageNumbers);

  const imagePageNums =
    layoutMode === "exact-visual"
      ? pages.map((p) => p.pageNumber)
      : pages.filter((p) => !p.hasText).map((p) => p.pageNumber);

  const renderedMap = new Map<number, { dataUrl: string; widthPx: number; heightPx: number }>();
  if (imagePageNums.length > 0 && typeof document !== "undefined") {
    const { rendered } = await renderPdfPagesToBitmaps(buffer, {
      dpi: 150,
      format: "jpeg",
      quality: 0.9,
      pageNumbers: imagePageNums,
    });
    for (const r of rendered) {
      renderedMap.set(r.pageNumber, { dataUrl: r.dataUrl, widthPx: r.widthPx, heightPx: r.heightPx });
    }
  }

  let totalWords = 0;
  let totalTables = 0;
  const sectionHtmls: string[] = [];

  for (const page of pages) {
    const imgData = renderedMap.get(page.pageNumber);

    if (layoutMode === "exact-visual" && imgData) {
      const textOverlays = page.lines
        .map((line) => {
          totalWords += line.text.split(/\s+/).filter(Boolean).length;
          const leftPct = Math.max(0, Math.min(98, (line.x / Math.max(1, page.widthPt)) * 100));
          const topPct = Math.max(0, Math.min(98, (Math.max(0, line.y - line.fontSize) / Math.max(1, page.heightPt)) * 100));
          return `<span class="text-layer-line" style="left:${leftPct.toFixed(2)}%;top:${topPct.toFixed(2)}%;font-size:${Math.max(8, line.fontSize).toFixed(1)}pt;">${escapeHtml(line.text)}</span>`;
        })
        .join("");

      sectionHtmls.push(`<section class="pdf-page visual-page" data-page="${page.pageNumber}" style="aspect-ratio:${page.widthPt.toFixed(1)}/${page.heightPt.toFixed(1)};">
      <img src="${imgData.dataUrl}" alt="Page ${page.pageNumber}" class="page-img" />
      <div class="text-layer" aria-label="Selectable text layer">${textOverlays}</div>
    </section>`);
      continue;
    }

    if (!page.hasText && imgData) {
      sectionHtmls.push(`<section class="pdf-page" data-page="${page.pageNumber}">
      <div class="page-badge">Page ${page.pageNumber}</div>
      <img src="${imgData.dataUrl}" alt="Page ${page.pageNumber}" class="page-img" />
    </section>`);
      continue;
    }

    const parts: string[] = [];
    let inList = false;
    const flushList = () => {
      if (inList) {
        parts.push("</ul>");
        inList = false;
      }
    };

    for (const block of page.blocks) {
      if (block.kind === "list-item") {
        if (!inList) {
          parts.push("<ul>");
          inList = true;
        }
        totalWords += block.text.split(/\s+/).filter(Boolean).length;
        parts.push(`  <li>${escapeHtml(block.text)}</li>`);
        continue;
      }
      flushList();

      if (block.kind === "table" && block.rows && block.rows.length > 0) {
        totalTables++;
        const [header, ...rest] = block.rows;
        const thead = header
          ? `<thead><tr>${header.map((c) => `<th>${escapeHtml(c)}</th>`).join("")}</tr></thead>`
          : "";
        const tbody =
          rest.length > 0
            ? `<tbody>${rest
                .map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join("")}</tr>`)
                .join("")}</tbody>`
            : "";
        for (const r of block.rows) {
          for (const c of r) totalWords += c.split(/\s+/).filter(Boolean).length;
        }
        parts.push(`<div class="table-wrap"><table>${thead}${tbody}</table></div>`);
      } else if (block.kind === "heading1") {
        totalWords += block.text.split(/\s+/).filter(Boolean).length;
        parts.push(`<h1>${escapeHtml(block.text)}</h1>`);
      } else if (block.kind === "heading2") {
        totalWords += block.text.split(/\s+/).filter(Boolean).length;
        parts.push(`<h2>${escapeHtml(block.text)}</h2>`);
      } else {
        totalWords += block.text.split(/\s+/).filter(Boolean).length;
        const inner = block.isBold
          ? `<strong>${escapeHtml(block.text)}</strong>`
          : block.isItalic
            ? `<em>${escapeHtml(block.text)}</em>`
            : escapeHtml(block.text);
        parts.push(`<p>${inner}</p>`);
      }
    }
    flushList();

    sectionHtmls.push(`<section class="pdf-page" data-page="${page.pageNumber}">
      <div class="page-badge">Page ${page.pageNumber}</div>
      ${parts.join("\n      ")}
    </section>`);
  }

  const htmlString = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="generator" content="bg.tools PDF to HTML Converter" />
  <title>${escapeHtml(baseName)}</title>
  <style>
    :root { color-scheme: light; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 32px 16px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, Arial, sans-serif;
      background: #f5f5f7;
      color: #111827;
      line-height: 1.65;
    }
    main {
      max-width: 860px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 24px;
    }
    .pdf-page {
      position: relative;
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 14px;
      padding: 40px 44px;
      box-shadow: 0 8px 30px rgba(0, 0, 0, 0.05);
    }
    .pdf-page.visual-page {
      padding: 0;
      overflow: hidden;
    }
    .page-badge {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #ff5500;
      margin-bottom: 16px;
    }
    h1 { font-size: 1.65rem; line-height: 1.25; margin: 0 0 0.75rem; color: #0f172a; }
    h2 { font-size: 1.25rem; line-height: 1.35; margin: 1.25rem 0 0.5rem; color: #1e293b; }
    p { margin: 0 0 0.85rem; }
    ul { margin: 0 0 1rem; padding-left: 1.4rem; }
    li { margin-bottom: 0.35rem; }
    .table-wrap { overflow-x: auto; margin: 1rem 0; }
    table { width: 100%; border-collapse: collapse; font-size: 0.92rem; }
    th, td { border: 1px solid #e5e7eb; padding: 8px 12px; text-align: left; }
    th { background: #f8fafc; font-weight: 700; }
    .page-img { display: block; width: 100%; height: auto; }
    .text-layer { position: absolute; inset: 0; overflow: hidden; }
    .text-layer-line { position: absolute; color: transparent; white-space: pre; user-select: text; }
    @media print {
      body { background: #fff; padding: 0; }
      .pdf-page { box-shadow: none; border: none; border-radius: 0; page-break-after: always; }
      .page-badge { display: none; }
    }
  </style>
</head>
<body>
  <main>
    ${sectionHtmls.join("\n    ")}
  </main>
</body>
</html>`;

  return {
    bytes: encodeUtf8(htmlString),
    fileName: `${baseName}.html`,
    mimeType: "text/html;charset=utf-8",
    extension: "html",
    formatLabel: "HTML5 Web Page (HTML)",
    pageCount: pages.length,
    previewKind: "html",
    previewHtml: htmlString,
    previewText: htmlString.slice(0, 12000),
    summaryStats: {
      words: totalWords,
      tables: totalTables,
      mode: layoutMode === "exact-visual" ? "Exact Visual Fixed-Layout" : "Semantic Responsive HTML5",
    },
  };
}

/**
 * 5. PDF to Text (.txt)
 * Extracts UTF-8 plain text preserving reading order, tabular column gaps, and optional page headers.
 */
export async function convertPdfToText(
  buffer: ArrayBuffer,
  baseName: string,
  options: PdfConversionOptions = {}
): Promise<PdfConversionResult> {
  const includePageHeaders = options.includePageHeaders ?? true;
  const { pages } = await extractPdfStructuredPages(buffer, options.pageNumbers);

  const chunks: string[] = [];
  let totalWords = 0;

  for (const page of pages) {
    if (includePageHeaders && pages.length > 1) {
      chunks.push(`========== Page ${page.pageNumber} of ${pages.length} ==========`);
    }
    const pageLines = page.lines.map((l) => {
      if (l.cells.length >= 2) {
        return l.cells.join("\t");
      }
      return l.text;
    });
    const body = pageLines.join("\n").trim();
    if (body) {
      totalWords += body.split(/\s+/).filter(Boolean).length;
      chunks.push(body);
    } else {
      chunks.push(`[Page ${page.pageNumber}: No embedded selectable text found]`);
    }
  }

  const finalText = chunks.join("\n\n") + "\n";

  return {
    bytes: encodeUtf8(finalText),
    fileName: `${baseName}.txt`,
    mimeType: "text/plain;charset=utf-8",
    extension: "txt",
    formatLabel: "Plain Text (TXT)",
    pageCount: pages.length,
    previewKind: "text",
    previewText: finalText,
    summaryStats: {
      words: totalWords,
      mode: includePageHeaders ? "With Page Markers" : "Continuous Flow",
    },
  };
}

/**
 * 6. PDF to Markdown (.md)
 * Converts headings, paragraphs, bullet lists, and tables into clean GitHub-Flavored Markdown.
 */
export async function convertPdfToMarkdown(
  buffer: ArrayBuffer,
  baseName: string,
  options: PdfConversionOptions = {}
): Promise<PdfConversionResult> {
  const includePageHeaders = options.includePageHeaders ?? true;
  const { pages } = await extractPdfStructuredPages(buffer, options.pageNumbers);

  const mdParts: string[] = [];
  let totalWords = 0;
  let totalTables = 0;

  if (includePageHeaders) {
    mdParts.push(`---\ntitle: "${baseName.replace(/"/g, '\\"')}"\npages: ${pages.length}\nconverted_by: "bg.tools"\n---`);
  }

  const escapeMdCell = (s: string) => s.replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();

  for (let idx = 0; idx < pages.length; idx++) {
    const page = pages[idx]!;
    if (idx > 0) {
      mdParts.push(includePageHeaders ? `\n---\n\n<!-- Page ${page.pageNumber} -->` : "\n---");
    }

    if (!page.hasText) {
      mdParts.push(`> *Page ${page.pageNumber} contains visual/scanned content without embedded text.*`);
      continue;
    }

    for (const block of page.blocks) {
      if (block.kind === "table" && block.rows && block.rows.length > 0) {
        totalTables++;
        const cols = Math.max(1, block.rows[0]!.length);
        const header = block.rows[0]!.map(escapeMdCell);
        const sep = Array.from({ length: cols }, () => "---");
        const bodyRows = block.rows.slice(1).map((r) => `| ${r.map(escapeMdCell).join(" | ")} |`);
        for (const r of block.rows) {
          for (const c of r) totalWords += c.split(/\s+/).filter(Boolean).length;
        }
        mdParts.push([`| ${header.join(" | ")} |`, `| ${sep.join(" | ")} |`, ...bodyRows].join("\n"));
      } else if (block.kind === "heading1") {
        totalWords += block.text.split(/\s+/).filter(Boolean).length;
        mdParts.push(`# ${block.text}`);
      } else if (block.kind === "heading2") {
        totalWords += block.text.split(/\s+/).filter(Boolean).length;
        mdParts.push(`## ${block.text}`);
      } else if (block.kind === "list-item") {
        totalWords += block.text.split(/\s+/).filter(Boolean).length;
        mdParts.push(`- ${block.text}`);
      } else {
        totalWords += block.text.split(/\s+/).filter(Boolean).length;
        let line = block.text;
        if (block.isBold && line.length < 180) line = `**${line}**`;
        else if (block.isItalic && line.length < 180) line = `*${line}*`;
        mdParts.push(line);
      }
    }
  }

  const mdText = mdParts.join("\n\n").trim() + "\n";

  return {
    bytes: encodeUtf8(mdText),
    fileName: `${baseName}.md`,
    mimeType: "text/markdown;charset=utf-8",
    extension: "md",
    formatLabel: "GitHub Markdown (MD)",
    pageCount: pages.length,
    previewKind: "text",
    previewText: mdText,
    summaryStats: {
      words: totalWords,
      tables: totalTables,
      mode: "GitHub-Flavored Markdown",
    },
  };
}

/**
 * 7. PDF to EPUB (.epub — EPUB 3.0 + NCX backwards compatibility)
 * Entry 0 is strictly uncompressed `mimetype` = `application/epub+zip`.
 */
export async function convertPdfToEpub(
  buffer: ArrayBuffer,
  baseName: string,
  options: PdfConversionOptions = {}
): Promise<PdfConversionResult> {
  const layoutMode = options.layoutMode || "editable";
  const { pages } = await extractPdfStructuredPages(buffer, options.pageNumbers);

  const imagePageNums =
    layoutMode === "exact-visual"
      ? pages.map((p) => p.pageNumber)
      : pages.filter((p) => !p.hasText).map((p) => p.pageNumber);

  const renderedMap = new Map<number, Uint8Array>();
  if (imagePageNums.length > 0 && typeof document !== "undefined") {
    const { rendered } = await renderPdfPagesToBitmaps(buffer, {
      dpi: 150,
      format: "jpeg",
      quality: 0.88,
      pageNumbers: imagePageNums,
    });
    for (const r of rendered) renderedMap.set(r.pageNumber, r.bytes);
  }

  const bookId = `urn:uuid:bgtools-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
  const modifiedIso = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  const manifestItems: string[] = [
    `<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>`,
    `<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>`,
    `<item id="css" href="styles.css" media-type="text/css"/>`,
  ];
  const spineItems: string[] = [];
  const navLis: string[] = [];
  const ncxPoints: string[] = [];
  const chapterEntries: { name: string; data: Uint8Array }[] = [];
  const previewLines: string[] = [];
  let totalWords = 0;

  for (let idx = 0; idx < pages.length; idx++) {
    const page: ExtractedPdfPage = pages[idx]!;
    const chNum = idx + 1;
    const chFile = `page_${chNum}.xhtml`;
    const chId = `page_${chNum}`;
    const firstHeading = page.blocks.find((b) => b.kind === "heading1" || b.kind === "heading2")?.text;
    const chTitle = firstHeading ? firstHeading.slice(0, 60) : `Page ${page.pageNumber}`;

    manifestItems.push(`<item id="${chId}" href="${chFile}" media-type="application/xhtml+xml"/>`);
    spineItems.push(`<itemref idref="${chId}"/>`);
    navLis.push(`      <li><a href="${chFile}">${escapeXml(chTitle)}</a></li>`);
    ncxPoints.push(
      `    <navPoint id="navPoint-${chNum}" playOrder="${chNum}"><navLabel><text>${escapeXml(chTitle)}</text></navLabel><content src="${chFile}"/></navPoint>`
    );

    const imgBytes = renderedMap.get(page.pageNumber);
    let bodyInner = "";

    if ((layoutMode === "exact-visual" || !page.hasText) && imgBytes) {
      const imgHref = `images/page_${chNum}.jpg`;
      manifestItems.push(`<item id="img_${chNum}" href="${imgHref}" media-type="image/jpeg"/>`);
      chapterEntries.push({ name: `OEBPS/${imgHref}`, data: imgBytes });
      bodyInner = `<div class="page-img-wrap"><img src="${imgHref}" alt="Page ${page.pageNumber}"/></div>`;
      previewLines.push(`Chapter ${chNum} (${chTitle}): Visual Page`);
    } else {
      const htmlParts: string[] = [];
      let inUl = false;
      const closeUl = () => {
        if (inUl) {
          htmlParts.push("</ul>");
          inUl = false;
        }
      };

      for (const block of page.blocks) {
        if (block.kind === "list-item") {
          if (!inUl) {
            htmlParts.push("<ul>");
            inUl = true;
          }
          totalWords += block.text.split(/\s+/).filter(Boolean).length;
          htmlParts.push(`<li>${escapeXml(block.text)}</li>`);
          continue;
        }
        closeUl();

        if (block.kind === "table" && block.rows && block.rows.length > 0) {
          const rowsXml = block.rows
            .map(
              (r, rIdx) =>
                `<tr>${r
                  .map((c) => {
                    totalWords += c.split(/\s+/).filter(Boolean).length;
                    const tag = rIdx === 0 ? "th" : "td";
                    return `<${tag}>${escapeXml(c)}</${tag}>`;
                  })
                  .join("")}</tr>`
            )
            .join("");
          htmlParts.push(`<table>${rowsXml}</table>`);
        } else if (block.kind === "heading1") {
          totalWords += block.text.split(/\s+/).filter(Boolean).length;
          htmlParts.push(`<h1>${escapeXml(block.text)}</h1>`);
        } else if (block.kind === "heading2") {
          totalWords += block.text.split(/\s+/).filter(Boolean).length;
          htmlParts.push(`<h2>${escapeXml(block.text)}</h2>`);
        } else {
          totalWords += block.text.split(/\s+/).filter(Boolean).length;
          htmlParts.push(`<p>${escapeXml(block.text)}</p>`);
        }
      }
      closeUl();
      bodyInner = htmlParts.join("\n  ") || `<p>Page ${page.pageNumber}</p>`;
      previewLines.push(`Chapter ${chNum}: ${chTitle}`);
    }

    const chapterXhtml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="en" lang="en">
<head>
  <title>${escapeXml(chTitle)}</title>
  <link rel="stylesheet" type="text/css" href="styles.css"/>
</head>
<body>
  ${bodyInner}
</body>
</html>`;

    chapterEntries.push({ name: `OEBPS/${chFile}`, data: encodeUtf8(chapterXhtml) });
  }

  const containerXml = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;

  const contentOpf = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="BookId" xml:lang="en">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="BookId">${escapeXml(bookId)}</dc:identifier>
    <dc:title>${escapeXml(baseName)}</dc:title>
    <dc:creator>bg.tools PDF to EPUB</dc:creator>
    <dc:language>en</dc:language>
    <meta property="dcterms:modified">${modifiedIso}</meta>
  </metadata>
  <manifest>
    ${manifestItems.join("\n    ")}
  </manifest>
  <spine toc="ncx">
    ${spineItems.join("\n    ")}
  </spine>
</package>`;

  const navXhtml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="en" lang="en">
<head>
  <title>Table of Contents</title>
  <link rel="stylesheet" type="text/css" href="styles.css"/>
</head>
<body>
  <nav epub:type="toc" id="toc">
    <h1>Table of Contents</h1>
    <ol>
${navLis.join("\n")}
    </ol>
  </nav>
</body>
</html>`;

  const tocNcx = `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="${escapeXml(bookId)}"/>
    <meta name="dtb:depth" content="1"/>
    <meta name="dtb:totalPageCount" content="${pages.length}"/>
    <meta name="dtb:maxPageNumber" content="${pages.length}"/>
  </head>
  <docTitle><text>${escapeXml(baseName)}</text></docTitle>
  <navMap>
${ncxPoints.join("\n")}
  </navMap>
</ncx>`;

  const stylesCss = `body { font-family: Georgia, serif; line-height: 1.6; margin: 1em; color: #111; }
h1 { font-size: 1.5em; margin: 0.8em 0 0.4em; }
h2 { font-size: 1.2em; margin: 0.7em 0 0.35em; }
p { margin: 0 0 0.7em; text-align: justify; }
table { width: 100%; border-collapse: collapse; margin: 0.8em 0; font-size: 0.9em; }
th, td { border: 1px solid #ccc; padding: 4px 6px; text-align: left; }
th { background: #f3f4f6; }
.page-img-wrap { text-align: center; }
img { max-width: 100%; height: auto; }`;

  // Entry 0 MUST be uncompressed mimetype = "application/epub+zip"
  const epubBytes = buildZip([
    { name: "mimetype", data: encodeUtf8("application/epub+zip") },
    { name: "META-INF/container.xml", data: encodeUtf8(containerXml) },
    { name: "OEBPS/content.opf", data: encodeUtf8(contentOpf) },
    { name: "OEBPS/nav.xhtml", data: encodeUtf8(navXhtml) },
    { name: "OEBPS/toc.ncx", data: encodeUtf8(tocNcx) },
    { name: "OEBPS/styles.css", data: encodeUtf8(stylesCss) },
    ...chapterEntries,
  ]);

  return {
    bytes: epubBytes,
    fileName: `${baseName}.epub`,
    mimeType: "application/epub+zip",
    extension: "epub",
    formatLabel: "EPUB 3.0 E-Book (EPUB)",
    pageCount: pages.length,
    previewKind: "office-summary",
    previewText: previewLines.join("\n").slice(0, 8000),
    summaryStats: {
      words: totalWords,
      standard: "EPUB 3.0 + NCX",
      mode: layoutMode === "exact-visual" ? "Fixed Image Pages" : "Reflowable Chapters",
    },
  };
}

/** Escape text for RTF 1.6 with full Unicode (\uN?) support */
function escapeRtf(str: string): string {
  let out = "";
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code === 0x5c) out += "\\\\";
    else if (code === 0x7b) out += "\\{";
    else if (code === 0x7d) out += "\\}";
    else if (code === 0x0a) out += "\\line ";
    else if (code === 0x0d) continue;
    else if (code < 0x20) continue;
    else if (code <= 0x7e) out += str[i];
    else {
      // Signed 16-bit integer per RTF spec
      const signed = code > 32767 ? code - 65536 : code;
      out += `\\u${signed}?`;
    }
  }
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  const hex = new Array<string>(bytes.length);
  for (let i = 0; i < bytes.length; i++) {
    hex[i] = bytes[i]!.toString(16).padStart(2, "0");
  }
  return hex.join("");
}

/**
 * 18. PDF to RTF (.rtf — Rich Text Format 1.6)
 * Generates valid RTF compatible with Word, WordPad, Apple TextEdit, and LibreOffice Writer.
 */
export async function convertPdfToRtf(
  buffer: ArrayBuffer,
  baseName: string,
  options: PdfConversionOptions = {}
): Promise<PdfConversionResult> {
  const layoutMode = options.layoutMode || "editable";
  const { pages } = await extractPdfStructuredPages(buffer, options.pageNumbers);
  const firstPage = pages[0];
  const paperW = Math.max(6000, Math.round((firstPage?.widthPt || 595.28) * 20));
  const paperH = Math.max(6000, Math.round((firstPage?.heightPt || 841.89) * 20));

  const imagePageNums =
    layoutMode === "exact-visual"
      ? pages.map((p) => p.pageNumber)
      : pages.filter((p) => !p.hasText).map((p) => p.pageNumber);

  const renderedMap = new Map<number, { bytes: Uint8Array; widthPx: number; heightPx: number }>();
  if (imagePageNums.length > 0 && typeof document !== "undefined") {
    const { rendered } = await renderPdfPagesToBitmaps(buffer, {
      dpi: 130,
      format: "jpeg",
      quality: 0.86,
      pageNumbers: imagePageNums,
    });
    for (const r of rendered) {
      renderedMap.set(r.pageNumber, { bytes: r.bytes, widthPx: r.widthPx, heightPx: r.heightPx });
    }
  }

  const rtfChunks: string[] = [
    `{\\rtf1\\ansi\\ansicpg1252\\uc1\\deff0`,
    `{\\fonttbl{\\f0\\fswiss\\fcharset0 Calibri;}{\\f1\\froman\\fcharset0 Times New Roman;}}`,
    `{\\colortbl;\\red17\\green24\\blue39;\\red75\\green85\\blue99;\\red255\\green85\\blue0;}`,
    `\\paperw${paperW}\\paperh${paperH}\\margl1080\\margr1080\\margt1080\\margb1080`,
    `\\f0\\fs22\\cf1`,
  ];

  const previewLines: string[] = [];
  let totalWords = 0;
  let totalTables = 0;
  const usableTwips = Math.max(4000, paperW - 2160);

  for (let idx = 0; idx < pages.length; idx++) {
    const page = pages[idx]!;
    if (idx > 0) rtfChunks.push("\\page");

    const imgData = renderedMap.get(page.pageNumber);
    if ((layoutMode === "exact-visual" || !page.hasText) && imgData) {
      const picWGoal = usableTwips;
      const picHGoal = Math.round(picWGoal * (imgData.heightPx / Math.max(1, imgData.widthPx)));
      rtfChunks.push(
        `{\\pard\\qc{\\pict\\jpegblip\\picw${imgData.widthPx}\\pich${imgData.heightPx}\\picwgoal${picWGoal}\\pichgoal${picHGoal} ${bytesToHex(imgData.bytes)}}\\par}`
      );
      previewLines.push(`[Page ${page.pageNumber} — Embedded RTF JPEG Graphic]`);
      continue;
    }

    for (const block of page.blocks) {
      if (block.kind === "table" && block.rows && block.rows.length > 0) {
        totalTables++;
        const cols = Math.max(1, block.rows[0]!.length);
        const colW = Math.floor(usableTwips / cols);
        for (let rIdx = 0; rIdx < block.rows.length; rIdx++) {
          const row = block.rows[rIdx]!;
          const cellDefs = Array.from({ length: cols }, (_, c) => `\\cellx${colW * (c + 1)}`).join("");
          const cells = row
            .map((cell) => {
              totalWords += cell.split(/\s+/).filter(Boolean).length;
              const prefix = rIdx === 0 ? "\\b " : "";
              const suffix = rIdx === 0 ? "\\b0" : "";
              return `${prefix}${escapeRtf(cell)}${suffix}\\cell `;
            })
            .join("");
          rtfChunks.push(`\\trowd\\trgaph108${cellDefs}\\pard\\intbl\\fs20 ${cells}\\row`);
        }
        rtfChunks.push("\\pard\\sa120\\par");
        previewLines.push(block.rows.map((r) => r.join(" | ")).join("\n"));
      } else if (block.kind === "heading1") {
        totalWords += block.text.split(/\s+/).filter(Boolean).length;
        rtfChunks.push(`\\pard\\sb220\\sa120{\\b\\fs34 ${escapeRtf(block.text)}}\\par`);
        previewLines.push(block.text);
      } else if (block.kind === "heading2") {
        totalWords += block.text.split(/\s+/).filter(Boolean).length;
        rtfChunks.push(`\\pard\\sb180\\sa90{\\b\\fs28 ${escapeRtf(block.text)}}\\par`);
        previewLines.push(block.text);
      } else if (block.kind === "list-item") {
        totalWords += block.text.split(/\s+/).filter(Boolean).length;
        rtfChunks.push(`\\pard\\li420\\fi-220\\sa60\\fs22 \\bullet  ${escapeRtf(block.text)}\\par`);
        previewLines.push(`• ${block.text}`);
      } else {
        totalWords += block.text.split(/\s+/).filter(Boolean).length;
        const styleOpen = `${block.isBold ? "\\b " : ""}${block.isItalic ? "\\i " : ""}`;
        const styleClose = `${block.isItalic ? "\\i0" : ""}${block.isBold ? "\\b0" : ""}`;
        rtfChunks.push(`\\pard\\sa120\\sl276\\slmult1\\fs22 {${styleOpen}${escapeRtf(block.text)}${styleClose}}\\par`);
        previewLines.push(block.text);
      }
    }
  }

  rtfChunks.push("}");
  const rtfString = rtfChunks.join("\n");

  return {
    bytes: encodeUtf8(rtfString),
    fileName: `${baseName}.rtf`,
    mimeType: "application/rtf",
    extension: "rtf",
    formatLabel: "Rich Text Format (RTF)",
    pageCount: pages.length,
    previewKind: "text",
    previewText: previewLines.join("\n\n").slice(0, 12000) || rtfString.slice(0, 4000),
    summaryStats: {
      words: totalWords,
      tables: totalTables,
      standard: "RTF 1.6 (Unicode)",
      mode: layoutMode === "exact-visual" ? "Exact Visual Layout" : "Editable Rich Text",
    },
  };
}

// Keep bytesToBase64 referenced cleanly in case consumers need base64 helpers
export { bytesToBase64 };
