// Shared types, slug registry, and file-accept metadata for PDF OCR and all X-to-PDF converters.

export type ToPdfToolSlug =
  | "pdf-ocr"
  | "word-to-pdf"
  | "docx-to-pdf"
  | "doc-to-pdf"
  | "excel-to-pdf"
  | "xlsx-to-pdf"
  | "xls-to-pdf"
  | "powerpoint-to-pdf"
  | "pptx-to-pdf"
  | "ppt-to-pdf"
  | "png-to-pdf"
  | "webp-to-pdf"
  | "heic-to-pdf"
  | "svg-to-pdf"
  | "tiff-to-pdf"
  | "jpg-to-pdf"
  | "image-to-pdf"
  | "images-to-pdf"
  | "odt-to-pdf"
  | "odg-to-pdf"
  | "ods-to-pdf"
  | "odp-to-pdf"
  | "text-to-pdf"
  | "rtf-to-pdf"
  | "epub-to-pdf"
  | "markdown-to-pdf"
  | "pub-to-pdf"
  | "publisher-to-pdf"
  | "convert-to-pdf";

export interface ToPdfToolMeta {
  slug: ToPdfToolSlug;
  label: string;
  sourceBadge: string;
  accept: string;
  multiFile: boolean;
  uploadLabel: string;
  buttonLabel: string;
  description: string;
  kind: "ocr" | "image" | "document" | "spreadsheet" | "presentation" | "drawing" | "universal";
}

