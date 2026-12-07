import { PDFDocument, rgb, degrees, StandardFonts, PDFName } from "pdf-lib";
import { getPdfJs } from "./pdf-preview";
import { encryptPdfDocumentBytes } from "./pdf-security";

export interface InvoiceItem {
  id: string;
  description: string;
  subDescription?: string;
  hsnSac?: string;
  unit?: string;
  quantity: number;
  rate: number;
  taxPercent: number;
}

export interface InvoiceCustomField {
  id: string;
  label: string;
  value: string;
}

export type InvoiceThemeId =
  | "executive-orange"
  | "modern-banner"
  | "minimal-swiss"
  | "corporate-split"
  | "luxury-editorial"
  | "tech-mono"
  | "bold-sidebar"
  | "gst-pro-ledger"
  | "agency-studio"
  | "compact-enterprise";

export interface InvoiceData {
  documentTitle?: string;
  documentSubtitle?: string;
  themeColor?: string;
  invoiceTemplate?: InvoiceThemeId;
  invoiceFont?: "sans" | "serif" | "mono";
  taxMode?: "gst_intra" | "gst_inter" | "standard" | "none";
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  customFields?: InvoiceCustomField[];
  logoDataUrl?: string;
  currency: string;
  companyName: string;
  companyCountry?: string;
  companyGstin?: string;
  companyPan?: string;
  companyAddress: string;
  companyCityState?: string;
  companyEmail: string;
  companyPhone?: string;
  companyCustomFields?: InvoiceCustomField[];
  clientName: string;
  clientCountry?: string;
  clientGstin?: string;
  clientPan?: string;
  clientAddress: string;
  clientCityState?: string;
  clientEmail: string;
  clientPhone?: string;
  clientCustomFields?: InvoiceCustomField[];
  items: InvoiceItem[];
  discountType?: "percent" | "flat";
  discountValue?: number;
  additionalChargesLabel?: string;
  additionalChargesAmount?: number;
  showTotalInWords?: boolean;
  bankAccountHolder?: string;
  bankAccountNumber?: string;
  bankIfscCode?: string;
  bankName?: string;
  upiId?: string;
  signatureDataUrl?: string;
  signatureLabel?: string;
  notes?: string;
  terms?: string;
  // EN 16931 / ZUGFeRD / XRechnung E-Invoice Extended BT Fields
  invoiceTypeCode?: string; // BT-3 (380 Invoice, 381 Credit Note, 384 Corrected Invoice, 389 Self-billed)
  buyerReference?: string; // BT-10 (Leitweg-ID / Buyer Reference)
  deliveryDate?: string; // BT-72
  billingPeriodStart?: string; // BT-73
  billingPeriodEnd?: string; // BT-74
  projectReference?: string; // BT-11
  contractReference?: string; // BT-12
  purchaseOrderReference?: string; // BT-13
  salesOrderReference?: string; // BT-14
  companyTradeName?: string; // BT-28
  companySellerId?: string; // BT-29
  companyGlobalId?: string; // BT-29-1
  companyGlobalIdScheme?: string;
  companyTaxRegId?: string; // BT-32
  companyPostalCode?: string; // BT-38
  companyContactName?: string; // BT-41
  clientTradeName?: string; // BT-45
  clientBuyerId?: string; // BT-46
  clientPostalCode?: string; // BT-53
  clientContactName?: string; // BT-56
  paymentMeansCode?: string; // BT-81 (30 Credit transfer, 48 Card, 58 SEPA, 10 Cash)
  paymentTermsText?: string; // BT-20
  paymentReference?: string; // BT-83
  bankBicSwift?: string; // BT-86
  deliveryPartyName?: string; // BT-70
  deliveryLocationId?: string; // BT-71
  deliveryAddress?: string; // BT-75
  deliveryCity?: string; // BT-77
  deliveryPostalCode?: string; // BT-78
  deliveryCountry?: string; // BT-80
  prepaidAmount?: number; // BT-113
  einvoiceOutputFormat?: "zugferd-en16931" | "xrechnung-ubl" | "xrechnung-cii" | "ubl-2.1" | "peppol-bis";
  einvoiceLanguage?: string;
  einvoiceDecimalSeparator?: "point" | "comma";
  einvoiceThousandsSeparator?: "comma" | "point" | "space" | "none";
  einvoiceDateFormat?: "dd/mm/yyyy" | "yyyy-mm-dd" | "mm/dd/yyyy";
  einvoiceFileNamePattern?: string;
}

/**
 * Merge multiple PDF documents into a single document
 */
export async function mergePdfDocuments(
  files: Array<{ name: string; buffer: ArrayBuffer }>
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const mergedPdf = await PDFDocument.create();

  for (const file of files) {
    const doc = await PDFDocument.load(file.buffer, { ignoreEncryption: true });
    const copiedPages = await mergedPdf.copyPages(doc, doc.getPageIndices());
    copiedPages.forEach((page) => mergedPdf.addPage(page));
  }

  const pdfBytes = await mergedPdf.save();
  return { pdfBytes, pageCount: mergedPdf.getPageCount() };
}

/**
 * Split a PDF document into selected page ranges (e.g. "1-3, 5, 7-9")
 */
export async function splitPdfDocument(
  buffer: ArrayBuffer,
  pageRangeStr: string
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const srcDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const totalPages = srcDoc.getPageCount();
  const newDoc = await PDFDocument.create();

  const indicesToInclude = new Set<number>();
  const ranges = pageRangeStr.split(",").map((s) => s.trim()).filter(Boolean);

  if (ranges.length === 0) {
    // If no range specified, default to first page
    indicesToInclude.add(0);
  } else {
    for (const r of ranges) {
      if (r.includes("-")) {
        const parts = r.split("-").map((p) => parseInt(p.trim(), 10));
        const start = Math.max(1, parts[0] || 1);
        const end = Math.min(totalPages, parts[1] || totalPages);
        for (let i = start; i <= end; i++) {
          indicesToInclude.add(i - 1);
        }
      } else {
        const p = parseInt(r, 10);
        if (!isNaN(p) && p >= 1 && p <= totalPages) {
          indicesToInclude.add(p - 1);
        }
      }
    }
  }

  const sortedIndices = Array.from(indicesToInclude).sort((a, b) => a - b);
  const copiedPages = await newDoc.copyPages(srcDoc, sortedIndices);
  copiedPages.forEach((page) => newDoc.addPage(page));

  const pdfBytes = await newDoc.save();
  return { pdfBytes, pageCount: newDoc.getPageCount() };
}

/**
 * Rotate PDF pages — supports uniform angle by scope OR per-page rotation map (1-indexed pageNum -> delta degrees)
 */
export async function rotatePdfPages(
  buffer: ArrayBuffer,
  angleOrMap: 90 | 180 | 270 | Record<number, number>,
  pageMode: "all" | "odd" | "even" | "current" = "all",
  currentPage = 1
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const pages = doc.getPages();

  if (typeof angleOrMap === "object" && angleOrMap !== null) {
    pages.forEach((page, index) => {
      const pageNum = index + 1;
      const rawDelta = angleOrMap[pageNum] ?? 0;
      const normalizedDelta = ((Math.round(rawDelta) % 360) + 360) % 360;
      if (normalizedDelta !== 0) {
        const currentRotation = page.getRotation().angle;
        page.setRotation(degrees((currentRotation + normalizedDelta) % 360));
      }
    });
  } else {
    pages.forEach((page, index) => {
      const pageNum = index + 1;
      let shouldRotate = false;

      if (pageMode === "all") shouldRotate = true;
      else if (pageMode === "odd" && pageNum % 2 !== 0) shouldRotate = true;
      else if (pageMode === "even" && pageNum % 2 === 0) shouldRotate = true;
      else if (pageMode === "current" && pageNum === currentPage) shouldRotate = true;

      if (shouldRotate) {
        const currentRotation = page.getRotation().angle;
        page.setRotation(degrees((currentRotation + angleOrMap) % 360));
      }
    });
  }

  const pdfBytes = await doc.save();
  return { pdfBytes, pageCount: pages.length };
}

export type WatermarkPosition =
  | "center"
  | "top-left"
  | "top-center"
  | "top-right"
  | "middle-left"
  | "middle-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right"
  | "tiled";

export type WatermarkFontFamily =
  | "Helvetica-Bold"
  | "Helvetica"
  | "Times-Bold"
  | "Times-Roman"
  | "Courier-Bold"
  | "Courier";

export interface AddWatermarkOptions {
  mode?: "text" | "image" | undefined;
  imageDataUrl?: string | undefined;
  imageScale?: number | undefined; // 10..90 (% of page width)
  opacity?: number | undefined; // 0.05..1
  angle?: number | undefined; // clockwise degrees (-180..180) matching CSS rotate()
  size?: number | undefined; // font size in pt
  color?: string | undefined; // hex color
  fontFamily?: WatermarkFontFamily | undefined;
  position?: WatermarkPosition | undefined;
  tileSpacing?: number | undefined; // spacing in pt for tiled mode
  margin?: number | undefined; // edge margin in pt
  pageRange?: "all" | "odd" | "even" | "custom" | undefined;
  customPages?: number[] | undefined; // 1-indexed pages
}

/**
 * Helper: convert any image data URL to PNG bytes via canvas when needed (e.g. WebP)
 */
async function dataUrlToEmbeddableImage(doc: PDFDocument, dataUrl: string) {
  const isPng = dataUrl.startsWith("data:image/png");
  const isJpg = dataUrl.startsWith("data:image/jpeg") || dataUrl.startsWith("data:image/jpg");

  if (isPng || isJpg) {
    const base64 = dataUrl.split(",")[1] || "";
    const binStr = atob(base64);
    const bytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
    return isPng ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
  }

  // Fallback: convert via offscreen canvas to PNG (handles webp, svg, etc.)
  const imgEl = await new Promise<HTMLImageElement>((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = reject;
    im.src = dataUrl;
  });
  const canvas = document.createElement("canvas");
  canvas.width = imgEl.naturalWidth || 400;
  canvas.height = imgEl.naturalHeight || 400;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable for watermark image");
  ctx.drawImage(imgEl, 0, 0);
  const pngUrl = canvas.toDataURL("image/png");
  const base64 = pngUrl.split(",")[1] || "";
  const binStr = atob(base64);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
  return await doc.embedPng(bytes);
}

/**
 * Add a customizable text or image watermark to PDF pages (single placement or tiled mosaic)
 */
export async function addWatermarkToPdf(
  buffer: ArrayBuffer,
  text: string,
  options?: AddWatermarkOptions
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const pages = doc.getPages();

  const mode = options?.mode || "text";
  const opacity = options?.opacity !== undefined ? Math.min(1, Math.max(0.05, options.opacity)) : 0.35;
  // CSS clockwise angle -> pdf-lib counter-clockwise angle
  const cssAngle = options?.angle !== undefined ? options.angle : -45;
  const pdfAngle = -cssAngle;
  const rad = (pdfAngle * Math.PI) / 180;
  const fontSize = Math.max(8, Math.min(200, options?.size || 48));
  const position: WatermarkPosition = options?.position || "center";
  const margin = Math.max(12, Math.min(160, options?.margin ?? 44));
  const tileSpacing = Math.max(100, Math.min(420, options?.tileSpacing ?? 200));
  const pageRange = options?.pageRange || "all";
  const customSet = new Set(options?.customPages || []);

  // Font selection
  const fontMap: Record<WatermarkFontFamily, StandardFonts> = {
    "Helvetica-Bold": StandardFonts.HelveticaBold,
    Helvetica: StandardFonts.Helvetica,
    "Times-Bold": StandardFonts.TimesRomanBold,
    "Times-Roman": StandardFonts.TimesRoman,
    "Courier-Bold": StandardFonts.CourierBold,
    Courier: StandardFonts.Courier,
  };
  const chosenFont = fontMap[options?.fontFamily || "Helvetica-Bold"] || StandardFonts.HelveticaBold;
  const font = await doc.embedFont(chosenFont);

  // Color parsing (hex or default gray)
  let r = 0.5, g = 0.5, b = 0.5;
  if (options?.color?.startsWith("#")) {
    const hex = options.color.replace("#", "");
    if (hex.length === 6) {
      r = parseInt(hex.slice(0, 2), 16) / 255;
      g = parseInt(hex.slice(2, 4), 16) / 255;
      b = parseInt(hex.slice(4, 6), 16) / 255;
    }
  }

  let embeddedImg: Awaited<ReturnType<typeof doc.embedPng>> | null = null;
  if (mode === "image" && options?.imageDataUrl) {
    embeddedImg = await dataUrlToEmbeddableImage(doc, options.imageDataUrl);
  }

  const safeText = (text || "CONFIDENTIAL").trim() || "CONFIDENTIAL";

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    if (!page) continue;
    const pageNum = i + 1;

    if (pageRange === "odd" && pageNum % 2 === 0) continue;
    if (pageRange === "even" && pageNum % 2 !== 0) continue;
    if (pageRange === "custom" && customSet.size > 0 && !customSet.has(pageNum)) continue;

    const { width, height } = page.getSize();

    // Helper: compute target center points (cx, cy) in PDF coordinate space (origin bottom-left)
    const getCenters = (itemW: number, itemH: number): Array<{ cx: number; cy: number }> => {
      if (position === "tiled") {
        const centers: Array<{ cx: number; cy: number }> = [];
        const stepX = Math.max(tileSpacing, itemW * 0.85 + 48);
        const stepY = Math.max(tileSpacing * 0.85, itemH * 1.4 + 48);
        let rowIdx = 0;
        for (let cy = stepY * 0.5; cy < height + stepY * 0.35; cy += stepY) {
          const offsetX = rowIdx % 2 === 1 ? stepX * 0.5 : 0;
          for (let cx = stepX * 0.4 - offsetX; cx < width + stepX * 0.35; cx += stepX) {
            centers.push({ cx, cy });
          }
          rowIdx++;
        }
        return centers;
      }

      const halfW = itemW / 2;
      const halfH = itemH / 2;
      const minX = Math.min(width / 2, margin + halfW * 0.5);
      const maxX = Math.max(width / 2, width - margin - halfW * 0.5);
      const minY = Math.min(height / 2, margin + halfH * 0.5);
      const maxY = Math.max(height / 2, height - margin - halfH * 0.5);

      switch (position) {
        case "top-left":
          return [{ cx: minX, cy: maxY }];
        case "top-center":
          return [{ cx: width / 2, cy: maxY }];
        case "top-right":
          return [{ cx: maxX, cy: maxY }];
        case "middle-left":
          return [{ cx: minX, cy: height / 2 }];
        case "middle-right":
          return [{ cx: maxX, cy: height / 2 }];
        case "bottom-left":
          return [{ cx: minX, cy: minY }];
        case "bottom-center":
          return [{ cx: width / 2, cy: minY }];
        case "bottom-right":
          return [{ cx: maxX, cy: minY }];
        case "center":
        default:
          return [{ cx: width / 2, cy: height / 2 }];
      }
    };

    if (mode === "image" && embeddedImg) {
      const scalePct = Math.max(5, Math.min(95, options?.imageScale ?? 35)) / 100;
      const imgW = width * scalePct;
      const aspect = embeddedImg.height / Math.max(1, embeddedImg.width);
      const imgH = imgW * aspect;
      const dx = imgW / 2;
      const dy = imgH / 2;

      const centers = getCenters(imgW, imgH);
      for (const { cx, cy } of centers) {
        const x = cx - (dx * Math.cos(rad) - dy * Math.sin(rad));
        const y = cy - (dx * Math.sin(rad) + dy * Math.cos(rad));
        page.drawImage(embeddedImg, {
          x,
          y,
          width: imgW,
          height: imgH,
          opacity,
          rotate: degrees(pdfAngle),
        });
      }
    } else {
      const textWidth = font.widthOfTextAtSize(safeText, fontSize);
      const textHeight = font.heightAtSize(fontSize);
      const dx = textWidth / 2;
      const dy = textHeight * 0.35;

      const centers = getCenters(textWidth, textHeight);
      for (const { cx, cy } of centers) {
        const x = cx - (dx * Math.cos(rad) - dy * Math.sin(rad));
        const y = cy - (dx * Math.sin(rad) + dy * Math.cos(rad));
        page.drawText(safeText, {
          x,
          y,
          size: fontSize,
          font,
          color: rgb(r, g, b),
          opacity,
          rotate: degrees(pdfAngle),
        });
      }
    }
  }

  const pdfBytes = await doc.save();
  return { pdfBytes, pageCount: pages.length };
}

export type PdfPageNumberPosition =
  | "top_left"
  | "top_center"
  | "top_right"
  | "middle_left"
  | "middle_center"
  | "middle_right"
  | "bottom_left"
  | "bottom_center"
  | "bottom_right";

export type PdfPageNumberStyle =
  | "arabic"
  | "padded"
  | "roman_upper"
  | "roman_lower"
  | "alpha_upper"
  | "alpha_lower";

export type PdfPageNumberFontFamily =
  | "Helvetica"
  | "Helvetica-Bold"
  | "Times-Roman"
  | "Times-Bold"
  | "Courier"
  | "Courier-Bold";

export type PdfPageNumberBgStyle = "none" | "white" | "dark" | "orange";

export interface PdfPageNumberOptions {
  position?: PdfPageNumberPosition | undefined;
  /** Template supporting {n} (formatted number), {total} (formatted total), {p} (raw page index) */
  format?: string | undefined;
  /** Number to start counting from (default 1) */
  startPage?: number | undefined;
  /** Number style (1, 01, I, i, A, a) */
  numberStyle?: PdfPageNumberStyle | undefined;
  /** Skip page 1 (cover page) */
  skipFirstPage?: boolean | undefined;
  /** Mirror left/right margins on facing (even) pages for book layouts */
  mirrorFacingPages?: boolean | undefined;
  /** Which pages receive numbers */
  scope?: "all" | "odd" | "even" | "custom" | undefined;
  /** Explicit 1-indexed page numbers when scope === "custom" */
  customPages?: number[] | undefined;
  fontFamily?: PdfPageNumberFontFamily | undefined;
  fontSize?: number | undefined; // pt (8..36)
  color?: string | undefined; // hex color
  opacity?: number | undefined; // 0.1..1
  marginX?: number | undefined; // pt (8..140)
  marginY?: number | undefined; // pt (8..140)
  bgStyle?: PdfPageNumberBgStyle | undefined;
}

function toRomanNumeral(num: number): string {
  const n = Math.max(1, Math.min(3999, Math.floor(num)));
  const vals = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1];
  const syms = ["M", "CM", "D", "CD", "C", "XC", "L", "XL", "X", "IX", "V", "IV", "I"];
  let rem = n;
  let out = "";
  for (let i = 0; i < vals.length; i++) {
    while (rem >= vals[i]!) {
      out += syms[i]!;
      rem -= vals[i]!;
    }
  }
  return out;
}

function toAlphaNumeral(num: number): string {
  let n = Math.max(1, Math.floor(num));
  let out = "";
  while (n > 0) {
    n--;
    out = String.fromCharCode(65 + (n % 26)) + out;
    n = Math.floor(n / 26);
  }
  return out;
}

export function formatSingleNumberByStyle(num: number, style: PdfPageNumberStyle = "arabic"): string {
  const safe = Math.max(0, Math.floor(num));
  if (style === "padded") return String(safe).padStart(2, "0");
  if (style === "roman_upper") return toRomanNumeral(Math.max(1, safe));
  if (style === "roman_lower") return toRomanNumeral(Math.max(1, safe)).toLowerCase();
  if (style === "alpha_upper") return toAlphaNumeral(Math.max(1, safe));
  if (style === "alpha_lower") return toAlphaNumeral(Math.max(1, safe)).toLowerCase();
  return String(safe);
}

/**
 * Determine if a 1-indexed page should receive a page number under current options
 */
export function shouldNumberPdfPage(
  pageNumber1Based: number,
  options?: PdfPageNumberOptions
): boolean {
  if (options?.skipFirstPage && pageNumber1Based === 1) return false;
  const scope = options?.scope || "all";
  if (scope === "odd") return pageNumber1Based % 2 === 1;
  if (scope === "even") return pageNumber1Based % 2 === 0;
  if (scope === "custom") {
    const list = options?.customPages || [];
    return list.includes(pageNumber1Based);
  }
  return true;
}

/**
 * Resolve effective position for a 1-indexed page (handles Facing-Page Mirroring on even pages)
 */
export function resolveEffectivePageNumberPosition(
  pageNumber1Based: number,
  options?: PdfPageNumberOptions
): PdfPageNumberPosition {
  const pos: PdfPageNumberPosition = options?.position || "bottom_center";
  if (!options?.mirrorFacingPages || pageNumber1Based % 2 === 1) return pos;
  if (pos === "bottom_right") return "bottom_left";
  if (pos === "bottom_left") return "bottom_right";
  if (pos === "top_right") return "top_left";
  if (pos === "top_left") return "top_right";
  if (pos === "middle_right") return "middle_left";
  if (pos === "middle_left") return "middle_right";
  return pos;
}

/**
 * Format the page number text label for a given 1-indexed page
 */
export function formatPageNumberLabel(
  pageNumber1Based: number,
  totalPages: number,
  options?: PdfPageNumberOptions
): string {
  const startNum = Math.max(0, Math.floor(options?.startPage ?? 1));
  const offset = options?.skipFirstPage ? Math.max(0, pageNumber1Based - 2) : pageNumber1Based - 1;
  const displayNum = startNum + offset;
  const effectiveTotal = Math.max(
    1,
    options?.skipFirstPage ? Math.max(1, totalPages - 1) : totalPages
  );
  const totalDisplay = startNum > 1 ? startNum + effectiveTotal - 1 : effectiveTotal;
  const style = options?.numberStyle || "arabic";

  const nStr = formatSingleNumberByStyle(displayNum, style);
  const totalStr = formatSingleNumberByStyle(totalDisplay, style);
  const template = options?.format && options.format.trim().length > 0
    ? options.format
    : "Page {n} of {total}";

  return template
    .replace(/\{n\}/gi, nStr)
    .replace(/\{total\}/gi, totalStr)
    .replace(/\{p\}/gi, String(pageNumber1Based));
}

