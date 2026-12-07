// Shared types, slug registry, and format metadata for all 18 PDF-to-X converters.

export type PdfConverterSlug =
  | "pdf-to-word"
  | "pdf-to-docx"
  | "pdf-to-excel"
  | "pdf-to-xlsx"
  | "pdf-to-powerpoint"
  | "pdf-to-pptx"
  | "pdf-to-html"
  | "pdf-to-text"
  | "pdf-to-markdown"
  | "pdf-to-epub"
  | "pdf-to-pdfa"
  | "pdf-to-jpg"
  | "pdf-to-png"
  | "pdf-to-svg"
  | "pdf-to-tiff"
  | "pdf-to-odt"
  | "pdf-to-ods"
  | "pdf-to-odp"
  | "pdf-to-rtf";

export interface PdfConverterMeta {
  slug: PdfConverterSlug;
  label: string;
  shortExt: string;
  extension: string;
  mimeType: string;
  category: "document" | "spreadsheet" | "presentation" | "web-text" | "ebook" | "archival" | "image";
  buttonLabel: string;
  description: string;
  supportsLayoutMode?: boolean;
  supportsSheetMode?: boolean;
  supportsDpi?: boolean;
  supportsImageQuality?: boolean;
  supportsTransparentBg?: boolean;
  supportsSvgMode?: boolean;
  supportsTiffOptions?: boolean;
  supportsPdfAStandard?: boolean;
  supportsPageHeaders?: boolean;
}

