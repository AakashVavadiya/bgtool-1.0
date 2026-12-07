// Compare PDFs Engine:
// - Visual reading-order text extraction + Interactive AcroForm & Annotation value extraction (pdfjs-dist + pdf-lib fallback)
// - Line-aligned + Word-level LCS diff per page (Added / Removed / Modified changes, Ignore Case / Whitespace / Punctuation)
// - Pixel-level visual layout diff heatmap generator (Low / Medium / High sensitivity)
// - Downloadable Executive PDF Comparison Report (Summary KPIs, Page Matrix, Full Structured Change Log, 3-Up Visual Snapshots, Page Footers) + CSV / TXT export helpers
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFNumber,
  PDFRef,
  PDFString,
  StandardFonts,
  rgb,
} from "pdf-lib";
import { getPdfJs, renderPdfPage } from "./pdf-preview";
import { toWinAnsiSafe } from "./to-pdf-converters/pdf-layout-builder";

export type CompareMode = "both" | "text" | "visual";
export type VisualDiffSensitivity = "low" | "medium" | "high";

export interface ComparePdfOptions {
  mode?: CompareMode | undefined;
  ignoreCase?: boolean | undefined;
  ignoreWhitespace?: boolean | undefined;
  ignorePunctuation?: boolean | undefined;
  visualSensitivity?: VisualDiffSensitivity | undefined;
  /** Optional 1-indexed page numbers subset to compare */
  pageNumbers?: number[] | undefined;
  /** Report export options */
  includeSummary?: boolean | undefined;
  includeTextDiffs?: boolean | undefined;
  includeVisualSnapshots?: boolean | undefined;
}

export const DEFAULT_COMPARE_OPTIONS: ComparePdfOptions = {
  mode: "both",
  ignoreCase: false,
  ignoreWhitespace: true,
  ignorePunctuation: false,
  visualSensitivity: "medium",
  includeSummary: true,
  includeTextDiffs: true,
  includeVisualSnapshots: true,
};

export interface WordDiffSegment {
  type: "equal" | "removed" | "added";
  text: string;
}

export interface LineDiffChange {
  kind: "added" | "removed" | "modified";
  lineNumberA?: number | undefined;
  lineNumberB?: number | undefined;
  textA?: string | undefined;
  textB?: string | undefined;
  segments: WordDiffSegment[];
}

export interface PdfPageDiffResult {
  pageNumber: number;
  status: "identical" | "changed" | "only-in-a" | "only-in-b";
  textA: string;
  textB: string;
  segments: WordDiffSegment[];
  changes: LineDiffChange[];
  wordsAdded: number;
  wordsRemoved: number;
  wordsUnchanged: number;
  textSimilarityPercent: number;
  visualDiffPercent: number | null;
  imageUrlA?: string | undefined;
  imageUrlB?: string | undefined;
  visualDiffOverlayUrl?: string | undefined;
}

export interface PdfComparisonResult {
  pageCountA: number;
  pageCountB: number;
  totalPagesCompared: number;
  pagesChangedCount: number;
  pagesIdenticalCount: number;
  totalWordsAdded: number;
  totalWordsRemoved: number;
  totalChangesCount: number;
  overallSimilarityPercent: number;
  averageVisualDiffPercent: number | null;
  pages: PdfPageDiffResult[];
}