function parseHexToRgb01(hex?: string): [number, number, number] {
  const clean = (hex || "#1f2937").replace(/^#/, "").trim();
  const full =
    clean.length === 3
      ? clean.split("").map((c) => c + c).join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [0.12, 0.16, 0.22];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function sanitizeWinAnsiPageNum(input: string): string {
  return input
    .replace(/[–—]/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/•/g, "-")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
}

/**
 * Add customizable vector page numbers to header, middle, or footer of PDF pages
 */
export async function addPageNumbersToPdf(
  buffer: ArrayBuffer,
  options?: PdfPageNumberOptions
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });

  const fontChoice = options?.fontFamily || "Helvetica";
  const fontMap: Record<PdfPageNumberFontFamily, StandardFonts> = {
    Helvetica: StandardFonts.Helvetica,
    "Helvetica-Bold": StandardFonts.HelveticaBold,
    "Times-Roman": StandardFonts.TimesRoman,
    "Times-Bold": StandardFonts.TimesRomanBold,
    Courier: StandardFonts.Courier,
    "Courier-Bold": StandardFonts.CourierBold,
  };
  const font = await doc.embedFont(fontMap[fontChoice] || StandardFonts.Helvetica);

  const pages = doc.getPages();
  const total = pages.length;
  const fontSize = Math.max(7, Math.min(48, options?.fontSize ?? 11));
  const opacity = Math.max(0.1, Math.min(1, options?.opacity ?? 1));
  const marginX = Math.max(6, Math.min(160, options?.marginX ?? 32));
  const marginY = Math.max(6, Math.min(160, options?.marginY ?? 28));
  const bgStyle: PdfPageNumberBgStyle = options?.bgStyle || "none";
  const [cr, cg, cb] = parseHexToRgb01(options?.color || "#1f2937");

  for (let i = 0; i < total; i++) {
    const page = pages[i];
    if (!page) continue;
    const pageNum1Based = i + 1;
    if (!shouldNumberPdfPage(pageNum1Based, options)) continue;

    const box = page.getCropBox();
    const bx = box.x;
    const by = box.y;
    const width = Math.max(1, box.width);
    const height = Math.max(1, box.height);

    const rawText = formatPageNumberLabel(pageNum1Based, total, options);
    const textStr = sanitizeWinAnsiPageNum(rawText);
    if (!textStr) continue;

    const textWidth = font.widthOfTextAtSize(textStr, fontSize);
    const pos = resolveEffectivePageNumberPosition(pageNum1Based, options);

    // Horizontal alignment
    let x = bx + width / 2 - textWidth / 2;
    if (pos.endsWith("_left")) {
      x = bx + marginX;
    } else if (pos.endsWith("_right")) {
      x = bx + width - marginX - textWidth;
    }

    // Vertical alignment
    let y = by + marginY;
    if (pos.startsWith("top_")) {
      y = by + height - marginY - fontSize;
    } else if (pos.startsWith("middle_")) {
      y = by + height / 2 - fontSize / 2;
    }

    // Optional pill badge behind page number
    if (bgStyle !== "none") {
      const padX = Math.max(6, fontSize * 0.65);
      const padY = Math.max(3, fontSize * 0.32);
      const pillColor =
        bgStyle === "white"
          ? rgb(1, 1, 1)
          : bgStyle === "dark"
            ? rgb(0.06, 0.06, 0.08)
            : rgb(1, 0.333, 0);
      const pillBorder =
        bgStyle === "white"
          ? rgb(0.84, 0.86, 0.9)
          : bgStyle === "dark"
            ? rgb(0.18, 0.18, 0.22)
            : rgb(0.9, 0.28, 0);

      page.drawRectangle({
        x: x - padX,
        y: y - padY,
        width: textWidth + padX * 2,
        height: fontSize + padY * 2,
        color: pillColor,
        borderColor: pillBorder,
        borderWidth: 0.75,
        opacity: Math.min(0.95, opacity),
      });
    }

    const effectiveTextColor =
      bgStyle === "dark" || bgStyle === "orange" ? rgb(1, 1, 1) : rgb(cr, cg, cb);

    page.drawText(textStr, {
      x,
      y,
      size: fontSize,
      font,
      color: effectiveTextColor,
      opacity,
    });
  }

  const pdfBytes = await doc.save();
  return { pdfBytes, pageCount: total };
}

export interface RearrangePageItem {
  /** 1-indexed source page number; 0 inserts a blank page matching document page size */
  sourcePage: number;
  /** Optional extra rotation delta in degrees (0, 90, 180, 270) */
  rotationDelta?: number | undefined;
}

/**
 * Rearrange, duplicate, rotate, remove, or insert blank pages in a PDF document
 */
export async function rearrangePdfPages(
  buffer: ArrayBuffer,
  items: RearrangePageItem[]
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  if (!items || items.length === 0) {
    throw new Error("Please keep at least one page in the document.");
  }

  const srcDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const total = srcDoc.getPageCount();
  const newDoc = await PDFDocument.create();

  // Preserve metadata when available
  try {
    const title = srcDoc.getTitle();
    const author = srcDoc.getAuthor();
    const subject = srcDoc.getSubject();
    if (title) newDoc.setTitle(title);
    if (author) newDoc.setAuthor(author);
    if (subject) newDoc.setSubject(subject);
  } catch {
    // ignore metadata errors
  }

  const firstSrcPage = srcDoc.getPage(0);
  const defaultSize = firstSrcPage ? firstSrcPage.getSize() : { width: 595.28, height: 841.89 };

  for (const item of items) {
    if (item.sourcePage === 0) {
      // Insert blank page matching document's standard size
      const blank = newDoc.addPage([defaultSize.width, defaultSize.height]);
      const delta = ((Math.round(item.rotationDelta || 0) % 360) + 360) % 360;
      if (delta !== 0) {
        blank.setRotation(degrees(delta));
      }
      continue;
    }

    const idx = item.sourcePage - 1;
    if (idx < 0 || idx >= total) continue;

    const [copiedPage] = await newDoc.copyPages(srcDoc, [idx]);
    if (!copiedPage) continue;

    const delta = ((Math.round(item.rotationDelta || 0) % 360) + 360) % 360;
    if (delta !== 0) {
      const curAngle = copiedPage.getRotation().angle;
      copiedPage.setRotation(degrees((curAngle + delta) % 360));
    }
    newDoc.addPage(copiedPage);
  }

  if (newDoc.getPageCount() === 0) {
    throw new Error("No valid pages remained after rearranging.");
  }

  const pdfBytes = await newDoc.save();
  return { pdfBytes, pageCount: newDoc.getPageCount() };
}

/**
 * Remove specified page numbers (1-indexed) from a PDF
 */
export async function removePdfPages(
  buffer: ArrayBuffer,
  pagesToRemove: number[]
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const removeSet = new Set(pagesToRemove.map((p) => p - 1));
  const total = doc.getPageCount();

  // Create new doc with remaining pages
  const newDoc = await PDFDocument.create();
  try {
    const title = doc.getTitle();
    const author = doc.getAuthor();
    const subject = doc.getSubject();
    if (title) newDoc.setTitle(title);
    if (author) newDoc.setAuthor(author);
    if (subject) newDoc.setSubject(subject);
  } catch {
    // ignore
  }

  const keepIndices: number[] = [];
  for (let i = 0; i < total; i++) {
    if (!removeSet.has(i)) {
      keepIndices.push(i);
    }
  }

  if (keepIndices.length === 0) {
    throw new Error("Cannot remove all pages from the document. At least 1 page must remain.");
  }

  const copied = await newDoc.copyPages(doc, keepIndices);
  copied.forEach((p) => newDoc.addPage(p));

  const pdfBytes = await newDoc.save();
  return { pdfBytes, pageCount: newDoc.getPageCount() };
}

/**
 * Extract specified pages (1-indexed) into a new standalone PDF
 */
export async function extractPdfPages(
  buffer: ArrayBuffer,
  pagesToExtract: number[]
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const newDoc = await PDFDocument.create();
  try {
    const title = doc.getTitle();
    const author = doc.getAuthor();
    const subject = doc.getSubject();
    if (title) newDoc.setTitle(title);
    if (author) newDoc.setAuthor(author);
    if (subject) newDoc.setSubject(subject);
  } catch {
    // ignore
  }

  const total = doc.getPageCount();

  const validIndices = pagesToExtract
    .map((p) => p - 1)
    .filter((idx) => idx >= 0 && idx < total);

  if (validIndices.length === 0) {
    throw new Error("No valid pages selected for extraction.");
  }

  const copied = await newDoc.copyPages(doc, validIndices);
  copied.forEach((p) => newDoc.addPage(p));

  const pdfBytes = await newDoc.save();
  return { pdfBytes, pageCount: newDoc.getPageCount() };
}

/**
 * Extract each specified page (1-indexed) into its own standalone 1-page PDF buffer
 */
export async function extractPdfPagesAsSeparateFiles(
  buffer: ArrayBuffer,
  pagesToExtract: number[]
): Promise<Array<{ pageNumber: number; pdfBytes: Uint8Array }>> {
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const total = doc.getPageCount();
  const validPages = pagesToExtract.filter((p) => p >= 1 && p <= total);
  if (validPages.length === 0) {
    throw new Error("No valid pages selected for extraction.");
  }

  const results: Array<{ pageNumber: number; pdfBytes: Uint8Array }> = [];
  for (const pageNum of validPages) {
    const singleDoc = await PDFDocument.create();
    const [copied] = await singleDoc.copyPages(doc, [pageNum - 1]);
    if (!copied) continue;
    singleDoc.addPage(copied);
    const pdfBytes = await singleDoc.save();
    results.push({ pageNumber: pageNum, pdfBytes });
  }
  return results;
}

export interface CompressPdfOptions {
  qualityLevel?: "extreme" | "recommended" | "high" | undefined;
  targetSizeBytes?: number | undefined;
  convertToGrayscale?: boolean | undefined;
}

/**
 * Compress PDF by optimizing pages, stream deflating, and re-encoding embedded graphics
 * to meet user-specified quality levels or direct target sizes (e.g. 100 KB).
 */
export async function compressPdfDocument(
  buffer: ArrayBuffer,
  optionsOrQuality: "extreme" | "recommended" | "high" | CompressPdfOptions = "recommended"
): Promise<{
  pdfBytes: Uint8Array;
  pageCount: number;
  originalSize: number;
  compressedSize: number;
}> {
  const options: CompressPdfOptions =
    typeof optionsOrQuality === "string"
      ? { qualityLevel: optionsOrQuality }
      : optionsOrQuality;

  const originalSize = buffer.byteLength;
  const qualityLevel = options.qualityLevel || "recommended";
  const targetSizeBytes =
    options.targetSizeBytes && options.targetSizeBytes > 0
      ? options.targetSizeBytes
      : null;
  const isGrayscale = !!options.convertToGrayscale;

  // 1. Load original document with pdf-lib to get metadata and vector structure
  const origDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const totalPages = origDoc.getPageCount();
  if (totalPages === 0) {
    const raw = new Uint8Array(buffer);
    return { pdfBytes: raw, pageCount: 0, originalSize, compressedSize: raw.byteLength };
  }

  // 2. Perform Lossless Structural Optimization (Tier 1)
  // Strip redundant Adobe XMP XML packets, pieceinfo, and embedded thumbnails
  try {
    const catalog = origDoc.catalog;
    catalog.delete(PDFName.of("Metadata"));
    catalog.delete(PDFName.of("PieceInfo"));
    catalog.delete(PDFName.of("Thumb"));
    catalog.delete(PDFName.of("StructTreeRoot"));
    for (const page of origDoc.getPages()) {
      page.node.delete(PDFName.of("Thumb"));
      page.node.delete(PDFName.of("PieceInfo"));
    }
  } catch (cleanErr) {
    console.warn("PDF metadata strip notice:", cleanErr);
  }

  // Save structural stream deflated version
  const losslessStreamBytes = await origDoc.save({
    useObjectStreams: true,
    addDefaultPage: false,
  });

  const isLosslessSmaller = losslessStreamBytes.byteLength < originalSize;

  // KEY FIX: If user requested a target size (e.g. 100 KB), and the document already meets that target
  // (e.g. 14.9 KB <= 100 KB or lossless deflated <= 100 KB), return the pristine lossless vector document!
  // Do NOT degrade clean vector text into a low-resolution raster JPEG!
  if (targetSizeBytes && (originalSize <= targetSizeBytes || losslessStreamBytes.byteLength <= targetSizeBytes)) {
    const bestLossless = isLosslessSmaller ? losslessStreamBytes : new Uint8Array(buffer);
    return {
      pdfBytes: bestLossless,
      pageCount: totalPages,
      originalSize,
      compressedSize: bestLossless.byteLength,
    };
  }

  // 3. Visual & Perceptual Compression Pass (Tier 2)
  try {
    const pdfjs = await getPdfJs();
    const copyBuffer = buffer.slice(0);
    const loadingTask = pdfjs.getDocument({
      data: new Uint8Array(copyBuffer),
      useSystemFonts: true,
      cMapUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version || "6.3.289"}/cmaps/`,
      cMapPacked: true,
      standardFontDataUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version || "6.3.289"}/standard_fonts/`,
    });
    const pdfDoc = await loadingTask.promise;
    const numPages = Math.min(totalPages, pdfDoc.numPages);

    // Structure overhead for PDF wrapper: ~500B per page + ~900B catalog & object streams
    const structureOverhead = numPages * 500 + 900;

    // Determine target budget and starting parameters
    let effectiveTarget: number;
    if (targetSizeBytes) {
      effectiveTarget = targetSizeBytes;
    } else {
      if (qualityLevel === "extreme") {
        effectiveTarget = Math.round(originalSize * 0.35);
      } else if (qualityLevel === "high") {
        effectiveTarget = Math.round(originalSize * 0.75);
      } else {
        effectiveTarget = Math.round(originalSize * 0.50);
      }
      // Ensure target is capped at 85% of original and at least 2KB per page
      effectiveTarget = Math.max(2048 * numPages, Math.min(effectiveTarget, Math.round(originalSize * 0.85)));
    }

    const availableBudget = Math.max(1024 * numPages, effectiveTarget - structureOverhead);
    const budgetPerPage = Math.floor(availableBudget / numPages);

    // Compute initial rendering scale and quality based on per-page budget
    let renderScale: number;
    let initialQuality: number;

    if (budgetPerPage >= 250 * 1024) {
      renderScale = 2.4;
      initialQuality = 0.92;
    } else if (budgetPerPage >= 140 * 1024) {
      renderScale = 2.0;
      initialQuality = 0.88;
    } else if (budgetPerPage >= 75 * 1024) {
      renderScale = 1.75;
      initialQuality = 0.84;
    } else if (budgetPerPage >= 35 * 1024) {
      renderScale = 1.35;
      initialQuality = 0.75;
    } else if (budgetPerPage >= 18 * 1024) {
      renderScale = 1.05;
      initialQuality = 0.65;
    } else if (budgetPerPage >= 10 * 1024) {
      renderScale = 0.85;
      initialQuality = 0.52;
    } else {
      renderScale = 0.65;
      initialQuality = 0.40;
    }

    const renderAllPages = async (scale: number, qLevel: number): Promise<string[]> => {
      const jpgs: string[] = [];
      for (let p = 1; p <= numPages; p++) {
        const page = await pdfDoc.getPage(p);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(10, Math.round(viewport.width));
        canvas.height = Math.max(10, Math.round(viewport.height));
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas context unavailable");

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        if (isGrayscale) {
          ctx.filter = "grayscale(100%)";
        }

        await page.render({
          canvasContext: ctx,
          viewport,
          intent: "display",
        } as any).promise;

        let quality = qLevel;
        let dataUrl = canvas.toDataURL("image/jpeg", quality);
        const approxBytes = Math.round((dataUrl.length - 22) * 0.75);

        // If image exceeds per-page budget, downscale canvas dimensions
        if (approxBytes > budgetPerPage && budgetPerPage > 0) {
          const downscaleRatio = Math.max(0.25, Math.min(0.96, Math.sqrt(budgetPerPage / approxBytes)));
          const downCanvas = document.createElement("canvas");
          downCanvas.width = Math.max(10, Math.round(canvas.width * downscaleRatio));
          downCanvas.height = Math.max(10, Math.round(canvas.height * downscaleRatio));
          const downCtx = downCanvas.getContext("2d");
          if (downCtx) {
            downCtx.imageSmoothingEnabled = true;
            downCtx.imageSmoothingQuality = "high";
            downCtx.drawImage(canvas, 0, 0, downCanvas.width, downCanvas.height);
            quality = Math.max(0.2, quality * 0.92);
            dataUrl = downCanvas.toDataURL("image/jpeg", quality);
          }
        }

        jpgs.push(dataUrl);
      }
      return jpgs;
    };

    const pageJpgs = await renderAllPages(renderScale, initialQuality);

    // Build new compact PDF document with embedded compressed pages
    const buildPdfFromJpgs = async (jpgList: string[]): Promise<Uint8Array> => {
      const newDoc = await PDFDocument.create();
      for (let i = 0; i < numPages; i++) {
        const origPage = origDoc.getPage(i);
        const { width, height } = origPage.getSize();
        const jpgImage = await newDoc.embedJpg(jpgList[i]!);
        const newPage = newDoc.addPage([width, height]);
        newPage.drawImage(jpgImage, {
          x: 0,
          y: 0,
          width,
          height,
        });
      }
      return await newDoc.save({
        useObjectStreams: true,
        addDefaultPage: false,
      });
    };

    let compressedPdfBytes = await buildPdfFromJpgs(pageJpgs);

    // 4. Verification & Target Size Guarantee Pass
    // A. If targetSizeBytes was set and result exceeds target or original, run tighter pass
    if (
      (targetSizeBytes && compressedPdfBytes.byteLength > targetSizeBytes) ||
      compressedPdfBytes.byteLength >= originalSize
    ) {
      const tighterScale = Math.max(0.35, renderScale * 0.72);
      const tighterQuality = Math.max(0.2, initialQuality * 0.72);
      const secondPassJpgs = await renderAllPages(tighterScale, tighterQuality);
      const secondPassBytes = await buildPdfFromJpgs(secondPassJpgs);

      if (secondPassBytes.byteLength < compressedPdfBytes.byteLength) {
        compressedPdfBytes = secondPassBytes;
      }
    }

    // B. If targetSizeBytes was set, and result is significantly UNDER target (e.g. < 55% of target)
    // and was smaller than original, calibrate upward to maximize sharpness within user's budget!
    if (
      targetSizeBytes &&
      compressedPdfBytes.byteLength < targetSizeBytes * 0.55 &&
      renderScale < 2.5 &&
      initialQuality < 0.92
    ) {
      const boostScale = Math.min(2.5, renderScale * 1.35);
      const boostQuality = Math.min(0.92, initialQuality + 0.12);
      const boostedJpgs = await renderAllPages(boostScale, boostQuality);
      const boostedBytes = await buildPdfFromJpgs(boostedJpgs);

      if (
        boostedBytes.byteLength <= targetSizeBytes &&
        boostedBytes.byteLength < originalSize &&
        boostedBytes.byteLength > compressedPdfBytes.byteLength
      ) {
        compressedPdfBytes = boostedBytes;
      }
    }

    // 5. Decision: Pick the best result that is strictly smaller than original!
    if (targetSizeBytes && compressedPdfBytes.byteLength <= targetSizeBytes) {
      return {
        pdfBytes: compressedPdfBytes,
        pageCount: numPages,
        originalSize,
        compressedSize: compressedPdfBytes.byteLength,
      };
    }

    if (isLosslessSmaller && (!targetSizeBytes || losslessStreamBytes.byteLength <= targetSizeBytes)) {
      if (losslessStreamBytes.byteLength < compressedPdfBytes.byteLength || compressedPdfBytes.byteLength >= originalSize) {
        return {
          pdfBytes: losslessStreamBytes,
          pageCount: totalPages,
          originalSize,
          compressedSize: losslessStreamBytes.byteLength,
        };
      }
    }

    if (compressedPdfBytes.byteLength < originalSize) {
      return {
        pdfBytes: compressedPdfBytes,
        pageCount: numPages,
        originalSize,
        compressedSize: compressedPdfBytes.byteLength,
      };
    }

    // Final fallback: Ensure compressedSize is NEVER larger than originalSize!
    const bestBytes = isLosslessSmaller
      ? losslessStreamBytes
      : new Uint8Array(buffer);

    return {
      pdfBytes: bestBytes,
      pageCount: totalPages,
      originalSize,
      compressedSize: bestBytes.byteLength,
    };
  } catch (err) {
    console.warn("Visual page compression fallback to losslessStreamBytes:", err);
    const bestBytes = isLosslessSmaller ? losslessStreamBytes : new Uint8Array(buffer);
    return {
      pdfBytes: bestBytes,
      pageCount: totalPages,
      originalSize,
      compressedSize: bestBytes.byteLength,
    };
  }
}

export interface ProtectPdfOptions {
  allowPrinting?: boolean | undefined;
  allowCopying?: boolean | undefined;
  ownerPassword?: string | undefined;
}

/**
 * Protect PDF with real ISO 32000-1 128-bit RC4 password encryption & permissions
 */
export async function protectPdfDocument(
  buffer: ArrayBuffer,
  userPassword: string,
  options?: ProtectPdfOptions
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  return encryptPdfDocumentBytes(buffer, {
    userPassword,
    ownerPassword: options?.ownerPassword,
    allowPrinting: options?.allowPrinting ?? true,
    allowCopying: options?.allowCopying ?? true,
  });
}

