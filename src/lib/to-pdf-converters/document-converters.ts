// Spec-compliant converters from Office (DOCX/DOC/XLSX/XLS/PPTX/PPT/PUB), OpenDocument (ODT/ODG/ODS/ODP),
// RTF, EPUB, Markdown, Plain Text, and LaTeX (.tex) into formatted, paginated PDF documents.
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import {
  extractEmbeddedImagesFromBinary,
  extractReadableTextRuns,
  isOle2Buffer,
  isZipBuffer,
  parseOleCompoundFile,
  readZipArchive,
} from "./zip-and-ole";
import {
  buildPdfFromDocBlocks,
  buildPdfFromSlides,
  buildPdfFromSpreadsheets,
  toWinAnsiSafe,
  type DocBlock,
  type SlidePageData,
} from "./pdf-layout-builder";
import type { ToPdfConversionResult, ToPdfOptions } from "./types";

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => {
      const n = parseInt(hex, 16);
      return Number.isFinite(n) ? String.fromCodePoint(n) : "";
    })
    .replace(/&#(\d+);/g, (_m, dec) => {
      const n = parseInt(dec, 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : "";
    });
}

function stripTags(xml: string): string {
  return decodeXmlEntities(xml.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

function parseColRefToIndex(ref: string): number {
  const letters = ref.replace(/[^A-Za-z]/g, "").toUpperCase();
  let idx = 0;
  for (let i = 0; i < letters.length; i++) {
    idx = idx * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, idx - 1);
}

function parseHexColorRgb(hex?: string): [number, number, number] | null {
  if (!hex) return null;
  const clean = hex.trim().replace(/^#/, "");
  if (clean.length !== 6 || !/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

function parseLengthToPt(val?: string, fallback = 0): number {
  if (!val) return fallback;
  const m = val.trim().match(/^([-\d.]+)\s*(cm|mm|in|pt|px)?$/i);
  if (!m) return fallback;
  const n = parseFloat(m[1]!);
  if (!Number.isFinite(n)) return fallback;
  const unit = (m[2] || "pt").toLowerCase();
  if (unit === "cm") return n * 28.3465;
  if (unit === "mm") return n * 2.83465;
  if (unit === "in") return n * 72;
  if (unit === "px") return n * 0.75;
  return n;
}

/** Parse CSV/TSV text into a 2D spreadsheet grid */
function parseDelimitedGrid(text: string): string[][] {
  const lines = text.replace(/\r\n/g, "\n").split("\n").filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];
  const sample = lines[0]!;
  const delimiter = sample.includes("\t") ? "\t" : ",";
  return lines.map((line) => {
    const cells: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]!;
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        cells.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    cells.push(cur.trim());
    return cells;
  });
}

// ============================================================================
// 1. WORD / DOCX / DOC TO PDF
// ============================================================================

export async function convertDocxOrDocToPdf(
  buffer: ArrayBuffer,
  baseName: string,
  options: ToPdfOptions = {}
): Promise<ToPdfConversionResult> {
  // Auto-detect if RTF was renamed to .doc
  const headStr = new TextDecoder("latin1").decode(new Uint8Array(buffer, 0, Math.min(32, buffer.byteLength)));
  if (headStr.trimStart().startsWith("{\\rtf")) {
    return convertRtfToPdf(buffer, baseName, options);
  }

  // Case A: Modern OOXML .docx (ZIP container)
  if (isZipBuffer(buffer)) {
    const zip = await readZipArchive(buffer);
    const docXml = zip.getText("word/document.xml");
    if (!docXml) {
      throw new Error("Invalid DOCX archive: missing word/document.xml.");
    }

    // Parse image relationship map rId -> target media path
    const relsXml = zip.getText("word/_rels/document.xml.rels") || "";
    const relMap = new Map<string, string>();
    for (const m of relsXml.matchAll(/<Relationship[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/gi)) {
      relMap.set(m[1]!, m[2]!);
    }

    const bodyMatch = docXml.match(/<w:body[^>]*>([\s\S]*?)<\/w:body>/i);
    const bodyXml = bodyMatch ? bodyMatch[1]! : docXml;

    const blocks: DocBlock[] = [];
    // Walk top-level <w:tbl> and <w:p> in document order
    const tokenRegex = /<w:tbl\b[\s\S]*?<\/w:tbl>|<w:p\b[\s\S]*?<\/w:p>/gi;
    let totalWords = 0;

    for (const match of bodyXml.matchAll(tokenRegex)) {
      const node = match[0];

      if (node.startsWith("<w:tbl")) {
        const rows: string[][] = [];
        for (const trMatch of node.matchAll(/<w:tr\b[\s\S]*?<\/w:tr>/gi)) {
          const cells: string[] = [];
          for (const tcMatch of trMatch[0].matchAll(/<w:tc\b[\s\S]*?<\/w:tc>/gi)) {
            const textParts: string[] = [];
            for (const tMatch of tcMatch[0].matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/gi)) {
              textParts.push(decodeXmlEntities(tMatch[1]!));
            }
            const cellText = textParts.join("").replace(/\s+/g, " ").trim();
            totalWords += cellText.split(/\s+/).filter(Boolean).length;
            cells.push(cellText);
          }
          if (cells.length > 0) rows.push(cells);
        }
        if (rows.length > 0) blocks.push({ type: "table", rows });
        continue;
      }

      // Page break inside paragraph
      if (/<w:br[^>]*w:type="page"/i.test(node)) {
        blocks.push({ type: "page-break" });
      }

      // Embedded drawing image inside paragraph
      const blipMatch = node.match(/<a:blip[^>]*r:embed="([^"]+)"/i);
      if (blipMatch) {
        const relTarget = relMap.get(blipMatch[1]!);
        if (relTarget) {
          const mediaPath = relTarget.startsWith("/") ? relTarget.slice(1) : `word/${relTarget.replace(/^\.\//, "")}`;
          const imgBytes = zip.getBytes(mediaPath);
          if (imgBytes && imgBytes.length > 100) {
            const kind = mediaPath.toLowerCase().endsWith(".png") ? "png" : "jpeg";
            blocks.push({ type: "image", bytes: imgBytes, kind });
          }
        }
      }

      // Extract text runs
      const textParts: string[] = [];
      for (const tMatch of node.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/gi)) {
        textParts.push(decodeXmlEntities(tMatch[1]!));
      }
      const pText = textParts.join("").trim();
      if (!pText) continue;
      totalWords += pText.split(/\s+/).filter(Boolean).length;

      const styleMatch = node.match(/<w:pStyle[^>]*w:val="([^"]+)"/i);
      const styleVal = (styleMatch?.[1] || "").toLowerCase();
      const isList = /<w:numPr\b/i.test(node) || /^[•●▪\-*]\s+/.test(pText);
      const isBold = /<w:b(?:\s*\/|(?:\s+w:val="(?:1|true)"))/i.test(node);
      const isItalic = /<w:i(?:\s*\/|(?:\s+w:val="(?:1|true)"))/i.test(node);

      if (styleVal.includes("title")) {
        blocks.push({ type: "title", text: pText });
      } else if (styleVal.includes("heading1") || styleVal === "1") {
        blocks.push({ type: "heading1", text: pText });
      } else if (styleVal.includes("heading2") || styleVal === "2") {
        blocks.push({ type: "heading2", text: pText });
      } else if (styleVal.includes("heading3") || styleVal === "3") {
        blocks.push({ type: "heading3", text: pText });
      } else if (isList) {
        blocks.push({ type: "list-item", text: pText.replace(/^[•●▪\-*]\s+/, "") });
      } else {
        blocks.push({ type: "paragraph", text: pText, bold: isBold, italic: isItalic });
      }
    }

    if (blocks.length === 0) {
      blocks.push({ type: "paragraph", text: "(No readable content found in Word document)" });
    }

    const built = await buildPdfFromDocBlocks(blocks, baseName, options);
    return {
      pdfBytes: built.pdfBytes,
      fileName: `${baseName}.pdf`,
      pageCount: built.pageCount,
      stats: { words: totalWords, imagesEmbedded: built.imagesEmbedded, sourceFormat: "DOCX" },
    };
  }

  // Case B: Legacy Word 97-2003 OLE2 binary (.doc)
  const blocks: DocBlock[] = [{ type: "title", text: baseName }];
  let totalWords = 0;

  if (isOle2Buffer(buffer)) {
    const streams = parseOleCompoundFile(buffer);
    const wordStream = streams.get("WordDocument") || new Uint8Array(buffer);
    const extracted = extractReadableTextRuns(wordStream);
    for (const para of extracted) {
      totalWords += para.split(/\s+/).filter(Boolean).length;
      blocks.push({ type: "paragraph", text: para });
    }
    const imgs = extractEmbeddedImagesFromBinary(new Uint8Array(buffer), 8);
    for (const img of imgs) {
      blocks.push({ type: "image", bytes: img.data, kind: img.kind });
    }
  } else {
    // Plain text / HTML saved with .doc extension
    const rawText = new TextDecoder("utf-8", { fatal: false }).decode(new Uint8Array(buffer));
    const clean = rawText.includes("<html") || rawText.includes("<p>") ? stripTags(rawText) : rawText;
    for (const line of clean.split(/\r?\n/).filter((l) => l.trim())) {
      totalWords += line.split(/\s+/).filter(Boolean).length;
      blocks.push({ type: "paragraph", text: line.trim() });
    }
  }

  if (blocks.length <= 1) {
    blocks.push({ type: "paragraph", text: "(No readable text extracted from legacy .doc file)" });
  }

  const built = await buildPdfFromDocBlocks(blocks, baseName, options);
  return {
    pdfBytes: built.pdfBytes,
    fileName: `${baseName}.pdf`,
    pageCount: built.pageCount,
    stats: { words: totalWords, imagesEmbedded: built.imagesEmbedded, sourceFormat: "DOC" },
  };
}