export const PDF_CONVERTER_REGISTRY: Record<PdfConverterSlug, PdfConverterMeta> = {
  "pdf-to-word": {
    slug: "pdf-to-word",
    label: "Microsoft Word (DOCX)",
    shortExt: "DOCX",
    extension: "docx",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    category: "document",
    buttonLabel: "Convert to Word (.docx)",
    description: "Editable Office Open XML Word document with headings, paragraphs, tables & visual fallback.",
    supportsLayoutMode: true,
  },
  "pdf-to-docx": {
    slug: "pdf-to-docx",
    label: "Word Document (DOCX)",
    shortExt: "DOCX",
    extension: "docx",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    category: "document",
    buttonLabel: "Convert to DOCX",
    description: "Editable Office Open XML .docx document compatible with Word, Google Docs & LibreOffice.",
    supportsLayoutMode: true,
  },
  "pdf-to-excel": {
    slug: "pdf-to-excel",
    label: "Microsoft Excel (XLSX)",
    shortExt: "XLSX",
    extension: "xlsx",
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    category: "spreadsheet",
    buttonLabel: "Convert to Excel (.xlsx)",
    description: "Structured Excel workbook with smart column clustering and true numeric cell types.",
    supportsSheetMode: true,
  },
  "pdf-to-xlsx": {
    slug: "pdf-to-xlsx",
    label: "Excel Workbook (XLSX)",
    shortExt: "XLSX",
    extension: "xlsx",
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    category: "spreadsheet",
    buttonLabel: "Convert to XLSX",
    description: "Spec-valid .xlsx spreadsheet with automatic table column alignment & numeric parsing.",
    supportsSheetMode: true,
  },
  "pdf-to-powerpoint": {
    slug: "pdf-to-powerpoint",
    label: "PowerPoint Deck (PPTX)",
    shortExt: "PPTX",
    extension: "pptx",
    mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    category: "presentation",
    buttonLabel: "Convert to PowerPoint (.pptx)",
    description: "Slide-by-slide PowerPoint presentation with editable text frames or exact visual slides.",
    supportsLayoutMode: true,
  },
  "pdf-to-pptx": {
    slug: "pdf-to-pptx",
    label: "PowerPoint Presentation (PPTX)",
    shortExt: "PPTX",
    extension: "pptx",
    mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    category: "presentation",
    buttonLabel: "Convert to PPTX",
    description: "OpenXML .pptx presentation matching original PDF aspect ratio and slide layout.",
    supportsLayoutMode: true,
  },
  "pdf-to-html": {
    slug: "pdf-to-html",
    label: "HTML5 Web Page (HTML)",
    shortExt: "HTML",
    extension: "html",
    mimeType: "text/html;charset=utf-8",
    category: "web-text",
    buttonLabel: "Convert to HTML",
    description: "Responsive self-contained HTML5 page with clean CSS, semantic headings, lists & tables.",
    supportsLayoutMode: true,
  },
  "pdf-to-text": {
    slug: "pdf-to-text",
    label: "Plain Text (TXT)",
    shortExt: "TXT",
    extension: "txt",
    mimeType: "text/plain;charset=utf-8",
    category: "web-text",
    buttonLabel: "Extract Text (.txt)",
    description: "Clean UTF-8 plain text preserving reading order, columns, and optional page markers.",
    supportsPageHeaders: true,
  },
  "pdf-to-markdown": {
    slug: "pdf-to-markdown",
    label: "GitHub Markdown (MD)",
    shortExt: "MD",
    extension: "md",
    mimeType: "text/markdown;charset=utf-8",
    category: "web-text",
    buttonLabel: "Convert to Markdown (.md)",
    description: "Clean GitHub-Flavored Markdown with headings, bullet lists, and pipe tables.",
    supportsPageHeaders: true,
  },
  "pdf-to-epub": {
    slug: "pdf-to-epub",
    label: "EPUB 3.0 E-Book (EPUB)",
    shortExt: "EPUB",
    extension: "epub",
    mimeType: "application/epub+zip",
    category: "ebook",
    buttonLabel: "Convert to EPUB",
    description: "Standard EPUB 3.0 e-book with TOC navigation for Kindle, Apple Books, Kobo & Calibre.",
    supportsLayoutMode: true,
  },
  "pdf-to-pdfa": {
    slug: "pdf-to-pdfa",
    label: "Archival PDF/A",
    shortExt: "PDF/A",
    extension: "pdf",
    mimeType: "application/pdf",
    category: "archival",
    buttonLabel: "Convert to PDF/A",
    description: "ISO 19005 archival PDF with embedded sRGB ICC OutputIntent and XMP pdfaid metadata.",
    supportsPdfAStandard: true,
  },
  "pdf-to-jpg": {
    slug: "pdf-to-jpg",
    label: "JPEG Image (JPG)",
    shortExt: "JPG",
    extension: "jpg",
    mimeType: "image/jpeg",
    category: "image",
    buttonLabel: "Convert to JPG",
    description: "Compact high-DPI JPEG rendering with adjustable quality & multi-page ZIP export.",
    supportsDpi: true,
    supportsImageQuality: true,
  },
  "pdf-to-png": {
    slug: "pdf-to-png",
    label: "Lossless PNG Image",
    shortExt: "PNG",
    extension: "png",
    mimeType: "image/png",
    category: "image",
    buttonLabel: "Convert to PNG",
    description: "High-DPI lossless PNG rendering with optional transparent background & multi-page ZIP.",
    supportsDpi: true,
    supportsTransparentBg: true,
  },
  "pdf-to-svg": {
    slug: "pdf-to-svg",
    label: "Scalable Vector (SVG)",
    shortExt: "SVG",
    extension: "svg",
    mimeType: "image/svg+xml;charset=utf-8",
    category: "image",
    buttonLabel: "Convert to SVG",
    description: "Standards-compliant SVG with exact visual fidelity or editable vector text & shapes.",
    supportsSvgMode: true,
    supportsDpi: true,
  },
  "pdf-to-tiff": {
    slug: "pdf-to-tiff",
    label: "Multi-Page TIFF",
    shortExt: "TIFF",
    extension: "tiff",
    mimeType: "image/tiff",
    category: "image",
    buttonLabel: "Convert to TIFF",
    description: "Baseline TIFF 6.0 archival container with linked multi-page IFDs and PackBits compression.",
    supportsDpi: true,
    supportsTiffOptions: true,
  },
  "pdf-to-odt": {
    slug: "pdf-to-odt",
    label: "OpenDocument Text (ODT)",
    shortExt: "ODT",
    extension: "odt",
    mimeType: "application/vnd.oasis.opendocument.text",
    category: "document",
    buttonLabel: "Convert to ODT",
    description: "OASIS OpenDocument Text (.odt) for LibreOffice Writer, OpenOffice & Google Docs.",
    supportsLayoutMode: true,
  },
  "pdf-to-ods": {
    slug: "pdf-to-ods",
    label: "OpenDocument Sheet (ODS)",
    shortExt: "ODS",
    extension: "ods",
    mimeType: "application/vnd.oasis.opendocument.spreadsheet",
    category: "spreadsheet",
    buttonLabel: "Convert to ODS",
    description: "OASIS OpenDocument Spreadsheet (.ods) with aligned columns & numeric values for Calc.",
    supportsSheetMode: true,
  },
  "pdf-to-odp": {
    slug: "pdf-to-odp",
    label: "OpenDocument Slides (ODP)",
    shortExt: "ODP",
    extension: "odp",
    mimeType: "application/vnd.oasis.opendocument.presentation",
    category: "presentation",
    buttonLabel: "Convert to ODP",
    description: "OASIS OpenDocument Presentation (.odp) with editable text boxes or visual slides for Impress.",
    supportsLayoutMode: true,
  },
  "pdf-to-rtf": {
    slug: "pdf-to-rtf",
    label: "Rich Text Format (RTF)",
    shortExt: "RTF",
    extension: "rtf",
    mimeType: "application/rtf",
    category: "document",
    buttonLabel: "Convert to RTF",
    description: "Universal Rich Text Format (.rtf) with Unicode support, headings, tables & page breaks.",
    supportsLayoutMode: true,
  },
};