function normalizeToken(token: string, opts: ComparePdfOptions): string {
  let t = token;
  if (opts.ignorePunctuation) {
    t = t.replace(/[.,;:!?'"()[\]{}<>—–\-/\\]/g, "");
  }
  if (opts.ignoreCase) {
    t = t.toLowerCase();
  }
  return t;
}

function normalizeLineForCompare(line: string, opts: ComparePdfOptions): string {
  let s = opts.ignoreWhitespace !== false ? line.replace(/\s+/g, " ").trim() : line.trimEnd();
  if (opts.ignorePunctuation) {
    s = s.replace(/[.,;:!?'"()[\]{}<>—–\-/\\]/g, "");
  }
  if (opts.ignoreCase) {
    s = s.toLowerCase();
  }
  return s.replace(/\s+/g, " ").trim();
}

function tokenizeWords(text: string, ignoreWhitespace: boolean): string[] {
  const cleaned = ignoreWhitespace ? text.replace(/\s+/g, " ").trim() : text.trim();
  if (!cleaned) return [];
  return cleaned.split(/\s+/).filter(Boolean);
}

/**
 * Word-level LCS diff between two text strings (with fast bounded fallback for huge blocks)
 */
export function computeWordDiff(
  textA: string,
  textB: string,
  options?: ComparePdfOptions
): {
  segments: WordDiffSegment[];
  wordsAdded: number;
  wordsRemoved: number;
  wordsUnchanged: number;
  textSimilarityPercent: number;
} {
  const opts = { ...DEFAULT_COMPARE_OPTIONS, ...(options || {}) };
  const rawA = tokenizeWords(textA, opts.ignoreWhitespace !== false);
  const rawB = tokenizeWords(textB, opts.ignoreWhitespace !== false);

  if (rawA.length === 0 && rawB.length === 0) {
    return {
      segments: [],
      wordsAdded: 0,
      wordsRemoved: 0,
      wordsUnchanged: 0,
      textSimilarityPercent: 100,
    };
  }

  const normA = rawA.map((w) => normalizeToken(w, opts));
  const normB = rawB.map((w) => normalizeToken(w, opts));

  // Strip common prefix & suffix for huge speedups on mostly-identical blocks
  let prefix = 0;
  while (prefix < normA.length && prefix < normB.length && normA[prefix] === normB[prefix]) {
    prefix++;
  }
  let suffix = 0;
  while (
    suffix < normA.length - prefix &&
    suffix < normB.length - prefix &&
    normA[normA.length - 1 - suffix] === normB[normB.length - 1 - suffix]
  ) {
    suffix++;
  }

  const midA = rawA.slice(prefix, rawA.length - suffix);
  const midB = rawB.slice(prefix, rawB.length - suffix);
  const midNormA = normA.slice(prefix, normA.length - suffix);
  const midNormB = normB.slice(prefix, normB.length - suffix);

  const rawOps: Array<{ type: "equal" | "removed" | "added"; word: string }> = [];

  for (let i = 0; i < prefix; i++) {
    rawOps.push({ type: "equal", word: rawA[i]! });
  }

  const m = midNormA.length;
  const n = midNormB.length;

  if (m === 0) {
    for (const w of midB) rawOps.push({ type: "added", word: w });
  } else if (n === 0) {
    for (const w of midA) rawOps.push({ type: "removed", word: w });
  } else if (m * n <= 350_000) {
    const stride = n + 1;
    const dp = new Uint32Array((m + 1) * stride);
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        if (midNormA[i] === midNormB[j]) {
          dp[i * stride + j] = dp[(i + 1) * stride + (j + 1)]! + 1;
        } else {
          const down = dp[(i + 1) * stride + j]!;
          const right = dp[i * stride + (j + 1)]!;
          dp[i * stride + j] = down >= right ? down : right;
        }
      }
    }

    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (midNormA[i] === midNormB[j]) {
        rawOps.push({ type: "equal", word: midB[j]! });
        i++;
        j++;
      } else if (dp[(i + 1) * stride + j]! >= dp[i * stride + (j + 1)]!) {
        rawOps.push({ type: "removed", word: midA[i]! });
        i++;
      } else {
        rawOps.push({ type: "added", word: midB[j]! });
        j++;
      }
    }
    while (i < m) rawOps.push({ type: "removed", word: midA[i++]! });
    while (j < n) rawOps.push({ type: "added", word: midB[j++]! });
  } else {
    let i = 0;
    let j = 0;
    const lookahead = 25;
    while (i < m && j < n) {
      if (midNormA[i] === midNormB[j]) {
        rawOps.push({ type: "equal", word: midB[j]! });
        i++;
        j++;
      } else {
        let foundInB = -1;
        for (let k = 1; k <= lookahead && j + k < n; k++) {
          if (midNormA[i] === midNormB[j + k]) {
            foundInB = k;
            break;
          }
        }
        let foundInA = -1;
        for (let k = 1; k <= lookahead && i + k < m; k++) {
          if (midNormA[i + k] === midNormB[j]) {
            foundInA = k;
            break;
          }
        }
        if (foundInB !== -1 && (foundInA === -1 || foundInB <= foundInA)) {
          for (let k = 0; k < foundInB; k++) rawOps.push({ type: "added", word: midB[j++]! });
        } else if (foundInA !== -1) {
          for (let k = 0; k < foundInA; k++) rawOps.push({ type: "removed", word: midA[i++]! });
        } else {
          rawOps.push({ type: "removed", word: midA[i++]! });
          rawOps.push({ type: "added", word: midB[j++]! });
        }
      }
    }
    while (i < m) rawOps.push({ type: "removed", word: midA[i++]! });
    while (j < n) rawOps.push({ type: "added", word: midB[j++]! });
  }

  for (let i = rawA.length - suffix; i < rawA.length; i++) {
    rawOps.push({ type: "equal", word: rawA[i]! });
  }

  const segments: WordDiffSegment[] = [];
  let wordsAdded = 0;
  let wordsRemoved = 0;
  let wordsUnchanged = 0;

  for (const op of rawOps) {
    if (op.type === "added") wordsAdded++;
    else if (op.type === "removed") wordsRemoved++;
    else wordsUnchanged++;

    const last = segments[segments.length - 1];
    if (last && last.type === op.type) {
      last.text = `${last.text} ${op.word}`;
    } else {
      segments.push({ type: op.type, text: op.word });
    }
  }

  const denom = Math.max(1, wordsUnchanged + Math.max(wordsAdded, wordsRemoved));
  const textSimilarityPercent = Math.round((wordsUnchanged / denom) * 100);

  return {
    segments,
    wordsAdded,
    wordsRemoved,
    wordsUnchanged,
    textSimilarityPercent,
  };
}

/**
 * Line-aligned + word-level structured diff so additions, deletions, and line replacements
 * are reported cleanly without scrambling unrelated lines.
 */
export function computeStructuredPageDiff(
  textA: string,
  textB: string,
  options?: ComparePdfOptions
): {
  segments: WordDiffSegment[];
  changes: LineDiffChange[];
  wordsAdded: number;
  wordsRemoved: number;
  wordsUnchanged: number;
  textSimilarityPercent: number;
} {
  const opts = { ...DEFAULT_COMPARE_OPTIONS, ...(options || {}) };

  const linesA = textA
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const linesB = textB
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (linesA.length === 0 && linesB.length === 0) {
    return {
      segments: [],
      changes: [],
      wordsAdded: 0,
      wordsRemoved: 0,
      wordsUnchanged: 0,
      textSimilarityPercent: 100,
    };
  }

  const normA = linesA.map((l) => normalizeLineForCompare(l, opts));
  const normB = linesB.map((l) => normalizeLineForCompare(l, opts));

  const m = linesA.length;
  const n = linesB.length;

  // Line-level LCS
  type LineOp =
    | { type: "equal"; idxA: number; idxB: number }
    | { type: "removed"; idxA: number }
    | { type: "added"; idxB: number };

  const ops: LineOp[] = [];

  if (m * n <= 200_000) {
    const stride = n + 1;
    const dp = new Uint32Array((m + 1) * stride);
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        if (normA[i] === normB[j]) {
          dp[i * stride + j] = dp[(i + 1) * stride + (j + 1)]! + 1;
        } else {
          const down = dp[(i + 1) * stride + j]!;
          const right = dp[i * stride + (j + 1)]!;
          dp[i * stride + j] = down >= right ? down : right;
        }
      }
    }

    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (normA[i] === normB[j]) {
        ops.push({ type: "equal", idxA: i, idxB: j });
        i++;
        j++;
      } else if (dp[(i + 1) * stride + j]! >= dp[i * stride + (j + 1)]!) {
        ops.push({ type: "removed", idxA: i });
        i++;
      } else {
        ops.push({ type: "added", idxB: j });
        j++;
      }
    }
    while (i < m) ops.push({ type: "removed", idxA: i++ });
    while (j < n) ops.push({ type: "added", idxB: j++ });
  } else {
    // Fallback to pure word diff on massive text pages
    const wd = computeWordDiff(textA, textB, opts);
    const changes: LineDiffChange[] = wd.segments
      .filter((s) => s.type !== "equal")
      .map((s) => ({
        kind: s.type === "added" ? "added" : "removed",
        textA: s.type === "removed" ? s.text : undefined,
        textB: s.type === "added" ? s.text : undefined,
        segments: [s],
      }));
    return { ...wd, changes };
  }

  // Group consecutive non-equal ops into hunks to pair modified lines cleanly
  const changes: LineDiffChange[] = [];
  const allSegments: WordDiffSegment[] = [];
  let wordsAdded = 0;
  let wordsRemoved = 0;
  let wordsUnchanged = 0;

  const appendSegment = (seg: WordDiffSegment) => {
    const last = allSegments[allSegments.length - 1];
    if (last && last.type === seg.type) {
      last.text = `${last.text} ${seg.text}`;
    } else {
      allSegments.push({ ...seg });
    }
  };

  let idx = 0;
  while (idx < ops.length) {
    const op = ops[idx]!;
    if (op.type === "equal") {
      const text = linesB[op.idxB]!;
      const wc = tokenizeWords(text, true).length;
      wordsUnchanged += wc;
      appendSegment({ type: "equal", text });
      idx++;
      continue;
    }

    // Collect contiguous removed/added hunk
    const removedIdx: number[] = [];
    const addedIdx: number[] = [];
    while (idx < ops.length && ops[idx]!.type !== "equal") {
      const cur = ops[idx]!;
      if (cur.type === "removed") removedIdx.push(cur.idxA);
      else if (cur.type === "added") addedIdx.push(cur.idxB);
      idx++;
    }

    // Pair removed & added lines into "modified" only when they actually share content
    // (or are short single-value field replacements); completely unrelated multi-word lines stay separate REMOVED + ADDED!
    const pairCount = Math.min(removedIdx.length, addedIdx.length);
    for (let k = 0; k < pairCount; k++) {
      const iA = removedIdx[k]!;
      const iB = addedIdx[k]!;
      const lA = linesA[iA]!;
      const lB = linesB[iB]!;
      const wd = computeWordDiff(lA, lB, opts);
      const countA = tokenizeWords(lA, true).length;
      const countB = tokenizeWords(lB, true).length;
      const isRelatedReplacement =
        wd.wordsUnchanged > 0 || (countA <= 2 && countB <= 2);

      if (isRelatedReplacement) {
        wordsAdded += wd.wordsAdded;
        wordsRemoved += wd.wordsRemoved;
        wordsUnchanged += wd.wordsUnchanged;
        for (const s of wd.segments) appendSegment(s);

        if (wd.wordsAdded > 0 || wd.wordsRemoved > 0) {
          changes.push({
            kind: "modified",
            lineNumberA: iA + 1,
            lineNumberB: iB + 1,
            textA: lA,
            textB: lB,
            segments: wd.segments,
          });
        }
      } else {
        wordsRemoved += countA;
        wordsAdded += countB;
        const remSeg: WordDiffSegment = { type: "removed", text: lA };
        const addSeg: WordDiffSegment = { type: "added", text: lB };
        appendSegment(remSeg);
        appendSegment(addSeg);
        changes.push({
          kind: "removed",
          lineNumberA: iA + 1,
          textA: lA,
          segments: [remSeg],
        });
        changes.push({
          kind: "added",
          lineNumberB: iB + 1,
          textB: lB,
          segments: [addSeg],
        });
      }
    }

    // Remaining pure removed lines
    for (let k = pairCount; k < removedIdx.length; k++) {
      const iA = removedIdx[k]!;
      const lA = linesA[iA]!;
      const wc = tokenizeWords(lA, true).length;
      wordsRemoved += wc;
      const seg: WordDiffSegment = { type: "removed", text: lA };
      appendSegment(seg);
      changes.push({
        kind: "removed",
        lineNumberA: iA + 1,
        textA: lA,
        segments: [seg],
      });
    }

    // Remaining pure added lines
    for (let k = pairCount; k < addedIdx.length; k++) {
      const iB = addedIdx[k]!;
      const lB = linesB[iB]!;
      const wc = tokenizeWords(lB, true).length;
      wordsAdded += wc;
      const seg: WordDiffSegment = { type: "added", text: lB };
      appendSegment(seg);
      changes.push({
        kind: "added",
        lineNumberB: iB + 1,
        textB: lB,
        segments: [seg],
      });
    }
  }

  const denom = Math.max(1, wordsUnchanged + Math.max(wordsAdded, wordsRemoved));
  const textSimilarityPercent = Math.round((wordsUnchanged / denom) * 100);

  return {
    segments: allSegments,
    changes,
    wordsAdded,
    wordsRemoved,
    wordsUnchanged,
    textSimilarityPercent,
  };
}