// ============================================================================
// 2. EXCEL / XLSX / XLS TO PDF
// ============================================================================

/** Decode BIFF8 RK 32-bit packed number (Excel 97-2003 .xls) */
function decodeBiffRk(rk: number): number {
  const isDiv100 = (rk & 1) !== 0;
  const isInt = (rk & 2) !== 0;
  let val: number;
  if (isInt) {
    val = rk >> 2;
  } else {
    const buf = new ArrayBuffer(8);
    const dv = new DataView(buf);
    dv.setUint32(0, 0, true);
    dv.setUint32(4, rk & 0xfffffffc, true);
    val = dv.getFloat64(0, true);
  }
  return isDiv100 ? val / 100 : val;
}

/** Parse BIFF8 Workbook stream from legacy .xls binary */
function parseBiff8Workbook(workbookBytes: Uint8Array): { name: string; rows: string[][] }[] {
  const view = new DataView(workbookBytes.buffer, workbookBytes.byteOffset, workbookBytes.byteLength);
  const sharedStrings: string[] = [];
  const sheetMeta: { name: string; bofOffset: number }[] = [];

  // Pass 1: Read global records (BOUNDSHEET + SST)
  let pos = 0;
  while (pos + 4 <= workbookBytes.length) {
    const recId = view.getUint16(pos, true);
    const recLen = view.getUint16(pos + 2, true);
    const dataStart = pos + 4;
    if (dataStart + recLen > workbookBytes.length) break;

    if (recId === 0x0085 && recLen >= 8) {
      // BOUNDSHEET
      const bofOffset = view.getUint32(dataStart, true);
      const nameLen = workbookBytes[dataStart + 6]!;
      const flags = workbookBytes[dataStart + 7]!;
      const isUtf16 = (flags & 1) !== 0;
      let name = "";
      if (isUtf16) {
        for (let i = 0; i < nameLen && dataStart + 8 + i * 2 + 1 < dataStart + recLen; i++) {
          name += String.fromCharCode(view.getUint16(dataStart + 8 + i * 2, true));
        }
      } else {
        for (let i = 0; i < nameLen && dataStart + 8 + i < dataStart + recLen; i++) {
          name += String.fromCharCode(workbookBytes[dataStart + 8 + i]!);
        }
      }
      sheetMeta.push({ name: name || `Sheet${sheetMeta.length + 1}`, bofOffset });
    } else if (recId === 0x00fc && recLen >= 8) {
      // SST (Shared String Table) — stitch any immediately following CONTINUE (0x003C) records
      const uniqueCount = view.getUint32(dataStart + 4, true);
      let sPos = dataStart + 8;
      const sEnd = dataStart + recLen;
      for (let s = 0; s < uniqueCount && sPos + 3 <= sEnd; s++) {
        const charCount = view.getUint16(sPos, true);
        const flags = workbookBytes[sPos + 2]!;
        sPos += 3;
        const isHighByte = (flags & 0x01) !== 0;
        const hasExt = (flags & 0x04) !== 0;
        const hasRich = (flags & 0x08) !== 0;
        const richRuns = hasRich && sPos + 2 <= sEnd ? view.getUint16(sPos, true) : 0;
        if (hasRich) sPos += 2;
        const extLen = hasExt && sPos + 4 <= sEnd ? view.getUint32(sPos, true) : 0;
        if (hasExt) sPos += 4;

        let str = "";
        if (isHighByte) {
          for (let c = 0; c < charCount && sPos + 1 < sEnd; c++) {
            str += String.fromCharCode(view.getUint16(sPos, true));
            sPos += 2;
          }
        } else {
          for (let c = 0; c < charCount && sPos < sEnd; c++) {
            str += String.fromCharCode(workbookBytes[sPos++]!);
          }
        }
        sPos += richRuns * 4 + extLen;
        sharedStrings.push(str);
      }
    } else if (recId === 0x000a && sheetMeta.length > 0) {
      // End of globals EOF
      break;
    }

    pos = dataStart + recLen;
  }

  const sheets: { name: string; rows: string[][] }[] = [];
  const targets = sheetMeta.length > 0 ? sheetMeta : [{ name: "Sheet1", bofOffset: 0 }];

  for (const sm of targets) {
    const grid = new Map<number, Map<number, string>>();
    const setCell = (r: number, c: number, val: string) => {
      if (r > 2000 || c > 64) return;
      let rowMap = grid.get(r);
      if (!rowMap) {
        rowMap = new Map();
        grid.set(r, rowMap);
      }
      rowMap.set(c, val);
    };

    let p = sm.bofOffset;
    let started = false;
    while (p + 4 <= workbookBytes.length) {
      const recId = view.getUint16(p, true);
      const recLen = view.getUint16(p + 2, true);
      const ds = p + 4;
      if (ds + recLen > workbookBytes.length) break;

      if (recId === 0x0809) started = true;
      else if (recId === 0x000a && started) break;
      else if (recId === 0x00fd && recLen >= 10) {
        // LABELSST
        const r = view.getUint16(ds, true);
        const c = view.getUint16(ds + 2, true);
        const sstIdx = view.getUint32(ds + 6, true);
        setCell(r, c, sharedStrings[sstIdx] ?? "");
      } else if (recId === 0x0203 && recLen >= 14) {
        // NUMBER (IEEE 754 float64)
        const r = view.getUint16(ds, true);
        const c = view.getUint16(ds + 2, true);
        const num = view.getFloat64(ds + 6, true);
        setCell(r, c, Number.isFinite(num) ? String(Number(num.toFixed(6))) : "");
      } else if (recId === 0x027e && recLen >= 10) {
        // RK
        const r = view.getUint16(ds, true);
        const c = view.getUint16(ds + 2, true);
        const num = decodeBiffRk(view.getInt32(ds + 6, true));
        setCell(r, c, String(Number(num.toFixed(6))));
      } else if (recId === 0x00bd && recLen >= 12) {
        // MULRK
        const r = view.getUint16(ds, true);
        const firstCol = view.getUint16(ds + 2, true);
        const numRks = Math.floor((recLen - 6) / 6);
        for (let k = 0; k < numRks; k++) {
          const num = decodeBiffRk(view.getInt32(ds + 4 + k * 6 + 2, true));
          setCell(r, firstCol + k, String(Number(num.toFixed(6))));
        }
      } else if (recId === 0x0204 && recLen >= 9) {
        // LABEL
        const r = view.getUint16(ds, true);
        const c = view.getUint16(ds + 2, true);
        const len = view.getUint16(ds + 6, true);
        const flags = workbookBytes[ds + 8]!;
        let str = "";
        if (flags & 1) {
          for (let i = 0; i < len && ds + 9 + i * 2 + 1 < ds + recLen; i++) {
            str += String.fromCharCode(view.getUint16(ds + 9 + i * 2, true));
          }
        } else {
          for (let i = 0; i < len && ds + 9 + i < ds + recLen; i++) {
            str += String.fromCharCode(workbookBytes[ds + 9 + i]!);
          }
        }
        setCell(r, c, str);
      }

      p = ds + recLen;
    }

    const rowIndices = Array.from(grid.keys()).sort((a, b) => a - b);
    const rows: string[][] = [];
    for (const rIdx of rowIndices) {
      const rowMap = grid.get(rIdx)!;
      const maxC = Math.max(0, ...rowMap.keys());
      const arr = new Array<string>(maxC + 1).fill("");
      for (const [cIdx, val] of rowMap.entries()) arr[cIdx] = val;
      if (arr.some((v) => v.trim())) rows.push(arr);
    }
    if (rows.length > 0) sheets.push({ name: sm.name, rows });
  }

  return sheets;
}