export function isPdfConverterSlug(slug: string): slug is PdfConverterSlug {
  return Object.prototype.hasOwnProperty.call(PDF_CONVERTER_REGISTRY, slug);
}

export interface PdfConversionOptions {
  /** Layout strategy for DOCX/ODT/PPTX/ODP/HTML/EPUB/RTF */
  layoutMode?: "editable" | "exact-visual";
  /** Sheet organization for XLSX/ODS */
  sheetMode?: "per-page" | "single-sheet";
  /** Rendering resolution in DPI for JPG/PNG/TIFF/SVG/Visual modes */
  dpi?: 72 | 150 | 200 | 300;
  /** JPEG compression quality 50..100 */
  imageQuality?: number;
  /** PNG transparent background */
  transparentBg?: boolean;
  /** SVG output mode */
  svgMode?: "hybrid-exact" | "pure-vector-text";
  /** TIFF packing & compression */
  tiffMultiPage?: boolean;
  tiffCompression?: "packbits" | "none";
  tiffColorMode?: "rgb" | "grayscale";
  /** PDF/A archival conformance level */
  pdfAStandard?: "1b" | "2b" | "3b";
  /** Include page headers / YAML frontmatter in TXT/MD */
  includePageHeaders?: boolean | undefined;
  /** Optional 1-based page numbers subset */
  pageNumbers?: number[] | undefined;
}

export interface ConvertedBatchItem {
  id: string;
  name: string;
  size: number;
  pageCount: number;
  mimeType: string;
  extension: string;
  buffer: ArrayBuffer;
  blob: Blob;
  previewDataUrl?: string | undefined;
}

export type ConversionPreviewKind = "pdf" | "image" | "html" | "text" | "office-summary";

export interface PreviewSpreadsheetSheet {
  name: string;
  rows: string[][];
}

export interface PdfConversionResult {
  bytes: Uint8Array;
  fileName: string;
  mimeType: string;
  extension: string;
  formatLabel: string;
  pageCount: number;
  previewKind: ConversionPreviewKind;
  previewText?: string | undefined;
  previewHtml?: string | undefined;
  previewImageUrl?: string | undefined;
  previewSheets?: PreviewSpreadsheetSheet[] | undefined;
  batchItems?: ConvertedBatchItem[] | undefined;
  summaryStats?: {
    words?: number;
    tables?: number;
    slides?: number;
    sheets?: number;
    dpi?: number;
    standard?: string;
    mode?: string;
  };
}

/** Structured extraction types shared by all converters */
export interface ExtractedSpan {
  text: string;
  x: number;
  y: number; // Top-down Y from top of page in PDF points
  width: number;
  height: number;
  fontSize: number;
  fontName: string;
  isBold: boolean;
  isItalic: boolean;
}

export interface ExtractedLine {
  y: number;
  x: number;
  fontSize: number;
  isBold: boolean;
  isItalic: boolean;
  text: string;
  spans: ExtractedSpan[];
  cells: string[]; // Column-split cells if line has wide horizontal gaps
}

export interface ExtractedBlock {
  kind: "heading1" | "heading2" | "heading3" | "paragraph" | "list-item" | "table";
  text: string;
  fontSize: number;
  isBold?: boolean;
  isItalic?: boolean;
  rows?: string[][];
}

export interface ExtractedPdfPage {
  pageNumber: number;
  widthPt: number;
  heightPt: number;
  medianFontSize: number;
  lines: ExtractedLine[];
  blocks: ExtractedBlock[];
  tableRows: string[][]; // Full page grid with aligned columns (for XLSX/ODS)
  plainText: string;
  hasText: boolean;
}