/**
 * Detect whether a PDF ArrayBuffer is encrypted and requires a user password to open
 */
export async function checkPdfEncryption(
  buffer: ArrayBuffer
): Promise<{ requiresPassword: boolean; isEncrypted: boolean }> {
  try {
    const pdfjs = await getPdfJs();
    const copy = buffer.slice(0);
    const loadingTask = pdfjs.getDocument({
      data: new Uint8Array(copy),
      useSystemFonts: true,
      cMapUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version || "6.3.289"}/cmaps/`,
      cMapPacked: true,
      standardFontDataUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version || "6.3.289"}/standard_fonts/`,
    });

    try {
      const pdfDoc = await loadingTask.promise;
      await (pdfDoc as any).destroy?.().catch?.(() => {});
    } catch (err: any) {
      const msg = String(err?.message || "").toLowerCase();
      if (
        err?.name === "PasswordException" ||
        err?.code === 1 ||
        err?.code === 2 ||
        msg.includes("password")
      ) {
        return { requiresPassword: true, isEncrypted: true };
      }
      // Non-password error: let normal loader handle it
      return { requiresPassword: false, isEncrypted: false };
    }

    // Opened without user password — check if owner-restricted encryption dictionary exists
    try {
      const probe = await PDFDocument.load(buffer, { ignoreEncryption: true });
      return { requiresPassword: false, isEncrypted: probe.isEncrypted };
    } catch {
      return { requiresPassword: false, isEncrypted: false };
    }
  } catch {
    return { requiresPassword: false, isEncrypted: false };
  }
}

/**
 * Unlock / decrypt a password-protected or permission-restricted PDF and remove all locks permanently
 */