export async function convertXlsxOrXlsToPdf(
  buffer: ArrayBuffer,
  baseName: string,
  options: ToPdfOptions = {}
): Promise<ToPdfConversionResult> {
  // Case A: Modern OOXML .xlsx
  if (isZipBuffer(buffer)) {
    const zip = await readZipArchive(buffer);
    const wbXml = zip.getText("xl/workbook.xml") || "";
    const wbRelsXml = zip.getText("xl/_rels/workbook.xml.rels") || "";
    const sstXml = zip.getText("xl/sharedStrings.xml") || "";

    // Parse shared strings
    const sharedStrings: string[] = [];
    for (const siMatch of sstXml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/gi)) {
      const tParts: string[] = [];
      for (const tMatch of siMatch[1]!.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/gi)) {
        tParts.push(decodeXmlEntities(tMatch[1]!));
      }
      sharedStrings.push(tParts.join(""));
    }

    // Map rId -> worksheet target
    const relMap = new Map<string, string>();
    for (const m of wbRelsXml.matchAll(/<Relationship[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/gi)) {
      relMap.set(m[1]!, m[2]!);
    }

    // Discover worksheets in workbook order
    const sheetSpecs: { name: string; path: string }[] = [];
    for (const m of wbXml.matchAll(/<sheet[^>]*name="([^"]+)"[^>]*r:id="([^"]+)"/gi)) {
      const target = relMap.get(m[2]!);
      if (target) {
        const normPath = target.startsWith("/") ? target.slice(1) : `xl/${target.replace(/^\.\//, "")}`;
        sheetSpecs.push({ name: decodeXmlEntities(m[1]!), path: normPath });
      }
    }

    if (sheetSpecs.length === 0) {
      // Fallback: discover any xl/worksheets/sheet*.xml
      const found = zip
        .listPaths()
        .filter((p) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(p))
        .sort();
      found.forEach((p, idx) => sheetSpecs.push({ name: `Sheet ${idx + 1}`, path: p }));
    }

    const sheets: { name: string; rows: string[][] }[] = [];
    for (const spec of sheetSpecs) {
      const sheetXml = zip.getText(spec.path);
      if (!sheetXml) continue;
      const rows: string[][] = [];

      for (const rowMatch of sheetXml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/gi)) {
        const rowCells = new Map<number, string>();
        let colCursor = 0;

        for (const cMatch of rowMatch[1]!.matchAll(/<c\b([^>]*)(?:\/>|>([\s\S]*?)<\/c>)/gi)) {
          const attrs = cMatch[1] || "";
          const inner = cMatch[2] || "";
          const refMatch = attrs.match(/\br="([A-Za-z]+\d+)"/i);
          const colIdx = refMatch ? parseColRefToIndex(refMatch[1]!) : colCursor;
          colCursor = colIdx + 1;

          const typeMatch = attrs.match(/\bt="([^"]+)"/i);
          const cellType = typeMatch ? typeMatch[1] : "";

          let val = "";
          if (cellType === "inlineStr") {
            const tParts = Array.from(inner.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/gi)).map((m) =>
              decodeXmlEntities(m[1]!)
            );
            val = tParts.join("");
          } else {
            const vMatch = inner.match(/<v>([\s\S]*?)<\/v>/i);
            const rawV = vMatch ? decodeXmlEntities(vMatch[1]!) : "";
            if (cellType === "s") {
              val = sharedStrings[parseInt(rawV, 10)] ?? rawV;
            } else if (cellType === "b") {
              val = rawV === "1" ? "TRUE" : "FALSE";
            } else {
              val = rawV;
            }
          }
          if (val !== "") rowCells.set(colIdx, val);
        }

        if (rowCells.size > 0) {
          const maxC = Math.max(...rowCells.keys());
          const arr = new Array<string>(maxC + 1).fill("");
          for (const [ci, v] of rowCells.entries()) arr[ci] = v;
          rows.push(arr);
        }
      }

      sheets.push({ name: spec.name, rows });
    }

    const built = await buildPdfFromSpreadsheets(sheets, baseName, options);
    return {
      pdfBytes: built.pdfBytes,
      fileName: `${baseName}.pdf`,
      pageCount: built.pageCount,
      stats: { sheets: sheets.length, sourceFormat: "XLSX" },
    };
  }

  // Case B: Legacy Excel 97-2003 BIFF8 (.xls)
  if (isOle2Buffer(buffer)) {
    const streams = parseOleCompoundFile(buffer);
    const wbBytes = streams.get("Workbook") || streams.get("Book");
    let sheets = wbBytes ? parseBiff8Workbook(wbBytes) : [];
    if (sheets.length === 0) {
      const runs = extractReadableTextRuns(wbBytes || new Uint8Array(buffer));
      sheets = [{ name: "Sheet1", rows: runs.map((r) => [r]) }];
    }
    const built = await buildPdfFromSpreadsheets(sheets, baseName, options);
    return {
      pdfBytes: built.pdfBytes,
      fileName: `${baseName}.pdf`,
      pageCount: built.pageCount,
      stats: { sheets: sheets.length, sourceFormat: "XLS" },
    };
  }

  // Case C: CSV / TSV / HTML table saved with .xls extension
  const text = new TextDecoder("utf-8", { fatal: false }).decode(new Uint8Array(buffer));
  const rows = parseDelimitedGrid(text);
  const built = await buildPdfFromSpreadsheets([{ name: baseName, rows }], baseName, options);
  return {
    pdfBytes: built.pdfBytes,
    fileName: `${baseName}.pdf`,
    pageCount: built.pageCount,
    stats: { sheets: 1, sourceFormat: "CSV/XLS" },
  };
}

// ============================================================================
// 3. POWERPOINT / PPTX / PPT TO PDF
// ============================================================================

/** Parse legacy PowerPoint 97-2003 OLE2 "PowerPoint Document" stream into slide text arrays */
function parseLegacyPptStream(bytes: Uint8Array): SlidePageData[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const slides: SlidePageData[] = [];
  let currentTexts: { text: string; isTitle?: boolean }[] = [];

  // Walk PPT binary records (8-byte header: uint16 verInst, uint16 recType, uint32 recLen)
  const walk = (start: number, end: number) => {
    let p = start;
    while (p + 8 <= end) {
      const verInst = view.getUint16(p, true);
      const recVer = verInst & 0x0f;
      const recType = view.getUint16(p + 2, true);
      const recLen = view.getUint32(p + 4, true);
      const bodyStart = p + 8;
      const bodyEnd = Math.min(end, bodyStart + recLen);

      if (recType === 0x03ee) {
        // Slide container
        if (currentTexts.length > 0) {
          slides.push({ texts: currentTexts });
          currentTexts = [];
        }
        walk(bodyStart, bodyEnd);
        if (currentTexts.length > 0) {
          slides.push({ texts: currentTexts });
          currentTexts = [];
        }
      } else if (recVer === 0x0f) {
        // Generic container record -> descend
        walk(bodyStart, bodyEnd);
      } else if (recType === 0x0fa0) {
        // TextCharsAtom (UTF-16LE)
        let str = "";
        for (let i = bodyStart; i + 1 < bodyEnd; i += 2) {
          str += String.fromCharCode(view.getUint16(i, true));
        }
        for (const line of str.split(/[\r\n]+/).map((s) => s.trim()).filter(Boolean)) {
          currentTexts.push({ text: line, isTitle: currentTexts.length === 0 });
        }
      } else if (recType === 0x0fa8) {
        // TextBytesAtom (Latin-1)
        let str = "";
        for (let i = bodyStart; i < bodyEnd; i++) {
          str += String.fromCharCode(bytes[i]!);
        }
        for (const line of str.split(/[\r\n]+/).map((s) => s.trim()).filter(Boolean)) {
          currentTexts.push({ text: line, isTitle: currentTexts.length === 0 });
        }
      }

      if (bodyEnd <= p) break;
      p = bodyEnd;
    }
  };

  walk(0, bytes.length);
  if (currentTexts.length > 0) slides.push({ texts: currentTexts });
  return slides;
}

