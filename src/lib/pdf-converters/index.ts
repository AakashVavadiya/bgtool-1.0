// Main dispatcher & exports for all 18 PDF-to-X converters.
import { convertPdfToDocx, convertPdfToPptx, convertPdfToXlsx } from "./office-ooxml";
import { convertPdfToOdp, convertPdfToOds, convertPdfToOdt } from "./opendocument";
import {
  convertPdfToEpub,
  convertPdfToHtml,
  convertPdfToMarkdown,
  convertPdfToRtf,
  convertPdfToText,
} from "./web-ebook-text";
import {
  buildMinimalSrgbIccProfile,
  compressPackBitsRow,
  convertPdfToPdfA,
  convertPdfToJpg,
  convertPdfToPng,
  convertPdfToSvg,
  convertPdfToTiff,
  encodeMultiPageTiff,
} from "./archival-image";
import {
  PDF_CONVERTER_REGISTRY,
  isPdfConverterSlug,
  type ConvertedBatchItem,
  type ConversionPreviewKind,
  type PdfConversionOptions,
  type PdfConversionResult,
  type PdfConverterMeta,
  type PdfConverterSlug,
  type PreviewSpreadsheetSheet,
} from "./types";

export {
  PDF_CONVERTER_REGISTRY,
  isPdfConverterSlug,
  convertPdfToDocx,
  convertPdfToXlsx,
  convertPdfToPptx,
  convertPdfToOdt,
  convertPdfToOds,
  convertPdfToOdp,
  convertPdfToHtml,
  convertPdfToText,
  convertPdfToMarkdown,
  convertPdfToEpub,
  convertPdfToRtf,
  convertPdfToPdfA,
  convertPdfToJpg,
  convertPdfToPng,
  convertPdfToSvg,
  convertPdfToTiff,
  buildMinimalSrgbIccProfile,
  compressPackBitsRow,
  encodeMultiPageTiff,
  type ConvertedBatchItem,
  type ConversionPreviewKind,
  type PdfConversionOptions,
  type PdfConversionResult,
  type PdfConverterMeta,
  type PdfConverterSlug,
  type PreviewSpreadsheetSheet,
};

/**
 * Convert a PDF ArrayBuffer to any of the 18 supported target formats by tool slug.
 */
export async function convertPdfBySlug(
  slug: PdfConverterSlug,
  buffer: ArrayBuffer,
  baseName: string,
  options: PdfConversionOptions = {}
): Promise<PdfConversionResult> {
  const safeBase = (baseName || "document").replace(/\.pdf$/i, "").trim() || "document";

  switch (slug) {
    case "pdf-to-word":
    case "pdf-to-docx":
      return convertPdfToDocx(buffer, safeBase, options);

    case "pdf-to-excel":
    case "pdf-to-xlsx":
      return convertPdfToXlsx(buffer, safeBase, options);

    case "pdf-to-powerpoint":
    case "pdf-to-pptx":
      return convertPdfToPptx(buffer, safeBase, options);

    case "pdf-to-html":
      return convertPdfToHtml(buffer, safeBase, options);

    case "pdf-to-text":
      return convertPdfToText(buffer, safeBase, options);

    case "pdf-to-markdown":
      return convertPdfToMarkdown(buffer, safeBase, options);

    case "pdf-to-epub":
      return convertPdfToEpub(buffer, safeBase, options);

    case "pdf-to-pdfa":
      return convertPdfToPdfA(buffer, safeBase, options);

    case "pdf-to-jpg":
      return convertPdfToJpg(buffer, safeBase, options);

    case "pdf-to-png":
      return convertPdfToPng(buffer, safeBase, options);

    case "pdf-to-svg":
      return convertPdfToSvg(buffer, safeBase, options);

    case "pdf-to-tiff":
      return convertPdfToTiff(buffer, safeBase, options);

    case "pdf-to-odt":
      return convertPdfToOdt(buffer, safeBase, options);

    case "pdf-to-ods":
      return convertPdfToOds(buffer, safeBase, options);

    case "pdf-to-odp":
      return convertPdfToOdp(buffer, safeBase, options);

    case "pdf-to-rtf":
      return convertPdfToRtf(buffer, safeBase, options);
  }
}
