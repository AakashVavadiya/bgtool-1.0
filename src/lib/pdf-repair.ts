// Multi-stage forensic PDF diagnostic & repair engine:
// Stage 0: Pre-scan health diagnostics (header offset, EOF, XRef/startxref, object count, strict probe)
// Stage 1: Binary reconstruction (strip leading/trailing junk, rebuild byte-accurate XRef table + trailer + %%EOF)
// Stage 2: Lossless vector structural rebuild via pdf-lib (per-page fault isolation)
// Stage 3: Forgiving pdfjs-dist Deep Visual Recovery (handles broken font tables / corrupt content streams)
// Stage 4: Raw forensic JPEG/PNG & text stream salvage for catastrophically damaged files
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { getPdfJs } from "./pdf-preview";
import { extractEmbeddedImagesFromBinary } from "./to-pdf-converters/zip-and-ole";
import { toWinAnsiSafe } from "./to-pdf-converters/pdf-layout-builder";

export interface PdfDiagnosticIssue {
  severity: "error" | "warning" | "ok";
  code: string;
  title: string;
  detail: string;
}

export interface PdfDiagnosticReport {
  healthStatus: "healthy" | "warnings" | "damaged" | "severely-damaged";
  pdfVersion: string;
  fileSize: number;
  headerOffset: number;
  hasEof: boolean;
  trailingGarbageBytes: number;
  hasXref: boolean;
  hasStartXref: boolean;
  startXrefValid: boolean;
  objectCount: number;
  detectedPages: number;
  embeddedImageCount: number;
  strictParseOk: boolean;
  strictParseError?: string | undefined;
  isEncrypted: boolean;
  issues: PdfDiagnosticIssue[];
}

export type PdfRepairMode = "auto" | "deep-visual" | "structural-only";

export interface PdfRepairOptions {
  mode?: PdfRepairMode | undefined;
  rebuildXref?: boolean | undefined;
  flattenBrokenForms?: boolean | undefined;
  skipCorruptPages?: boolean | undefined;
  preserveMetadata?: boolean | undefined;
  deepRecoveryDpi?: 150 | 200 | 300 | undefined;
}

export interface PdfRepairResult {
  pdfBytes: Uint8Array;
  pageCount: number;
  skippedPages: number[];
  originalSize: number;
  repairedSize: number;
  strategyUsed:
    | "structural-rebuild"
    | "xref-reconstruct-and-rebuild"
    | "deep-visual-recovery"
    | "forensic-asset-salvage";
  strategyLabel: string;
  actionsPerformed: string[];
  diagnosticBefore: PdfDiagnosticReport;
}

const asciiEncoder = new TextEncoder();

function findSubarray(haystack: Uint8Array, needle: Uint8Array, fromIndex = 0, maxEnd?: number): number {
  const end = Math.min(haystack.length, maxEnd ?? haystack.length) - needle.length;
  outer: for (let i = Math.max(0, fromIndex); i <= end; i++) {
    for (let j = 0; j < needle.length; j++) {
      if (haystack[i + j] !== needle[j]) continue outer;
    }
    return i;
  }
  return -1;
}

function findLastSubarray(haystack: Uint8Array, needle: Uint8Array): number {
  outer: for (let i = haystack.length - needle.length; i >= 0; i--) {
    for (let j = 0; j < needle.length; j++) {
      if (haystack[i + j] !== needle[j]) continue outer;
    }
    return i;
  }
  return -1;
}

const PDF_SIG = asciiEncoder.encode("%PDF-");
const EOF_SIG = asciiEncoder.encode("%%EOF");

interface ScannedObject {
  objNum: number;
  genNum: number;
  offset: number;
  snippet: string;
}

/**
 * Scan raw PDF bytes (latin1) for every indirect object `N G obj` and its exact byte offset.
 * Note: Latin-1 decoding is 1-byte-to-1-char so regex match.index === exact byte offset!
 */