export async function convertPptxOrPptToPdf(
  buffer: ArrayBuffer,
  baseName: string,
  options: ToPdfOptions = {}
): Promise<ToPdfConversionResult> {
  // Case A: Modern OOXML .pptx
  if (isZipBuffer(buffer)) {
    const zip = await readZipArchive(buffer);
    const presXml = zip.getText("ppt/presentation.xml") || "";

    // Extract slide dimensions from <p:sldSz cx="..." cy="..."/> (1 pt = 12700 EMU)
    let slideW = 960;
    let slideH = 540;
    const szMatch = presXml.match(/<p:sldSz[^>]*cx="(\d+)"[^>]*cy="(\d+)"/i);
    if (szMatch) {
      const cxPt = parseInt(szMatch[1]!, 10) / 12700;
      const cyPt = parseInt(szMatch[2]!, 10) / 12700;
      if (cxPt > 100 && cyPt > 100) {
        slideW = Math.min(1200, cxPt);
        slideH = Math.min(1200, cyPt);
      }
    }

    const slidePaths = zip
      .listPaths()
      .filter((p) => /^ppt\/slides\/slide\d+\.xml$/i.test(p))
      .sort((a, b) => {
        const na = parseInt(a.match(/slide(\d+)\.xml/i)?.[1] || "0", 10);
        const nb = parseInt(b.match(/slide(\d+)\.xml/i)?.[1] || "0", 10);
        return na - nb;
      });

    const slides: SlidePageData[] = [];
    for (const sp of slidePaths) {
      const xml = zip.getText(sp) || "";
      const slideFile = sp.split("/").pop() || "";
      const relsXml = zip.getText(`ppt/slides/_rels/${slideFile}.rels`) || "";
      const relMap = new Map<string, string>();
      for (const m of relsXml.matchAll(/<Relationship[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/gi)) {
        relMap.set(m[1]!, m[2]!);
      }

      const texts: { text: string; isTitle?: boolean; fontSize?: number }[] = [];
      for (const pMatch of xml.matchAll(/<a:p\b[^>]*>([\s\S]*?)<\/a:p>/gi)) {
        const pInner = pMatch[1]!;
        const tParts = Array.from(pInner.matchAll(/<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/gi)).map((m) =>
          decodeXmlEntities(m[1]!)
        );
        const line = tParts.join("").trim();
        if (!line) continue;
        const szAttr = pInner.match(/\bsz="(\d+)"/i);
        const fontSize = szAttr ? parseInt(szAttr[1]!, 10) / 100 : undefined;
        texts.push({
          text: line,
          isTitle: texts.length === 0 || (fontSize !== undefined && fontSize >= 22),
          ...(fontSize ? { fontSize } : {}),
        });
      }

      const images: { bytes: Uint8Array; kind: "png" | "jpeg" }[] = [];
      for (const blip of xml.matchAll(/<a:blip[^>]*r:embed="([^"]+)"/gi)) {
        const target = relMap.get(blip[1]!);
        if (!target) continue;
        const resolved = target.startsWith("../") ? `ppt/${target.slice(3)}` : `ppt/slides/${target}`;
        const imgBytes = zip.getBytes(resolved);
        if (imgBytes && imgBytes.length > 100) {
          const low = resolved.toLowerCase();
          if (low.endsWith(".png")) images.push({ bytes: imgBytes, kind: "png" });
          else if (low.endsWith(".jpg") || low.endsWith(".jpeg")) images.push({ bytes: imgBytes, kind: "jpeg" });
        }
      }

      slides.push({ texts, images });
    }

    const built = await buildPdfFromSlides(slides, baseName, [slideW, slideH]);
    return {
      pdfBytes: built.pdfBytes,
      fileName: `${baseName}.pdf`,
      pageCount: built.pageCount,
      stats: { slides: slides.length, imagesEmbedded: built.imagesEmbedded, sourceFormat: "PPTX" },
    };
  }

  // Case B: Legacy PowerPoint 97-2003 (.ppt)
  let slides: SlidePageData[] = [];
  if (isOle2Buffer(buffer)) {
    const streams = parseOleCompoundFile(buffer);
    const pptStream = streams.get("PowerPoint Document");
    if (pptStream) slides = parseLegacyPptStream(pptStream);
    const embeddedImgs = extractEmbeddedImagesFromBinary(new Uint8Array(buffer), 10);
    if (slides.length === 0 && embeddedImgs.length > 0) {
      slides = embeddedImgs.map((img) => ({
        texts: [],
        images: [{ bytes: img.data, kind: img.kind }],
      }));
    } else if (slides.length === 0) {
      const runs = extractReadableTextRuns(pptStream || new Uint8Array(buffer));
      if (runs.length > 0) {
        slides = [{ texts: runs.map((r, i) => ({ text: r, isTitle: i === 0 })) }];
      }
    }
  }

  if (slides.length === 0) {
    slides = [{ texts: [{ text: baseName, isTitle: true }, { text: "(No readable slide text extracted)" }] }];
  }

  const built = await buildPdfFromSlides(slides, baseName, [960, 540]);
  return {
    pdfBytes: built.pdfBytes,
    fileName: `${baseName}.pdf`,
    pageCount: built.pageCount,
    stats: { slides: slides.length, imagesEmbedded: built.imagesEmbedded, sourceFormat: "PPT" },
  };
}

// ============================================================================
// 4. OPENDOCUMENT: ODT, ODS, ODP, ODG TO PDF
// ============================================================================

export async function convertOdtToPdf(
  buffer: ArrayBuffer,
  baseName: string,
  options: ToPdfOptions = {}
): Promise<ToPdfConversionResult> {
  const zip = await readZipArchive(buffer);
  const contentXml = zip.getText("content.xml");
  if (!contentXml) throw new Error("Invalid ODT file: missing content.xml.");

  const bodyMatch = contentXml.match(/<office:text[^>]*>([\s\S]*?)<\/office:text>/i);
  const body = bodyMatch ? bodyMatch[1]! : contentXml;

  const blocks: DocBlock[] = [];
  let totalWords = 0;

  const tokenRegex = /<table:table\b[\s\S]*?<\/table:table>|<text:h\b[\s\S]*?<\/text:h>|<text:p\b[\s\S]*?<\/text:p>/gi;
  for (const m of body.matchAll(tokenRegex)) {
    const node = m[0];
    if (node.startsWith("<table:table")) {
      const rows: string[][] = [];
      for (const rMatch of node.matchAll(/<table:table-row\b[^>]*>([\s\S]*?)<\/table:table-row>/gi)) {
        const cells: string[] = [];
        for (const cMatch of rMatch[1]!.matchAll(/<table:table-cell\b([^>]*)(?:\/>|>([\s\S]*?)<\/table:table-cell>)/gi)) {
          const repMatch = (cMatch[1] || "").match(/table:number-columns-repeated="(\d+)"/i);
          const rep = Math.min(20, repMatch ? parseInt(repMatch[1]!, 10) : 1);
          const txt = stripTags(cMatch[2] || "");
          totalWords += txt.split(/\s+/).filter(Boolean).length;
          for (let k = 0; k < rep; k++) cells.push(txt);
        }
        if (cells.some((c) => c.trim())) rows.push(cells);
      }
      if (rows.length > 0) blocks.push({ type: "table", rows });
      continue;
    }

    // Embedded picture inside paragraph
    const imgMatch = node.match(/<draw:image[^>]*xlink:href="([^"]+)"/i);
    if (imgMatch) {
      const picBytes = zip.getBytes(imgMatch[1]!);
      if (picBytes && picBytes.length > 100) {
        const kind = imgMatch[1]!.toLowerCase().endsWith(".png") ? "png" : "jpeg";
        blocks.push({ type: "image", bytes: picBytes, kind });
      }
    }

    if (/PageBreak/i.test(node)) {
      blocks.push({ type: "page-break" });
    }

    const txt = stripTags(node);
    if (!txt) continue;
    totalWords += txt.split(/\s+/).filter(Boolean).length;

    if (node.startsWith("<text:h")) {
      const lvl = parseInt(node.match(/text:outline-level="(\d+)"/i)?.[1] || "1", 10);
      blocks.push({ type: lvl <= 1 ? "heading1" : lvl === 2 ? "heading2" : "heading3", text: txt });
    } else if (/ListPara/i.test(node) || /^[•●\-*]\s+/.test(txt)) {
      blocks.push({ type: "list-item", text: txt.replace(/^[•●\-*]\s+/, "") });
    } else {
      blocks.push({ type: "paragraph", text: txt, bold: /BoldPara/i.test(node) });
    }
  }

  if (blocks.length === 0) blocks.push({ type: "paragraph", text: "(Empty ODT document)" });
  const built = await buildPdfFromDocBlocks(blocks, baseName, options);
  return {
    pdfBytes: built.pdfBytes,
    fileName: `${baseName}.pdf`,
    pageCount: built.pageCount,
    stats: { words: totalWords, imagesEmbedded: built.imagesEmbedded, sourceFormat: "ODT" },
  };
}

export async function convertOdsToPdf(
  buffer: ArrayBuffer,
  baseName: string,
  options: ToPdfOptions = {}
): Promise<ToPdfConversionResult> {
  const zip = await readZipArchive(buffer);
  const contentXml = zip.getText("content.xml");
  if (!contentXml) throw new Error("Invalid ODS file: missing content.xml.");

  const sheets: { name: string; rows: string[][] }[] = [];
  for (const tMatch of contentXml.matchAll(/<table:table\b([^>]*)>([\s\S]*?)<\/table:table>/gi)) {
    const tName = decodeXmlEntities(tMatch[1]!.match(/table:name="([^"]+)"/i)?.[1] || `Sheet ${sheets.length + 1}`);
    const rows: string[][] = [];

    for (const rMatch of tMatch[2]!.matchAll(/<table:table-row\b([^>]*)>([\s\S]*?)<\/table:table-row>/gi)) {
      const cells: string[] = [];
      for (const cMatch of rMatch[2]!.matchAll(/<table:table-cell\b([^>]*)(?:\/>|>([\s\S]*?)<\/table:table-cell>)/gi)) {
        const attrs = cMatch[1] || "";
        const inner = cMatch[2] || "";
        const rep = Math.min(32, parseInt(attrs.match(/table:number-columns-repeated="(\d+)"/i)?.[1] || "1", 10));
        const txt = stripTags(inner) || attrs.match(/office:value="([^"]+)"/i)?.[1] || "";
        if (!txt && rep > 10) continue; // Ignore trailing empty repeated padding cells
        for (let k = 0; k < rep; k++) cells.push(txt);
      }
      while (cells.length > 0 && !cells[cells.length - 1]?.trim()) cells.pop();
      if (cells.length > 0) rows.push(cells);
    }

    sheets.push({ name: tName, rows });
  }

  const built = await buildPdfFromSpreadsheets(sheets, baseName, options);
  return {
    pdfBytes: built.pdfBytes,
    fileName: `${baseName}.pdf`,
    pageCount: built.pageCount,
    stats: { sheets: sheets.length, sourceFormat: "ODS" },
  };
}