/**
 * Pixel-level visual layout diff between two rendered page data URLs (Browser only)
 */
export async function computeVisualPixelDiff(
  imageUrlA: string,
  imageUrlB: string,
  sensitivity: VisualDiffSensitivity = "medium"
): Promise<{ visualDiffPercent: number; overlayDataUrl: string } | null> {
  if (typeof document === "undefined") return null;

  const loadImage = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Image load error"));
      img.src = src;
    });

  try {
    const [imgA, imgB] = await Promise.all([loadImage(imageUrlA), loadImage(imageUrlB)]);
    const w = Math.max(10, Math.min(900, Math.max(imgA.naturalWidth, imgB.naturalWidth)));
    const aspect =
      Math.max(imgA.naturalHeight, imgB.naturalHeight) /
      Math.max(1, Math.max(imgA.naturalWidth, imgB.naturalWidth));
    const h = Math.max(10, Math.round(w * aspect));

    const cA = document.createElement("canvas");
    const cB = document.createElement("canvas");
    const cOut = document.createElement("canvas");
    cA.width = cB.width = cOut.width = w;
    cA.height = cB.height = cOut.height = h;

    const ctxA = cA.getContext("2d");
    const ctxB = cB.getContext("2d");
    const ctxOut = cOut.getContext("2d");
    if (!ctxA || !ctxB || !ctxOut) return null;

    ctxA.fillStyle = "#ffffff";
    ctxA.fillRect(0, 0, w, h);
    ctxA.drawImage(imgA, 0, 0, w, h);

    ctxB.fillStyle = "#ffffff";
    ctxB.fillRect(0, 0, w, h);
    ctxB.drawImage(imgB, 0, 0, w, h);

    const dataA = ctxA.getImageData(0, 0, w, h).data;
    const dataB = ctxB.getImageData(0, 0, w, h).data;
    const outImg = ctxOut.createImageData(w, h);
    const out = outImg.data;

    const threshold = sensitivity === "high" ? 12 : sensitivity === "low" ? 50 : 26;
    let diffPixels = 0;
    const totalPixels = w * h;

    for (let i = 0; i < dataA.length; i += 4) {
      const dr = Math.abs(dataA[i]! - dataB[i]!);
      const dg = Math.abs(dataA[i + 1]! - dataB[i + 1]!);
      const db = Math.abs(dataA[i + 2]! - dataB[i + 2]!);
      const maxD = Math.max(dr, dg, db);

      if (maxD > threshold) {
        diffPixels++;
        const lumA = dataA[i]! + dataA[i + 1]! + dataA[i + 2]!;
        const lumB = dataB[i]! + dataB[i + 1]! + dataB[i + 2]!;
        if (lumB < lumA - 18) {
          // Added / darker in revised B -> crisp green highlight
          out[i] = 22;
          out[i + 1] = 163;
          out[i + 2] = 74;
          out[i + 3] = 235;
        } else if (lumA < lumB - 18) {
          // Removed from original A -> crisp red highlight
          out[i] = 220;
          out[i + 1] = 38;
          out[i + 2] = 38;
          out[i + 3] = 235;
        } else {
          // Color/style shifted -> brand orange highlight
          out[i] = 255;
          out[i + 1] = 85;
          out[i + 2] = 0;
          out[i + 3] = 235;
        }
      } else {
        const gray = Math.round(dataB[i]! * 0.3 + dataB[i + 1]! * 0.59 + dataB[i + 2]! * 0.11);
        const lightened = Math.min(255, Math.round(gray * 0.4 + 255 * 0.6));
        out[i] = lightened;
        out[i + 1] = lightened;
        out[i + 2] = lightened;
        out[i + 3] = 255;
      }
    }

    ctxOut.putImageData(outImg, 0, 0);
    const visualDiffPercent = Number(((diffPixels / Math.max(1, totalPixels)) * 100).toFixed(2));
    return {
      visualDiffPercent,
      overlayDataUrl: cOut.toDataURL("image/png"),
    };
  } catch {
    return null;
  }
}

function decodePdfObjText(obj: unknown): string {
  try {
    if (obj instanceof PDFString || obj instanceof PDFHexString) {
      return obj.decodeText().trim();
    }
    if (obj instanceof PDFName) {
      const txt = obj.decodeText().trim();
      return txt.toLowerCase() === "off" ? "" : txt;
    }
  } catch {
    // ignore
  }
  return "";
}

