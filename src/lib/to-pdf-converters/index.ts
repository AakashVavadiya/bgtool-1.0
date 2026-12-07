// Universal dispatcher for PDF OCR and all 23+ X-to-PDF converters.
import { convertMultiFormatImagesToPdf, decodeMultiPageTiff, encodeRgbaToPngBytes } from "./image-decoders";
import {
  convertDocxOrDocToPdf,
  convertEpubToPdf,
  convertMarkdownToPdf,
  convertOdgToPdf,
  convertOdpToPdf,
  convertOdsToPdf,
  convertOdtToPdf,
  convertPptxOrPptToPdf,
  convertPubToPdf,
  convertRtfToPdf,
  convertTextOrTexToPdf,
  convertXlsxOrXlsToPdf,
} from "./document-converters";
import { runPdfOcrToSearchablePdf } from "./pdf-ocr";
import {
  TO_PDF_TOOL_REGISTRY,
  isToPdfToolSlug,
  type ToPdfConversionResult,
  type ToPdfOptions,
  type ToPdfToolMeta,
  type ToPdfToolSlug,
} from "./types";

export {
  TO_PDF_TOOL_REGISTRY,
  isToPdfToolSlug,
  convertMultiFormatImagesToPdf,
  decodeMultiPageTiff,
  encodeRgbaToPngBytes,
  convertDocxOrDocToPdf,
  convertXlsxOrXlsToPdf,
  convertPptxOrPptToPdf,
  convertOdtToPdf,
  convertOdgToPdf,
  convertOdsToPdf,
  convertOdpToPdf,
  convertRtfToPdf,
  convertEpubToPdf,
  convertMarkdownToPdf,
  convertTextOrTexToPdf,
  convertPubToPdf,
  runPdfOcrToSearchablePdf,
  type ToPdfConversionResult,
  type ToPdfOptions,
  type ToPdfToolMeta,
  type ToPdfToolSlug,
};

/**
 * Convert uploaded file(s) to PDF based on the active tool slug (or auto-detect by file extension for convert-to-pdf).
 */
export async function convertToPdfBySlug(
  slug: ToPdfToolSlug,
  files: { buffer: ArrayBuffer; name: string; type: string }[],
  options: ToPdfOptions = {}
): Promise<ToPdfConversionResult> {
  if (!files || files.length === 0) {
    throw new Error("Please upload at least one file first.");
  }

  const primary = files[0]!;
  const baseName = primary.name.replace(/\.[^.]+$/, "").trim() || "document";

  // Smart auto-dispatch for universal "convert-to-pdf"
  if (slug === "convert-to-pdf") {
    const ext = (primary.name.split(".").pop() || "").toLowerCase();
    const isImageMime = (primary.type || "").toLowerCase().startsWith("image/");
    if (
      isImageMime ||
      [
        "png",
        "jpg",
        "jpeg",
        "jfif",
        "webp",
        "gif",
        "avif",
        "ico",
        "heic",
        "heif",
        "svg",
        "tif",
        "tiff",
        "bmp",
      ].includes(ext)
    ) {
      return convertMultiFormatImagesToPdf(files, baseName, options);
    }
    if (ext === "docx" || ext === "doc") return convertDocxOrDocToPdf(primary.buffer, baseName, options);
    if (ext === "xlsx" || ext === "xls" || ext === "csv" || ext === "tsv") return convertXlsxOrXlsToPdf(primary.buffer, baseName, options);
    if (ext === "pptx" || ext === "ppt") return convertPptxOrPptToPdf(primary.buffer, baseName, options);
    if (ext === "odt") return convertOdtToPdf(primary.buffer, baseName, options);
    if (ext === "odg") return convertOdgToPdf(primary.buffer, baseName);
    if (ext === "ods") return convertOdsToPdf(primary.buffer, baseName, options);
    if (ext === "odp") return convertOdpToPdf(primary.buffer, baseName, options);
    if (ext === "rtf") return convertRtfToPdf(primary.buffer, baseName, options);
    if (ext === "epub") return convertEpubToPdf(primary.buffer, baseName, options);
    if (ext === "md" || ext === "markdown") return convertMarkdownToPdf(primary.buffer, baseName, options);
    if (ext === "pub") return convertPubToPdf(primary.buffer, baseName, options);
    return convertTextOrTexToPdf(primary.buffer, baseName, primary.name, options);
  }

  switch (slug) {
    case "pdf-ocr":
      return runPdfOcrToSearchablePdf(primary.buffer, baseName, options);

    case "word-to-pdf":
    case "docx-to-pdf":
    case "doc-to-pdf":
      return convertDocxOrDocToPdf(primary.buffer, baseName, options);

    case "excel-to-pdf":
    case "xlsx-to-pdf":
    case "xls-to-pdf":
      return convertXlsxOrXlsToPdf(primary.buffer, baseName, options);

    case "powerpoint-to-pdf":
    case "pptx-to-pdf":
    case "ppt-to-pdf":
      return convertPptxOrPptToPdf(primary.buffer, baseName, options);

    case "png-to-pdf":
    case "webp-to-pdf":
    case "heic-to-pdf":
    case "svg-to-pdf":
    case "tiff-to-pdf":
    case "jpg-to-pdf":
    case "image-to-pdf":
    case "images-to-pdf":
      return convertMultiFormatImagesToPdf(files, baseName, options);

    case "odt-to-pdf":
      return convertOdtToPdf(primary.buffer, baseName, options);

    case "odg-to-pdf":
      return convertOdgToPdf(primary.buffer, baseName);

    case "ods-to-pdf":
      return convertOdsToPdf(primary.buffer, baseName, options);

    case "odp-to-pdf":
      return convertOdpToPdf(primary.buffer, baseName, options);

    case "text-to-pdf":
      return convertTextOrTexToPdf(primary.buffer, baseName, primary.name, options);

    case "rtf-to-pdf":
      return convertRtfToPdf(primary.buffer, baseName, options);

    case "epub-to-pdf":
      return convertEpubToPdf(primary.buffer, baseName, options);

    case "markdown-to-pdf":
      return convertMarkdownToPdf(primary.buffer, baseName, options);

    case "pub-to-pdf":
    case "publisher-to-pdf":
      return convertPubToPdf(primary.buffer, baseName, options);
  }
}