export async function convertOdpToPdf(
  buffer: ArrayBuffer,
  baseName: string,
  options: ToPdfOptions = {}
): Promise<ToPdfConversionResult> {
  const zip = await readZipArchive(buffer);
  const contentXml = zip.getText("content.xml");
  if (!contentXml) throw new Error("Invalid ODP file: missing content.xml.");

  const stylesXml = zip.getText("styles.xml") || "";
  const wPt = parseLengthToPt(stylesXml.match(/fo:page-width="([^"]+)"/i)?.[1], 960);
  const hPt = parseLengthToPt(stylesXml.match(/fo:page-height="([^"]+)"/i)?.[1], 540);

  const slides: SlidePageData[] = [];
  for (const pMatch of contentXml.matchAll(/<draw:page\b[^>]*>([\s\S]*?)<\/draw:page>/gi)) {
    const inner = pMatch[1]!;
    const texts: { text: string; isTitle?: boolean }[] = [];
    for (const tp of inner.matchAll(/<text:p\b[^>]*>([\s\S]*?)<\/text:p>/gi)) {
      const txt = stripTags(tp[1]!);
      if (txt) texts.push({ text: txt, isTitle: texts.length === 0 });
    }
    const images: { bytes: Uint8Array; kind: "png" | "jpeg" }[] = [];
    for (const imgM of inner.matchAll(/<draw:image[^>]*xlink:href="([^"]+)"/gi)) {
      const bytes = zip.getBytes(imgM[1]!);
      if (bytes && bytes.length > 100) {
        const low = imgM[1]!.toLowerCase();
        if (low.endsWith(".png")) images.push({ bytes, kind: "png" });
        else if (low.endsWith(".jpg") || low.endsWith(".jpeg")) images.push({ bytes, kind: "jpeg" });
      }
    }
    slides.push({ texts, images });
  }

  const built = await buildPdfFromSlides(slides, baseName, [Math.max(300, wPt), Math.max(220, hPt)]);
  return {
    pdfBytes: built.pdfBytes,
    fileName: `${baseName}.pdf`,
    pageCount: built.pageCount,
    stats: { slides: slides.length, imagesEmbedded: built.imagesEmbedded, sourceFormat: "ODP" },
  };
}

/**
 * ODG to PDF (OpenDocument Graphics — renders vector shapes, lines, ellipses, text boxes & images)
 */
export async function convertOdgToPdf(
  buffer: ArrayBuffer,
  baseName: string
): Promise<ToPdfConversionResult> {
  const zip = await readZipArchive(buffer);
  const contentXml = zip.getText("content.xml");
  if (!contentXml) throw new Error("Invalid ODG file: missing content.xml.");
  const stylesXml = zip.getText("styles.xml") || "";

  const pageW = Math.max(240, parseLengthToPt(stylesXml.match(/fo:page-width="([^"]+)"/i)?.[1], 595.28));
  const pageH = Math.max(240, parseLengthToPt(stylesXml.match(/fo:page-height="([^"]+)"/i)?.[1], 841.89));

  // Extract graphic styles fill/stroke color map from automatic-styles
  const styleColors = new Map<string, { fill?: [number, number, number]; stroke?: [number, number, number] }>();
  for (const sMatch of (contentXml + "\n" + stylesXml).matchAll(/<style:style[^>]*style:name="([^"]+)"[^>]*>([\s\S]*?)<\/style:style>/gi)) {
    const fill = parseHexColorRgb(sMatch[2]!.match(/draw:fill-color="([^"]+)"/i)?.[1]);
    const stroke = parseHexColorRgb(sMatch[2]!.match(/svg:stroke-color="([^"]+)"/i)?.[1]);
    if (fill || stroke) {
      styleColors.set(sMatch[1]!, { ...(fill ? { fill } : {}), ...(stroke ? { stroke } : {}) });
    }
  }

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(toWinAnsiSafe(baseName));
  pdfDoc.setCreator("bg.tools ODG-to-PDF Engine");
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const pageMatches = Array.from(contentXml.matchAll(/<draw:page\b[^>]*>([\s\S]*?)<\/draw:page>/gi));
  let imagesEmbedded = 0;

  if (pageMatches.length === 0) {
    const p = pdfDoc.addPage([pageW, pageH]);
    p.drawText(toWinAnsiSafe(baseName), { x: 48, y: pageH - 64, size: 16, font, color: rgb(0.1, 0.1, 0.1) });
  }

  for (const pm of pageMatches) {
    const inner = pm[1]!;
    const page = pdfDoc.addPage([pageW, pageH]);
    page.drawRectangle({ x: 0, y: 0, width: pageW, height: pageH, color: rgb(1, 1, 1) });

    // 1. Draw rectangles & custom shapes
    for (const sm of inner.matchAll(/<draw:(rect|custom-shape)\b([^>]*)(?:\/>|>([\s\S]*?)<\/draw:\1>)/gi)) {
      const attrs = sm[2] || "";
      const body = sm[3] || "";
      const x = parseLengthToPt(attrs.match(/svg:x="([^"]+)"/i)?.[1], 36);
      const yTop = parseLengthToPt(attrs.match(/svg:y="([^"]+)"/i)?.[1], 36);
      const w = parseLengthToPt(attrs.match(/svg:width="([^"]+)"/i)?.[1], 120);
      const h = parseLengthToPt(attrs.match(/svg:height="([^"]+)"/i)?.[1], 60);
      const stName = attrs.match(/draw:style-name="([^"]+)"/i)?.[1] || "";
      const col = styleColors.get(stName);
      const fillC = col?.fill ? rgb(col.fill[0], col.fill[1], col.fill[2]) : rgb(0.95, 0.96, 0.98);
      const strokeC = col?.stroke ? rgb(col.stroke[0], col.stroke[1], col.stroke[2]) : rgb(0.25, 0.28, 0.34);

      page.drawRectangle({
        x,
        y: Math.max(0, pageH - yTop - h),
        width: w,
        height: h,
        color: fillC,
        borderColor: strokeC,
        borderWidth: 1,
      });

      const label = stripTags(body);
      if (label) {
        page.drawText(toWinAnsiSafe(label).slice(0, 90), {
          x: x + 8,
          y: Math.max(8, pageH - yTop - h / 2 - 4),
          size: 11,
          font,
          color: rgb(0.1, 0.12, 0.16),
        });
      }
    }

    // 2. Draw ellipses / circles
    for (const em of inner.matchAll(/<draw:(ellipse|circle)\b([^>]*)(?:\/>|>([\s\S]*?)<\/draw:\1>)/gi)) {
      const attrs = em[2] || "";
      const x = parseLengthToPt(attrs.match(/svg:x="([^"]+)"/i)?.[1], 40);
      const yTop = parseLengthToPt(attrs.match(/svg:y="([^"]+)"/i)?.[1], 40);
      const w = parseLengthToPt(attrs.match(/svg:width="([^"]+)"/i)?.[1], 80);
      const h = parseLengthToPt(attrs.match(/svg:height="([^"]+)"/i)?.[1], 80);
      const stName = attrs.match(/draw:style-name="([^"]+)"/i)?.[1] || "";
      const col = styleColors.get(stName);
      page.drawEllipse({
        x: x + w / 2,
        y: Math.max(0, pageH - yTop - h / 2),
        xScale: w / 2,
        yScale: h / 2,
        color: col?.fill ? rgb(col.fill[0], col.fill[1], col.fill[2]) : rgb(1, 0.93, 0.88),
        borderColor: col?.stroke ? rgb(col.stroke[0], col.stroke[1], col.stroke[2]) : rgb(1, 0.33, 0),
        borderWidth: 1,
      });
    }

    // 3. Draw lines
    for (const lm of inner.matchAll(/<draw:line\b([^>]*)/gi)) {
      const attrs = lm[1] || "";
      const x1 = parseLengthToPt(attrs.match(/svg:x1="([^"]+)"/i)?.[1], 0);
      const y1 = parseLengthToPt(attrs.match(/svg:y1="([^"]+)"/i)?.[1], 0);
      const x2 = parseLengthToPt(attrs.match(/svg:x2="([^"]+)"/i)?.[1], 100);
      const y2 = parseLengthToPt(attrs.match(/svg:y2="([^"]+)"/i)?.[1], 100);
      page.drawLine({
        start: { x: x1, y: pageH - y1 },
        end: { x: x2, y: pageH - y2 },
        thickness: 1.25,
        color: rgb(0.2, 0.22, 0.26),
      });
    }

    // 4. Draw frames (text-boxes & embedded images)
    for (const fm of inner.matchAll(/<draw:frame\b([^>]*)>([\s\S]*?)<\/draw:frame>/gi)) {
      const attrs = fm[1] || "";
      const fBody = fm[2] || "";
      const x = parseLengthToPt(attrs.match(/svg:x="([^"]+)"/i)?.[1], 36);
      const yTop = parseLengthToPt(attrs.match(/svg:y="([^"]+)"/i)?.[1], 36);
      const w = parseLengthToPt(attrs.match(/svg:width="([^"]+)"/i)?.[1], 240);
      const h = parseLengthToPt(attrs.match(/svg:height="([^"]+)"/i)?.[1], 40);

      const imgM = fBody.match(/<draw:image[^>]*xlink:href="([^"]+)"/i);
      if (imgM) {
        const imgBytes = zip.getBytes(imgM[1]!);
        if (imgBytes && imgBytes.length > 100) {
          try {
            const emb = imgM[1]!.toLowerCase().endsWith(".png")
              ? await pdfDoc.embedPng(imgBytes)
              : await pdfDoc.embedJpg(imgBytes);
            page.drawImage(emb, { x, y: Math.max(0, pageH - yTop - h), width: w, height: h });
            imagesEmbedded++;
          } catch {
            // ignore unsupported embedded image format
          }
        }
      } else {
        const txt = stripTags(fBody);
        if (txt) {
          page.drawText(toWinAnsiSafe(txt).slice(0, 120), {
            x,
            y: Math.max(12, pageH - yTop - 14),
            size: 12,
            font,
            color: rgb(0.1, 0.12, 0.16),
          });
        }
      }
    }
  }

  const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
  return {
    pdfBytes,
    fileName: `${baseName}.pdf`,
    pageCount: pdfDoc.getPageCount(),
    stats: { imagesEmbedded, sourceFormat: "ODG" },
  };
}