async function extractPdfLibAnnotationsByPage(
  buffer: ArrayBuffer
): Promise<Map<number, Array<{ text: string; rect: [number, number, number, number] }>>> {
  const byPage = new Map<number, Array<{ text: string; rect: [number, number, number, number] }>>();
  try {
    const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
    const pages = doc.getPages();

    for (let pIdx = 0; pIdx < pages.length; pIdx++) {
      const page = pages[pIdx]!;
      const annots = page.node.lookup(PDFName.of("Annots"));
      if (!(annots instanceof PDFArray)) continue;

      for (let i = 0; i < annots.size(); i++) {
        const annot = annots.lookup(i);
        if (!(annot instanceof PDFDict)) continue;

        const rectObj = annot.lookup(PDFName.of("Rect"));
        if (!(rectObj instanceof PDFArray) || rectObj.size() < 4) continue;
        const coords: number[] = [];
        for (let k = 0; k < 4; k++) {
          const num = rectObj.lookup(k);
          if (num instanceof PDFNumber) coords.push(num.asNumber());
        }
        if (coords.length < 4) continue;

        let valText = decodePdfObjText(annot.lookup(PDFName.of("V")));
        if (!valText) {
          let parentRef = annot.get(PDFName.of("Parent"));
          let depth = 0;
          while (parentRef instanceof PDFRef && depth < 5) {
            depth++;
            const parentDict = doc.context.lookup(parentRef);
            if (!(parentDict instanceof PDFDict)) break;
            valText = decodePdfObjText(parentDict.lookup(PDFName.of("V")));
            if (valText) break;
            parentRef = parentDict.get(PDFName.of("Parent"));
          }
        }
        if (!valText) {
          valText = decodePdfObjText(annot.lookup(PDFName.of("Contents")));
        }

        if (!valText) continue;
        const pageNum = pIdx + 1;
        const list = byPage.get(pageNum) || [];
        list.push({
          text: valText,
          rect: [coords[0]!, coords[1]!, coords[2]!, coords[3]!],
        });
        byPage.set(pageNum, list);
      }
    }
  } catch {
    // non-fatal
  }
  return byPage;
}

/**
 * Extract structured reading-order lines per page combining BOTH static PDF text runs
 * (grouped cleanly onto visual horizontal lines so split runs never add bogus spaces)
 * AND filled interactive AcroForm fields / annotations positioned in natural reading order!
 */