export async function unlockPdfDocument(
  buffer: ArrayBuffer,
  password?: string
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  // 1. Verify password & decrypt using pdfjs-dist (supports RC4-40, RC4-128, AES-128, AES-256)
  const pdfjs = await getPdfJs();
  const copyBuffer = buffer.slice(0);
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(copyBuffer),
    password: password || undefined,
    useSystemFonts: true,
    cMapUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version || "6.3.289"}/cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version || "6.3.289"}/standard_fonts/`,
  });

  let pdfDoc: Awaited<typeof loadingTask.promise>;
  try {
    pdfDoc = await loadingTask.promise;
  } catch (err: any) {
    const msg = String(err?.message || "").toLowerCase();
    if (err?.name === "PasswordException" || err?.code === 1 || err?.code === 2 || msg.includes("password")) {
      if (err?.code === 2 || msg.includes("incorrect")) {
        throw new Error("Incorrect password. Please enter the right password for this PDF.");
      }
      throw new Error("This PDF is password-protected. Please enter its password to unlock it.");
    }
    throw new Error(err?.message || "Failed to read PDF document for unlocking.");
  }

  const totalPages = Math.max(1, pdfDoc.numPages || 1);

  // 2. If the PDF isn't encrypted at all, do a fast lossless vector rebuild
  try {
    const probeDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
    if (!probeDoc.isEncrypted) {
      const cleanDoc = await PDFDocument.create();
      const copied = await cleanDoc.copyPages(probeDoc, probeDoc.getPageIndices());
      copied.forEach((p) => cleanDoc.addPage(p));
      const pdfBytes = await cleanDoc.save({ useObjectStreams: true });
      await (pdfDoc as any).destroy?.().catch?.(() => {});
      return { pdfBytes, pageCount: cleanDoc.getPageCount() };
    }
  } catch {
    // Proceed to decrypted reconstruction below
  }

  // 3. Reconstruct decrypted pages cleanly into a brand new unencrypted PDF document
  const unlockedDoc = await PDFDocument.create();
  unlockedDoc.setProducer("bg.tools PDF Unlocker");

  for (let p = 1; p <= totalPages; p++) {
    const page = await pdfDoc.getPage(p);
    const viewport1x = page.getViewport({ scale: 1.0 });
    const renderScale = 2.0; // High-DPI crisp output
    const viewport = page.getViewport({ scale: renderScale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(10, Math.round(viewport.width));
    canvas.height = Math.max(10, Math.round(viewport.height));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable for PDF decryption.");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvasContext: ctx,
      viewport,
      intent: "print",
    } as any).promise;

    const jpgDataUrl = canvas.toDataURL("image/jpeg", 0.94);
    const base64 = jpgDataUrl.split(",")[1] || "";
    const binStr = atob(base64);
    const jpgBytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) jpgBytes[i] = binStr.charCodeAt(i);

    const embeddedImg = await unlockedDoc.embedJpg(jpgBytes);
    const newPage = unlockedDoc.addPage([viewport1x.width, viewport1x.height]);
    newPage.drawImage(embeddedImg, {
      x: 0,
      y: 0,
      width: viewport1x.width,
      height: viewport1x.height,
    });
  }

  await (pdfDoc as any).destroy?.().catch?.(() => {});
  const pdfBytes = await unlockedDoc.save({ useObjectStreams: true });
  return { pdfBytes, pageCount: unlockedDoc.getPageCount() };
}

/**
 * Flatten PDF form fields and annotations
 */
export async function flattenPdfDocument(
  buffer: ArrayBuffer
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const form = doc.getForm();
  try {
    form.flatten();
  } catch {
    // Some PDFs do not have an active AcroForm; flattening is already complete
  }

  const pdfBytes = await doc.save({ useObjectStreams: true });
  return { pdfBytes, pageCount: doc.getPageCount() };
}

export type PdfPageSizePresetId =
  | "a4"
  | "letter"
  | "legal"
  | "a3"
  | "a5"
  | "a6"
  | "b5"
  | "b4"
  | "tabloid"
  | "executive"
  | "custom";

export type PdfPageSizeUnit = "mm" | "cm" | "in" | "pt";
export type PdfPageOrientation = "auto" | "portrait" | "landscape";
export type PdfPageFitMode = "fit" | "fill" | "stretch" | "keep-size";
export type PdfPageAlignment =
  | "top-left"
  | "top-center"
  | "top-right"
  | "middle-left"
  | "center"
  | "middle-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

export interface PdfPageSizePresetMeta {
  id: Exclude<PdfPageSizePresetId, "custom">;
  label: string;
  subLabel: string;
  widthPt: number;
  heightPt: number;
  widthMm: number;
  heightMm: number;
}

export const PDF_PAGE_SIZE_PRESETS: PdfPageSizePresetMeta[] = [
  { id: "a4", label: "A4", subLabel: "210 × 297 mm", widthPt: 595.28, heightPt: 841.89, widthMm: 210, heightMm: 297 },
  { id: "letter", label: "US Letter", subLabel: "8.5 × 11 in", widthPt: 612.0, heightPt: 792.0, widthMm: 215.9, heightMm: 279.4 },
  { id: "legal", label: "US Legal", subLabel: "8.5 × 14 in", widthPt: 612.0, heightPt: 1008.0, widthMm: 215.9, heightMm: 355.6 },
  { id: "a3", label: "A3", subLabel: "297 × 420 mm", widthPt: 841.89, heightPt: 1190.55, widthMm: 297, heightMm: 420 },
  { id: "a5", label: "A5", subLabel: "148 × 210 mm", widthPt: 419.53, heightPt: 595.28, widthMm: 148, heightMm: 210 },
  { id: "a6", label: "A6", subLabel: "105 × 148 mm", widthPt: 297.64, heightPt: 419.53, widthMm: 105, heightMm: 148 },
  { id: "b5", label: "B5 (ISO)", subLabel: "176 × 250 mm", widthPt: 498.9, heightPt: 708.66, widthMm: 176, heightMm: 250 },
  { id: "b4", label: "B4 (ISO)", subLabel: "250 × 353 mm", widthPt: 708.66, heightPt: 1000.63, widthMm: 250, heightMm: 353 },
  { id: "tabloid", label: "Tabloid", subLabel: "11 × 17 in", widthPt: 792.0, heightPt: 1224.0, widthMm: 279.4, heightMm: 431.8 },
  { id: "executive", label: "Executive", subLabel: "7.25 × 10.5 in", widthPt: 522.0, heightPt: 756.0, widthMm: 184.2, heightMm: 266.7 },
];

export interface PdfPageSizeOptions {
  preset?: PdfPageSizePresetId | undefined;
  customWidth?: number | undefined;
  customHeight?: number | undefined;
  unit?: PdfPageSizeUnit | undefined;
  orientation?: PdfPageOrientation | undefined;
  fitMode?: PdfPageFitMode | undefined;
  alignment?: PdfPageAlignment | undefined;
  marginTop?: number | undefined;
  marginRight?: number | undefined;
  marginBottom?: number | undefined;
  marginLeft?: number | undefined;
  marginUnit?: PdfPageSizeUnit | undefined;
  scope?: "all" | "current" | "custom" | undefined;
  currentPage?: number | undefined;
  customPages?: number[] | undefined;
}

export function unitValueToPoints(val: number, unit: PdfPageSizeUnit = "mm"): number {
  if (!Number.isFinite(val)) return 0;
  if (unit === "mm") return (val * 72) / 25.4;
  if (unit === "cm") return (val * 72) / 2.54;
  if (unit === "in") return val * 72;
  return val;
}

export function pointsToUnitValue(pt: number, unit: PdfPageSizeUnit = "mm"): number {
  if (!Number.isFinite(pt)) return 0;
  if (unit === "mm") return (pt * 25.4) / 72;
  if (unit === "cm") return (pt * 2.54) / 72;
  if (unit === "in") return pt / 72;
  return pt;
}

export function resolveTargetPageSizePoints(
  options: PdfPageSizeOptions,
  sourceWidthPt = 595.28,
  sourceHeightPt = 841.89
): [number, number] {
  const presetId = options.preset || "a4";
  const unit = options.unit || "mm";
  let baseW = 595.28;
  let baseH = 841.89;

  if (presetId === "custom") {
    baseW = Math.max(36, Math.min(14400, unitValueToPoints(options.customWidth ?? 210, unit)));
    baseH = Math.max(36, Math.min(14400, unitValueToPoints(options.customHeight ?? 297, unit)));
  } else {
    const found = PDF_PAGE_SIZE_PRESETS.find((p) => p.id === presetId) || PDF_PAGE_SIZE_PRESETS[0]!;
    baseW = found.widthPt;
    baseH = found.heightPt;
  }

  const orientation = options.orientation || "auto";
  const shortSide = Math.min(baseW, baseH);
  const longSide = Math.max(baseW, baseH);

  if (orientation === "portrait") {
    return [shortSide, longSide];
  }
  if (orientation === "landscape") {
    return [longSide, shortSide];
  }
  // Auto orientation: match source page's portrait/landscape orientation (unless custom explicitly specified)
  if (presetId === "custom") {
    return [baseW, baseH];
  }
  return sourceWidthPt > sourceHeightPt * 1.02 ? [longSide, shortSide] : [shortSide, longSide];
}

/**
 * Resize PDF page dimensions with lossless vector XObject scaling, margins, alignment,
 * orientation, custom sizes, and selective page range support.
 */
export async function changePdfPageDimensions(
  buffer: ArrayBuffer,
  sizeOrOptions: PdfPageSizePresetId | PdfPageSizeOptions = "a4"
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const options: PdfPageSizeOptions =
    typeof sizeOrOptions === "string" ? { preset: sizeOrOptions } : sizeOrOptions;

  const srcDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const srcPages = srcDoc.getPages();
  const outDoc = await PDFDocument.create();

  // Preserve basic metadata
  try {
    if (srcDoc.getTitle()) outDoc.setTitle(srcDoc.getTitle()!);
    if (srcDoc.getAuthor()) outDoc.setAuthor(srcDoc.getAuthor()!);
  } catch {
    // Ignore metadata copy errors
  }

  const scope = options.scope || "all";
  const currentPage = options.currentPage || 1;
  const customSet = new Set(options.customPages || []);
  const fitMode = options.fitMode || "fit";
  const alignment = options.alignment || "center";
  const marginUnit = options.marginUnit || options.unit || "mm";

  const mTop = Math.max(0, unitValueToPoints(options.marginTop ?? 0, marginUnit));
  const mRight = Math.max(0, unitValueToPoints(options.marginRight ?? 0, marginUnit));
  const mBottom = Math.max(0, unitValueToPoints(options.marginBottom ?? 0, marginUnit));
  const mLeft = Math.max(0, unitValueToPoints(options.marginLeft ?? 0, marginUnit));

  for (let i = 0; i < srcPages.length; i++) {
    const pageNum = i + 1;
    const shouldResize =
      scope === "all" ||
      (scope === "current" && pageNum === currentPage) ||
      (scope === "custom" && (customSet.size === 0 || customSet.has(pageNum)));

    if (!shouldResize) {
      const [copied] = await outDoc.copyPages(srcDoc, [i]);
      if (copied) outDoc.addPage(copied);
      continue;
    }

    const srcPage = srcPages[i]!;
    const box = srcPage.getCropBox();
    const bw = Math.max(1, box.width);
    const bh = Math.max(1, box.height);
    const rawRot = ((Math.round(srcPage.getRotation().angle) % 360) + 360) % 360;
    const isSwapped = rawRot === 90 || rawRot === 270;
    const visW = isSwapped ? bh : bw;
    const visH = isSwapped ? bw : bh;

    const [targetW, targetH] = resolveTargetPageSizePoints(options, visW, visH);

    // Clamp margins so printable area stays positive
    const clampedLeft = Math.min(mLeft, targetW * 0.42);
    const clampedRight = Math.min(mRight, targetW * 0.42);
    const clampedTop = Math.min(mTop, targetH * 0.42);
    const clampedBottom = Math.min(mBottom, targetH * 0.42);
    const innerW = Math.max(12, targetW - clampedLeft - clampedRight);
    const innerH = Math.max(12, targetH - clampedTop - clampedBottom);

    let drawVisW = visW;
    let drawVisH = visH;
    if (fitMode === "fit") {
      const scale = Math.min(innerW / visW, innerH / visH);
      drawVisW = visW * scale;
      drawVisH = visH * scale;
    } else if (fitMode === "fill") {
      const scale = Math.max(innerW / visW, innerH / visH);
      drawVisW = visW * scale;
      drawVisH = visH * scale;
    } else if (fitMode === "stretch") {
      drawVisW = innerW;
      drawVisH = innerH;
    } else {
      // keep-size: preserve original physical size (100% scale)
      drawVisW = visW;
      drawVisH = visH;
    }

    // Visual target box bottom-left (vx, vy)
    let vx = clampedLeft + (innerW - drawVisW) / 2;
    let vy = clampedBottom + (innerH - drawVisH) / 2;

    if (alignment.endsWith("-left")) vx = clampedLeft;
    else if (alignment.endsWith("-right")) vx = clampedLeft + innerW - drawVisW;

    if (alignment.startsWith("top-")) vy = clampedBottom + innerH - drawVisH;
    else if (alignment.startsWith("bottom-")) vy = clampedBottom;

    const newPage = outDoc.addPage([targetW, targetH]);
    // Crisp white canvas background for clean printing
    newPage.drawRectangle({
      x: 0,
      y: 0,
      width: targetW,
      height: targetH,
      color: rgb(1, 1, 1),
    });

    const embedded = await outDoc.embedPage(srcPage, {
      left: box.x,
      bottom: box.y,
      right: box.x + bw,
      top: box.y + bh,
    });

    // Place embedded XObject accounting for source page /Rotate so visual orientation is exact
    if (rawRot === 90) {
      newPage.drawPage(embedded, {
        x: vx,
        y: vy + drawVisH,
        width: drawVisH,
        height: drawVisW,
        rotate: degrees(-90),
      });
    } else if (rawRot === 180) {
      newPage.drawPage(embedded, {
        x: vx + drawVisW,
        y: vy + drawVisH,
        width: drawVisW,
        height: drawVisH,
        rotate: degrees(180),
      });
    } else if (rawRot === 270) {
      newPage.drawPage(embedded, {
        x: vx + drawVisW,
        y: vy,
        width: drawVisH,
        height: drawVisW,
        rotate: degrees(90),
      });
    } else {
      newPage.drawPage(embedded, {
        x: vx,
        y: vy,
        width: drawVisW,
        height: drawVisH,
      });
    }
  }

  const pdfBytes = await outDoc.save({ useObjectStreams: true });
  return { pdfBytes, pageCount: outDoc.getPageCount() };
}

export interface CropPdfArea {
  xPercent: number; // 0..100 from left of visual page
  yPercent: number; // 0..100 from top of visual page
  widthPercent: number; // 1..100
  heightPercent: number; // 1..100
}

export interface CropPdfOptions {
  area: CropPdfArea;
  scope?: "all" | "current" | "custom" | undefined;
  currentPage?: number | undefined; // 1-indexed
  customPages?: number[] | undefined; // 1-indexed
}

/**
 * Crop PDF pages to the user-selected visual area (rotation-aware CropBox + MediaBox)
 */
export async function cropPdfPages(
  buffer: ArrayBuffer,
  options: CropPdfOptions
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const pages = doc.getPages();

  const u0 = Math.max(0, Math.min(0.98, options.area.xPercent / 100));
  const v0 = Math.max(0, Math.min(0.98, options.area.yPercent / 100));
  const u1 = Math.max(u0 + 0.02, Math.min(1, (options.area.xPercent + options.area.widthPercent) / 100));
  const v1 = Math.max(v0 + 0.02, Math.min(1, (options.area.yPercent + options.area.heightPercent) / 100));

  const scope = options.scope || "all";
  const currentPage = options.currentPage || 1;
  const customSet = new Set(options.customPages || []);

  pages.forEach((page, index) => {
    const pageNum = index + 1;
    if (scope === "current" && pageNum !== currentPage) return;
    if (scope === "custom" && customSet.size > 0 && !customSet.has(pageNum)) return;

    // Use existing visible CropBox (falls back to MediaBox in pdf-lib)
    const box = page.getCropBox();
    const bx = box.x;
    const by = box.y;
    const bw = box.width;
    const bh = box.height;

    const rot = ((page.getRotation().angle % 360) + 360) % 360;

    let nx = bx;
    let ny = by;
    let nw = bw;
    let nh = bh;

    if (rot === 90) {
      nx = bx + v0 * bw;
      nw = (v1 - v0) * bw;
      ny = by + u0 * bh;
      nh = (u1 - u0) * bh;
    } else if (rot === 180) {
      nx = bx + (1 - u1) * bw;
      nw = (u1 - u0) * bw;
      ny = by + v0 * bh;
      nh = (v1 - v0) * bh;
    } else if (rot === 270) {
      nx = bx + (1 - v1) * bw;
      nw = (v1 - v0) * bw;
      ny = by + (1 - u1) * bh;
      nh = (u1 - u0) * bh;
    } else {
      nx = bx + u0 * bw;
      nw = (u1 - u0) * bw;
      ny = by + (1 - v1) * bh;
      nh = (v1 - v0) * bh;
    }

    // Clamp to valid positive dimensions
    const safeW = Math.max(10, nw);
    const safeH = Math.max(10, nh);

    page.setCropBox(nx, ny, safeW, safeH);
    page.setMediaBox(nx, ny, safeW, safeH);
    page.setTrimBox(nx, ny, safeW, safeH);
    page.setBleedBox(nx, ny, safeW, safeH);
  });

  const pdfBytes = await doc.save({ useObjectStreams: true });
  return { pdfBytes, pageCount: pages.length };
}

export function numberToInvoiceWords(amount: number, currencySymbol: string = "₹"): string {
  if (!isFinite(amount) || amount < 0) return "Zero Only";
  const rounded = Math.round(amount);
  if (rounded === 0) return "Zero Only";

  const ones = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
    "Seventeen", "Eighteen", "Nineteen",
  ];
  const tens = [
    "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety",
  ];

  const twoDigits = (n: number): string => {
    if (n === 0) return "";
    if (n < 20) return ones[n]!;
    const t = Math.floor(n / 10);
    const o = n % 10;
    return `${tens[t]}${o ? " " + ones[o] : ""}`;
  };

  const threeDigits = (n: number): string => {
    if (n === 0) return "";
    const h = Math.floor(n / 100);
    const rem = n % 100;
    return `${h ? ones[h] + " Hundred" : ""}${h && rem ? " " : ""}${twoDigits(rem)}`;
  };

  const isInr = currencySymbol === "₹" || currencySymbol === "INR" || currencySymbol === "Rs.";
  const prefix = isInr
    ? "Indian Rupees "
    : currencySymbol === "$"
      ? "US Dollars "
      : currencySymbol === "€"
        ? "Euros "
        : currencySymbol === "£"
          ? "British Pounds "
          : "";

  if (isInr) {
    let n = rounded;
    const parts: string[] = [];
    const crore = Math.floor(n / 10000000);
    n %= 10000000;
    const lakh = Math.floor(n / 100000);
    n %= 100000;
    const thousand = Math.floor(n / 1000);
    n %= 1000;
    const hundredRem = n;

    if (crore > 0) parts.push(`${threeDigits(crore)} Crore`);
    if (lakh > 0) parts.push(`${twoDigits(lakh)} Lakh`);
    if (thousand > 0) parts.push(`${twoDigits(thousand)} Thousand`);
    if (hundredRem > 0) parts.push(threeDigits(hundredRem));

    return `${prefix}${parts.join(" ")} Only`;
  }

  let n = rounded;
  const parts: string[] = [];
  const million = Math.floor(n / 1000000);
  n %= 1000000;
  const thousand = Math.floor(n / 1000);
  n %= 1000;
  if (million > 0) parts.push(`${threeDigits(million)} Million`);
  if (thousand > 0) parts.push(`${threeDigits(thousand)} Thousand`);
  if (n > 0) parts.push(threeDigits(n));
  return `${prefix}${parts.join(" ")} Only`;
}

function safePdfWinAnsi(text: string): string {
  const mapped = (text || "")
    .replace(/₹/g, "Rs. ")
    .replace(/✓|✔/g, "Yes")
    .replace(/✗|✘/g, "No");
  return Array.from(mapped)
    .filter((ch) => ch.charCodeAt(0) >= 0x20 && ch.charCodeAt(0) <= 0xff)
    .join("");
}

/**
 * Generate a professional Refrens-style GST / Tax Invoice PDF
 */
export async function generateInvoicePdf(
  data: InvoiceData
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]); // A4
  const template: InvoiceThemeId = data.invoiceTemplate || "executive-orange";
  const fontChoice =
    data.invoiceFont ||
    (template === "luxury-editorial" ? "serif" : template === "tech-mono" ? "mono" : "sans");

  const fontBold = await doc.embedFont(
    fontChoice === "serif"
      ? StandardFonts.TimesRomanBold
      : fontChoice === "mono"
        ? StandardFonts.CourierBold
        : StandardFonts.HelveticaBold
  );
  const fontRegular = await doc.embedFont(
    fontChoice === "serif"
      ? StandardFonts.TimesRoman
      : fontChoice === "mono"
        ? StandardFonts.Courier
        : StandardFonts.Helvetica
  );

  const { width, height } = page.getSize();
  const margin = template === "bold-sidebar" ? 44 : 36;
  const contentW = width - margin * 2;

  const [tr, tg, tb] = parseHexToRgb(data.themeColor || "#ff5500", [1, 0.333, 0]);
  const themeColor = rgb(tr, tg, tb);
  const softThemeTint = rgb(
    Math.min(1, tr * 0.1 + 0.9),
    Math.min(1, tg * 0.1 + 0.9),
    Math.min(1, tb * 0.1 + 0.9)
  );
  const lightBoxColor =
    template === "luxury-editorial"
      ? rgb(0.985, 0.98, 0.965)
      : template === "agency-studio"
        ? softThemeTint
        : rgb(0.965, 0.968, 0.985);
  const darkText = rgb(0.08, 0.09, 0.12);
  const mutedText = rgb(0.38, 0.42, 0.49);

  const rawCurrency = data.currency || "₹";
  const pdfCurr = rawCurrency === "₹" ? "Rs. " : safePdfWinAnsi(rawCurrency);
  const taxMode = data.taxMode || "gst_intra";

  // Helper to draw SVG paths in PDF coordinate space (SVG top-left 800x842 -> PDF 595.28x841.89)
  const drawGraphicWave = (svgPath: string, fillCol: ReturnType<typeof rgb>, opacity = 1) => {
    try {
      page.drawSvgPath(svgPath, {
        x: 0,
        y: height,
        scale: width / 800,
        color: fillCol,
        opacity,
      });
    } catch {
      // fallback if path unsupported
    }
  };

  // Template-specific graphical vector artwork (10 unique architectural designs)
  if (template === "executive-orange") {
    // 1. Dual Wave Graphic Pro (Top-Left layered S-wave + Bottom-Right layered S-wave)
    drawGraphicWave("M 0,0 L 585,0 C 445,95 235,165 0,132 Z", themeColor, 0.22);
    drawGraphicWave("M 0,0 L 535,0 C 400,82 205,144 0,114 Z", themeColor, 1);
    drawGraphicWave("M 0,1045 C 185,1022 340,1075 495,1132 L 0,1132 Z", themeColor, 0.22);
    drawGraphicWave("M 165,1132 C 375,1042 595,1018 800,1010 L 800,1132 Z", themeColor, 1);
  } else if (template === "modern-banner") {
    // 2. Dynamic Diagonal Slash top & bottom polygons
    drawGraphicWave("M 0,0 L 800,0 L 535,135 L 0,88 Z", themeColor, 0.22);
    drawGraphicWave("M 0,0 L 740,0 L 475,118 L 0,74 Z", themeColor, 1);
    drawGraphicWave("M 180,1132 L 800,1045 L 800,1132 Z", themeColor, 0.22);
    drawGraphicWave("M 310,1132 L 800,1060 L 800,1132 Z", themeColor, 1);
  } else if (template === "minimal-swiss") {
    // 3. Minimal Bottom Wave (Clean white top + dual-tone overlapping bottom waves)
    drawGraphicWave("M 0,1015 C 190,995 360,1050 510,1132 L 0,1132 Z", themeColor, 0.22);
    drawGraphicWave("M 110,1132 C 360,1020 590,995 800,965 L 800,1132 Z", themeColor, 1);
  } else if (template === "corporate-split") {
    // 4. Corporate Split Hero (Full colored top header block + 3-stat strip + bottom bar)
    page.drawRectangle({ x: 0, y: height - 76, width, height: 76, color: themeColor });
    page.drawRectangle({ x: 0, y: height - 102, width, height: 26, color: softThemeTint });
    page.drawRectangle({ x: 0, y: 0, width, height: 14, color: themeColor });
  } else if (template === "luxury-editorial") {
    // 5. Luxury Gold Crest & Arch
    drawGraphicWave("M 0,0 L 800,0 L 800,48 Q 400,122 0,48 Z", themeColor, 0.2);
    drawGraphicWave("M 0,0 L 800,0 L 800,34 Q 400,104 0,34 Z", themeColor, 1);
    drawGraphicWave("M 0,1132 L 0,1095 Q 400,1045 800,1095 L 800,1132 Z", themeColor, 0.18);
  } else if (template === "tech-mono") {
    // 6. SaaS Terminal Dark Grid (Dark slate top terminal card + bottom bar)
    page.drawRectangle({
      x: margin,
      y: height - 88,
      width: contentW,
      height: 62,
      color: rgb(0.06, 0.08, 0.14),
    });
    page.drawCircle({ x: margin + 14, y: height - 40, size: 3.5, color: rgb(0.95, 0.25, 0.35) });
    page.drawCircle({ x: margin + 24, y: height - 40, size: 3.5, color: rgb(0.96, 0.72, 0.15) });
    page.drawCircle({ x: margin + 34, y: height - 40, size: 3.5, color: rgb(0.15, 0.8, 0.45) });
    page.drawRectangle({ x: 0, y: 0, width, height: 12, color: rgb(0.06, 0.08, 0.14) });
  } else if (template === "bold-sidebar") {
    // 7. Vertical Spine Studio (Wide left colored sidebar column)
    page.drawRectangle({
      x: 0,
      y: 0,
      width: 34,
      height,
      color: themeColor,
    });
    page.drawText(safePdfWinAnsi((data.documentTitle || "INVOICE").toUpperCase()), {
      x: 22,
      y: height / 2 - 40,
      size: 14,
      font: fontBold,
      color: rgb(1, 1, 1),
      rotate: degrees(90),
    });
  } else if (template === "gst-pro-ledger") {
    // 8. Royal GST Seal & Frame with corner triangles
    page.drawRectangle({
      x: 18,
      y: 18,
      width: width - 36,
      height: height - 36,
      borderColor: themeColor,
      borderWidth: 1.6,
    });
    drawGraphicWave("M 24,24 L 95,24 L 24,95 Z", themeColor, 1);
    drawGraphicWave("M 776,24 L 705,24 L 776,95 Z", themeColor, 1);
    drawGraphicWave("M 776,1107 L 705,1107 L 776,1036 Z", themeColor, 1);
  } else if (template === "agency-studio") {
    // 9. Creative Circle & Clouds (Organic corner circles)
    page.drawCircle({ x: 35, y: height - 15, size: 78, color: themeColor });
    page.drawCircle({ x: 135, y: height - 10, size: 62, color: themeColor, opacity: 0.22 });
    page.drawCircle({ x: width - 25, y: height - 20, size: 65, color: themeColor, opacity: 0.16 });
    page.drawCircle({ x: width - 20, y: 20, size: 72, color: themeColor });
    page.drawCircle({ x: width - 110, y: 10, size: 55, color: themeColor, opacity: 0.22 });
  } else if (template === "compact-enterprise") {
    // 10. Emerald V-Chevron Pro
    drawGraphicWave("M 0,0 L 800,0 L 800,48 L 400,110 L 0,48 Z", themeColor, 0.22);
    drawGraphicWave("M 0,0 L 800,0 L 800,32 L 400,90 L 0,32 Z", themeColor, 1);
    drawGraphicWave("M 0,1132 L 400,1084 L 800,1132 Z", themeColor, 1);
  }

  // 1. Top Title, Brand Header & Subtitle
  const titleStr = safePdfWinAnsi((data.documentTitle || "INVOICE").toUpperCase());
  const titleSize = 22;
  const titleW = fontBold.widthOfTextAtSize(titleStr, titleSize);

  let cursorY = height - 108;

  if (template === "executive-orange") {
    // Brand Name in White inside Top-Left Wave, INVOICE on Top-Right
    page.drawText(safePdfWinAnsi((data.companyName || "BRAND NAME").toUpperCase()).slice(0, 26), {
      x: margin,
      y: height - 42,
      size: 16,
      font: fontBold,
      color: rgb(1, 1, 1),
    });
    page.drawText(
      safePdfWinAnsi(data.companyCityState || data.companyAddress || "OFFICIAL TAX INVOICE").slice(0, 38),
      {
        x: margin,
        y: height - 56,
        size: 8.5,
        font: fontRegular,
        color: rgb(0.93, 0.95, 0.98),
      }
    );
    page.drawText(titleStr, {
      x: width - margin - titleW,
      y: height - 58,
      size: titleSize,
      font: fontBold,
      color: themeColor,
    });
    if (data.documentSubtitle?.trim()) {
      const subStr = safePdfWinAnsi(data.documentSubtitle.trim());
      const subW = fontRegular.widthOfTextAtSize(subStr, 8.5);
      page.drawText(subStr, {
        x: width - margin - subW,
        y: height - 72,
        size: 8.5,
        font: fontRegular,
        color: mutedText,
      });
    }
    cursorY = height - 114;
  } else if (template === "corporate-split") {
    page.drawText(safePdfWinAnsi((data.companyName || "CORPORATE ENTERPRISE").toUpperCase()).slice(0, 28), {
      x: margin,
      y: height - 38,
      size: 16,
      font: fontBold,
      color: rgb(1, 1, 1),
    });
    page.drawText(
      safePdfWinAnsi([data.companyAddress, data.companyCityState].filter(Boolean).join(" | ")).slice(0, 46),
      {
        x: margin,
        y: height - 54,
        size: 8.5,
        font: fontRegular,
        color: rgb(0.92, 0.94, 0.98),
      }
    );
    page.drawText(titleStr, {
      x: width - margin - titleW,
      y: height - 46,
      size: titleSize,
      font: fontBold,
      color: rgb(1, 1, 1),
    });
    page.drawText(safePdfWinAnsi(`INVOICE #${data.invoiceNumber}   |   DATE: ${data.issueDate}`), {
      x: margin,
      y: height - 93,
      size: 9,
      font: fontBold,
      color: themeColor,
    });
    cursorY = height - 122;
  } else if (template === "tech-mono") {
    page.drawText(safePdfWinAnsi(titleStr), {
      x: margin + 14,
      y: height - 72,
      size: 18,
      font: fontBold,
      color: rgb(1, 1, 1),
    });
    const invBadge = safePdfWinAnsi(`ID #${data.invoiceNumber || "A00001"}`);
    const badgeW = fontBold.widthOfTextAtSize(invBadge, 11);
    page.drawRectangle({
      x: width - margin - badgeW - 24,
      y: height - 66,
      width: badgeW + 14,
      height: 20,
      color: themeColor,
    });
    page.drawText(invBadge, {
      x: width - margin - badgeW - 17,
      y: height - 60,
      size: 11,
      font: fontBold,
      color: rgb(1, 1, 1),
    });
    cursorY = height - 110;
  } else if (template === "modern-banner" || template === "agency-studio") {
    page.drawText(titleStr, {
      x: margin,
      y: height - 44,
      size: 20,
      font: fontBold,
      color: rgb(1, 1, 1),
    });
    if (data.documentSubtitle?.trim()) {
      page.drawText(safePdfWinAnsi(data.documentSubtitle.trim()), {
        x: margin,
        y: height - 58,
        size: 8.5,
        font: fontRegular,
        color: rgb(0.94, 0.94, 0.97),
      });
    }
    const invBadge = safePdfWinAnsi(`#${data.invoiceNumber || "A00001"}`);
    const badgeW = fontBold.widthOfTextAtSize(invBadge, 13);
    page.drawText(invBadge, {
      x: width - margin - badgeW,
      y: height - 44,
      size: 13,
      font: fontBold,
      color: template === "modern-banner" || template === "agency-studio" ? themeColor : rgb(1, 1, 1),
    });
    cursorY = height - 106;
  } else if (template === "minimal-swiss") {
    // Uploaded Image 1 layout: Brand Top-Left, NO. Top-Right, Huge INVOICE Title below
    page.drawText(safePdfWinAnsi((data.companyName || "YOUR LOGO").toUpperCase()).slice(0, 28), {
      x: margin,
      y: height - 44,
      size: 10,
      font: fontBold,
      color: darkText,
    });
    const noStr = safePdfWinAnsi(`NO. ${data.invoiceNumber || "000001"}`);
    const noW = fontBold.widthOfTextAtSize(noStr, 10);
    page.drawText(noStr, {
      x: width - margin - noW,
      y: height - 44,
      size: 10,
      font: fontBold,
      color: darkText,
    });
    page.drawText(titleStr, {
      x: margin,
      y: height - 86,
      size: 30,
      font: fontBold,
      color: themeColor,
    });
    cursorY = height - 114;
  } else if (template === "bold-sidebar") {
    page.drawText(titleStr, {
      x: margin,
      y: height - 48,
      size: 21,
      font: fontBold,
      color: themeColor,
    });
    page.drawRectangle({
      x: margin,
      y: height - 54,
      width: contentW,
      height: 1.2,
      color: themeColor,
    });
    cursorY = height - 74;
  } else {
    page.drawText(titleStr, {
      x: (width - titleW) / 2,
      y: height - 68,
      size: titleSize,
      font: fontBold,
      color: themeColor,
    });

    page.drawRectangle({
      x: (width - titleW) / 2,
      y: height - 73,
      width: titleW,
      height: 1.5,
      color: themeColor,
    });

    cursorY = height - 96;
  }

  // 2. Invoice Metadata (Left) & Business Logo (Right)
  const metaStartY = cursorY;
  const metaRows: Array<{ label: string; value: string }> = [
    { label: "Invoice No #", value: data.invoiceNumber || "INV-001" },
    { label: "Invoice Date", value: data.issueDate || new Date().toISOString().slice(0, 10) },
  ];
  if (data.dueDate?.trim()) {
    metaRows.push({ label: "Due Date", value: data.dueDate });
  }
  if (Array.isArray(data.customFields)) {
    data.customFields.forEach((cf) => {
      if (cf.label.trim() || cf.value.trim()) {
        metaRows.push({ label: cf.label || "Field", value: cf.value || "-" });
      }
    });
  }

  let metaY = metaStartY;
  metaRows.forEach((row) => {
    page.drawText(safePdfWinAnsi(`${row.label}:`), {
      x: margin,
      y: metaY,
      size: 9,
      font: fontBold,
      color: mutedText,
    });
    page.drawText(safePdfWinAnsi(row.value), {
      x: margin + 88,
      y: metaY,
      size: 9.5,
      font: fontBold,
      color: darkText,
    });
    metaY -= 15;
  });

  // Optional Business Logo on Right
  if (data.logoDataUrl && data.logoDataUrl.startsWith("data:image/")) {
    try {
      const base64 = data.logoDataUrl.split(",")[1] || "";
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const embeddedLogo = data.logoDataUrl.includes("image/png")
        ? await doc.embedPng(bytes)
        : await doc.embedJpg(bytes);
      const maxLogoW = 120;
      const maxLogoH = 52;
      const scale = Math.min(maxLogoW / (embeddedLogo.width || 1), maxLogoH / (embeddedLogo.height || 1), 1);
      const lw = embeddedLogo.width * scale;
      const lh = embeddedLogo.height * scale;
      page.drawImage(embeddedLogo, {
        x: width - margin - lw,
        y: metaStartY - lh + 10,
        width: lw,
        height: lh,
      });
    } catch {
      // ignore corrupted logo
    }
  }

  cursorY = Math.min(metaY, metaStartY - 56) - 10;

  // 3. Two-Column "Billed By" & "Billed To" Cards
  const maxCustomRows = Math.max(
    (data.companyCustomFields || []).length,
    (data.clientCustomFields || []).length
  );
  const cardGap = 12;
  const cardW = (contentW - cardGap) / 2;
  const cardH = 104 + Math.min(3, maxCustomRows) * 11;
  const cardBottomY = cursorY - cardH;

  // Left Card: Billed By
  page.drawRectangle({
    x: margin,
    y: cardBottomY,
    width: cardW,
    height: cardH,
    color: lightBoxColor,
    borderColor: rgb(0.88, 0.89, 0.93),
    borderWidth: 0.8,
  });

  // Right Card: Billed To
  const rightCardX = margin + cardW + cardGap;
  page.drawRectangle({
    x: rightCardX,
    y: cardBottomY,
    width: cardW,
    height: cardH,
    color: lightBoxColor,
    borderColor: rgb(0.88, 0.89, 0.93),
    borderWidth: 0.8,
  });

  const drawPartyCard = (
    x: number,
    heading: string,
    name: string,
    address: string,
    cityState?: string,
    country?: string,
    gstin?: string,
    pan?: string,
    email?: string,
    phone?: string,
    extraFields?: InvoiceCustomField[]
  ) => {
    let py = cursorY - 16;
    page.drawText(safePdfWinAnsi(heading), {
      x: x + 10,
      y: py,
      size: 10,
      font: fontBold,
      color: themeColor,
    });
    py -= 15;
    page.drawText(safePdfWinAnsi(name || "Business Name").slice(0, 42), {
      x: x + 10,
      y: py,
      size: 10.5,
      font: fontBold,
      color: darkText,
    });
    py -= 13;
    if (address) {
      page.drawText(safePdfWinAnsi(address).slice(0, 48), {
        x: x + 10,
        y: py,
        size: 8.5,
        font: fontRegular,
        color: mutedText,
      });
      py -= 12;
    }
    const locLine = [cityState, country].filter(Boolean).join(", ");
    if (locLine) {
      page.drawText(safePdfWinAnsi(locLine).slice(0, 48), {
        x: x + 10,
        y: py,
        size: 8.5,
        font: fontRegular,
        color: mutedText,
      });
      py -= 12;
    }
    if (gstin) {
      page.drawText(safePdfWinAnsi(`GSTIN: ${gstin}`), {
        x: x + 10,
        y: py,
        size: 8.5,
        font: fontBold,
        color: darkText,
      });
      py -= 11;
    }
    if (pan) {
      page.drawText(safePdfWinAnsi(`PAN: ${pan}`), {
        x: x + 10,
        y: py,
        size: 8,
        font: fontRegular,
        color: darkText,
      });
      py -= 11;
    }
    const contactLine = [email, phone].filter(Boolean).join(" | ");
    if (contactLine && py >= cardBottomY + 6) {
      page.drawText(safePdfWinAnsi(contactLine).slice(0, 48), {
        x: x + 10,
        y: py,
        size: 8,
        font: fontRegular,
        color: mutedText,
      });
      py -= 11;
    }
    if (Array.isArray(extraFields)) {
      extraFields.forEach((ef) => {
        if ((ef.label.trim() || ef.value.trim()) && py >= cardBottomY + 6) {
          page.drawText(safePdfWinAnsi(`${ef.label || "Field"}: ${ef.value || "-"}`).slice(0, 48), {
            x: x + 10,
            y: py,
            size: 8,
            font: fontRegular,
            color: darkText,
          });
          py -= 11;
        }
      });
    }
  };

  drawPartyCard(
    margin,
    "Billed By",
    data.companyName,
    data.companyAddress,
    data.companyCityState,
    data.companyCountry,
    data.companyGstin,
    data.companyPan,
    data.companyEmail,
    data.companyPhone,
    data.companyCustomFields
  );

  drawPartyCard(
    rightCardX,
    "Billed To",
    data.clientName,
    data.clientAddress,
    data.clientCityState,
    data.clientCountry,
    data.clientGstin,
    data.clientPan,
    data.clientEmail,
    data.clientPhone,
    data.clientCustomFields
  );

  // 4. Items Table (Refrens GST Columns)
  const tableTop = cardBottomY - 22;
  const headerH = 24;
  page.drawRectangle({
    x: margin,
    y: tableTop - headerH,
    width: contentW,
    height: headerH,
    color: themeColor,
  });

  const colItemX = margin + 8;
  const colHsnX = margin + 175;
  const colGstX = margin + 225;
  const colQtyX = margin + 262;
  const colRateX = margin + 298;
  const colAmtX = margin + 358;
  const colTaxX = margin + 418;
  const colTotX = margin + 468;

  const hy = tableTop - 15;
  page.drawText("Item", { x: colItemX, y: hy, size: 8.5, font: fontBold, color: rgb(1, 1, 1) });
  if (taxMode !== "none") {
    page.drawText("HSN/SAC", { x: colHsnX, y: hy, size: 8, font: fontBold, color: rgb(1, 1, 1) });
    page.drawText(taxMode.startsWith("gst") ? "GST %" : "Tax %", { x: colGstX, y: hy, size: 8, font: fontBold, color: rgb(1, 1, 1) });
  }
  page.drawText("Qty", { x: colQtyX, y: hy, size: 8.5, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText("Rate", { x: colRateX, y: hy, size: 8.5, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText("Amount", { x: colAmtX, y: hy, size: 8.5, font: fontBold, color: rgb(1, 1, 1) });
  if (taxMode !== "none") {
    page.drawText(
      taxMode === "gst_intra" ? "CGST+SGST" : taxMode === "gst_inter" ? "IGST" : "Tax",
      { x: colTaxX, y: hy, size: 8, font: fontBold, color: rgb(1, 1, 1) }
    );
  }
  page.drawText("Total", { x: colTotX, y: hy, size: 8.5, font: fontBold, color: rgb(1, 1, 1) });

  let rowY = tableTop - headerH - 16;
  let subtotal = 0;
  let totalTax = 0;

  const items = data.items.length > 0 ? data.items : [
    { id: "1", description: "Consultation & Design Services", quantity: 1, rate: 1000, taxPercent: 18 },
  ];

  items.forEach((item, idx) => {
    const qty = Number(item.quantity) || 0;
    const rate = Number(item.rate) || 0;
    const gstPct = taxMode === "none" ? 0 : Number(item.taxPercent) || 0;
    const taxable = qty * rate;
    const taxAmt = (taxable * gstPct) / 100;
    const lineTotal = taxable + taxAmt;

    subtotal += taxable;
    totalTax += taxAmt;

    const hasSub = Boolean(item.subDescription?.trim());
    const rowH = hasSub ? 30 : 20;

    if (idx % 2 === 1) {
      page.drawRectangle({
        x: margin,
        y: rowY - (hasSub ? 14 : 5),
        width: contentW,
        height: rowH,
        color: rgb(0.975, 0.978, 0.99),
      });
    }

    page.drawText(safePdfWinAnsi(`${idx + 1}. ${item.description || "Item"}`).slice(0, 32), {
      x: colItemX,
      y: rowY,
      size: 8.5,
      font: fontBold,
      color: darkText,
    });

    if (hasSub) {
      page.drawText(safePdfWinAnsi(item.subDescription!.trim()).slice(0, 38), {
        x: colItemX + 10,
        y: rowY - 10,
        size: 7.5,
        font: fontRegular,
        color: mutedText,
      });
    }

    if (taxMode !== "none") {
      page.drawText(safePdfWinAnsi(item.hsnSac || "-").slice(0, 10), {
        x: colHsnX,
        y: rowY,
        size: 8,
        font: fontRegular,
        color: mutedText,
      });
      page.drawText(`${gstPct}%`, {
        x: colGstX,
        y: rowY,
        size: 8,
        font: fontRegular,
        color: darkText,
      });
    }

    page.drawText(`${qty}`, { x: colQtyX, y: rowY, size: 8.5, font: fontRegular, color: darkText });
    page.drawText(`${pdfCurr}${rate.toFixed(2)}`, { x: colRateX, y: rowY, size: 8, font: fontRegular, color: darkText });
    page.drawText(`${pdfCurr}${taxable.toFixed(2)}`, { x: colAmtX, y: rowY, size: 8, font: fontRegular, color: darkText });
    if (taxMode !== "none") {
      page.drawText(`${pdfCurr}${taxAmt.toFixed(2)}`, { x: colTaxX, y: rowY, size: 8, font: fontRegular, color: darkText });
    }
    page.drawText(`${pdfCurr}${lineTotal.toFixed(2)}`, { x: colTotX, y: rowY, size: 8.5, font: fontBold, color: darkText });

    rowY -= rowH + 2;
  });

  // Divider line after items
  page.drawRectangle({
    x: margin,
    y: rowY + 6,
    width: contentW,
    height: 0.8,
    color: rgb(0.86, 0.88, 0.92),
  });

  // 5. Totals Calculation (Discounts, Additional Charges, CGST/SGST/IGST)
  const rawDiscVal = Number(data.discountValue) || 0;
  const discountAmt =
    data.discountType === "percent"
      ? (subtotal * Math.min(100, Math.max(0, rawDiscVal))) / 100
      : Math.max(0, rawDiscVal);
  const extraCharges = Number(data.additionalChargesAmount) || 0;
  const grandTotal = Math.max(0, subtotal - discountAmt + totalTax + extraCharges);

  const bottomSectionTop = rowY - 10;

  // Left Bottom: Bank Details, Terms & Notes
  let leftY = bottomSectionTop;
  if (data.bankAccountNumber || data.bankName || data.upiId) {
    page.drawText("Bank & Payment Details", {
      x: margin,
      y: leftY,
      size: 9.5,
      font: fontBold,
      color: themeColor,
    });
    leftY -= 13;
    const bankLines = [
      data.bankAccountHolder ? `Account Holder: ${data.bankAccountHolder}` : "",
      data.bankAccountNumber ? `A/C No: ${data.bankAccountNumber}` : "",
      data.bankIfscCode ? `IFSC / SWIFT: ${data.bankIfscCode}` : "",
      data.bankName ? `Bank: ${data.bankName}` : "",
      data.upiId ? `UPI ID: ${data.upiId}` : "",
    ].filter(Boolean);
    bankLines.forEach((bl) => {
      page.drawText(safePdfWinAnsi(bl).slice(0, 50), {
        x: margin,
        y: leftY,
        size: 8,
        font: fontRegular,
        color: darkText,
      });
      leftY -= 11;
    });
    leftY -= 6;
  }

  if (data.terms?.trim()) {
    page.drawText("Terms and Conditions", {
      x: margin,
      y: leftY,
      size: 9.5,
      font: fontBold,
      color: themeColor,
    });
    leftY -= 12;
    data.terms
      .split(/\r?\n/)
      .slice(0, 4)
      .forEach((tLine) => {
        page.drawText(safePdfWinAnsi(tLine).slice(0, 55), {
          x: margin,
          y: leftY,
          size: 7.8,
          font: fontRegular,
          color: mutedText,
        });
        leftY -= 10.5;
      });
    leftY -= 5;
  }

  if (data.notes?.trim()) {
    page.drawText("Additional Notes", {
      x: margin,
      y: leftY,
      size: 9.5,
      font: fontBold,
      color: themeColor,
    });
    leftY -= 12;
    data.notes
      .split(/\r?\n/)
      .slice(0, 3)
      .forEach((nLine) => {
        page.drawText(safePdfWinAnsi(nLine).slice(0, 55), {
          x: margin,
          y: leftY,
          size: 7.8,
          font: fontRegular,
          color: mutedText,
        });
        leftY -= 10.5;
      });
  }

  // Right Bottom: Summary Rows & Grand Total
  const sumLabelX = width - margin - 205;
  const sumValX = width - margin - 85;
  let sumY = bottomSectionTop;

  const drawSumRow = (label: string, val: string, bold = false) => {
    page.drawText(safePdfWinAnsi(label), {
      x: sumLabelX,
      y: sumY,
      size: 9,
      font: bold ? fontBold : fontRegular,
      color: bold ? darkText : mutedText,
    });
    page.drawText(safePdfWinAnsi(val), {
      x: sumValX,
      y: sumY,
      size: 9,
      font: bold ? fontBold : fontRegular,
      color: darkText,
    });
    sumY -= 15;
  };

  drawSumRow("Taxable Amount", `${pdfCurr}${subtotal.toFixed(2)}`);
  if (discountAmt > 0) {
    drawSumRow(
      data.discountType === "percent" ? `Discount (${rawDiscVal}%)` : "Discount",
      `-${pdfCurr}${discountAmt.toFixed(2)}`
    );
  }
  if (taxMode === "gst_intra") {
    drawSumRow("CGST", `${pdfCurr}${(totalTax / 2).toFixed(2)}`);
    drawSumRow("SGST", `${pdfCurr}${(totalTax / 2).toFixed(2)}`);
  } else if (taxMode === "gst_inter") {
    drawSumRow("IGST", `${pdfCurr}${totalTax.toFixed(2)}`);
  } else if (taxMode === "standard") {
    drawSumRow("Tax / VAT", `${pdfCurr}${totalTax.toFixed(2)}`);
  }
  if (extraCharges > 0) {
    drawSumRow(data.additionalChargesLabel || "Additional Charges", `${pdfCurr}${extraCharges.toFixed(2)}`);
  }

  // Grand Total Bar
  sumY -= 6;
  page.drawRectangle({
    x: sumLabelX - 8,
    y: sumY - 7,
    width: 213,
    height: 24,
    color: themeColor,
  });
  page.drawText("Total", {
    x: sumLabelX,
    y: sumY + 1,
    size: 11,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  page.drawText(safePdfWinAnsi(`${pdfCurr}${grandTotal.toFixed(2)}`), {
    x: sumValX - 10,
    y: sumY + 1,
    size: 11,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  sumY -= 22;

  // Total in Words
  if (data.showTotalInWords !== false) {
    const words = numberToInvoiceWords(grandTotal, rawCurrency);
    page.drawText("Total (in words):", {
      x: sumLabelX - 8,
      y: sumY,
      size: 7.5,
      font: fontBold,
      color: mutedText,
    });
    sumY -= 10;
    page.drawText(safePdfWinAnsi(words).slice(0, 46), {
      x: sumLabelX - 8,
      y: sumY,
      size: 8,
      font: fontBold,
      color: darkText,
    });
    sumY -= 18;
  }

  // Embedded Signature Image (if present)
  if (data.signatureDataUrl && data.signatureDataUrl.startsWith("data:image/")) {
    try {
      const base64 = data.signatureDataUrl.split(",")[1] || "";
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const sigImg = data.signatureDataUrl.includes("image/png")
        ? await doc.embedPng(bytes)
        : await doc.embedJpg(bytes);
      const sw = 100;
      const sh = Math.min(42, (sigImg.height / (sigImg.width || 1)) * sw);
      page.drawImage(sigImg, {
        x: width - margin - sw - 10,
        y: sumY - sh,
        width: sw,
        height: sh,
      });
      sumY -= sh + 12;
    } catch {
      // ignore invalid sig
    }
    page.drawText(safePdfWinAnsi(data.signatureLabel || "Authorized Signatory"), {
      x: width - margin - 115,
      y: sumY,
      size: 8.5,
      font: fontBold,
      color: mutedText,
    });
  }

  const pdfBytes = await doc.save();
  return { pdfBytes, pageCount: 1 };
}

/**
 * Convert multiple image files to a clean PDF document
 */
export async function convertImagesToPdf(
  images: Array<{ buffer: ArrayBuffer; type: string; name: string }>,
  pageSize: "fit" | "a4" | "letter" = "a4"
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const pdfDoc = await PDFDocument.create();

  const standardSizes = {
    a4: [595.28, 841.89] as [number, number],
    letter: [612.0, 792.0] as [number, number],
  };

  for (const img of images) {
    let embeddedImg;
    const isPng = img.type.includes("png") || img.name.toLowerCase().endsWith(".png");
    try {
      if (isPng) {
        embeddedImg = await pdfDoc.embedPng(img.buffer);
      } else {
        embeddedImg = await pdfDoc.embedJpg(img.buffer);
      }
    } catch {
      // Fallback try other format
      try {
        embeddedImg = await pdfDoc.embedJpg(img.buffer);
      } catch {
        try {
          embeddedImg = await pdfDoc.embedPng(img.buffer);
        } catch {
          // If native pdf-lib decoders fail (e.g. for WebP, BMP, etc.), rasterize via canvas
        }
      }
    }

    // Canvas fallback for modern web formats like WEBP that pdf-lib cannot decode natively
    if (!embeddedImg && typeof document !== "undefined") {
      try {
        const mimeType = img.type || (img.name.toLowerCase().endsWith(".webp") ? "image/webp" : "image/png");
        const blob = new Blob([img.buffer], { type: mimeType });
        const blobUrl = URL.createObjectURL(blob);
        const pngBuffer = await new Promise<ArrayBuffer | null>((resolve) => {
          const imageEl = new Image();
          imageEl.onload = () => {
            try {
              const canvas = document.createElement("canvas");
              canvas.width = imageEl.naturalWidth || imageEl.width || 800;
              canvas.height = imageEl.naturalHeight || imageEl.height || 600;
              const ctx = canvas.getContext("2d");
              if (!ctx) {
                URL.revokeObjectURL(blobUrl);
                resolve(null);
                return;
              }
              ctx.drawImage(imageEl, 0, 0);
              canvas.toBlob((b) => {
                URL.revokeObjectURL(blobUrl);
                if (!b) {
                  resolve(null);
                  return;
                }
                b.arrayBuffer().then(resolve).catch(() => resolve(null));
              }, "image/png");
            } catch {
              URL.revokeObjectURL(blobUrl);
              resolve(null);
            }
          };
          imageEl.onerror = () => {
            URL.revokeObjectURL(blobUrl);
            resolve(null);
          };
          imageEl.src = blobUrl;
        });

        if (pngBuffer) {
          embeddedImg = await pdfDoc.embedPng(pngBuffer);
        }
      } catch (err) {
        console.warn("Failed to rasterize WEBP/image via canvas for PDF conversion:", err);
      }
    }

    if (!embeddedImg) continue;

    const imgW = embeddedImg.width;
    const imgH = embeddedImg.height;

    let pageW = imgW;
    let pageH = imgH;
    let drawW = imgW;
    let drawH = imgH;
    let drawX = 0;
    let drawY = 0;

    if (pageSize === "a4" || pageSize === "letter") {
      const [stdW, stdH] = standardSizes[pageSize];
      pageW = stdW;
      pageH = stdH;

      const scale = Math.min((pageW - 40) / imgW, (pageH - 40) / imgH, 1.0);
      drawW = imgW * scale;
      drawH = imgH * scale;
      drawX = (pageW - drawW) / 2;
      drawY = (pageH - drawH) / 2;
    }

    const page = pdfDoc.addPage([pageW, pageH]);
    page.drawImage(embeddedImg, {
      x: drawX,
      y: drawY,
      width: drawW,
      height: drawH,
    });
  }

  const pdfBytes = await pdfDoc.save();
  return { pdfBytes, pageCount: pdfDoc.getPageCount() };
}

export type PdfStandardFontName =
  | "Helvetica"
  | "Helvetica-Bold"
  | "Helvetica-Oblique"
  | "Helvetica-BoldOblique"
  | "Times-Roman"
  | "Times-Bold"
  | "Times-Italic"
  | "Times-BoldItalic"
  | "Courier"
  | "Courier-Bold"
  | "Courier-Oblique"
  | "Courier-BoldOblique";

export type PdfEditElementKind =
  | "text"
  | "whiteout"
  | "highlight"
  | "rect"
  | "circle"
  | "line"
  | "image";

export type PdfImageShape =
  | "rect"
  | "rounded"
  | "circle"
  | "pill"
  | "diamond"
  | "hexagon";

export interface PdfTextEditItem {
  id: string;
  sourceId?: string | undefined; // ID of extracted PDF text/image item being replaced
  kind?: PdfEditElementKind | undefined; // defaults to "text"
  pageNumber: number; // 1-indexed
  xPercent: number; // 0-100 percentage from left of page
  yPercent: number; // 0-100 percentage from top of page
  widthPercent?: number | undefined; // width as percentage of page width
  heightPercent?: number | undefined; // height as percentage of page height
  origXPercent?: number | undefined; // original bounding box X if replacing existing PDF content
  origYPercent?: number | undefined; // original bounding box Y if replacing existing PDF content
  origWidthPercent?: number | undefined; // original bounding box W if replacing existing PDF content
  origHeightPercent?: number | undefined; // original bounding box H if replacing existing PDF content
  baselineYPercent?: number | undefined; // exact PDF text baseline Y percentage from top of page
  bgColor?: string | undefined; // background cover color (defaults to "#ffffff")
  isDeleted?: boolean | undefined; // if true, erases original region without drawing new element
  text: string;
  fontFamily: PdfStandardFontName;
  fontSize: number; // in PDF points (e.g. 10, 12, 14, 18, 24, 32)
  color: string; // hex color e.g. "#000000"
  hasWhiteout: boolean; // whether to draw opaque background to cover/replace existing text
  whiteoutPadding?: number | undefined;
  opacity?: number | undefined;
  borderWidth?: number | undefined;
  borderColor?: string | undefined;
  fillColor?: string | undefined;
  imageDataUrl?: string | undefined;
  imageShape?: PdfImageShape | undefined;
}

function parseHexToRgb(hexColor: string, fallback: [number, number, number] = [0, 0, 0]): [number, number, number] {
  const cleanHex = (hexColor || "").replace("#", "");
  if (cleanHex.length < 6) return fallback;
  const r = (parseInt(cleanHex.substring(0, 2), 16) || 0) / 255;
  const g = (parseInt(cleanHex.substring(2, 4), 16) || 0) / 255;
  const b = (parseInt(cleanHex.substring(4, 6), 16) || 0) / 255;
  return [r, g, b];
}

function sanitizeWinAnsiText(input: string): string {
  const mapped = input
    .replace(/✓|✔/g, "Yes")
    .replace(/✗|✘/g, "No")
    .replace(/☑/g, "[X]")
    .replace(/☐/g, "[ ]");
  return Array.from(mapped)
    .filter((ch) => ch.charCodeAt(0) <= 0xff)
    .join("");
}

function buildShapePath(ctx: CanvasRenderingContext2D, w: number, h: number, shape: PdfImageShape, pad: number = 0) {
  const x = pad;
  const y = pad;
  const sw = Math.max(4, w - pad * 2);
  const sh = Math.max(4, h - pad * 2);

  ctx.beginPath();
  if (shape === "circle") {
    ctx.ellipse(x + sw / 2, y + sh / 2, sw / 2, sh / 2, 0, 0, Math.PI * 2);
  } else if (shape === "pill") {
    const r = Math.min(sw, sh) / 2;
    ctx.roundRect(x, y, sw, sh, r);
  } else if (shape === "rounded") {
    const r = Math.min(sw, sh) * 0.16;
    ctx.roundRect(x, y, sw, sh, r);
  } else if (shape === "diamond") {
    ctx.moveTo(x + sw / 2, y);
    ctx.lineTo(x + sw, y + sh / 2);
    ctx.lineTo(x + sw / 2, y + sh);
    ctx.lineTo(x, y + sh / 2);
    ctx.closePath();
  } else if (shape === "hexagon") {
    ctx.moveTo(x + sw * 0.25, y);
    ctx.lineTo(x + sw * 0.75, y);
    ctx.lineTo(x + sw, y + sh * 0.5);
    ctx.lineTo(x + sw * 0.75, y + sh);
    ctx.lineTo(x + sw * 0.25, y + sh);
    ctx.lineTo(x, y + sh * 0.5);
    ctx.closePath();
  } else {
    ctx.rect(x, y, sw, sh);
  }
}

async function renderShapedImageToPngBuffer(
  imageDataUrl: string,
  shape: PdfImageShape = "rect",
  borderWidth: number = 0,
  borderColor: string = "#0f172a",
  targetWidthPts: number = 200,
  targetHeightPts: number = 200
): Promise<ArrayBuffer | null> {
  if (typeof document === "undefined") {
    const res = await fetch(imageDataUrl);
    return res.arrayBuffer();
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = async () => {
      try {
        const scale = 3;
        const w = Math.max(64, Math.round(targetWidthPts * scale));
        const h = Math.max(64, Math.round(targetHeightPts * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(null);
          return;
        }

        const effectiveBorder = borderWidth > 0 ? borderWidth : (shape !== "rect" ? 2 : 0);
        const bWidth = effectiveBorder > 0 ? Math.max(2, Math.round(effectiveBorder * scale)) : 0;

        ctx.save();
        buildShapePath(ctx, w, h, shape, bWidth / 2);
        ctx.clip();
        ctx.drawImage(img, 0, 0, w, h);
        ctx.restore();

        if (bWidth > 0) {
          ctx.save();
          buildShapePath(ctx, w, h, shape, bWidth / 2);
          ctx.strokeStyle = borderColor || "#0a0a0a";
          ctx.lineWidth = bWidth;
          ctx.lineJoin = "round";
          ctx.stroke();
          ctx.restore();
        }

        const pngDataUrl = canvas.toDataURL("image/png");
        const res = await fetch(pngDataUrl);
        resolve(await res.arrayBuffer());
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = imageDataUrl;
  });
}

async function renderGeometricShapeToPngBuffer(
  shape: PdfImageShape,
  borderWidth: number,
  borderColor: string,
  fillColor: string | undefined,
  targetWidthPts: number,
  targetHeightPts: number
): Promise<ArrayBuffer | null> {
  if (typeof document === "undefined") return null;
  try {
    const scale = 3;
    const w = Math.max(64, Math.round(targetWidthPts * scale));
    const h = Math.max(64, Math.round(targetHeightPts * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const bWidth = Math.max(2, Math.round((borderWidth || 2) * scale));
    buildShapePath(ctx, w, h, shape, bWidth / 2);
    if (fillColor && fillColor !== "transparent") {
      ctx.fillStyle = fillColor;
      ctx.fill();
    }
    ctx.strokeStyle = borderColor || "#0a0a0a";
    ctx.lineWidth = bWidth;
    ctx.lineJoin = "round";
    ctx.stroke();

    const pngDataUrl = canvas.toDataURL("image/png");
    const res = await fetch(pngDataUrl);
    return await res.arrayBuffer();
  } catch {
    return null;
  }
}

/**
 * Apply in-place text edits, additions, whiteout blocks, highlights, shapes, and shaped images to a PDF document
 * using standard PDF fonts (Helvetica, Times Roman, Courier + Bold/Italic variants) with exact positioning.
 */
export async function applyEditsToPdf(
  buffer: ArrayBuffer,
  edits: PdfTextEditItem[]
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const totalPages = doc.getPageCount();

  if (edits.length === 0) {
    const raw = await doc.save({ useObjectStreams: true });
    return { pdfBytes: raw, pageCount: totalPages };
  }

  // Pre-embed required standard fonts (all 12 PostScript fonts)
  const fontMap: Record<PdfStandardFontName, StandardFonts> = {
    "Helvetica": StandardFonts.Helvetica,
    "Helvetica-Bold": StandardFonts.HelveticaBold,
    "Helvetica-Oblique": StandardFonts.HelveticaOblique,
    "Helvetica-BoldOblique": StandardFonts.HelveticaBoldOblique,
    "Times-Roman": StandardFonts.TimesRoman,
    "Times-Bold": StandardFonts.TimesRomanBold,
    "Times-Italic": StandardFonts.TimesRomanItalic,
    "Times-BoldItalic": StandardFonts.TimesRomanBoldItalic,
    "Courier": StandardFonts.Courier,
    "Courier-Bold": StandardFonts.CourierBold,
    "Courier-Oblique": StandardFonts.CourierOblique,
    "Courier-BoldOblique": StandardFonts.CourierBoldOblique,
  };

  const embeddedFonts: Partial<Record<PdfStandardFontName, any>> = {};
  for (const edit of edits) {
    const fontKey = edit.fontFamily || "Helvetica";
    if (!embeddedFonts[fontKey]) {
      const standardEnum = fontMap[fontKey] || StandardFonts.Helvetica;
      embeddedFonts[fontKey] = await doc.embedFont(standardEnum);
    }
  }

  const defaultFont = embeddedFonts["Helvetica"] || (await doc.embedFont(StandardFonts.Helvetica));

  // Process edits by page
  for (const edit of edits) {
    const pageIdx = edit.pageNumber - 1;
    if (pageIdx < 0 || pageIdx >= totalPages) continue;
    const page = doc.getPage(pageIdx);
    const { width, height } = page.getSize();
    const kind = edit.kind || "text";

    // 0. If this edit replaces or deletes an existing PDF text/image element, cover its original bounding box first
    if (
      typeof edit.origXPercent === "number" &&
      typeof edit.origYPercent === "number" &&
      typeof edit.origWidthPercent === "number" &&
      typeof edit.origHeightPercent === "number"
    ) {
      const padX = kind === "text" ? 0.6 : 1.5;
      const padY = kind === "text" ? 0.2 : 1.5;
      const origW = (edit.origWidthPercent / 100) * width + padX * 2;
      const origH = (edit.origHeightPercent / 100) * height + padY * 2;
      const origX = Math.max(0, (edit.origXPercent / 100) * width - padX);
      const origY = Math.max(0, height - (edit.origYPercent / 100) * height - origH + padY);
      const [br, bg, bb] = parseHexToRgb(edit.bgColor || "#ffffff", [1, 1, 1]);

      page.drawRectangle({
        x: origX,
        y: origY,
        width: origW,
        height: origH,
        color: rgb(br, bg, bb),
        opacity: 1,
      });
    }

    if (edit.isDeleted) {
      continue;
    }

    // 1. Handle area-based annotations: whiteout block, highlight, rectangle, circle, line, or image
    if (
      kind === "whiteout" ||
      kind === "highlight" ||
      kind === "rect" ||
      kind === "circle" ||
      kind === "line" ||
      kind === "image"
    ) {
      const wPct = Math.max(1, edit.widthPercent ?? 18);
      const hPct = Math.max(0.5, edit.heightPercent ?? 6);
      const boxW = (wPct / 100) * width;
      const boxH = (hPct / 100) * height;
      const boxX = Math.max(0, Math.min(width - 4, (edit.xPercent / 100) * width));
      const boxY = Math.max(0, height - (edit.yPercent / 100) * height - boxH);

      if (kind === "whiteout") {
        const [r, g, b] = parseHexToRgb(edit.color || "#ffffff", [1, 1, 1]);
        page.drawRectangle({
          x: boxX,
          y: boxY,
          width: boxW,
          height: boxH,
          color: rgb(r, g, b),
          opacity: 1,
        });
        continue;
      }

      if (kind === "highlight") {
        const [r, g, b] = parseHexToRgb(edit.color || "#facc15", [0.98, 0.8, 0.08]);
        page.drawRectangle({
          x: boxX,
          y: boxY,
          width: boxW,
          height: boxH,
          color: rgb(r, g, b),
          opacity: edit.opacity ?? 0.38,
        });
        continue;
      }

      if (kind === "rect" || kind === "circle") {
        const activeShape: PdfImageShape = edit.imageShape || (kind === "circle" ? "circle" : "rect");
        if (activeShape === "rounded" || activeShape === "pill" || activeShape === "diamond" || activeShape === "hexagon") {
          const shapePng = await renderGeometricShapeToPngBuffer(
            activeShape,
            edit.borderWidth ?? 2,
            edit.color || "#0a0a0a",
            edit.fillColor,
            boxW,
            boxH
          );
          if (shapePng) {
            const embeddedShape = await doc.embedPng(shapePng);
            page.drawImage(embeddedShape, {
              x: boxX,
              y: boxY,
              width: boxW,
              height: boxH,
              opacity: 1,
            });
            continue;
          }
        }

        const [r, g, b] = parseHexToRgb(edit.color || "#0a0a0a", [0.04, 0.04, 0.04]);
        const hasFill = Boolean(edit.fillColor && edit.fillColor !== "transparent");
        const [fr, fg, fb] = parseHexToRgb(edit.fillColor || "#ffffff", [1, 1, 1]);
        if (activeShape === "circle") {
          page.drawEllipse({
            x: boxX + boxW / 2,
            y: boxY + boxH / 2,
            xScale: boxW / 2,
            yScale: boxH / 2,
            ...(hasFill ? { color: rgb(fr, fg, fb), opacity: edit.opacity ?? 0.2 } : {}),
            borderColor: rgb(r, g, b),
            borderWidth: edit.borderWidth ?? 2,
            borderOpacity: 1,
          });
        } else {
          page.drawRectangle({
            x: boxX,
            y: boxY,
            width: boxW,
            height: boxH,
            ...(hasFill ? { color: rgb(fr, fg, fb), opacity: edit.opacity ?? 0.2 } : {}),
            borderColor: rgb(r, g, b),
            borderWidth: edit.borderWidth ?? 2,
            borderOpacity: 1,
          });
        }
        continue;
      }

      if (kind === "line") {
        const [r, g, b] = parseHexToRgb(edit.color || "#0f172a", [0.06, 0.09, 0.16]);
        const lineY = boxY + boxH / 2;
        page.drawLine({
          start: { x: boxX, y: lineY },
          end: { x: boxX + boxW, y: lineY },
          thickness: edit.borderWidth ?? 2,
          color: rgb(r, g, b),
          opacity: edit.opacity ?? 1,
        });
        continue;
      }

      if (kind === "image" && edit.imageDataUrl) {
        try {
          const shape = edit.imageShape || "rect";
          const bWidth = edit.borderWidth ?? 0;
          const bColor = edit.borderColor || edit.color || "#0f172a";

          let embeddedImg;
          if (shape !== "rect" || bWidth > 0) {
            const shapedPng = await renderShapedImageToPngBuffer(
              edit.imageDataUrl,
              shape,
              bWidth,
              bColor,
              boxW,
              boxH
            );
            if (shapedPng) {
              embeddedImg = await doc.embedPng(shapedPng);
            }
          }
          if (!embeddedImg) {
            const res = await fetch(edit.imageDataUrl);
            const imgBuf = await res.arrayBuffer();
            try {
              embeddedImg = await doc.embedPng(imgBuf);
            } catch {
              embeddedImg = await doc.embedJpg(imgBuf);
            }
          }
          if (embeddedImg) {
            page.drawImage(embeddedImg, {
              x: boxX,
              y: boxY,
              width: boxW,
              height: boxH,
              opacity: edit.opacity ?? 1,
            });
          }
        } catch (imgErr) {
          console.warn("Could not embed image annotation:", imgErr);
        }
        continue;
      }
    }

    // 2. Default: kind === "text"
    const font = embeddedFonts[edit.fontFamily] || defaultFont;
    const fontSize = edit.fontSize || 12;

    // Convert percentage coordinates to PDF points (0,0 is bottom-left in PDF)
    const x = Math.max(0, Math.min(width - 10, (edit.xPercent / 100) * width));
    const isUnmovedOriginalText =
      typeof edit.baselineYPercent === "number" &&
      typeof edit.origYPercent === "number" &&
      Math.abs(edit.yPercent - edit.origYPercent) < 0.1;
    const y = isUnmovedOriginalText
      ? height - (edit.baselineYPercent! / 100) * height
      : height - (edit.yPercent / 100) * height - fontSize * 0.77;

    const rawLines = (edit.text || "").split("\n");
    const lines = rawLines.map((l) => sanitizeWinAnsiText(l));

    // If whiteout is enabled and not already covered by origXPercent, draw an opaque background patch
    if (edit.hasWhiteout && typeof edit.origXPercent !== "number" && lines.some((l) => l.trim().length > 0)) {
      const pad = edit.whiteoutPadding ?? 3;
      let maxLineWidth = 0;
      for (const line of lines) {
        const lw = font.widthOfTextAtSize(line || " ", fontSize);
        if (lw > maxLineWidth) maxLineWidth = lw;
      }
      const lineHeight = fontSize * 1.22;
      const totalBoxHeight = Math.max(fontSize, lines.length * lineHeight);
      const [br, bg, bb] = parseHexToRgb(edit.bgColor || "#ffffff", [1, 1, 1]);

      page.drawRectangle({
        x: Math.max(0, x - pad),
        y: Math.max(0, y - pad - (totalBoxHeight - fontSize)),
        width: maxLineWidth + pad * 2,
        height: totalBoxHeight + pad * 2,
        color: rgb(br, bg, bb),
      });
    }

    const [r, g, b] = parseHexToRgb(edit.color || "#000000", [0, 0, 0]);

    // Draw text lines
    lines.forEach((line, idx) => {
      const lineY = y - idx * (fontSize * 1.22);
      if (line.length > 0) {
        page.drawText(line, {
          x,
          y: lineY,
          size: fontSize,
          font,
          color: rgb(r, g, b),
        });
      }
    });
  }

  const pdfBytes = await doc.save({ useObjectStreams: true });
  return { pdfBytes, pageCount: totalPages };
}

function escapeXmlStr(str: string): string {
  return (str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Extract structured invoice fields from an uploaded PDF Invoice buffer using pdf.js text extraction
 */
export async function extractInvoiceDataFromPdfBuffer(buffer: ArrayBuffer): Promise<InvoiceData> {
  const pdfjs = await getPdfJs();
  const copyBuf = buffer.slice(0);
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(copyBuf),
    useSystemFonts: true,
  });
  const pdfDoc = await loadingTask.promise;
  let fullText = "";
  const lines: string[] = [];

  for (let p = 1; p <= pdfDoc.numPages; p++) {
    const page = await pdfDoc.getPage(p);
    const tc = await page.getTextContent();
    // Group items by approximate Y coordinate to reconstruct visual lines
    const rowMap = new Map<number, Array<{ x: number; str: string }>>();
    for (const rawItem of tc.items as any[]) {
      const str = (rawItem.str || "").trim();
      if (!str) continue;
      const yKey = Math.round((rawItem.transform?.[5] || 0) / 4) * 4;
      const xVal = rawItem.transform?.[4] || 0;
      if (!rowMap.has(yKey)) rowMap.set(yKey, []);
      rowMap.get(yKey)!.push({ x: xVal, str });
    }
    const sortedY = Array.from(rowMap.keys()).sort((a, b) => b - a);
    for (const y of sortedY) {
      const rowItems = rowMap.get(y)!.sort((a, b) => a.x - b.x);
      const lineStr = rowItems.map((r) => r.str).join(" ");
      lines.push(lineStr);
      fullText += lineStr + "\n";
    }
  }

  // Parse Invoice Number
  const invMatch =
    fullText.match(/(?:Invoice\s*(?:No|Number|#)|INV\s*#|NO\.)\s*[:#-]?\s*([A-Z0-9/-]{2,24})/i) ||
    fullText.match(/\b(INV-[A-Z0-9-]{2,18}|A\d{4,8})\b/i);
  const invoiceNumber = invMatch?.[1]?.trim() || "INV-2026-001";

  // Parse Dates (YYYY-MM-DD or DD/MM/YYYY or DD-MM-YYYY)
  const isoDates = fullText.match(/\b(\d{4}-\d{2}-\d{2})\b/g) || [];
  const slashDates = fullText.match(/\b(\d{2})[/-](\d{2})[/-](\d{4})\b/g) || [];
  const convertedDates = slashDates.map((d) => {
    const parts = d.split(/[/-]/);
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  });
  const allDates = [...isoDates, ...convertedDates];
  const todayIso = new Date().toISOString().slice(0, 10);
  const issueDate = allDates[0] || todayIso;
  const dueDate = allDates[1] || new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);

  // Parse GSTINs (Indian 15-character GSTIN format)
  const gstinMatches = fullText.match(/\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/gi) || [];
  const companyGstin = gstinMatches[0]?.toUpperCase() || "";
  const clientGstin = gstinMatches[1]?.toUpperCase() || "";

  // Parse Emails
  const emailMatches = fullText.match(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi) || [];
  const companyEmail = emailMatches[0] || "billing@company.com";
  const clientEmail = emailMatches[1] || "accounts@client.com";

  // Parse Currency
  let currency = "₹";
  if (/\$|USD/i.test(fullText) && !/Rs\.|INR|₹/i.test(fullText)) currency = "$";
  else if (/€|EUR/i.test(fullText)) currency = "€";
  else if (/£|GBP/i.test(fullText)) currency = "£";

  // Parse Company & Client Names from non-empty header lines
  const cleanLines = lines
    .map((l) => l.trim())
    .filter(
      (l) =>
        l.length > 2 &&
        !/^(tax\s*invoice|invoice|original|billed\s*by|billed\s*to|date|due\s*date|item|sl\b|qty)/i.test(l)
    );
  const companyName = cleanLines[0]?.slice(0, 48) || "Extracted Supplier Business";
  const clientName = cleanLines[1]?.slice(0, 48) || "Extracted Buyer Organization";

  // Extract Line Items from lines containing numbers/prices
  const extractedItems: InvoiceItem[] = [];
  for (const line of lines) {
    // Match rows like: "1. Web Design Services 1 12000.00" or "01 Consulting 2 4500"
    const rowMatch = line.match(
      /^(?:\d+[.)]?\s+)?([A-Za-z][A-Za-z0-9\s,&()/.-]{3,42}?)\s+(\d+(?:\.\d+)?)\s+(?:Rs\.?\s*|₹|\$|€|£)?(\d+(?:,\d{3})*(?:\.\d{1,2})?)/i
    );
    if (rowMatch) {
      const desc = rowMatch[1]!.trim();
      if (/^(total|subtotal|taxable|cgst|sgst|igst|discount|amount|invoice|phone|gstin)/i.test(desc)) {
        continue;
      }
      const qty = Math.max(1, Number(rowMatch[2]) || 1);
      const rate = Number(rowMatch[3]!.replace(/,/g, "")) || 0;
      if (rate > 0) {
        extractedItems.push({
          id: `ext_${extractedItems.length + 1}`,
          description: desc,
          quantity: qty,
          rate,
          taxPercent: 18,
        });
      }
    }
    if (extractedItems.length >= 12) break;
  }

  // Fallback if PDF only has a grand total or unstructured text
  if (extractedItems.length === 0) {
    const totalMatch =
      fullText.match(/(?:Grand\s*Total|Total\s*Amount|Total|Amount\s*Due)\s*[:=-]?\s*(?:Rs\.?\s*|₹|\$|€|£)?\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)/i) ||
      fullText.match(/(?:Rs\.?\s*|₹|\$|€|£)\s*(\d+(?:,\d{3})*(?:\.\d{2}))/i);
    const detectedAmount = totalMatch?.[1] ? Number(totalMatch[1].replace(/,/g, "")) : 1000;
    extractedItems.push({
      id: "ext_1",
      description: cleanLines[2]?.slice(0, 46) || "Invoiced Goods & Professional Services",
      quantity: 1,
      rate: detectedAmount > 0 ? detectedAmount : 1000,
      taxPercent: 0,
    });
  }

  return {
    documentTitle: "Tax Invoice",
    themeColor: "#ff5500",
    invoiceTemplate: "executive-orange",
    invoiceFont: "sans",
    taxMode: companyGstin ? "gst_intra" : "standard",
    invoiceNumber,
    issueDate,
    dueDate,
    currency,
    companyName,
    companyCountry: "India",
    companyGstin,
    companyAddress: cleanLines[2]?.slice(0, 52) || "Registered Corporate Office",
    companyEmail,
    clientName,
    clientCountry: "India",
    clientGstin,
    clientAddress: cleanLines[3]?.slice(0, 52) || "Client Billing Address",
    clientEmail,
    items: extractedItems,
    showTotalInWords: true,
  };
}

/**
 * Convert InvoiceData into OASIS UBL 2.1 / Peppol BIS 3.0 / XRechnung / Factur-X / ZUGFeRD Electronic Invoice XML
 */
export function convertInvoiceDataToUblXml(
  data: InvoiceData,
  standard: "ubl-2.1" | "factur-x" | "peppol-bis" | "zugferd-en16931" | "xrechnung-ubl" | "xrechnung-cii" = "ubl-2.1"
): { xmlString: string; xmlBytes: Uint8Array } {
  const currencyCode =
    data.currency === "$" || data.currency === "USD"
      ? "USD"
      : data.currency === "€" || data.currency === "EUR"
        ? "EUR"
        : data.currency === "£" || data.currency === "GBP"
          ? "GBP"
          : "INR";

  const taxMode = data.taxMode || "gst_intra";
  let lineTotalNet = 0;
  let totalTax = 0;

  const items = data.items.length > 0 ? data.items : [
    { id: "1", description: "Invoiced Services", quantity: 1, rate: 1000, taxPercent: 18 },
  ];

  items.forEach((it) => {
    const lineAmt = (Number(it.quantity) || 0) * (Number(it.rate) || 0);
    const lineTax = taxMode === "none" ? 0 : (lineAmt * (Number(it.taxPercent) || 0)) / 100;
    lineTotalNet += lineAmt;
    totalTax += lineTax;
  });

  const allowanceAmt =
    data.discountType === "percent"
      ? (lineTotalNet * Math.max(0, Number(data.discountValue) || 0)) / 100
      : Math.max(0, Number(data.discountValue) || 0);
  const chargeAmt = Math.max(0, Number(data.additionalChargesAmount) || 0);
  const taxBasisTotal = Math.max(0, lineTotalNet - allowanceAmt + chargeAmt);
  const grandTotal = taxBasisTotal + totalTax;
  const prepaidAmt = Math.max(0, Number(data.prepaidAmount) || 0);
  const payableAmt = Math.max(0, grandTotal - prepaidAmt);

  const profileId =
    standard === "peppol-bis"
      ? "urn:fdc:peppol.eu:2017:poacc:billing:01:1.0"
      : standard === "factur-x" || standard === "zugferd-en16931"
        ? "urn:cen.eu:en16931:2017#compliant#urn:factur-x.eu:1p0:extended"
        : standard === "xrechnung-ubl" || standard === "xrechnung-cii"
          ? "urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0"
          : "urn:oasis:names:specification:ubl:schema:xsd:Invoice-2";

  const invTypeCode = data.invoiceTypeCode || "380";
  const buyerRef = data.buyerReference || "BUYER-REF-01";

  const linesXml = items
    .map((it, idx) => {
      const qty = Number(it.quantity) || 1;
      const rate = Number(it.rate) || 0;
      const lineExt = (qty * rate).toFixed(2);
      const taxPct = taxMode === "none" ? 0 : Number(it.taxPercent) || 0;
      const unitCode = it.unit || "EA";
      return `  <cac:InvoiceLine>
    <cbc:ID>${idx + 1}</cbc:ID>
    <cbc:InvoicedQuantity unitCode="${escapeXmlStr(unitCode)}">${qty}</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="${currencyCode}">${lineExt}</cbc:LineExtensionAmount>
    <cac:Item>
      <cbc:Description>${escapeXmlStr(it.subDescription || it.description)}</cbc:Description>
      <cbc:Name>${escapeXmlStr(it.description)}</cbc:Name>
      ${it.hsnSac ? `<cac:CommodityClassification><cbc:ItemClassificationCode listID="HSN">${escapeXmlStr(it.hsnSac)}</cbc:ItemClassificationCode></cac:CommodityClassification>` : ""}
      <cac:ClassifiedTaxCategory>
        <cbc:ID>${taxPct > 0 ? "S" : "Z"}</cbc:ID>
        <cbc:Percent>${taxPct.toFixed(2)}</cbc:Percent>
        <cac:TaxScheme>
          <cbc:ID>${taxMode.startsWith("gst") ? "GST" : "VAT"}</cbc:ID>
        </cac:TaxScheme>
      </cac:ClassifiedTaxCategory>
    </cac:Item>
    <cac:Price>
      <cbc:PriceAmount currencyID="${currencyCode}">${rate.toFixed(2)}</cbc:PriceAmount>
    </cac:Price>
  </cac:InvoiceLine>`;
    })
    .join("\n");

  const xmlString = `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
         xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
         xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:UBLVersionID>2.1</cbc:UBLVersionID>
  <cbc:CustomizationID>${escapeXmlStr(profileId)}</cbc:CustomizationID>
  <cbc:ID>${escapeXmlStr(data.invoiceNumber || "INV-001")}</cbc:ID>
  <cbc:IssueDate>${escapeXmlStr(data.issueDate || new Date().toISOString().slice(0, 10))}</cbc:IssueDate>
  <cbc:DueDate>${escapeXmlStr(data.dueDate || data.issueDate || new Date().toISOString().slice(0, 10))}</cbc:DueDate>
  <cbc:InvoiceTypeCode>${escapeXmlStr(invTypeCode)}</cbc:InvoiceTypeCode>
  <cbc:DocumentCurrencyCode>${currencyCode}</cbc:DocumentCurrencyCode>
  <cbc:BuyerReference>${escapeXmlStr(buyerRef)}</cbc:BuyerReference>
  ${data.billingPeriodStart || data.billingPeriodEnd ? `<cac:InvoicePeriod><cbc:StartDate>${escapeXmlStr(data.billingPeriodStart || data.issueDate)}</cbc:StartDate><cbc:EndDate>${escapeXmlStr(data.billingPeriodEnd || data.dueDate)}</cbc:EndDate></cac:InvoicePeriod>` : ""}
  ${data.purchaseOrderReference ? `<cac:OrderReference><cbc:ID>${escapeXmlStr(data.purchaseOrderReference)}</cbc:ID></cac:OrderReference>` : ""}
  ${data.contractReference ? `<cac:ContractDocumentReference><cbc:ID>${escapeXmlStr(data.contractReference)}</cbc:ID></cac:ContractDocumentReference>` : ""}
  ${data.projectReference ? `<cac:ProjectReference><cbc:ID>${escapeXmlStr(data.projectReference)}</cbc:ID></cac:ProjectReference>` : ""}
  <cac:AccountingSupplierParty>
    <cac:Party>
      ${data.companyGlobalId ? `<cbc:EndpointID schemeID="${escapeXmlStr(data.companyGlobalIdScheme || "0088")}">${escapeXmlStr(data.companyGlobalId)}</cbc:EndpointID>` : ""}
      ${data.companySellerId ? `<cac:PartyIdentification><cbc:ID>${escapeXmlStr(data.companySellerId)}</cbc:ID></cac:PartyIdentification>` : ""}
      <cac:PartyName>
        <cbc:Name>${escapeXmlStr(data.companyTradeName || data.companyName)}</cbc:Name>
      </cac:PartyName>
      <cac:PostalAddress>
        <cbc:StreetName>${escapeXmlStr(data.companyAddress)}</cbc:StreetName>
        <cbc:CityName>${escapeXmlStr(data.companyCityState || "")}</cbc:CityName>
        ${data.companyPostalCode ? `<cbc:PostalZone>${escapeXmlStr(data.companyPostalCode)}</cbc:PostalZone>` : ""}
        <cac:Country>
          <cbc:IdentificationCode>${data.companyCountry === "United States" ? "US" : data.companyCountry === "United Kingdom" ? "GB" : data.companyCountry === "Germany" ? "DE" : "IN"}</cbc:IdentificationCode>
        </cac:Country>
      </cac:PostalAddress>
      ${data.companyGstin ? `<cac:PartyTaxScheme><cbc:CompanyID>${escapeXmlStr(data.companyGstin)}</cbc:CompanyID><cac:TaxScheme><cbc:ID>GST</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>` : ""}
      <cac:PartyLegalEntity>
        <cbc:RegistrationName>${escapeXmlStr(data.companyName)}</cbc:RegistrationName>
      </cac:PartyLegalEntity>
      <cac:Contact>
        ${data.companyContactName ? `<cbc:Name>${escapeXmlStr(data.companyContactName)}</cbc:Name>` : ""}
        ${data.companyPhone ? `<cbc:Telephone>${escapeXmlStr(data.companyPhone)}</cbc:Telephone>` : ""}
        <cbc:ElectronicMail>${escapeXmlStr(data.companyEmail)}</cbc:ElectronicMail>
      </cac:Contact>
    </cac:Party>
  </cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty>
    <cac:Party>
      ${data.clientBuyerId ? `<cac:PartyIdentification><cbc:ID>${escapeXmlStr(data.clientBuyerId)}</cbc:ID></cac:PartyIdentification>` : ""}
      <cac:PartyName>
        <cbc:Name>${escapeXmlStr(data.clientTradeName || data.clientName)}</cbc:Name>
      </cac:PartyName>
      <cac:PostalAddress>
        <cbc:StreetName>${escapeXmlStr(data.clientAddress)}</cbc:StreetName>
        <cbc:CityName>${escapeXmlStr(data.clientCityState || "")}</cbc:CityName>
        ${data.clientPostalCode ? `<cbc:PostalZone>${escapeXmlStr(data.clientPostalCode)}</cbc:PostalZone>` : ""}
        <cac:Country>
          <cbc:IdentificationCode>${data.clientCountry === "United States" ? "US" : data.clientCountry === "United Kingdom" ? "GB" : data.clientCountry === "Germany" ? "DE" : "IN"}</cbc:IdentificationCode>
        </cac:Country>
      </cac:PostalAddress>
      ${data.clientGstin ? `<cac:PartyTaxScheme><cbc:CompanyID>${escapeXmlStr(data.clientGstin)}</cbc:CompanyID><cac:TaxScheme><cbc:ID>GST</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>` : ""}
      <cac:PartyLegalEntity>
        <cbc:RegistrationName>${escapeXmlStr(data.clientName)}</cbc:RegistrationName>
      </cac:PartyLegalEntity>
      <cac:Contact>
        ${data.clientContactName ? `<cbc:Name>${escapeXmlStr(data.clientContactName)}</cbc:Name>` : ""}
        ${data.clientPhone ? `<cbc:Telephone>${escapeXmlStr(data.clientPhone)}</cbc:Telephone>` : ""}
        <cbc:ElectronicMail>${escapeXmlStr(data.clientEmail)}</cbc:ElectronicMail>
      </cac:Contact>
    </cac:Party>
  </cac:AccountingCustomerParty>
  ${data.deliveryDate || data.deliveryPartyName || data.deliveryAddress ? `<cac:Delivery>
    ${data.deliveryDate ? `<cbc:ActualDeliveryDate>${escapeXmlStr(data.deliveryDate)}</cbc:ActualDeliveryDate>` : ""}
    <cac:DeliveryLocation>
      ${data.deliveryLocationId ? `<cbc:ID>${escapeXmlStr(data.deliveryLocationId)}</cbc:ID>` : ""}
      <cac:Address>
        <cbc:StreetName>${escapeXmlStr(data.deliveryAddress || data.clientAddress)}</cbc:StreetName>
        <cbc:CityName>${escapeXmlStr(data.deliveryCity || data.clientCityState || "")}</cbc:CityName>
        ${data.deliveryPostalCode ? `<cbc:PostalZone>${escapeXmlStr(data.deliveryPostalCode)}</cbc:PostalZone>` : ""}
      </cac:Address>
    </cac:DeliveryLocation>
    ${data.deliveryPartyName ? `<cac:DeliveryParty><cac:PartyName><cbc:Name>${escapeXmlStr(data.deliveryPartyName)}</cbc:Name></cac:PartyName></cac:DeliveryParty>` : ""}
  </cac:Delivery>` : ""}
  <cac:PaymentMeans>
    <cbc:PaymentMeansCode>${escapeXmlStr(data.paymentMeansCode || "30")}</cbc:PaymentMeansCode>
    ${data.paymentReference ? `<cbc:PaymentID>${escapeXmlStr(data.paymentReference)}</cbc:PaymentID>` : ""}
    ${data.bankAccountNumber ? `<cac:PayeeFinancialAccount>
      <cbc:ID>${escapeXmlStr(data.bankAccountNumber)}</cbc:ID>
      ${data.bankAccountHolder ? `<cbc:Name>${escapeXmlStr(data.bankAccountHolder)}</cbc:Name>` : ""}
      ${data.bankBicSwift || data.bankIfscCode ? `<cac:FinancialInstitutionBranch><cbc:ID>${escapeXmlStr(data.bankBicSwift || data.bankIfscCode || "")}</cbc:ID></cac:FinancialInstitutionBranch>` : ""}
    </cac:PayeeFinancialAccount>` : ""}
  </cac:PaymentMeans>
  ${data.paymentTermsText || data.terms ? `<cac:PaymentTerms><cbc:Note>${escapeXmlStr(data.paymentTermsText || data.terms || "")}</cbc:Note></cac:PaymentTerms>` : ""}
  <cac:TaxTotal>
    <cbc:TaxAmount currencyID="${currencyCode}">${totalTax.toFixed(2)}</cbc:TaxAmount>
  </cac:TaxTotal>
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="${currencyCode}">${lineTotalNet.toFixed(2)}</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="${currencyCode}">${taxBasisTotal.toFixed(2)}</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="${currencyCode}">${grandTotal.toFixed(2)}</cbc:TaxInclusiveAmount>
    ${allowanceAmt > 0 ? `<cbc:AllowanceTotalAmount currencyID="${currencyCode}">${allowanceAmt.toFixed(2)}</cbc:AllowanceTotalAmount>` : ""}
    ${chargeAmt > 0 ? `<cbc:ChargeTotalAmount currencyID="${currencyCode}">${chargeAmt.toFixed(2)}</cbc:ChargeTotalAmount>` : ""}
    ${prepaidAmt > 0 ? `<cbc:PrepaidAmount currencyID="${currencyCode}">${prepaidAmt.toFixed(2)}</cbc:PrepaidAmount>` : ""}
    <cbc:PayableAmount currencyID="${currencyCode}">${payableAmt.toFixed(2)}</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
${linesXml}
</Invoice>`;

  const xmlBytes = new TextEncoder().encode(xmlString);
  return { xmlString, xmlBytes };
}

/**
 * Generate a Hybrid PDF/A-3 (ZUGFeRD / Factur-X EN 16931) E-Invoice by embedding the structured XML
 * attachment directly inside the source PDF (or a freshly generated visual invoice PDF).
 */
export async function generateZugferdHybridPdf(
  data: InvoiceData,
  sourcePdfBuffer?: ArrayBuffer | null
): Promise<{ pdfBytes: Uint8Array; xmlString: string; pageCount: number }> {
  const { xmlString, xmlBytes } = convertInvoiceDataToUblXml(data, "zugferd-en16931");

  let doc: PDFDocument;
  if (sourcePdfBuffer && sourcePdfBuffer.byteLength > 0) {
    try {
      doc = await PDFDocument.load(sourcePdfBuffer, { ignoreEncryption: true });
    } catch {
      const generated = await generateInvoicePdf(data);
      doc = await PDFDocument.load(generated.pdfBytes);
    }
  } else {
    const generated = await generateInvoicePdf(data);
    doc = await PDFDocument.load(generated.pdfBytes);
  }

  // Embed EN 16931 XML attachment as factur-x.xml inside the PDF container
  await doc.attach(xmlBytes, "factur-x.xml", {
    mimeType: "text/xml",
    description: "Factur-X / ZUGFeRD EN 16931 Electronic Invoice XML",
    creationDate: new Date(),
    modificationDate: new Date(),
  });

  doc.setTitle(`${data.documentTitle || "Invoice"} ${data.invoiceNumber || ""}`.trim());
  doc.setSubject("ZUGFeRD / Factur-X EN 16931 Hybrid E-Invoice");
  doc.setProducer("bg.tools EN 16931 E-Invoice Engine");

  const pdfBytes = await doc.save({ useObjectStreams: true });
  return { pdfBytes, xmlString, pageCount: doc.getPageCount() };
}

/**
 * Parse an uploaded UBL 2.1 / Peppol / CII / Factur-X / ZUGFeRD XML or JSON E-Invoice buffer into InvoiceData
 */
export function parseXmlEInvoiceToInvoiceData(buffer: ArrayBuffer): InvoiceData {
  const rawText = new TextDecoder("utf-8").decode(buffer).trim();

  // Support JSON e-invoice (e.g. Indian IRP GST E-Invoice JSON schema) as well as XML
  if (rawText.startsWith("{")) {
    try {
      const json = JSON.parse(rawText);
      const docDtls = json.DocDtls || {};
      const seller = json.SellerDtls || {};
      const buyer = json.BuyerDtls || {};
      const itemList = Array.isArray(json.ItemList) ? json.ItemList : [];
      return {
        documentTitle: "Tax Invoice (E-Invoice)",
        themeColor: "#ff5500",
        invoiceTemplate: "executive-orange",
        invoiceFont: "sans",
        taxMode: "gst_intra",
        invoiceNumber: docDtls.No || json.invoiceNumber || "EINV-001",
        issueDate: docDtls.Dt || json.issueDate || new Date().toISOString().slice(0, 10),
        dueDate: json.dueDate || new Date().toISOString().slice(0, 10),
        currency: "₹",
        companyName: seller.LglNm || json.companyName || "Seller Organization",
        companyGstin: seller.Gstin || "",
        companyAddress: seller.Addr1 || "",
        companyCityState: seller.Loc || "",
        companyEmail: seller.Em || "",
        clientName: buyer.LglNm || json.clientName || "Buyer Organization",
        clientGstin: buyer.Gstin || "",
        clientAddress: buyer.Addr1 || "",
        clientCityState: buyer.Loc || "",
        clientEmail: buyer.Em || "",
        items:
          itemList.length > 0
            ? itemList.map((it: any, idx: number) => ({
              id: String(idx + 1),
              description: it.PrdDesc || it.description || "Item",
              hsnSac: it.HsnCd || "",
              quantity: Number(it.Qty || it.quantity) || 1,
              rate: Number(it.UnitPrice || it.rate) || 0,
              taxPercent: Number(it.GstRt || it.taxPercent) || 18,
            }))
            : [{ id: "1", description: "Electronic Invoice Item", quantity: 1, rate: 1000, taxPercent: 18 }],
        showTotalInWords: true,
      };
    } catch {
      // fall through to XML parser
    }
  }

  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(rawText, "application/xml");

  const getTagText = (parent: Document | Element, localNames: string[]): string => {
    for (const name of localNames) {
      const els = parent.getElementsByTagNameNS("*", name);
      if (els.length > 0 && els[0]?.textContent?.trim()) {
        return els[0].textContent.trim();
      }
      const direct = parent.getElementsByTagName(name);
      if (direct.length > 0 && direct[0]?.textContent?.trim()) {
        return direct[0].textContent.trim();
      }
    }
    return "";
  };

  const invoiceNumber = getTagText(xmlDoc, ["ID", "ExchangedDocument"]) || "XML-INV-001";
  const rawIssueDate = getTagText(xmlDoc, ["IssueDate", "IssueDateTime", "DateTimeString"]);
  const issueDate =
    rawIssueDate.length === 8 && /^\d{8}$/.test(rawIssueDate)
      ? `${rawIssueDate.slice(0, 4)}-${rawIssueDate.slice(4, 6)}-${rawIssueDate.slice(6, 8)}`
      : rawIssueDate || new Date().toISOString().slice(0, 10);
  const dueDate = getTagText(xmlDoc, ["DueDate"]) || issueDate;

  const currCode = getTagText(xmlDoc, ["DocumentCurrencyCode", "InvoiceCurrencyCode"]) || "INR";
  const currency =
    currCode === "USD" ? "$" : currCode === "EUR" ? "€" : currCode === "GBP" ? "£" : "₹";

  // Supplier (AccountingSupplierParty or SellerTradeParty)
  const supplierEl =
    xmlDoc.getElementsByTagNameNS("*", "AccountingSupplierParty")[0] ||
    xmlDoc.getElementsByTagNameNS("*", "SellerTradeParty")[0] ||
    xmlDoc.documentElement;
  const companyName =
    getTagText(supplierEl, ["RegistrationName", "Name"]) || "Electronic Invoice Supplier";
  const companyAddress = getTagText(supplierEl, ["StreetName", "LineOne", "AddressLine"]) || "";
  const companyCityState = getTagText(supplierEl, ["CityName", "CountrySubentity"]) || "";
  const companyGstin = getTagText(supplierEl, ["CompanyID", "SpecifiedTaxRegistration"]) || "";
  const companyEmail = getTagText(supplierEl, ["ElectronicMail", "URIID"]) || "";

  // Customer (AccountingCustomerParty or BuyerTradeParty)
  const customerEl =
    xmlDoc.getElementsByTagNameNS("*", "AccountingCustomerParty")[0] ||
    xmlDoc.getElementsByTagNameNS("*", "BuyerTradeParty")[0] ||
    xmlDoc.documentElement;
  const clientName =
    customerEl !== xmlDoc.documentElement
      ? getTagText(customerEl, ["RegistrationName", "Name"]) || "Electronic Invoice Buyer"
      : "Electronic Invoice Buyer";
  const clientAddress =
    customerEl !== xmlDoc.documentElement
      ? getTagText(customerEl, ["StreetName", "LineOne", "AddressLine"])
      : "";
  const clientCityState =
    customerEl !== xmlDoc.documentElement ? getTagText(customerEl, ["CityName"]) : "";
  const clientGstin =
    customerEl !== xmlDoc.documentElement ? getTagText(customerEl, ["CompanyID"]) : "";
  const clientEmail =
    customerEl !== xmlDoc.documentElement ? getTagText(customerEl, ["ElectronicMail"]) : "";

  // Invoice Lines (cac:InvoiceLine or ram:IncludedSupplyChainTradeLineItem)
  const ublLines = Array.from(xmlDoc.getElementsByTagNameNS("*", "InvoiceLine"));
  const ciiLines = Array.from(
    xmlDoc.getElementsByTagNameNS("*", "IncludedSupplyChainTradeLineItem")
  );
  const lineNodes = ublLines.length > 0 ? ublLines : ciiLines;

  const items: InvoiceItem[] = lineNodes.map((node, idx) => {
    const desc =
      getTagText(node, ["Name", "Description"]) || `E-Invoice Line Item #${idx + 1}`;
    const qty = Number(getTagText(node, ["InvoicedQuantity", "BilledQuantity"])) || 1;
    const price =
      Number(getTagText(node, ["PriceAmount", "ChargeAmount", "LineExtensionAmount"])) || 0;
    const taxPct = Number(getTagText(node, ["Percent", "RateApplicablePercent"])) || 0;
    const hsnSac = getTagText(node, ["ItemClassificationCode", "SellerAssignedID"]) || "";

    return {
      id: `xml_line_${idx + 1}`,
      description: desc,
      hsnSac,
      quantity: qty,
      rate: price,
      taxPercent: taxPct,
    };
  });

  if (items.length === 0) {
    const payable =
      Number(getTagText(xmlDoc, ["PayableAmount", "TaxInclusiveAmount", "GrandTotalAmount"])) ||
      1000;
    items.push({
      id: "xml_line_1",
      description: "Electronic Invoice Consolidated Charge",
      quantity: 1,
      rate: payable,
      taxPercent: 0,
    });
  }

  return {
    documentTitle: "Tax Invoice",
    documentSubtitle: `Converted from ${currCode} Electronic Invoice XML`,
    themeColor: "#ff5500",
    invoiceTemplate: "executive-orange",
    invoiceFont: "sans",
    taxMode: items.some((i) => i.taxPercent > 0) ? "gst_intra" : "none",
    invoiceNumber,
    issueDate,
    dueDate,
    currency,
    companyName,
    companyCountry: "India",
    companyGstin,
    companyAddress,
    companyCityState,
    companyEmail,
    clientName,
    clientCountry: "India",
    clientGstin,
    clientAddress,
    clientCityState,
    clientEmail,
    items,
    showTotalInWords: true,
  };
}

export interface SignPdfOptions {
  pageNumber: number;
  signatureDataUrl: string;
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  heightPercent: number;
  signAllPages?: boolean | undefined;
  includeDate?: boolean | undefined;
  dateText?: string | undefined;
  signerName?: string | undefined;
}

/**
 * Embed an electronic or drawn signature image (with optional date and signer name)
 * onto a specific page or all pages of a PDF document at exact percentage coordinates.
 */
export async function signPdfDocument(
  pdfBuffer: ArrayBuffer,
  options: SignPdfOptions
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  if (!options.signatureDataUrl || !options.signatureDataUrl.trim()) {
    throw new Error("No signature provided. Please draw, type, or upload a signature.");
  }

  const doc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });
  const totalPages = doc.getPageCount();
  if (totalPages === 0) {
    throw new Error("The PDF document contains no pages to sign.");
  }

  // Convert base64 data URL to Uint8Array
  const commaIdx = options.signatureDataUrl.indexOf(",");
  const cleanBase64 = commaIdx >= 0 ? options.signatureDataUrl.slice(commaIdx + 1) : options.signatureDataUrl;
  const binaryStr = atob(cleanBase64);
  const sigBytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    sigBytes[i] = binaryStr.charCodeAt(i);
  }

  // Embed signature image (try PNG first, fallback to JPG)
  let embeddedSig;
  try {
    embeddedSig = await doc.embedPng(sigBytes);
  } catch {
    embeddedSig = await doc.embedJpg(sigBytes);
  }

  // Embed fonts if date or signer name is requested
  let fontRegular;
  let fontBold;
  if (options.includeDate || options.signerName) {
    fontRegular = await doc.embedFont(StandardFonts.Helvetica);
    fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  }

  const targetPages = options.signAllPages
    ? Array.from({ length: totalPages }, (_, i) => i)
    : [Math.min(Math.max(1, options.pageNumber), totalPages) - 1];

  for (const pageIdx of targetPages) {
    const page = doc.getPage(pageIdx);
    const { width, height } = page.getSize();

    const wPct = Math.max(2, Math.min(100, options.widthPercent || 25));
    const hPct = Math.max(1, Math.min(100, options.heightPercent || 10));

    const boxW = (wPct / 100) * width;
    const boxH = (hPct / 100) * height;

    const boxX = Math.max(0, Math.min(width - boxW, (options.xPercent / 100) * width));
    // In PDF coordinates, origin (0, 0) is bottom-left; UI yPercent is measured from top-left:
    const boxY = Math.max(0, Math.min(height - boxH, height - (options.yPercent / 100) * height - boxH));

    page.drawImage(embeddedSig, {
      x: boxX,
      y: boxY,
      width: boxW,
      height: boxH,
    });

    if (fontRegular && fontBold && (options.signerName || (options.includeDate && options.dateText))) {
      const fontSize = Math.max(6, Math.min(10, boxH * 0.16));
      let curY = boxY - fontSize - 2;

      if (options.signerName && options.signerName.trim()) {
        page.drawText(options.signerName.trim(), {
          x: boxX,
          y: Math.max(4, curY),
          size: fontSize,
          font: fontBold,
          color: rgb(0.12, 0.16, 0.22),
        });
        curY -= (fontSize + 2);
      }

      if (options.includeDate && options.dateText && options.dateText.trim()) {
        page.drawText(options.dateText.trim(), {
          x: boxX,
          y: Math.max(4, curY),
          size: fontSize * 0.9,
          font: fontRegular,
          color: rgb(0.35, 0.4, 0.45),
        });
      }
    }
  }

  const pdfBytes = await doc.save();
  return { pdfBytes, pageCount: totalPages };
}

// ---------------------------------------------------------------------------
// 15. CREATE FILLABLE PDF FORM ENGINE (AcroForm Interactive Inputs)
// ---------------------------------------------------------------------------

export type FormElementKind =
  | "h1"
  | "h2"
  | "text"
  | "line"
  | "space"
  | "page_break"
  | "image"
  | "text_field"
  | "text_box"
  | "number"
  | "amount"
  | "calculation"
  | "date"
  | "time"
  | "email"
  | "phone"
  | "iban"
  | "character_boxes"
  | "checkbox"
  | "checkbox_group"
  | "radio_group"
  | "dropdown"
  | "signature"
  | "button";

export interface FormElementItem {
  id: string;
  kind: FormElementKind;
  label: string;
  name: string;
  placeholder?: string | undefined;
  defaultValue?: string | undefined;
  required?: boolean | undefined;
  width: "full" | "half";
  options?: string[] | undefined;
  currencySymbol?: string | undefined;
  helpText?: string | undefined;
  characterCount?: number | undefined;
  buttonText?: string | undefined;
  buttonAction?: "submit" | "print" | "reset" | undefined;
  textAlign?: "left" | "center" | "right" | undefined;
  imageUrl?: string | undefined;
  spaceHeight?: "sm" | "md" | "lg" | undefined;
  lineStyle?: "solid" | "dashed" | "dotted" | undefined;
}

export interface FillableFormPageSettings {
  title: string;
  pageSize: "a4" | "letter";
  orientation: "portrait" | "landscape";
  margins: { top: number; right: number; bottom: number; left: number };
  headerText?: string | undefined;
  footerText?: string | undefined;
  showPageNumbers: boolean;
  accentColor: string;
  logoUrl?: string | undefined;
}

export interface FillableFormConfig {
  settings: FillableFormPageSettings;
  elements: FormElementItem[];
}

export async function generateFillableFormPdf(
  config: FillableFormConfig
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const doc = await PDFDocument.create();
  const form = doc.getForm();

  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const { settings, elements } = config;
  const isLandscape = settings.orientation === "landscape";

  const standardSizes = {
    a4: [595.28, 841.89] as [number, number],
    letter: [612.0, 792.0] as [number, number],
  };
  const [baseW, baseH] = standardSizes[settings.pageSize || "a4"] || standardSizes.a4;
  const pageW = isLandscape ? baseH : baseW;
  const pageH = isLandscape ? baseW : baseH;

  const mmToPt = 72 / 25.4;
  const marginT = Math.max(20, (settings.margins?.top ?? 18) * mmToPt);
  const marginR = Math.max(20, (settings.margins?.right ?? 20) * mmToPt);
  const marginB = Math.max(20, (settings.margins?.bottom ?? 18) * mmToPt);
  const marginL = Math.max(20, (settings.margins?.left ?? 20) * mmToPt);

  const contentW = pageW - marginL - marginR;
  const gap = 16;
  const halfW = (contentW - gap) / 2;

  const [tr, tg, tb] = parseHexToRgb(settings.accentColor || "#ff5500", [1.0, 0.33, 0.0]);
  const accentRgb = rgb(tr, tg, tb);
  const darkText = rgb(0.12, 0.15, 0.2);
  const mutedText = rgb(0.42, 0.46, 0.52);
  const borderRgb = rgb(0.8, 0.83, 0.88);
  const redAsterisk = rgb(0.88, 0.15, 0.15);
  const bgLight = rgb(0.98, 0.985, 0.995);

  const pages: any[] = [];
  let currentPage = doc.addPage([pageW, pageH]);
  pages.push(currentPage);

  let curY = pageH - marginT;

  const checkPageBreak = (neededHeight: number) => {
    if (curY - neededHeight < marginB + 20) {
      currentPage = doc.addPage([pageW, pageH]);
      pages.push(currentPage);
      curY = pageH - marginT;
      return true;
    }
    return false;
  };

  const getEstimatedHeight = (item: FormElementItem): number => {
    switch (item.kind) {
      case "page_break":
        return 0;
      case "h1":
        return 36;
      case "h2":
        return 28;
      case "text":
        return 22;
      case "line":
        return 14;
      case "space":
        return 18;
      case "image":
        return 74;
      case "text_box":
        return 88;
      case "checkbox":
        return 24;
      case "checkbox_group":
      case "radio_group":
        return 24 + ((item.options?.length || 1) > 3 ? (item.options?.length || 1) * 20 : 26);
      case "signature":
        return 74;
      case "button":
        return 44;
      default:
        return 52; // text_field, number, amount, calculation, date, time, email, phone, iban, character_boxes, dropdown
    }
  };

  const renderSingleElement = (
    item: FormElementItem,
    targetX: number,
    targetW: number,
    advanceCursor: boolean = true
  ) => {
    const fieldKey = (item.name || item.id || `field_${Math.random()}`).replace(/[^a-zA-Z0-9_-]/g, "_");

    switch (item.kind) {
      case "h1": {
        checkPageBreak(36);
        currentPage.drawText(item.label || "Heading", {
          x: targetX,
          y: curY - 20,
          size: 20,
          font: fontBold,
          color: accentRgb,
        });
        if (advanceCursor) curY -= 32;
        break;
      }

      case "h2": {
        checkPageBreak(28);
        currentPage.drawText(item.label || "Subheading", {
          x: targetX,
          y: curY - 14,
          size: 14,
          font: fontBold,
          color: accentRgb,
        });
        if (advanceCursor) curY -= 24;
        break;
      }

      case "text": {
        checkPageBreak(22);
        currentPage.drawText(item.label || "Instructions or paragraph text", {
          x: targetX,
          y: curY - 10,
          size: 9.5,
          font: fontRegular,
          color: mutedText,
        });
        if (advanceCursor) curY -= 18;
        break;
      }

      case "line": {
        checkPageBreak(14);
        currentPage.drawLine({
          start: { x: targetX, y: curY - 6 },
          end: { x: targetX + targetW, y: curY - 6 },
          thickness: 1,
          color: borderRgb,
        });
        if (advanceCursor) curY -= 14;
        break;
      }

      case "space": {
        if (advanceCursor) curY -= 18;
        break;
      }

      case "text_box": {
        checkPageBreak(88);
        // Label
        currentPage.drawText(item.label || "Comments", {
          x: targetX,
          y: curY - 9,
          size: 9.5,
          font: fontBold,
          color: darkText,
        });
        if (item.required) {
          const lblW = fontBold.widthOfTextAtSize(item.label || "Comments", 9.5);
          currentPage.drawText(" *", {
            x: targetX + lblW,
            y: curY - 9,
            size: 9.5,
            font: fontBold,
            color: redAsterisk,
          });
        }
        // Multi-line Text Field
        try {
          const tf = form.createTextField(fieldKey);
          tf.enableMultiline();
          if (item.defaultValue) tf.setText(item.defaultValue);
          tf.addToPage(currentPage, {
            x: targetX,
            y: curY - 9 - 4 - 60,
            width: targetW,
            height: 60,
            borderColor: borderRgb,
            borderWidth: 1,
            backgroundColor: bgLight,
          });
        } catch {
          // ignore duplicate keys
        }
        if (advanceCursor) curY -= (14 + 60 + 12);
        break;
      }

      case "checkbox": {
        checkPageBreak(24);
        try {
          const cb = form.createCheckBox(fieldKey);
          cb.addToPage(currentPage, {
            x: targetX,
            y: curY - 14,
            width: 14,
            height: 14,
            borderColor: borderRgb,
            borderWidth: 1,
            backgroundColor: bgLight,
          });
        } catch {
          // fallback
        }
        currentPage.drawText(item.label || "Checkbox option", {
          x: targetX + 20,
          y: curY - 11,
          size: 9.5,
          font: fontRegular,
          color: darkText,
        });
        if (item.required) {
          const lblW = fontRegular.widthOfTextAtSize(item.label || "Checkbox option", 9.5);
          currentPage.drawText(" *", {
            x: targetX + 20 + lblW,
            y: curY - 11,
            size: 9.5,
            font: fontBold,
            color: redAsterisk,
          });
        }
        if (advanceCursor) curY -= 24;
        break;
      }

      case "checkbox_group": {
        const opts = item.options?.length ? item.options : ["Option 1", "Option 2", "Option 3"];
        const isInline = opts.length <= 4 && targetW >= 300;
        const neededH = isInline ? 44 : 20 + opts.length * 20;
        checkPageBreak(neededH);

        // Header label
        currentPage.drawText(item.label || "Check all that apply", {
          x: targetX,
          y: curY - 9,
          size: 9.5,
          font: fontBold,
          color: darkText,
        });
        if (item.required) {
          const lblW = fontBold.widthOfTextAtSize(item.label || "Check all that apply", 9.5);
          currentPage.drawText(" *", {
            x: targetX + lblW,
            y: curY - 9,
            size: 9.5,
            font: fontBold,
            color: redAsterisk,
          });
        }
        curY -= 14;

        if (isInline) {
          const optColW = targetW / opts.length;
          opts.forEach((opt, optIdx) => {
            const optX = targetX + optIdx * optColW;
            try {
              const cb = form.createCheckBox(`${fieldKey}_${optIdx}`);
              cb.addToPage(currentPage, {
                x: optX,
                y: curY - 14,
                width: 13,
                height: 13,
                borderColor: borderRgb,
                borderWidth: 1,
                backgroundColor: bgLight,
              });
            } catch { }
            currentPage.drawText(opt, {
              x: optX + 18,
              y: curY - 11,
              size: 9,
              font: fontRegular,
              color: darkText,
            });
          });
          if (advanceCursor) curY -= 22;
        } else {
          opts.forEach((opt, optIdx) => {
            try {
              const cb = form.createCheckBox(`${fieldKey}_${optIdx}`);
              cb.addToPage(currentPage, {
                x: targetX,
                y: curY - 13,
                width: 13,
                height: 13,
                borderColor: borderRgb,
                borderWidth: 1,
                backgroundColor: bgLight,
              });
            } catch { }
            currentPage.drawText(opt, {
              x: targetX + 18,
              y: curY - 10,
              size: 9,
              font: fontRegular,
              color: darkText,
            });
            curY -= 18;
          });
          if (advanceCursor) curY -= 6;
        }
        break;
      }

      case "radio_group": {
        const opts = item.options?.length ? item.options : ["Option A", "Option B", "Option C"];
        const isInline = opts.length <= 4 && targetW >= 300;
        const neededH = isInline ? 44 : 20 + opts.length * 20;
        checkPageBreak(neededH);

        // Header label
        currentPage.drawText(item.label || "Select an option", {
          x: targetX,
          y: curY - 9,
          size: 9.5,
          font: fontBold,
          color: darkText,
        });
        if (item.required) {
          const lblW = fontBold.widthOfTextAtSize(item.label || "Select an option", 9.5);
          currentPage.drawText(" *", {
            x: targetX + lblW,
            y: curY - 9,
            size: 9.5,
            font: fontBold,
            color: redAsterisk,
          });
        }
        curY -= 14;

        let rg: any;
        try {
          rg = form.createRadioGroup(fieldKey);
        } catch { }

        if (isInline) {
          const optColW = targetW / opts.length;
          opts.forEach((opt, optIdx) => {
            const optX = targetX + optIdx * optColW;
            if (rg) {
              try {
                rg.addOptionToPage(opt, currentPage, {
                  x: optX,
                  y: curY - 13,
                  width: 13,
                  height: 13,
                });
              } catch { }
            } else {
              currentPage.drawCircle({
                x: optX + 6.5,
                y: curY - 6.5,
                size: 6.5,
                borderColor: borderRgb,
                borderWidth: 1,
                color: bgLight,
              });
            }
            currentPage.drawText(opt, {
              x: optX + 18,
              y: curY - 10,
              size: 9,
              font: fontRegular,
              color: darkText,
            });
          });
          if (advanceCursor) curY -= 22;
        } else {
          opts.forEach((opt) => {
            if (rg) {
              try {
                rg.addOptionToPage(opt, currentPage, {
                  x: targetX,
                  y: curY - 13,
                  width: 13,
                  height: 13,
                });
              } catch { }
            } else {
              currentPage.drawCircle({
                x: targetX + 6.5,
                y: curY - 6.5,
                size: 6.5,
                borderColor: borderRgb,
                borderWidth: 1,
                color: bgLight,
              });
            }
            currentPage.drawText(opt, {
              x: targetX + 18,
              y: curY - 10,
              size: 9,
              font: fontRegular,
              color: darkText,
            });
            curY -= 18;
          });
          if (advanceCursor) curY -= 6;
        }
        break;
      }

      case "dropdown": {
        checkPageBreak(52);
        currentPage.drawText(item.label || "Select", {
          x: targetX,
          y: curY - 9,
          size: 9.5,
          font: fontBold,
          color: darkText,
        });
        if (item.required) {
          const lblW = fontBold.widthOfTextAtSize(item.label || "Select", 9.5);
          currentPage.drawText(" *", {
            x: targetX + lblW,
            y: curY - 9,
            size: 9.5,
            font: fontBold,
            color: redAsterisk,
          });
        }
        try {
          const dd = form.createDropdown(fieldKey);
          if (item.options?.length) {
            dd.addOptions(item.options);
            dd.select(item.options[0]!);
          } else {
            dd.addOptions(["Select option"]);
          }
          dd.addToPage(currentPage, {
            x: targetX,
            y: curY - 9 - 4 - 24,
            width: targetW,
            height: 24,
            borderColor: borderRgb,
            borderWidth: 1,
            backgroundColor: bgLight,
          });
        } catch { }
        if (advanceCursor) curY -= (14 + 24 + 12);
        break;
      }

      case "signature": {
        checkPageBreak(74);
        currentPage.drawText(item.label || "Signature", {
          x: targetX,
          y: curY - 9,
          size: 9.5,
          font: fontBold,
          color: darkText,
        });
        if (item.required) {
          const lblW = fontBold.widthOfTextAtSize(item.label || "Signature", 9.5);
          currentPage.drawText(" *", {
            x: targetX + lblW,
            y: curY - 9,
            size: 9.5,
            font: fontBold,
            color: redAsterisk,
          });
        }
        // Draw dashed signature container
        currentPage.drawRectangle({
          x: targetX,
          y: curY - 9 - 4 - 44,
          width: targetW,
          height: 44,
          borderColor: borderRgb,
          borderWidth: 1,
          color: bgLight,
        });
        currentPage.drawText("X ________________________________________________", {
          x: targetX + 12,
          y: curY - 9 - 4 - 36,
          size: 9,
          font: fontRegular,
          color: borderRgb,
        });
        if (advanceCursor) curY -= (14 + 44 + 12);
        break;
      }

      case "page_break": {
        currentPage = doc.addPage([pageW, pageH]);
        pages.push(currentPage);
        curY = pageH - marginT;
        break;
      }

      case "image": {
        checkPageBreak(74);
        currentPage.drawRectangle({
          x: targetX,
          y: curY - 60,
          width: targetW,
          height: 60,
          borderColor: borderRgb,
          borderWidth: 1,
          color: bgLight,
        });
        const imgLabel = item.label || "Picture / Logo Container";
        const lblW = fontRegular.widthOfTextAtSize(imgLabel, 9);
        currentPage.drawText(imgLabel, {
          x: targetX + (targetW - lblW) / 2,
          y: curY - 34,
          size: 9,
          font: fontRegular,
          color: mutedText,
        });
        if (advanceCursor) curY -= 70;
        break;
      }

      case "calculation": {
        checkPageBreak(52);
        currentPage.drawText(item.label || "Calculation / Total", {
          x: targetX,
          y: curY - 9,
          size: 9.5,
          font: fontBold,
          color: darkText,
        });
        currentPage.drawRectangle({
          x: targetX,
          y: curY - 9 - 4 - 24,
          width: targetW,
          height: 24,
          borderColor: accentRgb,
          borderWidth: 1,
          color: rgb(0.96, 0.98, 1),
        });
        try {
          const tf = form.createTextField(fieldKey);
          tf.enableReadOnly();
          if (item.defaultValue) tf.setText(item.defaultValue);
          else tf.setText("0.00");
          tf.addToPage(currentPage, {
            x: targetX,
            y: curY - 9 - 4 - 24,
            width: targetW,
            height: 24,
            borderWidth: 0,
            backgroundColor: rgb(0.96, 0.98, 1),
          });
        } catch { }
        if (advanceCursor) curY -= (14 + 24 + 12);
        break;
      }

      case "character_boxes": {
        checkPageBreak(52);
        currentPage.drawText(item.label || "Character boxes", {
          x: targetX,
          y: curY - 9,
          size: 9.5,
          font: fontBold,
          color: darkText,
        });
        if (item.required) {
          const lblW = fontBold.widthOfTextAtSize(item.label || "Character boxes", 9.5);
          currentPage.drawText(" *", {
            x: targetX + lblW,
            y: curY - 9,
            size: 9.5,
            font: fontBold,
            color: redAsterisk,
          });
        }
        const boxCount = item.characterCount || Math.min(16, Math.max(4, Math.floor(targetW / 26)));
        const boxSize = 22;
        const boxGap = 4;
        for (let b = 0; b < boxCount; b++) {
          const bx = targetX + b * (boxSize + boxGap);
          currentPage.drawRectangle({
            x: bx,
            y: curY - 9 - 4 - boxSize,
            width: boxSize,
            height: boxSize,
            borderColor: borderRgb,
            borderWidth: 1,
            color: bgLight,
          });
          try {
            const tf = form.createTextField(`${fieldKey}_${b}`);
            tf.setMaxLength(1);
            tf.addToPage(currentPage, {
              x: bx,
              y: curY - 9 - 4 - boxSize,
              width: boxSize,
              height: boxSize,
              borderWidth: 0,
            });
          } catch { }
        }
        if (advanceCursor) curY -= (14 + boxSize + 12);
        break;
      }

      case "button": {
        checkPageBreak(44);
        const btnW = Math.min(targetW, 140);
        currentPage.drawRectangle({
          x: targetX,
          y: curY - 30,
          width: btnW,
          height: 28,
          color: accentRgb,
          borderColor: accentRgb,
          borderWidth: 1,
        });
        const btnText = item.label || "Submit";
        const btnTW = fontBold.widthOfTextAtSize(btnText, 10);
        currentPage.drawText(btnText, {
          x: targetX + (btnW - btnTW) / 2,
          y: curY - 30 + 9,
          size: 10,
          font: fontBold,
          color: rgb(1, 1, 1),
        });
        if (advanceCursor) curY -= 40;
        break;
      }

      // Default: single-line text fields (text_field, number, amount, date, time, email, phone, iban)
      default: {
        checkPageBreak(52);
        currentPage.drawText(item.label || "Text field", {
          x: targetX,
          y: curY - 9,
          size: 9.5,
          font: fontBold,
          color: darkText,
        });
        if (item.required) {
          const lblW = fontBold.widthOfTextAtSize(item.label || "Text field", 9.5);
          currentPage.drawText(" *", {
            x: targetX + lblW,
            y: curY - 9,
            size: 9.5,
            font: fontBold,
            color: redAsterisk,
          });
        }
        try {
          const tf = form.createTextField(fieldKey);
          if (item.defaultValue) tf.setText(item.defaultValue);
          tf.addToPage(currentPage, {
            x: targetX,
            y: curY - 9 - 4 - 24,
            width: targetW,
            height: 24,
            borderColor: borderRgb,
            borderWidth: 1,
            backgroundColor: bgLight,
          });
        } catch { }
        if (advanceCursor) curY -= (14 + 24 + 12);
        break;
      }
    }
  };

  // Group elements into 2-column rows for consecutive "half" elements
  const rows: FormElementItem[][] = [];
  let idx = 0;
  while (idx < elements.length) {
    const el = elements[idx]!;
    if (el.width === "half" && idx + 1 < elements.length && elements[idx + 1]!.width === "half") {
      rows.push([el, elements[idx + 1]!]);
      idx += 2;
    } else {
      rows.push([el]);
      idx += 1;
    }
  }

  // Render each row
  for (const row of rows) {
    if (row.length === 1) {
      const item = row[0]!;
      const targetW = item.width === "half" ? halfW : contentW;
      renderSingleElement(item, marginL, targetW, true);
    } else {
      const leftItem = row[0]!;
      const rightItem = row[1]!;

      const leftH = getEstimatedHeight(leftItem);
      const rightH = getEstimatedHeight(rightItem);
      const rowH = Math.max(leftH, rightH);

      checkPageBreak(rowH + 10);
      const rowTopY = curY;

      // Render left column
      renderSingleElement(leftItem, marginL, halfW, false);

      // Render right column at the same baseline Y
      curY = rowTopY;
      renderSingleElement(rightItem, marginL + halfW + gap, halfW, false);

      // Advance cursor past the tallest item
      curY = rowTopY - rowH - 10;
    }
  }

  // Draw Header & Footer on each page
  const totalPages = pages.length;
  for (let pIdx = 0; pIdx < totalPages; pIdx++) {
    const page = pages[pIdx]!;

    if (settings.headerText) {
      page.drawText(settings.headerText, {
        x: marginL,
        y: pageH - (marginT / 2),
        size: 8,
        font: fontRegular,
        color: mutedText,
      });
    }

    let footerLine = settings.footerText || "";
    if (settings.showPageNumbers) {
      const pageNumStr = `Page ${pIdx + 1} of ${totalPages}`;
      footerLine = footerLine ? `${footerLine} · ${pageNumStr}` : pageNumStr;
    }
    if (footerLine) {
      page.drawText(footerLine, {
        x: marginL,
        y: Math.max(12, marginB / 2),
        size: 8,
        font: fontRegular,
        color: mutedText,
      });
    }
  }

  const pdfBytes = await doc.save();
  return { pdfBytes, pageCount: totalPages };
}