// ============================================================================
// 5. RTF TO PDF (Full RTF 1.6 Parser)
// ============================================================================

export async function convertRtfToPdf(
  buffer: ArrayBuffer,
  baseName: string,
  options: ToPdfOptions = {}
): Promise<ToPdfConversionResult> {
  const rtf = new TextDecoder("latin1").decode(new Uint8Array(buffer));
  const blocks: DocBlock[] = [];
  let totalWords = 0;

  interface RtfState {
    bold: boolean;
    italic: boolean;
    fontSize: number;
    skip: boolean;
    inTable: boolean;
    inPict: boolean;
  }

  const skipGroups = new Set([
    "fonttbl",
    "colortbl",
    "stylesheet",
    "info",
    "header",
    "footer",
    "headerl",
    "headerr",
    "footerl",
    "footerr",
    "listtable",
    "listoverridetable",
    "revtbl",
    "generator",
    "themedata",
    "colorschememapping",
    "latentstyles",
    "datastore",
    "xmlnstbl",
    "object",
  ]);

  const stack: RtfState[] = [{ bold: false, italic: false, fontSize: 11, skip: false, inTable: false, inPict: false }];
  let state = stack[0]!;
  let curText = "";
  let curRow: string[] = [];
  let pendingTable: string[][] = [];
  let pictHex = "";
  let pictKind: "jpeg" | "png" | null = null;
  let curParaBold = false;
  let curParaItalic = false;
  let curParaMaxFs = 11;

  const flushTable = () => {
    if (pendingTable.length > 0) {
      blocks.push({ type: "table", rows: pendingTable });
      pendingTable = [];
    }
  };

  const flushParagraph = () => {
    const trimmed = curText.replace(/\s+/g, " ").trim();
    curText = "";
    if (!trimmed) return;
    flushTable();
    totalWords += trimmed.split(/\s+/).filter(Boolean).length;
    if (curParaMaxFs >= 16) blocks.push({ type: "heading1", text: trimmed });
    else if (curParaMaxFs >= 13.5 && curParaBold) blocks.push({ type: "heading2", text: trimmed });
    else if (/^[•●\-*]\s+/.test(trimmed)) blocks.push({ type: "list-item", text: trimmed.replace(/^[•●\-*]\s+/, "") });
    else blocks.push({ type: "paragraph", text: trimmed, bold: curParaBold, italic: curParaItalic });
    curParaBold = state.bold;
    curParaItalic = state.italic;
    curParaMaxFs = state.fontSize;
  };

  let i = 0;
  const len = rtf.length;
  while (i < len) {
    const ch = rtf[i]!;

    if (ch === "{") {
      stack.push({ ...state });
      state = stack[stack.length - 1]!;
      i++;
      continue;
    }

    if (ch === "}") {
      if (state.inPict && pictKind && pictHex.length > 100) {
        const cleanHex = pictHex.replace(/[^0-9a-fA-F]/g, "");
        const imgBytes = new Uint8Array(Math.floor(cleanHex.length / 2));
        for (let h = 0; h < imgBytes.length; h++) {
          imgBytes[h] = parseInt(cleanHex.slice(h * 2, h * 2 + 2), 16);
        }
        flushParagraph();
        flushTable();
        blocks.push({ type: "image", bytes: imgBytes, kind: pictKind });
        pictHex = "";
        pictKind = null;
      }
      if (stack.length > 1) stack.pop();
      state = stack[stack.length - 1]!;
      i++;
      continue;
    }

    if (ch === "\r" || ch === "\n") {
      i++;
      continue;
    }

    if (ch === "\\") {
      i++;
      if (i >= len) break;
      const next = rtf[i]!;

      // Ignorable destination \*
      if (next === "*") {
        state.skip = true;
        i++;
        continue;
      }
      if (next === "\\" || next === "{" || next === "}") {
        if (!state.skip) curText += next;
        i++;
        continue;
      }
      if (next === "~") {
        if (!state.skip) curText += " ";
        i++;
        continue;
      }
      if (next === "'") {
        const hex = rtf.slice(i + 1, i + 3);
        const code = parseInt(hex, 16);
        if (!state.skip && Number.isFinite(code)) curText += String.fromCharCode(code);
        i += 3;
        continue;
      }

      // Control word + optional signed numeric param
      let word = "";
      while (i < len && /[a-zA-Z]/.test(rtf[i]!)) word += rtf[i++];
      let paramStr = "";
      if (i < len && (rtf[i] === "-" || /\d/.test(rtf[i]!))) {
        if (rtf[i] === "-") paramStr += rtf[i++];
        while (i < len && /\d/.test(rtf[i]!)) paramStr += rtf[i++];
      }
      if (i < len && rtf[i] === " ") i++; // Consume optional delimiter space

      const param = paramStr ? parseInt(paramStr, 10) : null;

      if (skipGroups.has(word)) {
        state.skip = true;
        continue;
      }
      if (word === "pict") {
        state.inPict = true;
        pictHex = "";
        pictKind = null;
        continue;
      }
      if (state.inPict) {
        if (word === "jpegblip") pictKind = "jpeg";
        else if (word === "pngblip") pictKind = "png";
        continue;
      }
      if (state.skip) continue;

      if (word === "u" && param !== null) {
        const code = param < 0 ? param + 65536 : param;
        curText += String.fromCharCode(code);
        // Skip fallback replacement character (usually '?')
        if (i < len && rtf[i] !== "\\" && rtf[i] !== "{" && rtf[i] !== "}") i++;
      } else if (word === "par") {
        flushParagraph();
      } else if (word === "line") {
        curText += "\n";
      } else if (word === "tab") {
        curText += "   ";
      } else if (word === "bullet") {
        curText += "• ";
      } else if (word === "page") {
        flushParagraph();
        flushTable();
        blocks.push({ type: "page-break" });
      } else if (word === "b") {
        state.bold = param !== 0;
        if (state.bold) curParaBold = true;
      } else if (word === "i") {
        state.italic = param !== 0;
        if (state.italic) curParaItalic = true;
      } else if (word === "fs" && param !== null) {
        state.fontSize = Math.max(7, param / 2);
        if (state.fontSize > curParaMaxFs) curParaMaxFs = state.fontSize;
      } else if (word === "trowd") {
        flushParagraph();
        state.inTable = true;
        curRow = [];
      } else if (word === "cell") {
        curRow.push(curText.replace(/\s+/g, " ").trim());
        curText = "";
      } else if (word === "row") {
        if (curRow.length > 0) {
          pendingTable.push(curRow);
          for (const c of curRow) totalWords += c.split(/\s+/).filter(Boolean).length;
        }
        curRow = [];
        state.inTable = false;
      }
      continue;
    }

    if (state.inPict) {
      if (/[0-9a-fA-F]/.test(ch)) pictHex += ch;
    } else if (!state.skip) {
      curText += ch;
    }
    i++;
  }

  flushParagraph();
  flushTable();
  if (blocks.length === 0) blocks.push({ type: "paragraph", text: "(Empty RTF document)" });

  const built = await buildPdfFromDocBlocks(blocks, baseName, options);
  return {
    pdfBytes: built.pdfBytes,
    fileName: `${baseName}.pdf`,
    pageCount: built.pageCount,
    stats: { words: totalWords, imagesEmbedded: built.imagesEmbedded, sourceFormat: "RTF" },
  };
}

// ============================================================================
// 6. EPUB TO PDF
// ============================================================================