function scanIndirectObjects(bytes: Uint8Array): {
  latin1: string;
  objects: ScannedObject[];
  rootObjNum: number | null;
  infoObjNum: number | null;
  pageObjCount: number;
} {
  const latin1 = new TextDecoder("latin1").decode(bytes);
  const objects: ScannedObject[] = [];
  let rootObjNum: number | null = null;
  let infoObjNum: number | null = null;
  let pageObjCount = 0;

  const objRe = /(?:^|[\r\n\s])(\d{1,7})\s+(\d{1,5})\s+obj(?=[\s<\[/(%])/g;
  let match: RegExpExecArray | null;
  while ((match = objRe.exec(latin1)) !== null) {
    // Advance past any leading whitespace captured in the non-capturing prefix
    const full = match[0];
    const numStart = full.indexOf(match[1]!);
    const exactOffset = match.index + numStart;
    const objNum = parseInt(match[1]!, 10);
    const genNum = parseInt(match[2]!, 10);
    if (!Number.isFinite(objNum) || objNum <= 0) continue;

    const snippet = latin1.slice(exactOffset, Math.min(latin1.length, exactOffset + 420));
    objects.push({ objNum, genNum, offset: exactOffset, snippet });

    if (/\/Type\s*\/Catalog\b/.test(snippet)) {
      rootObjNum = objNum;
    }
    if (/\/Type\s*\/Page\b(?!s)/.test(snippet)) {
      pageObjCount++;
    }
    if (/\/Producer\s*\(|\/Creator\s*\(|\/Title\s*\(/.test(snippet) && !/\/Type\s*\//.test(snippet)) {
      infoObjNum = objNum;
    }
  }

  return { latin1, objects, rootObjNum, infoObjNum, pageObjCount };
}

/**
 * Stage 0: Run comprehensive forensic diagnostics on an uploaded PDF buffer without rejecting broken files.
 */
export async function diagnosePdfBuffer(buffer: ArrayBuffer): Promise<PdfDiagnosticReport> {
  const bytes = new Uint8Array(buffer);
  const issues: PdfDiagnosticIssue[] = [];

  // 1. Check %PDF- header within first 64 KB
  const headerOffset = findSubarray(bytes, PDF_SIG, 0, Math.min(bytes.length, 65536));
  let pdfVersion = "Unknown";
  if (headerOffset === 0) {
    const vStr = new TextDecoder("latin1").decode(bytes.subarray(5, Math.min(bytes.length, 10)));
    const vm = vStr.match(/^(\d\.\d)/);
    pdfVersion = vm ? vm[1]! : "1.7";
    issues.push({
      severity: "ok",
      code: "header-ok",
      title: `Valid PDF ${pdfVersion} Header`,
      detail: "Standard %PDF signature found at byte offset 0.",
    });
  } else if (headerOffset > 0) {
    const vStr = new TextDecoder("latin1").decode(bytes.subarray(headerOffset + 5, Math.min(bytes.length, headerOffset + 10)));
    const vm = vStr.match(/^(\d\.\d)/);
    pdfVersion = vm ? vm[1]! : "1.7";
    issues.push({
      severity: "error",
      code: "leading-garbage",
      title: `Corrupted Header Offset (${headerOffset} junk bytes)`,
      detail: `Found ${headerOffset} unexpected bytes before %PDF-${pdfVersion}. This shifts all XRef byte offsets.`,
    });
  } else {
    issues.push({
      severity: "error",
      code: "missing-header",
      title: "Missing %PDF File Header",
      detail: "No %PDF- signature found in the file header. Will synthesize header and attempt structural recovery.",
    });
  }

  // 2. Check %%EOF and trailing bytes
  const eofOffset = findLastSubarray(bytes, EOF_SIG);
  const hasEof = eofOffset >= 0;
  const trailingGarbageBytes = hasEof ? Math.max(0, bytes.length - (eofOffset + 5)) : 0;
  if (!hasEof) {
    issues.push({
      severity: "error",
      code: "missing-eof",
      title: "Missing %%EOF End-of-File Marker",
      detail: "File appears truncated or interrupted during download/transfer.",
    });
  } else if (trailingGarbageBytes > 32) {
    issues.push({
      severity: "warning",
      code: "trailing-garbage",
      title: `Trailing Extra Data (${trailingGarbageBytes} bytes after %%EOF)`,
      detail: "Extra trailing bytes after %%EOF can break strict PDF readers.",
    });
  } else {
    issues.push({
      severity: "ok",
      code: "eof-ok",
      title: "Valid %%EOF Marker",
      detail: "End-of-file terminator is present.",
    });
  }

  // 3. Scan indirect objects, XRef table, and startxref pointer
  const scan = scanIndirectObjects(bytes);
  const hasXref = /(?:^|[\r\n])xref[\r\n\s]/.test(scan.latin1) || /\/Type\s*\/XRef\b/.test(scan.latin1);
  const startXrefMatches = Array.from(scan.latin1.matchAll(/startxref[\r\n\s]+(\d+)/g));
  const lastStartXref = startXrefMatches[startXrefMatches.length - 1];
  const hasStartXref = Boolean(lastStartXref);

  let startXrefValid = false;
  if (lastStartXref) {
    const xrefOff = parseInt(lastStartXref[1]!, 10);
    if (xrefOff > 0 && xrefOff < bytes.length - 4) {
      const probe = scan.latin1.slice(xrefOff, Math.min(scan.latin1.length, xrefOff + 24)).trimStart();
      if (probe.startsWith("xref") || /^\d+\s+\d+\s+obj\b/.test(probe)) {
        startXrefValid = true;
      }
    }
  }

  if (!hasXref || !hasStartXref || !startXrefValid) {
    issues.push({
      severity: "error",
      code: "broken-xref",
      title: !hasXref ? "Missing Cross-Reference (XRef) Table" : "Corrupted XRef / startxref Pointer",
      detail: `Found ${scan.objects.length} recoverable indirect objects. XRef table can be rebuilt byte-accurately.`,
    });
  } else {
    issues.push({
      severity: "ok",
      code: "xref-ok",
      title: "Cross-Reference Table Intact",
      detail: `Valid XRef pointer verified across ${scan.objects.length} indirect objects.`,
    });
  }

  // 4. Embedded image assets count (for forensic salvage visibility)
  const embeddedImgs = extractEmbeddedImagesFromBinary(bytes, 30);

  // 5. Strict pdf-lib parser probe
  let strictParseOk = false;
  let strictParseError: string | undefined;
  let isEncrypted = false;
  let parsedPages = scan.pageObjCount;

  try {
    const probeDoc = await PDFDocument.load(buffer, {
      ignoreEncryption: true,
      throwOnInvalidObject: true,
    });
    isEncrypted = probeDoc.isEncrypted;
    parsedPages = probeDoc.getPageCount();
    strictParseOk = true;
  } catch (err: any) {
    strictParseOk = false;
    strictParseError = String(err?.message || "Strict PDF structure parser failed.");
    issues.push({
      severity: "error",
      code: "strict-parse-fail",
      title: "PDF Structure Parser Error",
      detail: strictParseError.slice(0, 180),
    });
  }

  const errorCount = issues.filter((i) => i.severity === "error").length;
  const warningCount = issues.filter((i) => i.severity === "warning").length;

  let healthStatus: PdfDiagnosticReport["healthStatus"] = "healthy";
  if (!strictParseOk && scan.objects.length === 0 && embeddedImgs.length === 0) {
    healthStatus = "severely-damaged";
  } else if (errorCount > 0 || !strictParseOk) {
    healthStatus = "damaged";
  } else if (warningCount > 0) {
    healthStatus = "warnings";
  }

  return {
    healthStatus,
    pdfVersion,
    fileSize: bytes.length,
    headerOffset,
    hasEof,
    trailingGarbageBytes,
    hasXref,
    hasStartXref,
    startXrefValid,
    objectCount: scan.objects.length,
    detectedPages: Math.max(0, parsedPages),
    embeddedImageCount: embeddedImgs.length,
    strictParseOk,
    strictParseError,
    isEncrypted,
    issues,
  };
}

/**
 * Stage 1: Binary-level structural pre-repair:
 * - Strips leading junk bytes before %PDF- (or prepends %PDF-1.7 if header was obliterated)
 * - Strips trailing junk after %%EOF (if valid)
 * - Reconstructs a clean, byte-accurate ISO 32000-1 XRef table, trailer, startxref, and %%EOF
 */
export function rebuildRawPdfBinary(
  buffer: ArrayBuffer,
  forceRebuildXref = false
): { repairedBytes: Uint8Array; actions: string[]; didReconstructXref: boolean } {
  const actions: string[] = [];
  let bytes = new Uint8Array(buffer);

  // 1. Header repair
  const headerOffset = findSubarray(bytes, PDF_SIG, 0, Math.min(bytes.length, 65536));
  let headerModified = false;
  if (headerOffset > 0) {
    bytes = bytes.slice(headerOffset);
    headerModified = true;
    actions.push(`Stripped ${headerOffset} corrupted leading bytes before %PDF header`);
  } else if (headerOffset < 0) {
    const syntheticHeader = new Uint8Array([
      0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37, 0x0a,
      0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a,
    ]);
    const combined = new Uint8Array(syntheticHeader.length + bytes.length);
    combined.set(syntheticHeader, 0);
    combined.set(bytes, syntheticHeader.length);
    bytes = combined;
    headerModified = true;
    actions.push("Restored missing %PDF-1.7 binary file header");
  }

  // 2. Trailing garbage trim (only when EOF exists and has trailing junk)
  const eofOffset = findLastSubarray(bytes, EOF_SIG);
  if (eofOffset > 0 && bytes.length - (eofOffset + 5) > 16) {
    const trimmedCount = bytes.length - (eofOffset + 5);
    bytes = bytes.slice(0, eofOffset + 5);
    actions.push(`Removed ${trimmedCount} trailing corrupted bytes after %%EOF`);
  }

  // 3. Inspect XRef & startxref after header shift
  const scan = scanIndirectObjects(bytes);
  const startXrefMatches = Array.from(scan.latin1.matchAll(/startxref[\r\n\s]+(\d+)/g));
  const lastStartXref = startXrefMatches[startXrefMatches.length - 1];
  let startXrefPointsValid = false;
  if (lastStartXref && !headerModified) {
    const off = parseInt(lastStartXref[1]!, 10);
    if (off > 0 && off < bytes.length - 4) {
      const probe = scan.latin1.slice(off, Math.min(scan.latin1.length, off + 24)).trimStart();
      if (probe.startsWith("xref") || /^\d+\s+\d+\s+obj\b/.test(probe)) {
        startXrefPointsValid = true;
      }
    }
  }

  const needsXrefRebuild =
    forceRebuildXref || headerModified || eofOffset < 0 || !startXrefPointsValid;

  if (!needsXrefRebuild || scan.objects.length === 0) {
    return { repairedBytes: bytes, actions, didReconstructXref: false };
  }

  // Trim any broken trailing xref / trailer / startxref / %%EOF so we append a spotless new one
  let cleanBodyEnd = bytes.length;
  const lastEndObj = scan.latin1.lastIndexOf("endobj");
  if (lastEndObj > 0) {
    // Check if there is an unclosed object AFTER lastEndObj
    const tailAfterEndObj = scan.latin1.slice(lastEndObj + 6);
    if (/^\s*(?:xref|trailer|startxref|%%EOF|\s)*$/i.test(tailAfterEndObj) || tailAfterEndObj.includes("xref") || tailAfterEndObj.includes("startxref")) {
      cleanBodyEnd = lastEndObj + 6;
    }
  }

  let bodyBytes = bytes.slice(0, cleanBodyEnd);
  const bodyStr = new TextDecoder("latin1").decode(bodyBytes);

  // If truncated inside an open stream/object, cleanly terminate it
  const lastObjStart = bodyStr.lastIndexOf(" obj");
  const lastEndObjPos = bodyStr.lastIndexOf("endobj");
  if (lastObjStart > lastEndObjPos) {
    const openTail = bodyStr.slice(lastObjStart);
    const closer =
      openTail.includes("stream") && !openTail.includes("endstream")
        ? "\nendstream\nendobj\n"
        : "\nendobj\n";
    const closerBytes = asciiEncoder.encode(closer);
    const merged = new Uint8Array(bodyBytes.length + closerBytes.length);
    merged.set(bodyBytes, 0);
    merged.set(closerBytes, bodyBytes.length);
    bodyBytes = merged;
    actions.push("Closed truncated indirect object / stream cleanly");
  }

  // Re-scan exact byte offsets on final bodyBytes
  const finalScan = scanIndirectObjects(bodyBytes);
  const objByNum = new Map<number, { genNum: number; offset: number }>();
  let maxObjNum = 0;

  for (const obj of finalScan.objects) {
    // Keep highest-offset (latest incremental update) definition for each object number
    objByNum.set(obj.objNum, { genNum: obj.genNum, offset: obj.offset });
    if (obj.objNum > maxObjNum) maxObjNum = obj.objNum;
  }

  // Try to locate /Root from scanned objects OR existing trailer
  let rootObj = finalScan.rootObjNum;
  if (!rootObj) {
    const rootMatch = scan.latin1.match(/\/Root\s+(\d+)\s+\d+\s+R/);
    if (rootMatch) rootObj = parseInt(rootMatch[1]!, 10);
  }
  if (!rootObj && maxObjNum >= 1) {
    rootObj = 1;
  }

  const size = maxObjNum + 1;
  const nlBytes = asciiEncoder.encode("\n");
  const xrefStartOffset = bodyBytes.length + nlBytes.length;

  const xrefLines: string[] = [
    "xref",
    `0 ${size}`,
    "0000000000 65535 f ",
  ];

  for (let n = 1; n < size; n++) {
    const entry = objByNum.get(n);
    if (entry) {
      const offStr = String(entry.offset).padStart(10, "0");
      const genStr = String(entry.genNum).padStart(5, "0");
      xrefLines.push(`${offStr} ${genStr} n `);
    } else {
      xrefLines.push("0000000000 65535 f ");
    }
  }

  const infoPart = finalScan.infoObjNum ? ` /Info ${finalScan.infoObjNum} 0 R` : "";
  const trailerBlock =
    xrefLines.join("\r\n") +
    "\r\n" +
    `trailer\n<< /Size ${size} /Root ${rootObj} 0 R${infoPart} >>\n` +
    `startxref\n${xrefStartOffset}\n%%EOF\n`;

  const trailerBytes = asciiEncoder.encode(trailerBlock);
  const reconstructed = new Uint8Array(bodyBytes.length + nlBytes.length + trailerBytes.length);
  reconstructed.set(bodyBytes, 0);
  reconstructed.set(nlBytes, bodyBytes.length);
  reconstructed.set(trailerBytes, bodyBytes.length + nlBytes.length);

  actions.push(`Reconstructed byte-accurate XRef table (${objByNum.size} objects) & trailer`);
  return { repairedBytes: reconstructed, actions, didReconstructXref: true };
}

/**
 * Stage 2: Lossless structural vector rebuild using pdf-lib with per-page fault isolation.
 */
async function tryStructuralVectorRebuild(
  candidateBytes: Uint8Array,
  options: PdfRepairOptions
): Promise<{ pdfBytes: Uint8Array; pageCount: number; skippedPages: number[]; actions: string[] }> {
  const actions: string[] = [];
  const srcDoc = await PDFDocument.load(candidateBytes, {
    ignoreEncryption: true,
    updateMetadata: false,
    throwOnInvalidObject: false,
  });

  if (options.flattenBrokenForms ?? true) {
    try {
      const form = srcDoc.getForm();
      if (form.getFields().length > 0) {
        form.flatten();
        actions.push("Flattened interactive form fields to prevent annotation corruption");
      }
    } catch {
      // No AcroForm or already flat
    }
  }

  const totalSrcPages = srcDoc.getPageCount();
  if (totalSrcPages === 0) {
    throw new Error("No pages found in PDF page tree.");
  }

  const cleanDoc = await PDFDocument.create();
  if (options.preserveMetadata ?? true) {
    try {
      if (srcDoc.getTitle()) cleanDoc.setTitle(srcDoc.getTitle()!);
      if (srcDoc.getAuthor()) cleanDoc.setAuthor(srcDoc.getAuthor()!);
      if (srcDoc.getSubject()) cleanDoc.setSubject(srcDoc.getSubject()!);
    } catch {
      // Ignore corrupt metadata
    }
  }
  cleanDoc.setProducer("bg.tools PDF Repair Engine");

  const skippedPages: number[] = [];
  const skipCorrupt = options.skipCorruptPages ?? true;

  for (let i = 0; i < totalSrcPages; i++) {
    try {
      const [copied] = await cleanDoc.copyPages(srcDoc, [i]);
      if (copied) {
        // Validate MediaBox dimensions are finite & positive
        const { width, height } = copied.getSize();
        if (!Number.isFinite(width) || !Number.isFinite(height) || width < 10 || height < 10) {
          copied.setSize(595.28, 841.89);
          actions.push(`Normalized invalid MediaBox on page ${i + 1} to A4`);
        }
        cleanDoc.addPage(copied);
      }
    } catch {
      if (skipCorrupt) {
        skippedPages.push(i + 1);
      } else {
        throw new Error(`Page ${i + 1} has fatal structural corruption.`);
      }
    }
  }

  if (cleanDoc.getPageCount() === 0) {
    throw new Error("Structural pass could not recover any intact pages.");
  }

  if (skippedPages.length > 0) {
    actions.push(`Isolated and skipped ${skippedPages.length} fatally corrupt page(s): ${skippedPages.join(", ")}`);
  }
  actions.push(`Rebuilt clean vector PDF structure (${cleanDoc.getPageCount()} intact page${cleanDoc.getPageCount() === 1 ? "" : "s"})`);

  const pdfBytes = await cleanDoc.save({ useObjectStreams: true, addDefaultPage: false });
  return {
    pdfBytes,
    pageCount: cleanDoc.getPageCount(),
    skippedPages,
    actions,
  };
}

/**
 * Stage 3: Forgiving pdfjs-dist Deep Visual Recovery pass (renders pages via Mozilla's error-tolerant parser
 * and rebuilds a fresh clean PDF when vector objects or font streams are damaged).
 */
async function tryDeepVisualRecovery(
  candidateBytes: Uint8Array,
  options: PdfRepairOptions
): Promise<{ pdfBytes: Uint8Array; pageCount: number; skippedPages: number[]; actions: string[] }> {
  if (typeof document === "undefined") {
    throw new Error("Deep visual recovery requires browser canvas environment.");
  }

  const pdfjs = await getPdfJs();
  const loadingTask = pdfjs.getDocument({
    data: candidateBytes.slice(0),
    stopAtErrors: false,
    useSystemFonts: true,
    cMapUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version || "6.3.289"}/cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version || "6.3.289"}/standard_fonts/`,
  } as any);

  const pdfDoc = await loadingTask.promise;
  const totalPages = Math.max(1, pdfDoc.numPages || 0);
  const dpi = options.deepRecoveryDpi || 200;
  const scale = Math.max(1.2, Math.min(3.2, dpi / 72));

  const outDoc = await PDFDocument.create();
  outDoc.setProducer("bg.tools Deep PDF Recovery Engine");
  const skippedPages: number[] = [];
  const actions: string[] = [];

  try {
    for (let p = 1; p <= totalPages; p++) {
      try {
        const page = await pdfDoc.getPage(p);
        const vp1 = page.getViewport({ scale: 1.0 });
        const vp = page.getViewport({ scale });

        const canvas = document.createElement("canvas");
        canvas.width = Math.max(10, Math.min(3600, Math.round(vp.width)));
        canvas.height = Math.max(10, Math.min(3600, Math.round(vp.height)));
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas context unavailable");

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({
          canvasContext: ctx,
          viewport: vp,
          background: "#ffffff",
        } as any).promise;

        const dataUrl = canvas.toDataURL("image/jpeg", 0.93);
        const b64 = dataUrl.split(",")[1] || "";
        const bin = atob(b64);
        const jpgBytes = new Uint8Array(bin.length);
        for (let k = 0; k < bin.length; k++) jpgBytes[k] = bin.charCodeAt(k);

        const emb = await outDoc.embedJpg(jpgBytes);
        const newPage = outDoc.addPage([vp1.width || 595.28, vp1.height || 841.89]);
        newPage.drawImage(emb, {
          x: 0,
          y: 0,
          width: vp1.width || 595.28,
          height: vp1.height || 841.89,
        });
      } catch {
        skippedPages.push(p);
      }
    }
  } finally {
    await (pdfDoc as any).destroy?.().catch?.(() => {});
  }

  if (outDoc.getPageCount() === 0) {
    throw new Error("Deep visual recovery could not render any pages.");
  }

  if (skippedPages.length > 0) {
    actions.push(`Skipped ${skippedPages.length} unreadable page(s): ${skippedPages.join(", ")}`);
  }
  actions.push(`Deep visual recovery rebuilt ${outDoc.getPageCount()} clean page(s) at ${dpi} DPI`);

  const pdfBytes = await outDoc.save({ useObjectStreams: true, addDefaultPage: false });
  return {
    pdfBytes,
    pageCount: outDoc.getPageCount(),
    skippedPages,
    actions,
  };
}

/**
 * Stage 4: Raw Forensic Asset Salvage (extracts intact embedded JPEG/PNG images or literal text
 * when a PDF container is catastrophically corrupted beyond parser recovery).
 */
async function tryForensicAssetSalvage(
  rawBytes: Uint8Array
): Promise<{ pdfBytes: Uint8Array; pageCount: number; actions: string[] }> {
  const embeddedImages = extractEmbeddedImagesFromBinary(rawBytes, 40);
  const latin1 = new TextDecoder("latin1").decode(rawBytes);

  // Extract printable PDF text operators `(...) Tj`
  const recoveredLines: string[] = [];
  for (const m of latin1.matchAll(/\(([^()\\]{3,160})\)\s*Tj/g)) {
    const clean = toWinAnsiSafe(m[1]!).trim();
    if (clean && /[a-zA-Z0-9]{2,}/.test(clean)) recoveredLines.push(clean);
  }

  if (embeddedImages.length === 0 && recoveredLines.length === 0) {
    throw new Error(
      "This file is too severely corrupted or contains no recoverable PDF objects, text streams, or embedded images."
    );
  }

  const outDoc = await PDFDocument.create();
  outDoc.setProducer("bg.tools Forensic PDF Salvage Engine");
  const actions: string[] = [];

  for (const img of embeddedImages) {
    try {
      const emb = img.kind === "png" ? await outDoc.embedPng(img.data) : await outDoc.embedJpg(img.data);
      const scale = Math.min(540 / Math.max(1, emb.width), 780 / Math.max(1, emb.height), 1);
      const dw = emb.width * scale;
      const dh = emb.height * scale;
      const page = outDoc.addPage([595.28, 841.89]);
      page.drawRectangle({ x: 0, y: 0, width: 595.28, height: 841.89, color: rgb(1, 1, 1) });
      page.drawImage(emb, {
        x: (595.28 - dw) / 2,
        y: (841.89 - dh) / 2,
        width: dw,
        height: dh,
      });
    } catch {
      // Skip partial/corrupt image chunk
    }
  }

  if (outDoc.getPageCount() > 0) {
    actions.push(`Salvaged ${outDoc.getPageCount()} embedded page/image asset(s) from raw binary`);
  }

  if (recoveredLines.length > 0) {
    const font = await outDoc.embedFont(StandardFonts.Helvetica);
    const bold = await outDoc.embedFont(StandardFonts.HelveticaBold);
    let page = outDoc.addPage([595.28, 841.89]);
    let y = 790;
    page.drawText("Recovered Text Streams (Forensic Salvage)", {
      x: 48,
      y,
      size: 15,
      font: bold,
      color: rgb(0.1, 0.1, 0.1),
    });
    y -= 28;
    for (const ln of recoveredLines.slice(0, 400)) {
      if (y < 48) {
        page = outDoc.addPage([595.28, 841.89]);
        y = 790;
      }
      page.drawText(ln.slice(0, 95), { x: 48, y, size: 10.5, font, color: rgb(0.15, 0.15, 0.15) });
      y -= 15;
    }
    actions.push(`Salvaged ${Math.min(recoveredLines.length, 400)} raw PDF text fragment(s)`);
  }

  if (outDoc.getPageCount() === 0) {
    throw new Error("Forensic salvage could not reconstruct valid page content from this file.");
  }

  const pdfBytes = await outDoc.save({ useObjectStreams: true });
  return { pdfBytes, pageCount: outDoc.getPageCount(), actions };
}

/**
 * Main PDF Repair entry point — executes Diagnostics -> Binary XRef/Header Reconstruction ->
 * Lossless Structural Rebuild -> Deep Visual Recovery -> Raw Forensic Asset Salvage.
 */
export async function repairPdfDocument(
  buffer: ArrayBuffer,
  options: PdfRepairOptions = {}
): Promise<PdfRepairResult> {
  const mode = options.mode || "auto";
  const diagnosticBefore = await diagnosePdfBuffer(buffer);
  const actionsPerformed: string[] = [];

  // Stage 1: Binary pre-repair (header strip/restore, trailing trim, XRef reconstruction)
  const binPass = rebuildRawPdfBinary(
    buffer,
    Boolean(options.rebuildXref ?? true) && (!diagnosticBefore.strictParseOk || !diagnosticBefore.startXrefValid || !diagnosticBefore.hasEof)
  );
  actionsPerformed.push(...binPass.actions);

  // Forced Deep Visual Recovery mode
  if (mode === "deep-visual") {
    const deep = await tryDeepVisualRecovery(binPass.repairedBytes, options);
    actionsPerformed.push(...deep.actions);
    return {
      pdfBytes: deep.pdfBytes,
      pageCount: deep.pageCount,
      skippedPages: deep.skippedPages,
      originalSize: buffer.byteLength,
      repairedSize: deep.pdfBytes.byteLength,
      strategyUsed: "deep-visual-recovery",
      strategyLabel: "Deep Visual Recovery",
      actionsPerformed,
      diagnosticBefore,
    };
  }

  // Stage 2: Try Lossless Vector Structural Rebuild (first on binary-repaired, then raw buffer if needed)
  try {
    const vec = await tryStructuralVectorRebuild(binPass.repairedBytes, options);
    actionsPerformed.push(...vec.actions);
    return {
      pdfBytes: vec.pdfBytes,
      pageCount: vec.pageCount,
      skippedPages: vec.skippedPages,
      originalSize: buffer.byteLength,
      repairedSize: vec.pdfBytes.byteLength,
      strategyUsed: binPass.didReconstructXref ? "xref-reconstruct-and-rebuild" : "structural-rebuild",
      strategyLabel: binPass.didReconstructXref
        ? "XRef Binary Reconstruction + Vector Rebuild"
        : "Lossless Structural Rebuild",
      actionsPerformed,
      diagnosticBefore,
    };
  } catch (vecErr: any) {
    if (mode === "structural-only") {
      throw new Error(
        `Structural-only repair could not parse this file (${vecErr?.message || "corrupt syntax"}). Try "Auto Smart Repair" or "Deep Visual Recovery".`
      );
    }
    actionsPerformed.push("Strict vector pass detected deep syntax corruption — escalating to Deep Visual Recovery");
  }

  // Stage 3: Forgiving pdfjs-dist Deep Visual Recovery
  try {
    const deep = await tryDeepVisualRecovery(binPass.repairedBytes, options);
    actionsPerformed.push(...deep.actions);
    return {
      pdfBytes: deep.pdfBytes,
      pageCount: deep.pageCount,
      skippedPages: deep.skippedPages,
      originalSize: buffer.byteLength,
      repairedSize: deep.pdfBytes.byteLength,
      strategyUsed: "deep-visual-recovery",
      strategyLabel: "Deep Visual Recovery (pdf.js)",
      actionsPerformed,
      diagnosticBefore,
    };
  } catch {
    actionsPerformed.push("Escalating to Raw Forensic Asset Salvage");
  }

  // Stage 4: Raw Forensic Asset Salvage
  const salvage = await tryForensicAssetSalvage(new Uint8Array(buffer));
  actionsPerformed.push(...salvage.actions);
  return {
    pdfBytes: salvage.pdfBytes,
    pageCount: salvage.pageCount,
    skippedPages: [],
    originalSize: buffer.byteLength,
    repairedSize: salvage.pdfBytes.byteLength,
    strategyUsed: "forensic-asset-salvage",
    strategyLabel: "Forensic Asset Salvage",
    actionsPerformed,
    diagnosticBefore,
  };
}
