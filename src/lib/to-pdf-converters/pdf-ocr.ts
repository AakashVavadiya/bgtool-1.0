// Real Tesseract.js PDF OCR Text Extraction Engine:
// Renders scanned PDF pages at crisp DPI, recognizes text via Tesseract.js,
// and outputs ONLY clean UTF-8 extracted plain text (.txt) — no PDF file generated.
import { renderPdfPagesToBitmaps } from "@/lib/pdf-converters/extract";
import type { ToPdfConversionResult, ToPdfOptions } from "./types";

const utf8Encoder = new TextEncoder();

/**
 * Run real Tesseract.js OCR across every page of a PDF and extract ONLY clean plain text (.txt).
 */
export async function runPdfOcrToSearchablePdf(
  buffer: ArrayBuffer,
  baseName: string,
  options: ToPdfOptions = {}
): Promise<ToPdfConversionResult> {
  const dpi = options.ocrDpi || 200;
  const lang = options.ocrLanguage || "eng";
  const onProgress = options.onProgress;

  onProgress?.(5, "Rendering PDF pages for OCR...");
  const { rendered } = await renderPdfPagesToBitmaps(buffer, {
    dpi,
    format: "png",
  });

  if (rendered.length === 0) {
    throw new Error("Could not render any pages from the uploaded PDF.");
  }

  onProgress?.(12, `Loading Tesseract OCR engine (${lang})...`);
  const Tesseract = await import("tesseract.js");
  const worker = await Tesseract.createWorker(lang, 1, {
    logger: (m: any) => {
      if (onProgress && m?.status === "loading language traineddata" && typeof m.progress === "number") {
        onProgress(12 + Math.round(m.progress * 10), `Downloading OCR language data (${lang})...`);
      }
    },
  });

  const pageTextChunks: string[] = [];
  let totalWords = 0;
  let confSum = 0;
  let confCount = 0;

  try {
    try {
      await worker.setParameters({ preserve_interword_spaces: "1" });
    } catch {
      // Optional parameter
    }

    for (let idx = 0; idx < rendered.length; idx++) {
      const r = rendered[idx]!;
      const pct = 22 + Math.round((idx / Math.max(1, rendered.length)) * 72);
      onProgress?.(pct, `Recognizing text on Page ${r.pageNumber} of ${rendered.length}...`);

      const res = await worker.recognize(
        r.dataUrl,
        {},
        { text: true, tsv: false, blocks: false, hocr: false }
      );

      const pageText = String(res?.data?.text || "")
        .replace(/\r\n/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
      const pageConf = typeof res?.data?.confidence === "number" ? res.data.confidence : 0;
      if (pageConf > 0) {
        confSum += pageConf;
        confCount++;
      }

      if (pageText) {
        totalWords += pageText.split(/\s+/).filter(Boolean).length;
      }

      if (rendered.length > 1) {
        pageTextChunks.push(
          `========== Page ${r.pageNumber} of ${rendered.length} ==========\n${pageText || "(No text detected on this page)"}`
        );
      } else {
        pageTextChunks.push(pageText || "(No text detected on this page)");
      }
    }
  } finally {
    await worker.terminate().catch(() => {});
  }

  onProgress?.(100, "OCR text extraction complete!");

  const finalText = pageTextChunks.join("\n\n").trim() + "\n";
  const textBytes = utf8Encoder.encode(finalText);
  const avgConfidence = confCount > 0 ? Math.round(confSum / confCount) : 0;

  return {
    pdfBytes: textBytes,
    fileName: `${baseName}_ocr.txt`,
    pageCount: rendered.length,
    extractedText: finalText,
    stats: {
      words: totalWords,
      confidence: avgConfidence,
      sourceFormat: `OCR Text (${lang.toUpperCase()})`,
    },
  };
}