export async function convertEpubToPdf(
  buffer: ArrayBuffer,
  baseName: string,
  options: ToPdfOptions = {}
): Promise<ToPdfConversionResult> {
  const zip = await readZipArchive(buffer);
  const containerXml = zip.getText("META-INF/container.xml") || "";
  const opfPath =
    containerXml.match(/full-path="([^"]+)"/i)?.[1] ||
    zip.listPaths().find((p) => p.toLowerCase().endsWith(".opf")) ||
    "";
  if (!opfPath) throw new Error("Invalid EPUB archive: missing content.opf.");

  const opfDir = opfPath.includes("/") ? opfPath.slice(0, opfPath.lastIndexOf("/") + 1) : "";
  const opfXml = zip.getText(opfPath) || "";

  const bookTitle = decodeXmlEntities(opfXml.match(/<dc:title[^>]*>([\s\S]*?)<\/dc:title>/i)?.[1] || baseName).trim();
  const bookAuthor = decodeXmlEntities(opfXml.match(/<dc:creator[^>]*>([\s\S]*?)<\/dc:creator>/i)?.[1] || "").trim();

  // Manifest id -> href
  const manifest = new Map<string, string>();
  for (const m of opfXml.matchAll(/<item\b([^>]*)\/?>/gi)) {
    const id = m[1]!.match(/\bid="([^"]+)"/i)?.[1];
    const href = m[1]!.match(/\bhref="([^"]+)"/i)?.[1];
    if (id && href) manifest.set(id, href);
  }

  // Reading order from <spine>
  const chapterHrefs: string[] = [];
  for (const s of opfXml.matchAll(/<itemref\b[^>]*idref="([^"]+)"/gi)) {
    const href = manifest.get(s[1]!);
    if (href && !/nav\.xhtml$/i.test(href)) {
      chapterHrefs.push(href);
    }
  }
  if (chapterHrefs.length === 0) {
    for (const p of zip.listPaths().sort()) {
      if (/\.(xhtml|html|htm)$/i.test(p) && !/nav\.xhtml$/i.test(p)) {
        chapterHrefs.push(p.startsWith(opfDir) ? p.slice(opfDir.length) : p);
      }
    }
  }

  const blocks: DocBlock[] = [
    { type: "title", text: bookTitle, ...(bookAuthor ? { subtitle: `By ${bookAuthor}` } : {}) },
  ];
  let totalWords = 0;

  for (let cIdx = 0; cIdx < chapterHrefs.length; cIdx++) {
    const relHref = chapterHrefs[cIdx]!;
    const fullPath = relHref.startsWith(opfDir) ? relHref : `${opfDir}${relHref}`;
    const rawHtml = zip.getText(fullPath) || zip.getText(decodeURIComponent(fullPath));
    if (!rawHtml) continue;

    if (cIdx > 0) blocks.push({ type: "page-break" });

    const bodyMatch = rawHtml.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    const body = (bodyMatch ? bodyMatch[1]! : rawHtml)
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<style[\s\S]*?<\/style>/gi, "");

    const chDir = fullPath.includes("/") ? fullPath.slice(0, fullPath.lastIndexOf("/") + 1) : "";
    const tokenRe = /<table\b[\s\S]*?<\/table>|<h[1-3]\b[\s\S]*?<\/h[1-3]>|<blockquote\b[\s\S]*?<\/blockquote>|<li\b[\s\S]*?<\/li>|<p\b[\s\S]*?<\/p>|<img\b[^>]*\/?>/gi;

    for (const tm of body.matchAll(tokenRe)) {
      const node = tm[0];
      if (node.toLowerCase().startsWith("<img")) {
        const src = node.match(/\bsrc="([^"]+)"/i)?.[1];
        if (src) {
          const cleanSrc = src.replace(/^\.\//, "");
          const imgPath = cleanSrc.startsWith("../") ? `${opfDir}${cleanSrc.replace(/^(\.\.\/)+/, "")}` : `${chDir}${cleanSrc}`;
          const imgBytes = zip.getBytes(imgPath) || zip.getBytes(cleanSrc);
          if (imgBytes && imgBytes.length > 100) {
            const kind = imgPath.toLowerCase().endsWith(".png") ? "png" : "jpeg";
            blocks.push({ type: "image", bytes: imgBytes, kind });
          }
        }
        continue;
      }

      if (node.toLowerCase().startsWith("<table")) {
        const rows: string[][] = [];
        for (const rm of node.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
          const cells = Array.from(rm[1]!.matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)).map((cm) => stripTags(cm[1]!));
          if (cells.length > 0) rows.push(cells);
        }
        if (rows.length > 0) blocks.push({ type: "table", rows });
        continue;
      }

      const txt = stripTags(node);
      if (!txt) continue;
      totalWords += txt.split(/\s+/).filter(Boolean).length;
      const lower = node.toLowerCase();
      if (lower.startsWith("<h1")) blocks.push({ type: "heading1", text: txt });
      else if (lower.startsWith("<h2")) blocks.push({ type: "heading2", text: txt });
      else if (lower.startsWith("<h3")) blocks.push({ type: "heading3", text: txt });
      else if (lower.startsWith("<blockquote")) blocks.push({ type: "quote", text: txt });
      else if (lower.startsWith("<li")) blocks.push({ type: "list-item", text: txt });
      else blocks.push({ type: "paragraph", text: txt });
    }
  }

  const built = await buildPdfFromDocBlocks(blocks, bookTitle, options);
  return {
    pdfBytes: built.pdfBytes,
    fileName: `${baseName}.pdf`,
    pageCount: built.pageCount,
    stats: { words: totalWords, imagesEmbedded: built.imagesEmbedded, sourceFormat: "EPUB" },
  };
}

// ============================================================================
// 7. MARKDOWN TO PDF (Full GFM Parser)
// ============================================================================

function stripInlineMarkdown(s: string): string {
  return s
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "[$1]")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/_([^_]+)_/g, "$1")
    .replace(/~~([^~]+)~~/g, "$1");
}

export async function convertMarkdownToPdf(
  buffer: ArrayBuffer,
  baseName: string,
  options: ToPdfOptions = {}
): Promise<ToPdfConversionResult> {
  let md = new TextDecoder("utf-8", { fatal: false }).decode(new Uint8Array(buffer)).replace(/\r\n/g, "\n");
  const blocks: DocBlock[] = [];
  let totalWords = 0;

  // Parse optional YAML frontmatter
  if (md.startsWith("---\n")) {
    const endIdx = md.indexOf("\n---", 4);
    if (endIdx > 0) {
      const fm = md.slice(4, endIdx);
      const fmTitle = fm.match(/^title:\s*["']?(.+?)["']?$/m)?.[1];
      const fmAuthor = fm.match(/^author:\s*["']?(.+?)["']?$/m)?.[1];
      if (fmTitle) {
        blocks.push({ type: "title", text: fmTitle, ...(fmAuthor ? { subtitle: fmAuthor } : {}) });
      }
      md = md.slice(endIdx + 4).trimStart();
    }
  }

  const lines = md.split("\n");
  let i = 0;
  while (i < lines.length) {
    const raw = lines[i]!;
    const trimmed = raw.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith("```")) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i]!.trim().startsWith("```")) {
        codeLines.push(lines[i]!);
        i++;
      }
      i++; // skip closing ```
      blocks.push({ type: "code", text: codeLines.join("\n") });
      continue;
    }

    // Horizontal rule
    if (/^(\*\s*\*\s*\*|-{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

    // GFM Pipe Table
    if (trimmed.includes("|") && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1]!)) {
      const parsePipeRow = (r: string) =>
        r
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => stripInlineMarkdown(c.trim()));

      const tableRows: string[][] = [parsePipeRow(trimmed)];
      i += 2; // skip header + separator
      while (i < lines.length && lines[i]!.trim().includes("|")) {
        tableRows.push(parsePipeRow(lines[i]!));
        i++;
      }
      for (const r of tableRows) {
        for (const c of r) totalWords += c.split(/\s+/).filter(Boolean).length;
      }
      blocks.push({ type: "table", rows: tableRows });
      continue;
    }

    // Headings
    const hMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (hMatch) {
      const lvl = hMatch[1]!.length;
      const txt = stripInlineMarkdown(hMatch[2]!);
      totalWords += txt.split(/\s+/).filter(Boolean).length;
      blocks.push({ type: lvl === 1 ? "heading1" : lvl === 2 ? "heading2" : "heading3", text: txt });
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i]!.trim().startsWith(">")) {
        quoteLines.push(stripInlineMarkdown(lines[i]!.trim().replace(/^>\s?/, "")));
        i++;
      }
      const qt = quoteLines.join(" ");
      totalWords += qt.split(/\s+/).filter(Boolean).length;
      blocks.push({ type: "quote", text: qt });
      continue;
    }

    // Unordered / Ordered list item
    const listMatch = trimmed.match(/^([-*+]|\d+\.)\s+(.+)$/);
    if (listMatch) {
      const bullet = /^\d+\./.test(listMatch[1]!) ? listMatch[1]! : "•";
      const txt = stripInlineMarkdown(listMatch[2]!);
      totalWords += txt.split(/\s+/).filter(Boolean).length;
      blocks.push({ type: "list-item", text: txt, bullet });
      i++;
      continue;
    }

    // Regular paragraph (merge consecutive plain lines)
    const paraLines: string[] = [trimmed];
    i++;
    while (
      i < lines.length &&
      lines[i]!.trim() !== "" &&
      !/^(#{1,6}\s|```|>|[-*+]\s|\d+\.\s|---$|\*\*\*$)/.test(lines[i]!.trim()) &&
      !(lines[i]!.includes("|") && lines[i + 1] && /^\s*\|?[\s:-]+\|/.test(lines[i + 1]!))
    ) {
      paraLines.push(lines[i]!.trim());
      i++;
    }
    const rawPara = paraLines.join(" ");
    const isAllBold = /^\*\*[^*]+\*\*$/.test(rawPara);
    const cleanPara = stripInlineMarkdown(rawPara);
    totalWords += cleanPara.split(/\s+/).filter(Boolean).length;
    blocks.push({ type: "paragraph", text: cleanPara, bold: isAllBold });
  }

  if (blocks.length === 0) blocks.push({ type: "paragraph", text: "(Empty Markdown document)" });
  const built = await buildPdfFromDocBlocks(blocks, baseName, options);
  return {
    pdfBytes: built.pdfBytes,
    fileName: `${baseName}.pdf`,
    pageCount: built.pageCount,
    stats: { words: totalWords, sourceFormat: "Markdown" },
  };
}

// ============================================================================
// 8. TEXT & LATEX (.txt / .tex) TO PDF
// ============================================================================