async function extractAllPageTexts(
  buffer: ArrayBuffer
): Promise<{ texts: string[]; pageCount: number }> {
  const pdfjs = await getPdfJs();
  const doc = await pdfjs.getDocument({
    data: new Uint8Array(buffer.slice(0)),
    useSystemFonts: true,
    cMapUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version || "6.3.289"}/cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version || "6.3.289"}/standard_fonts/`,
  }).promise;

  const pdfLibAnnotsByPage = await extractPdfLibAnnotationsByPage(buffer);
  const pageCount = doc.numPages;
  const texts: string[] = [];

  for (let p = 1; p <= Math.min(pageCount, 80); p++) {
    const page = await doc.getPage(p);
    const vp = page.getViewport({ scale: 1.0 });
    const tc = await page.getTextContent();

    interface TextRun {
      str: string;
      left: number;
      right: number;
      top: number;
      bottom: number;
      height: number;
      cy: number;
      isFormValue?: boolean;
    }

    const runs: TextRun[] = [];

    for (const raw of tc.items as any[]) {
      if (!raw || typeof raw.str !== "string" || !raw.str.trim()) continue;
      const tx = raw.transform;
      if (!Array.isArray(tx) || tx.length < 6) continue;

      const fontH = Math.max(7, Math.hypot(tx[2], tx[3]) || Math.hypot(tx[0], tx[1]) || 11);
      const totalItemW =
        typeof raw.width === "number" && raw.width > 0
          ? raw.width
          : fontH * raw.str.length * 0.54;

      const p1 = vp.convertToViewportPoint(tx[4], tx[5]);
      const p2 = vp.convertToViewportPoint(tx[4] + totalItemW, tx[5] + fontH);
      const left = Math.min(p1[0], p2[0]);
      const right = Math.max(p1[0], p2[0]);
      const top = Math.min(p1[1], p2[1]);
      const bottom = Math.max(p1[1], p2[1]);
      const height = Math.max(7, bottom - top);

      runs.push({
        str: raw.str,
        left,
        right: Math.max(left + 2, right),
        top,
        bottom,
        height,
        cy: (top + bottom) / 2,
      });
    }

    // Collect interactive AcroForm & FreeText annotation values on this page
    const annotEntries: Array<{ text: string; left: number; right: number; top: number; bottom: number; cy: number }> = [];
    const seenAnnotKey = new Set<string>();

    const pushAnnotEntry = (text: string, rect: [number, number, number, number]) => {
      const cleaned = text.replace(/\s+/g, " ").trim();
      if (!cleaned || cleaned.toLowerCase() === "off") return;
      const vp1 = vp.convertToViewportPoint(rect[0], rect[1]);
      const vp2 = vp.convertToViewportPoint(rect[2], rect[3]);
      const left = Math.min(vp1[0], vp2[0]);
      const right = Math.max(vp1[0], vp2[0]);
      const top = Math.min(vp1[1], vp2[1]);
      const bottom = Math.max(vp1[1], vp2[1]);
      const cy = (top + bottom) / 2;
      const key = `${Math.round(left / 6)}:${Math.round(cy / 6)}:${cleaned.toLowerCase()}`;
      if (seenAnnotKey.has(key)) return;
      seenAnnotKey.add(key);
      annotEntries.push({ text: cleaned, left, right, top, bottom, cy });
    };

    try {
      const pdfjsAnnots = (await page.getAnnotations({ intent: "display" })) as any[];
      for (const a of pdfjsAnnots || []) {
        if (!a || !Array.isArray(a.rect) || a.rect.length < 4) continue;
        let text = "";
        if (typeof a.fieldValue === "string" && a.fieldValue.trim()) {
          text = a.fieldValue.trim();
        } else if (Array.isArray(a.fieldValue)) {
          text = a.fieldValue.map((v: unknown) => String(v || "").trim()).filter(Boolean).join(" ");
        } else if (typeof a.contentsObj?.str === "string" && a.contentsObj.str.trim()) {
          text = a.contentsObj.str.trim();
        } else if (typeof a.contents === "string" && a.contents.trim()) {
          text = a.contents.trim();
        }
        if (text) {
          pushAnnotEntry(text, [
            Number(a.rect[0]),
            Number(a.rect[1]),
            Number(a.rect[2]),
            Number(a.rect[3]),
          ]);
        }
      }
    } catch {
      // fallback below
    }

    for (const fb of pdfLibAnnotsByPage.get(p) || []) {
      pushAnnotEntry(fb.text, fb.rect);
    }

    // Group static runs into visual lines first
    runs.sort((a, b) => a.cy - b.cy || a.left - b.left);
    const visualLines: Array<{ cy: number; avgH: number; items: TextRun[] }> = [];

    for (const r of runs) {
      let placed = false;
      for (const line of visualLines) {
        const tol = Math.max(4, Math.min(r.height, line.avgH) * 0.65);
        if (Math.abs(r.cy - line.cy) <= tol) {
          line.items.push(r);
          const count = line.items.length;
          line.cy = (line.cy * (count - 1) + r.cy) / count;
          line.avgH = (line.avgH * (count - 1) + r.height) / count;
          placed = true;
          break;
        }
      }
      if (!placed) {
        visualLines.push({ cy: r.cy, avgH: r.height, items: [r] });
      }
    }

    // Build reconstructed static line strings
    const finalEntries: Array<{ cy: number; left: number; text: string }> = [];

    for (const line of visualLines) {
      line.items.sort((a, b) => a.left - b.left);
      let lineText = "";
      for (let i = 0; i < line.items.length; i++) {
        const cur = line.items[i]!;
        if (i > 0) {
          const prev = line.items[i - 1]!;
          const gap = cur.left - prev.right;
          const refH = Math.min(prev.height, cur.height);
          const needsSpace =
            gap > Math.max(2.6, refH * 0.24) &&
            !lineText.endsWith(" ") &&
            !cur.str.startsWith(" ");
          if (needsSpace) lineText += " ";
        }
        lineText += cur.str;
      }
      const trimmed = lineText.replace(/\s+/g, " ").trim();
      if (trimmed) {
        finalEntries.push({
          cy: line.cy,
          left: line.items[0]?.left ?? 0,
          text: trimmed,
        });
      }
    }

    // Merge AcroForm / annotation text into reading order (skip if identical text already exists at same Y)
    for (const a of annotEntries) {
      const alreadyPresent = finalEntries.some(
        (e) =>
          Math.abs(e.cy - a.cy) <= 14 &&
          e.text.toLowerCase().includes(a.text.toLowerCase())
      );
      if (!alreadyPresent) {
        finalEntries.push({ cy: a.cy, left: a.left, text: a.text });
      }
    }

    // Sort top-to-bottom, left-to-right so page text is deterministic regardless of PDF stream order
    finalEntries.sort((a, b) => {
      if (Math.abs(a.cy - b.cy) > 6) return a.cy - b.cy;
      return a.left - b.left;
    });

    texts.push(finalEntries.map((e) => e.text).join("\n"));
  }

  return { texts, pageCount };
}

/**
 * Full comparison of two PDF buffers (Structured Text + AcroForm Diff + Optional Visual Layout Diff)
 */
export async function compareTwoPdfs(
  bufferA: ArrayBuffer,
  bufferB: ArrayBuffer,
  options?: ComparePdfOptions,
  onProgress?: (percent: number, status: string) => void
): Promise<PdfComparisonResult> {
  const opts: ComparePdfOptions = { ...DEFAULT_COMPARE_OPTIONS, ...(options || {}) };
  const mode = opts.mode || "both";
  const wantVisual = (mode === "both" || mode === "visual") && typeof document !== "undefined";

  onProgress?.(10, "Extracting text, form values & layout from Document A and Document B...");

  let textsA: string[] = [];
  let textsB: string[] = [];
  let pageCountA = 1;
  let pageCountB = 1;

  try {
    const [resA, resB] = await Promise.all([
      extractAllPageTexts(bufferA),
      extractAllPageTexts(bufferB),
    ]);
    textsA = resA.texts;
    textsB = resB.texts;
    pageCountA = resA.pageCount;
    pageCountB = resB.pageCount;
  } catch {
    const [dA, dB] = await Promise.all([
      PDFDocument.load(bufferA, { ignoreEncryption: true }),
      PDFDocument.load(bufferB, { ignoreEncryption: true }),
    ]);
    pageCountA = dA.getPageCount();
    pageCountB = dB.getPageCount();
  }

  const maxPages = Math.max(pageCountA, pageCountB);
  const targetPages =
    opts.pageNumbers && opts.pageNumbers.length > 0
      ? opts.pageNumbers.filter((p) => p >= 1 && p <= maxPages)
      : Array.from({ length: Math.min(maxPages, 50) }, (_, i) => i + 1);

  const pages: PdfPageDiffResult[] = [];
  let totalWordsAdded = 0;
  let totalWordsRemoved = 0;
  let totalChangesCount = 0;
  let pagesChangedCount = 0;
  let pagesIdenticalCount = 0;
  let simSum = 0;
  const visualDiffSamples: number[] = [];

  for (let idx = 0; idx < targetPages.length; idx++) {
    const pNum = targetPages[idx]!;
    onProgress?.(
      20 + Math.round(((idx + 1) / Math.max(1, targetPages.length)) * 75),
      `Comparing page ${pNum} of ${maxPages}...`
    );

    const hasA = pNum <= pageCountA;
    const hasB = pNum <= pageCountB;
    const textA = hasA ? textsA[pNum - 1] || "" : "";
    const textB = hasB ? textsB[pNum - 1] || "" : "";

    const diff = computeStructuredPageDiff(textA, textB, opts);
    let imageUrlA: string | undefined;
    let imageUrlB: string | undefined;
    let visualDiffOverlayUrl: string | undefined;
    let visualDiffPercent: number | null = null;

    if (wantVisual) {
      try {
        if (hasA) {
          const rA = await renderPdfPage(bufferA, pNum, 1.35);
          imageUrlA = rA.dataUrl;
        }
        if (hasB) {
          const rB = await renderPdfPage(bufferB, pNum, 1.35);
          imageUrlB = rB.dataUrl;
        }
        if (imageUrlA && imageUrlB) {
          const vis = await computeVisualPixelDiff(
            imageUrlA,
            imageUrlB,
            opts.visualSensitivity || "medium"
          );
          if (vis) {
            visualDiffPercent = vis.visualDiffPercent;
            visualDiffOverlayUrl = vis.overlayDataUrl;
            visualDiffSamples.push(vis.visualDiffPercent);
          }
        } else {
          visualDiffPercent = 100;
          visualDiffSamples.push(100);
        }
      } catch {
        // continue with text diff
      }
    }

    const hasTextChanges = diff.wordsAdded > 0 || diff.wordsRemoved > 0;
    const hasVisualChanges = visualDiffPercent !== null && visualDiffPercent > 0.15;

    const status: PdfPageDiffResult["status"] = !hasA
      ? "only-in-b"
      : !hasB
        ? "only-in-a"
        : (mode === "visual" ? hasVisualChanges : hasTextChanges || hasVisualChanges)
          ? "changed"
          : "identical";

    if (status === "identical") pagesIdenticalCount++;
    else pagesChangedCount++;

    totalWordsAdded += diff.wordsAdded;
    totalWordsRemoved += diff.wordsRemoved;
    totalChangesCount += diff.changes.length;
    simSum += status === "only-in-a" || status === "only-in-b" ? 0 : diff.textSimilarityPercent;

    pages.push({
      pageNumber: pNum,
      status,
      textA,
      textB,
      segments: diff.segments,
      changes: diff.changes,
      wordsAdded: diff.wordsAdded,
      wordsRemoved: diff.wordsRemoved,
      wordsUnchanged: diff.wordsUnchanged,
      textSimilarityPercent: diff.textSimilarityPercent,
      visualDiffPercent,
      imageUrlA,
      imageUrlB,
      visualDiffOverlayUrl,
    });
  }

  onProgress?.(100, "Comparison complete!");

  const overallSimilarityPercent =
    pages.length > 0 ? Math.round(simSum / pages.length) : 100;
  const averageVisualDiffPercent =
    visualDiffSamples.length > 0
      ? Number(
          (visualDiffSamples.reduce((a, b) => a + b, 0) / visualDiffSamples.length).toFixed(2)
        )
      : null;

  return {
    pageCountA,
    pageCountB,
    totalPagesCompared: pages.length,
    pagesChangedCount,
    pagesIdenticalCount,
    totalWordsAdded,
    totalWordsRemoved,
    totalChangesCount,
    overallSimilarityPercent,
    averageVisualDiffPercent,
    pages,
  };
}

function getSafePageChanges(pg: PdfPageDiffResult, opts?: ComparePdfOptions): LineDiffChange[] {
  if (Array.isArray(pg.changes)) return pg.changes;
  if (pg.textA || pg.textB) {
    return computeStructuredPageDiff(pg.textA || "", pg.textB || "", opts).changes;
  }
  return [];
}

/**
 * Build a clean CSV export of all detected additions, removals, and modifications.
 */
export function buildComparisonCsv(
  docAName: string,
  docBName: string,
  result: PdfComparisonResult
): string {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const rows: string[] = [
    ["Page", "Status", "Change Type", `Original (${docAName})`, `Revised (${docBName})`]
      .map(esc)
      .join(","),
  ];

  for (const pg of result.pages || []) {
    const pgChanges = getSafePageChanges(pg);
    if (pgChanges.length === 0) {
      if (pg.status !== "identical") {
        rows.push(
          [
            String(pg.pageNumber),
            pg.status,
            "visual-only",
            "",
            `Visual diff ${pg.visualDiffPercent ?? 0}%`,
          ]
            .map(esc)
            .join(",")
        );
      }
      continue;
    }
    for (const ch of pgChanges) {
      rows.push(
        [String(pg.pageNumber), pg.status, ch.kind.toUpperCase(), ch.textA || "", ch.textB || ""]
          .map(esc)
          .join(",")
      );
    }
  }

  return rows.join("\r\n");
}

/**
 * Build a clean plain-text executive summary & line-by-line diff report (.txt).
 */
export function buildComparisonTextReport(
  docAName: string,
  docBName: string,
  result: PdfComparisonResult
): string {
  const pagesList = result.pages || [];
  const totalChanges =
    typeof result.totalChangesCount === "number"
      ? result.totalChangesCount
      : pagesList.reduce((acc, p) => acc + getSafePageChanges(p).length, 0);

  const out: string[] = [
    "================================================================",
    "                PDF COMPARISON REPORT (bg.tools)",
    "================================================================",
    `Original (A): ${docAName} (${result.pageCountA} pages)`,
    `Revised  (B): ${docBName} (${result.pageCountB} pages)`,
    `Generated   : ${new Date().toLocaleString()}`,
    "----------------------------------------------------------------",
    `Overall Match : ${result.overallSimilarityPercent}%`,
    `Pages Changed : ${result.pagesChangedCount} / ${result.totalPagesCompared}`,
    `Total Changes : ${totalChanges} change blocks`,
    `Words Added   : +${result.totalWordsAdded}`,
    `Words Removed : -${result.totalWordsRemoved}`,
    result.averageVisualDiffPercent !== null
      ? `Visual Delta  : ${result.averageVisualDiffPercent}% avg`
      : "",
    "",
  ].filter(Boolean);

  for (const pg of pagesList) {
    const pgChanges = getSafePageChanges(pg);
    out.push(
      `--- Page ${pg.pageNumber} [${pg.status.toUpperCase()}] (+${pg.wordsAdded} / -${pg.wordsRemoved} words${
        pg.visualDiffPercent !== null ? `, Visual: ${pg.visualDiffPercent}%` : ""
      }) ---`
    );
    if (pg.status === "identical") {
      out.push("  No differences detected on this page.\n");
      continue;
    }
    if (pgChanges.length === 0) {
      out.push("  Visual/layout differences detected (no text token changes).\n");
      continue;
    }
    for (const ch of pgChanges) {
      if (ch.kind === "modified") {
        out.push(`  [~ MODIFIED]`);
        out.push(`    - A: ${ch.textA || ""}`);
        out.push(`    + B: ${ch.textB || ""}`);
      } else if (ch.kind === "removed") {
        out.push(`  [- REMOVED ] ${ch.textA || ""}`);
      } else {
        out.push(`  [+ ADDED   ] ${ch.textB || ""}`);
      }
    }
    out.push("");
  }

  return out.join("\n");
}

function wrapReportLines(
  text: string,
  font: { widthOfTextAtSize: (t: string, s: number) => number },
  size: number,
  maxW: number
): string[] {
  const safe = toWinAnsiSafe(text);
  const words = safe.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let line = "";
  for (const w of words) {
    const cand = line ? `${line} ${w}` : w;
    if (font.widthOfTextAtSize(cand, size) <= maxW) {
      line = cand;
    } else {
      if (line) out.push(line);
      // Break ultra-long unbroken tokens (e.g., long URLs/emails) so they never overflow right margin
      if (font.widthOfTextAtSize(w, size) > maxW) {
        let chunk = "";
        for (const ch of w) {
          if (font.widthOfTextAtSize(chunk + ch, size) > maxW && chunk) {
            out.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        line = chunk;
      } else {
        line = w;
      }
    }
  }
  if (line) out.push(line);
  return out;
}

function dataUrlToBytes(dataUrl: string): { bytes: Uint8Array; isPng: boolean } {
  const isPng = /data:image\/png/i.test(dataUrl);
  const comma = dataUrl.indexOf(",");
  const b64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  const binary =
    typeof atob === "function" ? atob(b64) : Buffer.from(b64, "base64").toString("binary");
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return { bytes, isPng };
}

/**
 * Generate a comprehensive Executive PDF Comparison Report containing:
 * - Summary KPI dashboard & document comparison metadata
 * - Page-by-page overview matrix table
 * - Complete structured Added / Removed / Modified change log per changed page
 * - Side-by-side Original (A) / Revised (B) / Visual Diff Heatmap snapshots
 * - Clean page headers & footers (Page X of Y)
 */
export async function generatePdfComparisonReport(
  docAName: string,
  docBName: string,
  result: PdfComparisonResult,
  options?: ComparePdfOptions
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const opts = { ...DEFAULT_COMPARE_OPTIONS, ...(options || {}) };
  const doc = await PDFDocument.create();
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const pageW = 595.28;
  const pageH = 841.89;
  const margin = 42;
  const contentW = pageW - margin * 2;

  let page = doc.addPage([pageW, pageH]);
  let cursorY = pageH - 48;

  const ensureSpace = (needed: number) => {
    if (cursorY - needed < 54) {
      page = doc.addPage([pageW, pageH]);
      page.drawRectangle({ x: 0, y: pageH - 4, width: pageW, height: 4, color: rgb(1, 0.333, 0) });
      cursorY = pageH - 46;
    }
  };

  // Top Brand Accent Bar + Report Title
  page.drawRectangle({ x: 0, y: pageH - 6, width: pageW, height: 6, color: rgb(1, 0.333, 0) });
  page.drawText("PDF COMPARISON REPORT", {
    x: margin,
    y: cursorY,
    size: 18,
    font: fontBold,
    color: rgb(0.06, 0.06, 0.08),
  });
  cursorY -= 16;

  const modeLabel =
    opts.mode === "text" ? "Text Only" : opts.mode === "visual" ? "Visual Only" : "Text + Visual";
  page.drawText(
    toWinAnsiSafe(
      `Generated by bg.tools  |  ${new Date().toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })}  |  Mode: ${modeLabel}`
    ),
    { x: margin, y: cursorY, size: 8.5, font: fontRegular, color: rgb(0.45, 0.47, 0.52) }
  );
  cursorY -= 20;

  // Document A vs Document B Metadata Box
  page.drawRectangle({
    x: margin,
    y: cursorY - 46,
    width: contentW,
    height: 48,
    color: rgb(0.97, 0.97, 0.98),
    borderColor: rgb(0.86, 0.88, 0.91),
    borderWidth: 0.75,
  });
  page.drawText(
    toWinAnsiSafe(`Original (A): ${docAName.slice(0, 68)}  (${result.pageCountA} page${result.pageCountA === 1 ? "" : "s"})`),
    {
      x: margin + 10,
      y: cursorY - 17,
      size: 9.5,
      font: fontBold,
      color: rgb(0.75, 0.14, 0.14),
    }
  );
  page.drawText(
    toWinAnsiSafe(`Revised  (B): ${docBName.slice(0, 68)}  (${result.pageCountB} page${result.pageCountB === 1 ? "" : "s"})`),
    {
      x: margin + 10,
      y: cursorY - 35,
      size: 9.5,
      font: fontBold,
      color: rgb(0.08, 0.5, 0.24),
    }
  );
  cursorY -= 62;

  // Executive Summary KPI Cards + Page Matrix Table
  if (opts.includeSummary !== false) {
    const stats = [
      { label: "OVERALL MATCH", value: `${result.overallSimilarityPercent}%`, color: rgb(1, 0.333, 0) },
      {
        label: "PAGES CHANGED",
        value: `${result.pagesChangedCount} / ${result.totalPagesCompared}`,
        color: rgb(0.08, 0.09, 0.12),
      },
      { label: "WORDS ADDED", value: `+${result.totalWordsAdded}`, color: rgb(0.08, 0.55, 0.25) },
      { label: "WORDS REMOVED", value: `-${result.totalWordsRemoved}`, color: rgb(0.8, 0.14, 0.14) },
    ];
    const cardW = (contentW - 18) / 4;
    stats.forEach((st, idx) => {
      const cx = margin + idx * (cardW + 6);
      page.drawRectangle({
        x: cx,
        y: cursorY - 44,
        width: cardW,
        height: 44,
        color: rgb(1, 1, 1),
        borderColor: rgb(0.86, 0.88, 0.91),
        borderWidth: 0.75,
      });
      page.drawText(st.label, {
        x: cx + 8,
        y: cursorY - 14,
        size: 7.2,
        font: fontBold,
        color: rgb(0.45, 0.48, 0.54),
      });
      page.drawText(st.value, {
        x: cx + 8,
        y: cursorY - 34,
        size: 14,
        font: fontBold,
        color: st.color,
      });
    });
    cursorY -= 58;

    // Compact Page Summary Matrix Table
    ensureSpace(36);
    page.drawText("PAGE-BY-PAGE OVERVIEW", {
      x: margin,
      y: cursorY,
      size: 9,
      font: fontBold,
      color: rgb(0.32, 0.35, 0.42),
    });
    cursorY -= 14;

    // Table header
    page.drawRectangle({
      x: margin,
      y: cursorY - 16,
      width: contentW,
      height: 18,
      color: rgb(0.09, 0.1, 0.13),
    });
    const cols = [
      { label: "PAGE", x: margin + 8 },
      { label: "STATUS", x: margin + 62 },
      { label: "TEXT MATCH", x: margin + 178 },
      { label: "CHANGES", x: margin + 258 },
      { label: "ADDED / REMOVED", x: margin + 332 },
      { label: "VISUAL DELTA", x: margin + 436 },
    ];
    for (const c of cols) {
      page.drawText(c.label, {
        x: c.x,
        y: cursorY - 11,
        size: 7.5,
        font: fontBold,
        color: rgb(1, 1, 1),
      });
    }
    cursorY -= 18;

    const pagesList = result.pages || [];
    for (let i = 0; i < pagesList.length; i++) {
      const pg = pagesList[i]!;
      const pgChanges = getSafePageChanges(pg, opts);
      ensureSpace(18);
      if (i % 2 === 1) {
        page.drawRectangle({
          x: margin,
          y: cursorY - 15,
          width: contentW,
          height: 16,
          color: rgb(0.97, 0.97, 0.98),
        });
      }
      const statusLabel =
        pg.status === "identical"
          ? "Identical"
          : pg.status === "only-in-a"
            ? "Removed Page"
            : pg.status === "only-in-b"
              ? "Added Page"
              : "Changed";
      const statusColor =
        pg.status === "identical" ? rgb(0.08, 0.52, 0.24) : rgb(0.9, 0.3, 0.0);

      page.drawText(`Page ${pg.pageNumber}`, {
        x: cols[0]!.x,
        y: cursorY - 11,
        size: 8.5,
        font: fontBold,
        color: rgb(0.1, 0.1, 0.14),
      });
      page.drawText(statusLabel, {
        x: cols[1]!.x,
        y: cursorY - 11,
        size: 8.5,
        font: fontBold,
        color: statusColor,
      });
      page.drawText(`${pg.textSimilarityPercent}%`, {
        x: cols[2]!.x,
        y: cursorY - 11,
        size: 8.5,
        font: fontRegular,
        color: rgb(0.2, 0.22, 0.26),
      });
      page.drawText(`${pgChanges.length} item${pgChanges.length === 1 ? "" : "s"}`, {
        x: cols[3]!.x,
        y: cursorY - 11,
        size: 8.5,
        font: fontRegular,
        color: rgb(0.2, 0.22, 0.26),
      });
      page.drawText(`+${pg.wordsAdded} / -${pg.wordsRemoved}`, {
        x: cols[4]!.x,
        y: cursorY - 11,
        size: 8.5,
        font: fontBold,
        color: rgb(0.15, 0.18, 0.22),
      });
      page.drawText(
        pg.visualDiffPercent !== null ? `${pg.visualDiffPercent}%` : "N/A",
        {
          x: cols[5]!.x,
          y: cursorY - 11,
          size: 8.5,
          font: fontRegular,
          color: rgb(0.2, 0.22, 0.26),
        }
      );
      cursorY -= 16;
    }
    cursorY -= 16;
  }

  // Detailed Per-Page Breakdown
  for (const pg of result.pages || []) {
    const pgChanges = getSafePageChanges(pg, opts);
    ensureSpace(80);

    const statusBadge =
      pg.status === "identical"
        ? "IDENTICAL"
        : pg.status === "only-in-a"
          ? "REMOVED PAGE (ONLY IN DOC A)"
          : pg.status === "only-in-b"
            ? "ADDED PAGE (ONLY IN DOC B)"
            : `CHANGED (${pgChanges.length} change${pgChanges.length === 1 ? "" : "s"}, +${pg.wordsAdded} / -${pg.wordsRemoved} words)`;

    const badgeColor =
      pg.status === "identical" ? rgb(0.08, 0.55, 0.25) : rgb(0.95, 0.32, 0);

    page.drawLine({
      start: { x: margin, y: cursorY },
      end: { x: pageW - margin, y: cursorY },
      thickness: 1,
      color: rgb(0.84, 0.86, 0.9),
    });
    cursorY -= 17;

    page.drawText(`Page ${pg.pageNumber}`, {
      x: margin,
      y: cursorY,
      size: 12,
      font: fontBold,
      color: rgb(0.06, 0.06, 0.08),
    });
    page.drawText(
      toWinAnsiSafe(
        `${statusBadge}${pg.visualDiffPercent !== null ? `  |  Visual: ${pg.visualDiffPercent}%` : ""}`
      ),
      {
        x: margin + 64,
        y: cursorY + 1,
        size: 9,
        font: fontBold,
        color: badgeColor,
      }
    );
    cursorY -= 18;

    // Structured Text Changes (Added / Removed / Modified — complete list, properly wrapped!)
    if (opts.includeTextDiffs !== false && pg.status !== "identical") {
      if (pgChanges.length === 0) {
        ensureSpace(20);
        page.drawText(
          "Visual or layout differences detected on this page (no selectable text token changes).",
          {
            x: margin + 6,
            y: cursorY,
            size: 8.8,
            font: fontRegular,
            color: rgb(0.45, 0.47, 0.52),
          }
        );
        cursorY -= 16;
      } else {
        for (const ch of pgChanges) {
          const tagLabel =
            ch.kind === "modified" ? "MODIFIED" : ch.kind === "added" ? "ADDED" : "REMOVED";
          const accent =
            ch.kind === "modified"
              ? rgb(0.95, 0.34, 0)
              : ch.kind === "added"
                ? rgb(0.08, 0.54, 0.25)
                : rgb(0.78, 0.14, 0.14);
          const bgTint =
            ch.kind === "modified"
              ? rgb(1, 0.97, 0.94)
              : ch.kind === "added"
                ? rgb(0.94, 0.99, 0.95)
                : rgb(0.99, 0.95, 0.95);

          const beforeLines =
            ch.textA && (ch.kind === "removed" || ch.kind === "modified")
              ? wrapReportLines(
                  `${ch.kind === "modified" ? "Before (A): " : "- "}${ch.textA}`,
                  fontRegular,
                  8.6,
                  contentW - 22
                )
              : [];
          const afterLines =
            ch.textB && (ch.kind === "added" || ch.kind === "modified")
              ? wrapReportLines(
                  `${ch.kind === "modified" ? "After  (B): " : "+ "}${ch.textB}`,
                  fontRegular,
                  8.6,
                  contentW - 22
                )
              : [];

          const totalLines = beforeLines.length + afterLines.length;
          const cardH = 18 + totalLines * 12 + (beforeLines.length > 0 && afterLines.length > 0 ? 4 : 0);
          ensureSpace(Math.min(cardH + 8, 220));

          // Draw compact block container when it fits on current page
          if (cursorY - cardH >= 54) {
            page.drawRectangle({
              x: margin + 2,
              y: cursorY - cardH + 6,
              width: contentW - 4,
              height: cardH,
              color: bgTint,
              borderColor: rgb(0.88, 0.89, 0.92),
              borderWidth: 0.5,
            });
            page.drawRectangle({
              x: margin + 2,
              y: cursorY - cardH + 6,
              width: 3,
              height: cardH,
              color: accent,
            });
          }

          page.drawText(tagLabel, {
            x: margin + 10,
            y: cursorY - 6,
            size: 7.5,
            font: fontBold,
            color: accent,
          });
          cursorY -= 17;

          for (const bl of beforeLines) {
            ensureSpace(14);
            page.drawText(bl, {
              x: margin + 10,
              y: cursorY,
              size: 8.6,
              font: fontRegular,
              color: rgb(0.72, 0.12, 0.12),
            });
            cursorY -= 12;
          }
          if (beforeLines.length > 0 && afterLines.length > 0) {
            cursorY -= 3;
          }
          for (const al of afterLines) {
            ensureSpace(14);
            page.drawText(al, {
              x: margin + 10,
              y: cursorY,
              size: 8.6,
              font: fontRegular,
              color: rgb(0.06, 0.48, 0.22),
            });
            cursorY -= 12;
          }
          cursorY -= 7;
        }
      }
    }

    // Visual Comparison Strip (Original A | Revised B | Visual Diff Heatmap)
    if (
      opts.includeVisualSnapshots !== false &&
      pg.status !== "identical" &&
      (pg.visualDiffOverlayUrl || pg.imageUrlA || pg.imageUrlB)
    ) {
      try {
        const panels: Array<{ label: string; url: string; color: ReturnType<typeof rgb> }> = [];
        if (pg.imageUrlA) panels.push({ label: "Original (Doc A)", url: pg.imageUrlA, color: rgb(0.75, 0.14, 0.14) });
        if (pg.imageUrlB) panels.push({ label: "Revised (Doc B)", url: pg.imageUrlB, color: rgb(0.08, 0.5, 0.24) });
        if (pg.visualDiffOverlayUrl) {
          panels.push({ label: "Visual Diff Heatmap", url: pg.visualDiffOverlayUrl, color: rgb(0.95, 0.34, 0) });
        }

        if (panels.length > 0) {
          const gap = 8;
          const colW = (contentW - gap * (panels.length - 1)) / panels.length;
          const maxH = 215;

          const embeddedList = await Promise.all(
            panels.map(async (p) => {
              const { bytes, isPng } = dataUrlToBytes(p.url);
              const img = isPng ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
              const scale = Math.min(colW / Math.max(1, img.width), maxH / Math.max(1, img.height));
              return { ...p, img, drawW: img.width * scale, drawH: img.height * scale };
            })
          );

          const rowH = Math.max(...embeddedList.map((e) => e.drawH));
          ensureSpace(rowH + 34);

          embeddedList.forEach((item, idx) => {
            const x = margin + idx * (colW + gap);
            page.drawText(item.label, {
              x,
              y: cursorY,
              size: 7.8,
              font: fontBold,
              color: item.color,
            });
            const imgTop = cursorY - 6;
            page.drawImage(item.img, {
              x,
              y: imgTop - item.drawH,
              width: item.drawW,
              height: item.drawH,
            });
            page.drawRectangle({
              x,
              y: imgTop - item.drawH,
              width: item.drawW,
              height: item.drawH,
              borderColor: rgb(0.82, 0.84, 0.88),
              borderWidth: 0.75,
            });
          });

          cursorY -= rowH + 16;
          page.drawText("Heatmap Legend: Green = Added  |  Red = Removed  |  Orange = Modified / Shifted", {
            x: margin,
            y: cursorY,
            size: 7.5,
            font: fontRegular,
            color: rgb(0.45, 0.48, 0.54),
          });
          cursorY -= 14;
        }
      } catch {
        // skip visual snapshot if embedding fails
      }
    }

    cursorY -= 6;
  }

  // Stamp clean page footers across all report pages
  const reportPages = doc.getPages();
  const totalReportPages = reportPages.length;
  reportPages.forEach((rp, idx) => {
    rp.drawLine({
      start: { x: margin, y: 34 },
      end: { x: pageW - margin, y: 34 },
      thickness: 0.5,
      color: rgb(0.86, 0.88, 0.91),
    });
    rp.drawText("bg.tools — PDF Comparison Report", {
      x: margin,
      y: 22,
      size: 7.5,
      font: fontRegular,
      color: rgb(0.5, 0.52, 0.57),
    });
    const pStr = `Page ${idx + 1} of ${totalReportPages}`;
    const pW = fontBold.widthOfTextAtSize(pStr, 7.5);
    rp.drawText(pStr, {
      x: pageW - margin - pW,
      y: 22,
      size: 7.5,
      font: fontBold,
      color: rgb(0.35, 0.38, 0.44),
    });
  });

  const pdfBytes = await doc.save({ useObjectStreams: true });
  return { pdfBytes, pageCount: totalReportPages };
}