export const TO_PDF_TOOL_REGISTRY: Record<ToPdfToolSlug, ToPdfToolMeta> = {
  "pdf-ocr": {
    slug: "pdf-ocr",
    label: "PDF OCR (Extract Text)",
    sourceBadge: "OCR",
    accept: ".pdf,application/pdf",
    multiFile: false,
    uploadLabel: "Select Scanned PDF",
    buttonLabel: "Extract Text with OCR (.txt)",
    description: "Recognizes text on every scanned PDF page via Tesseract.js and outputs clean copyable plain text (.txt).",
    kind: "ocr",
  },
  "word-to-pdf": {
    slug: "word-to-pdf",
    label: "Word to PDF",
    sourceBadge: "WORD",
    accept: ".docx,.doc,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    multiFile: false,
    uploadLabel: "Select Word Document (.docx / .doc)",
    buttonLabel: "Convert Word to PDF",
    description: "Converts Word headings, paragraphs, lists, tables, and embedded images to clean PDF.",
    kind: "document",
  },
  "docx-to-pdf": {
    slug: "docx-to-pdf",
    label: "DOCX to PDF",
    sourceBadge: "DOCX",
    accept: ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    multiFile: false,
    uploadLabel: "Select DOCX File (.docx only)",
    buttonLabel: "Convert DOCX to PDF",
    description: "Parses modern Office Open XML (.docx) paragraphs, tables & images into paginated PDF.",
    kind: "document",
  },
  "doc-to-pdf": {
    slug: "doc-to-pdf",
    label: "DOC to PDF",
    sourceBadge: "DOC",
    accept: ".doc,.docx,.rtf,application/msword",
    multiFile: false,
    uploadLabel: "Select Legacy DOC File",
    buttonLabel: "Convert DOC to PDF",
    description: "Extracts legacy OLE2 Word 97-2003 (.doc) text streams and typesets a clean PDF.",
    kind: "document",
  },
  "excel-to-pdf": {
    slug: "excel-to-pdf",
    label: "Excel to PDF",
    sourceBadge: "EXCEL",
    accept: ".xlsx,.xls,.csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    multiFile: false,
    uploadLabel: "Select Excel Workbook (.xlsx / .xls)",
    buttonLabel: "Convert Excel to PDF",
    description: "Renders all Excel worksheets with auto-fitted columns, headers & grid borders to PDF.",
    kind: "spreadsheet",
  },
  "xlsx-to-pdf": {
    slug: "xlsx-to-pdf",
    label: "XLSX to PDF",
    sourceBadge: "XLSX",
    accept: ".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    multiFile: false,
    uploadLabel: "Select XLSX Spreadsheet (.xlsx only)",
    buttonLabel: "Convert XLSX to PDF",
    description: "Converts modern OOXML .xlsx spreadsheets into clean landscape or portrait PDF tables.",
    kind: "spreadsheet",
  },
  "xls-to-pdf": {
    slug: "xls-to-pdf",
    label: "XLS to PDF",
    sourceBadge: "XLS",
    accept: ".xls,.xlsx,.csv,application/vnd.ms-excel",
    multiFile: false,
    uploadLabel: "Select Legacy XLS Workbook",
    buttonLabel: "Convert XLS to PDF",
    description: "Parses legacy BIFF8 Excel 97-2003 (.xls) binary worksheets into structured PDF tables.",
    kind: "spreadsheet",
  },
  "powerpoint-to-pdf": {
    slug: "powerpoint-to-pdf",
    label: "PowerPoint to PDF",
    sourceBadge: "PPT",
    accept: ".pptx,.ppt,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation",
    multiFile: false,
    uploadLabel: "Select PowerPoint Deck (.pptx / .ppt)",
    buttonLabel: "Convert PowerPoint to PDF",
    description: "Converts presentation slides, titles, bullets & slide graphics into a widescreen PDF deck.",
    kind: "presentation",
  },
  "pptx-to-pdf": {
    slug: "pptx-to-pdf",
    label: "PPTX to PDF",
    sourceBadge: "PPTX",
    accept: ".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation",
    multiFile: false,
    uploadLabel: "Select PPTX Presentation (.pptx only)",
    buttonLabel: "Convert PPTX to PDF",
    description: "Renders modern OOXML .pptx slides at true aspect ratio with text & embedded media.",
    kind: "presentation",
  },
  "ppt-to-pdf": {
    slug: "ppt-to-pdf",
    label: "PPT to PDF",
    sourceBadge: "PPT",
    accept: ".ppt,.pptx,application/vnd.ms-powerpoint",
    multiFile: false,
    uploadLabel: "Select Legacy PPT Deck",
    buttonLabel: "Convert PPT to PDF",
    description: "Extracts legacy PowerPoint 97-2003 (.ppt) slides from OLE2 streams into a clean PDF deck.",
    kind: "presentation",
  },
  "png-to-pdf": {
    slug: "png-to-pdf",
    label: "PNG to PDF",
    sourceBadge: "PNG",
    accept: ".png,image/png",
    multiFile: true,
    uploadLabel: "Select PNG Images",
    buttonLabel: "Convert PNG to PDF",
    description: "Combines one or more lossless PNG images into a crisp, high-resolution PDF document.",
    kind: "image",
  },
  "webp-to-pdf": {
    slug: "webp-to-pdf",
    label: "WebP to PDF",
    sourceBadge: "WEBP",
    accept: ".webp,image/webp",
    multiFile: true,
    uploadLabel: "Select WebP Images",
    buttonLabel: "Convert WebP to PDF",
    description: "Decodes modern WebP images at full native resolution and packs them into a clean PDF.",
    kind: "image",
  },
  "heic-to-pdf": {
    slug: "heic-to-pdf",
    label: "HEIC to PDF",
    sourceBadge: "HEIC",
    accept: ".heic,.heif,image/heic,image/heif",
    multiFile: true,
    uploadLabel: "Select HEIC / HEIF Photos",
    buttonLabel: "Convert HEIC to PDF",
    description: "Converts Apple iPhone HEIC/HEIF photos into universal print-ready PDF pages.",
    kind: "image",
  },
  "svg-to-pdf": {
    slug: "svg-to-pdf",
    label: "SVG to PDF",
    sourceBadge: "SVG",
    accept: ".svg,image/svg+xml",
    multiFile: true,
    uploadLabel: "Select SVG Vector Files",
    buttonLabel: "Convert SVG to PDF",
    description: "Renders SVG graphics at ultra-sharp print resolution into accurately sized PDF pages.",
    kind: "image",
  },
  "tiff-to-pdf": {
    slug: "tiff-to-pdf",
    label: "TIFF to PDF",
    sourceBadge: "TIFF",
    accept: ".tif,.tiff,image/tiff",
    multiFile: true,
    uploadLabel: "Select TIFF Images",
    buttonLabel: "Convert TIFF to PDF",
    description: "Decodes single and multi-page Baseline TIFF (Uncompressed, PackBits, LZW) into PDF.",
    kind: "image",
  },
  "jpg-to-pdf": {
    slug: "jpg-to-pdf",
    label: "JPG to PDF",
    sourceBadge: "JPG",
    accept: ".jpg,.jpeg,image/jpeg",
    multiFile: true,
    uploadLabel: "Select JPG Images",
    buttonLabel: "Convert JPG to PDF",
    description: "Combines JPG/JPEG photos into a clean, print-ready PDF document.",
    kind: "image",
  },
  "image-to-pdf": {
    slug: "image-to-pdf",
    label: "Image to PDF",
    sourceBadge: "IMG",
    accept: ".jpg,.jpeg,.png,.webp,.heic,.heif,.svg,.tif,.tiff,.bmp,image/*",
    multiFile: true,
    uploadLabel: "Select Images",
    buttonLabel: "Convert Images to PDF",
    description: "Converts JPG, PNG, WebP, SVG, TIFF, and HEIC images into a unified PDF.",
    kind: "image",
  },
  "images-to-pdf": {
    slug: "images-to-pdf",
    label: "Images to PDF",
    sourceBadge: "IMG",
    accept: ".jpg,.jpeg,.png,.webp,.heic,.heif,.svg,.tif,.tiff,.bmp,image/*",
    multiFile: true,
    uploadLabel: "Select Images",
    buttonLabel: "Convert Images to PDF",
    description: "Combines multiple images of any format into one PDF document.",
    kind: "image",
  },
  "odt-to-pdf": {
    slug: "odt-to-pdf",
    label: "ODT to PDF",
    sourceBadge: "ODT",
    accept: ".odt,application/vnd.oasis.opendocument.text",
    multiFile: false,
    uploadLabel: "Select ODT Document",
    buttonLabel: "Convert ODT to PDF",
    description: "Converts LibreOffice / OpenOffice Writer (.odt) text, headings, tables & images to PDF.",
    kind: "document",
  },
  "odg-to-pdf": {
    slug: "odg-to-pdf",
    label: "ODG to PDF",
    sourceBadge: "ODG",
    accept: ".odg,application/vnd.oasis.opendocument.graphics",
    multiFile: false,
    uploadLabel: "Select ODG Drawing",
    buttonLabel: "Convert ODG to PDF",
    description: "Renders OpenDocument Graphics (.odg) shapes, diagrams, text frames & images to PDF.",
    kind: "drawing",
  },
  "ods-to-pdf": {
    slug: "ods-to-pdf",
    label: "ODS to PDF",
    sourceBadge: "ODS",
    accept: ".ods,application/vnd.oasis.opendocument.spreadsheet",
    multiFile: false,
    uploadLabel: "Select ODS Spreadsheet",
    buttonLabel: "Convert ODS to PDF",
    description: "Converts LibreOffice Calc (.ods) worksheets with aligned columns & headers to PDF.",
    kind: "spreadsheet",
  },
  "odp-to-pdf": {
    slug: "odp-to-pdf",
    label: "ODP to PDF",
    sourceBadge: "ODP",
    accept: ".odp,application/vnd.oasis.opendocument.presentation",
    multiFile: false,
    uploadLabel: "Select ODP Presentation",
    buttonLabel: "Convert ODP to PDF",
    description: "Converts LibreOffice Impress (.odp) presentation slides & graphics to PDF.",
    kind: "presentation",
  },
  "text-to-pdf": {
    slug: "text-to-pdf",
    label: "Text / TEX to PDF",
    sourceBadge: "TXT/TEX",
    accept: ".txt,.tex,.latex,.log,.csv,.json,.xml,text/plain",
    multiFile: false,
    uploadLabel: "Select Text or LaTeX (.txt / .tex)",
    buttonLabel: "Convert Text / TEX to PDF",
    description: "Typesets plain text (.txt) and LaTeX (.tex) source documents into clean paginated PDF.",
    kind: "document",
  },
  "rtf-to-pdf": {
    slug: "rtf-to-pdf",
    label: "RTF to PDF",
    sourceBadge: "RTF",
    accept: ".rtf,application/rtf,text/rtf",
    multiFile: false,
    uploadLabel: "Select RTF Document",
    buttonLabel: "Convert RTF to PDF",
    description: "Parses Rich Text Format (.rtf) headings, bold/italic runs, tables & Unicode into PDF.",
    kind: "document",
  },
  "epub-to-pdf": {
    slug: "epub-to-pdf",
    label: "EPUB to PDF",
    sourceBadge: "EPUB",
    accept: ".epub,application/epub+zip",
    multiFile: false,
    uploadLabel: "Select EPUB E-Book",
    buttonLabel: "Convert EPUB to PDF",
    description: "Extracts EPUB chapters in spine reading order with cover metadata & pagination to PDF.",
    kind: "document",
  },
  "markdown-to-pdf": {
    slug: "markdown-to-pdf",
    label: "Markdown to PDF",
    sourceBadge: "MD",
    accept: ".md,.markdown,.txt,text/markdown,text/plain",
    multiFile: false,
    uploadLabel: "Select Markdown (.md) File",
    buttonLabel: "Convert Markdown to PDF",
    description: "Renders GFM headings, tables, fenced code blocks, lists & quotes into a clean PDF.",
    kind: "document",
  },
  "pub-to-pdf": {
    slug: "pub-to-pdf",
    label: "PUB to PDF",
    sourceBadge: "PUB",
    accept: ".pub,application/x-mspublisher",
    multiFile: false,
    uploadLabel: "Select Publisher (.pub) File",
    buttonLabel: "Convert PUB to PDF",
    description: "Extracts Microsoft Publisher (.pub) OLE2 text frames & embedded images into PDF.",
    kind: "document",
  },
  "publisher-to-pdf": {
    slug: "publisher-to-pdf",
    label: "Publisher to PDF",
    sourceBadge: "PUB",
    accept: ".pub,application/x-mspublisher",
    multiFile: false,
    uploadLabel: "Select Publisher (.pub) File",
    buttonLabel: "Convert Publisher to PDF",
    description: "Converts Microsoft Publisher (.pub) documents and embedded assets to PDF.",
    kind: "document",
  },
  "convert-to-pdf": {
    slug: "convert-to-pdf",
    label: "Universal Convert to PDF",
    sourceBadge: "ANY",
    accept: ".docx,.doc,.xlsx,.xls,.pptx,.ppt,.odt,.odg,.ods,.odp,.rtf,.epub,.md,.txt,.tex,.pub,.png,.jpg,.jpeg,.webp,.svg,.tif,.tiff,.heic,.heif",
    multiFile: true,
    uploadLabel: "Select Any Office, Document, or Image File",
    buttonLabel: "Convert to PDF",
    description: "Auto-detects Office, OpenDocument, Markdown, RTF, EPUB, LaTeX & image files to PDF.",
    kind: "universal",
  },
};

export function isToPdfToolSlug(slug: string): slug is ToPdfToolSlug {
  return Object.prototype.hasOwnProperty.call(TO_PDF_TOOL_REGISTRY, slug);
}

export interface ToPdfOptions {
  pageSize?: "a4" | "letter" | "fit" | undefined;
  orientation?: "portrait" | "landscape" | "auto" | undefined;
  marginPt?: number | undefined;
  fontFamily?: "Helvetica" | "TimesRoman" | "Courier" | undefined;
  fontSize?: number | undefined;
  includePageNumbers?: boolean | undefined;
  /** OCR specific options */
  ocrLanguage?: string | undefined;
  ocrDpi?: 150 | 200 | 300 | undefined;
  /** Optional progress callback (used by PDF OCR) */
  onProgress?: ((percent: number, statusText: string) => void) | undefined;
}

export interface ToPdfConversionResult {
  pdfBytes: Uint8Array;
  fileName: string;
  pageCount: number;
  extractedText?: string | undefined;
  stats?: {
    words?: number | undefined;
    confidence?: number | undefined;
    sheets?: number | undefined;
    slides?: number | undefined;
    imagesEmbedded?: number | undefined;
    sourceFormat?: string | undefined;
  } | undefined;
}