function cleanLatexInline(s: string): string {
  return s
    .replace(/\\textbf\{([^}]*)\}/g, "$1")
    .replace(/\\textit\{([^}]*)\}/g, "$1")
    .replace(/\\emph\{([^}]*)\}/g, "$1")
    .replace(/\\underline\{([^}]*)\}/g, "$1")
    .replace(/\\texttt\{([^}]*)\}/g, "$1")
    .replace(/\\href\{[^}]*\}\{([^}]*)\}/g, "$1")
    .replace(/\\url\{([^}]*)\}/g, "$1")
    .replace(/\\cite\{([^}]*)\}/g, "[$1]")
    .replace(/\\ref\{([^}]*)\}/g, "[$1]")
    .replace(/\\label\{[^}]*\}/g, "")
    .replace(/\\footnote\{([^}]*)\}/g, " ($1)")
    .replace(/\$\$([\s\S]*?)\$\$/g, "$1")
    .replace(/\$([^$]+)\$/g, "$1")
    .replace(/\\([%&$_#{}])/g, "$1")
    .replace(/\\\\/g, "\n")
    .replace(/~/g, " ")
    .replace(/\\[a-zA-Z]+\*?(?:\[[^\]]*\])?/g, "")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export async function convertTextOrTexToPdf(
  buffer: ArrayBuffer,
  baseName: string,
  fileName: string,
  options: ToPdfOptions = {}
): Promise<ToPdfConversionResult> {
  const raw = new TextDecoder("utf-8", { fatal: false }).decode(new Uint8Array(buffer)).replace(/\r\n/g, "\n");
  const isLatex =
    fileName.toLowerCase().endsWith(".tex") ||
    fileName.toLowerCase().endsWith(".latex") ||
    /\\documentclass|\\begin\{document\}|\\section\{/.test(raw);

  if (isLatex) {
    // Strip LaTeX % comments (except escaped \%)
    const noComments = raw.replace(/(^|[^\\])%.*$/gm, "$1");
    const title = cleanLatexInline(noComments.match(/\\title\{([\s\S]*?)\}/)?.[1] || "");
    const author = cleanLatexInline(noComments.match(/\\author\{([\s\S]*?)\}/)?.[1] || "");
    const date = cleanLatexInline(noComments.match(/\\date\{([\s\S]*?)\}/)?.[1] || "");

    const bodyMatch = noComments.match(/\\begin\{document\}([\s\S]*?)\\end\{document\}/);
    const body = (bodyMatch ? bodyMatch[1]! : noComments).replace(/\\maketitle/g, "");

    const blocks: DocBlock[] = [];
    if (title) {
      const subParts = [author, date].filter((x) => x && x !== "today");
      blocks.push({ type: "title", text: title, ...(subParts.length > 0 ? { subtitle: subParts.join(" • ") } : {}) });
    }

    let totalWords = 0;
    const lines = body.split("\n");
    let i = 0;
    let paraBuf: string[] = [];

    const flushPara = () => {
      if (paraBuf.length === 0) return;
      const cleaned = cleanLatexInline(paraBuf.join(" "));
      paraBuf = [];
      if (cleaned) {
        totalWords += cleaned.split(/\s+/).filter(Boolean).length;
        blocks.push({ type: "paragraph", text: cleaned });
      }
    };

    while (i < lines.length) {
      const line = lines[i]!.trim();
      if (!line) {
        flushPara();
        i++;
        continue;
      }

      if (/^\\(newpage|clearpage|pagebreak)/.test(line)) {
        flushPara();
        blocks.push({ type: "page-break" });
        i++;
        continue;
      }

      // Verbatim / lstlisting code block
      if (/^\\begin\{(verbatim|lstlisting)\}/.test(line)) {
        flushPara();
        const codeLines: string[] = [];
        i++;
        while (i < lines.length && !/^\\end\{(verbatim|lstlisting)\}/.test(lines[i]!.trim())) {
          codeLines.push(lines[i]!);
          i++;
        }
        i++;
        blocks.push({ type: "code", text: codeLines.join("\n") });
        continue;
      }

      // Tabular environment -> PDF table
      if (/^\\begin\{tabular\}/.test(line)) {
        flushPara();
        const tabRows: string[][] = [];
        i++;
        while (i < lines.length && !/^\\end\{tabular\}/.test(lines[i]!.trim())) {
          const rLine = lines[i]!.trim().replace(/\\hline/g, "").replace(/\\\\$/, "").trim();
          if (rLine && rLine.includes("&")) {
            const cells = rLine.split("&").map((c) => cleanLatexInline(c));
            tabRows.push(cells);
          }
          i++;
        }
        i++;
        if (tabRows.length > 0) blocks.push({ type: "table", rows: tabRows });
        continue;
      }

      // Section headings
      const secMatch = line.match(/^\\(section|subsection|subsubsection)\*?\{([\s\S]*?)\}/);
      if (secMatch) {
        flushPara();
        const txt = cleanLatexInline(secMatch[2]!);
        totalWords += txt.split(/\s+/).filter(Boolean).length;
        const kind =
          secMatch[1] === "section"
            ? "heading1"
            : secMatch[1] === "subsection"
              ? "heading2"
              : "heading3";
        blocks.push({ type: kind, text: txt });
        i++;
        continue;
      }

      // List items
      const itemMatch = line.match(/^\\item\s+([\s\S]+)$/);
      if (itemMatch) {
        flushPara();
        const txt = cleanLatexInline(itemMatch[1]!);
        totalWords += txt.split(/\s+/).filter(Boolean).length;
        blocks.push({ type: "list-item", text: txt });
        i++;
        continue;
      }

      if (/^\\(begin|end)\{(itemize|enumerate|abstract|center|figure|table|equation\*?)\}/.test(line)) {
        flushPara();
        i++;
        continue;
      }

      paraBuf.push(line);
      i++;
    }
    flushPara();

    if (blocks.length === 0) blocks.push({ type: "paragraph", text: cleanLatexInline(raw) || "(Empty LaTeX document)" });
    const built = await buildPdfFromDocBlocks(blocks, title || baseName, {
      ...options,
      fontFamily: options.fontFamily || "TimesRoman",
    });
    return {
      pdfBytes: built.pdfBytes,
      fileName: `${baseName}.pdf`,
      pageCount: built.pageCount,
      stats: { words: totalWords, sourceFormat: "LaTeX (TEX)" },
    };
  }

  // Plain Text (.txt)
  const blocks: DocBlock[] = [];
  let totalWords = 0;
  for (const para of raw.split(/\n{2,}/)) {
    const trimmed = para.trim();
    if (!trimmed) continue;
    totalWords += trimmed.split(/\s+/).filter(Boolean).length;
    blocks.push({ type: "paragraph", text: trimmed });
  }
  if (blocks.length === 0) blocks.push({ type: "paragraph", text: "(Empty text file)" });

  const built = await buildPdfFromDocBlocks(blocks, baseName, options);
  return {
    pdfBytes: built.pdfBytes,
    fileName: `${baseName}.pdf`,
    pageCount: built.pageCount,
    stats: { words: totalWords, sourceFormat: "TXT" },
  };
}

// ============================================================================
// 9. MICROSOFT PUBLISHER (.pub) TO PDF
// ============================================================================

export async function convertPubToPdf(
  buffer: ArrayBuffer,
  baseName: string,
  options: ToPdfOptions = {}
): Promise<ToPdfConversionResult> {
  const blocks: DocBlock[] = [{ type: "title", text: baseName, subtitle: "Microsoft Publisher Document" }];
  let totalWords = 0;

  if (isOle2Buffer(buffer)) {
    const streams = parseOleCompoundFile(buffer);
    // Publisher stores text frames in Quill / QuillSub / Contents streams
    const priorityStreams = ["QuillSub", "CONTENTS", "Contents", "Quill"];
    const collectedRuns: string[] = [];

    for (const key of priorityStreams) {
      const s = streams.get(key);
      if (s) collectedRuns.push(...extractReadableTextRuns(s));
    }
    if (collectedRuns.length === 0) {
      for (const [name, s] of streams.entries()) {
        if (/summary|compobj|envelope/i.test(name)) continue;
        collectedRuns.push(...extractReadableTextRuns(s));
      }
    }
    if (collectedRuns.length === 0) {
      collectedRuns.push(...extractReadableTextRuns(new Uint8Array(buffer)));
    }

    const seen = new Set<string>();
    for (const run of collectedRuns) {
      if (seen.has(run)) continue;
      seen.add(run);
      totalWords += run.split(/\s+/).filter(Boolean).length;
      if (run.length <= 75 && blocks.length === 1) {
        blocks.push({ type: "heading1", text: run });
      } else {
        blocks.push({ type: "paragraph", text: run });
      }
    }

    // Extract any embedded JPEG/PNG graphics inside the Publisher container
    const embeddedImages = extractEmbeddedImagesFromBinary(new Uint8Array(buffer), 10);
    for (const img of embeddedImages) {
      blocks.push({ type: "image", bytes: img.data, kind: img.kind });
    }
  } else {
    const runs = extractReadableTextRuns(new Uint8Array(buffer));
    for (const r of runs) {
      totalWords += r.split(/\s+/).filter(Boolean).length;
      blocks.push({ type: "paragraph", text: r });
    }
  }

  if (blocks.length <= 1) {
    blocks.push({
      type: "paragraph",
      text: "No extractable text or embedded images were detected in this Publisher (.pub) file.",
    });
  }

  const built = await buildPdfFromDocBlocks(blocks, baseName, options);
  return {
    pdfBytes: built.pdfBytes,
    fileName: `${baseName}.pdf`,
    pageCount: built.pageCount,
    stats: { words: totalWords, imagesEmbedded: built.imagesEmbedded, sourceFormat: "PUB" },
  };
}
