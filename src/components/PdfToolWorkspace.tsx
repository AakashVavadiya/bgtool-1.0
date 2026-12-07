import { ThemedSelect } from "@/components/ui/ThemedSelect";
import React, { useState, useRef, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { Upload, FileText, Download, Check, RefreshCw, Trash2, Maximize2, Loader2, Copy, ChevronLeft, ChevronRight, ShieldCheck, Type, Eraser, Move, Image as ImageIcon, Shapes } from "lucide-react";
import { fireConfetti } from "@/lib/confetti";
import { type Tool } from "@/lib/tools";
import { toast } from "sonner";
import { PDFDocument } from "pdf-lib";
import { mergePdfDocuments, splitPdfDocument, rotatePdfPages, rearrangePdfPages, removePdfPages, extractPdfPages, extractPdfPagesAsSeparateFiles, addWatermarkToPdf, addPageNumbersToPdf, compressPdfDocument, protectPdfDocument, unlockPdfDocument, checkPdfEncryption, changePdfPageDimensions, cropPdfPages, generateInvoicePdf, extractInvoiceDataFromPdfBuffer, convertInvoiceDataToUblXml, generateZugferdHybridPdf, parseXmlEInvoiceToInvoiceData, convertImagesToPdf, applyEditsToPdf, signPdfDocument, type SignPdfOptions, type PdfTextEditItem, type PdfStandardFontName, type PdfEditElementKind, type PdfImageShape, type InvoiceData, type WatermarkPosition, type WatermarkFontFamily, type CropPdfArea, type PdfPageSizeOptions, type PdfPageNumberOptions } from "@/lib/pdf-engine";
import { generateFileThumbnail, renderPdfPage, extractPdfPageElements, cropRegionFromPageDataUrl, type ExtractedPdfTextItem, type ExtractedPdfImageItem } from "@/lib/pdf-preview";
import { PdfPreviewViewer } from "@/components/PdfPreviewViewer";
import { Telemetry, REALTIME_EVENT_NAME } from "@/lib/telemetry";
import { AdminStore } from "@/admin/lib/admin-store";
import { AuthUser } from "@/lib/auth-user";
import { PdfStudioPortal } from "@/components/pdf-workspace/PdfStudioPortal";
import { PdfCompletedView } from "@/components/pdf-workspace/PdfCompletedView";
import { PdfActiveWorkspaceGrid } from "@/components/pdf-workspace/PdfActiveWorkspaceGrid";
import { RefrensInvoiceStudio } from "@/components/pdf-workspace/RefrensInvoiceStudio";
import { PdfToEInvoiceStudio } from "@/components/pdf-workspace/PdfToEInvoiceStudio";
import { FillableFormStudio } from "@/components/pdf-workspace/FillableFormStudio";
import { AnnotatePdfStudio } from "@/components/pdf-workspace/AnnotatePdfStudio";
import { DEFAULT_PAGE_NUMBER_OPTIONS } from "@/components/pdf-workspace/PageNumbersPdfWorkspace";
import { type OrganizerPageCardItem } from "@/components/pdf-workspace/PageOrganizerPdfWorkspace";
import { FillOutPdfStudio, type FillStudioExportPayload } from "@/components/pdf-workspace/FillOutPdfStudio";
import { BookmarkPdfStudio } from "@/components/pdf-workspace/BookmarkPdfStudio";
import { PdfPasswordUnlockModal, type PendingLockedPdf } from "@/components/pdf-workspace/PdfPasswordUnlockModal";
import { applyAnnotationsToPdf, type PdfAnnotationItem } from "@/lib/pdf-annotations";
import { exportFilledPdf } from "@/lib/pdf-form-filler";
import { exportBookmarkedPdf, type ExportBookmarkedPdfOptions } from "@/lib/pdf-bookmarks";
import {
  extractEmbeddedImagesFromPdf,
  convertExtractedImageAsset,
  type ExtractedImageFormatOption,
  type ExtractedPdfImageAsset,
} from "@/lib/pdf-image-extractor";
import {
  webOptimizePdf,
  DEFAULT_WEB_OPTIMIZE_OPTIONS,
  type WebOptimizePdfOptions,
} from "@/lib/pdf-web-optimizer";
import {
  applyRedactionsToPdf,
  DEFAULT_REDACT_OPTIONS,
  type PdfRedactionBox,
  type RedactPdfOptions,
} from "@/lib/pdf-redactor";
import {
  compareTwoPdfs,
  generatePdfComparisonReport,
  DEFAULT_COMPARE_OPTIONS,
  type ComparePdfOptions,
  type PdfComparisonResult,
} from "@/lib/pdf-compare";
import {
  inspectPdfMetadata,
  removePdfMetadata,
  updatePdfDocumentInfo,
  DEFAULT_REMOVE_METADATA_OPTIONS,
  type EditDocumentInfoPayload,
  type InspectedPdfMetadata,
  type RemoveMetadataOptions,
} from "@/lib/pdf-metadata";
import { generateFillableFormPdf, type FillableFormConfig } from "@/lib/pdf-engine";
import { buildZip } from "@/lib/workspace/pdf-and-word-renderer";
import {
  convertPdfBySlug,
  isPdfConverterSlug,
  type PdfConversionOptions,
  type PdfConversionResult,
  type PdfConverterSlug,
} from "@/lib/pdf-converters";
import {
  convertToPdfBySlug,
  isToPdfToolSlug,
  TO_PDF_TOOL_REGISTRY,
  type ToPdfOptions,
} from "@/lib/to-pdf-converters";
import {
  repairPdfDocument,
  type PdfRepairOptions,
  type PdfRepairResult,
} from "@/lib/pdf-repair";
import {
  overlayMultipleLayers,
  arrangePagesPerSheet,
  halvePdfPages,
  rasterizePdfDocument,
  DEFAULT_PDF_OVERLAY_OPTIONS,
  DEFAULT_PAGES_PER_SHEET_OPTIONS,
  DEFAULT_HALVE_PDF_OPTIONS,
  DEFAULT_RASTERIZE_PDF_OPTIONS,
  type OverlayLayerItem,
  type PdfOverlayOptions,
  type PagesPerSheetOptions,
  type HalvePdfOptions,
  type RasterizePdfOptions,
} from "@/lib/pdf-layout-engines";
import {
  inspectPdfForFlattening,
  flattenPdfAdvanced,
  DEFAULT_FLATTEN_PDF_OPTIONS,
  type FlattenAuditReport,
  type FlattenPdfOptions,
} from "@/lib/pdf-flattener";
import {
  DEFAULT_VIEW_AS_PDF_LAYOUT,
  detectSourceFormatInfo,
  type ViewAsPdfLayoutOptions,
  type ViewAsPdfRenderedEntry,
} from "@/components/pdf-workspace/ViewAsPdfWorkspace";
import {
  inspectPdfViewerPreferences,
  applyPdfViewerPreferences,
  DEFAULT_VIEWER_PREFERENCES,
  type InspectedViewerPreferences,
  type PdfViewerPreferencesOptions,
} from "@/lib/pdf-viewer-preferences";

interface BatchProcessedPdfResult {
  id: string;
  name: string;
  size: number;
  pageCount: number;
  buffer: ArrayBuffer;
  blob: Blob;
  extension?: string | undefined;
  mimeType?: string | undefined;
  previewDataUrl?: string | undefined;
}

interface UploadedPdfItem {
  id: string;
  file: File;
  name: string;
  size: number;
  buffer: ArrayBuffer;
  pageCount?: number | undefined;
  thumbnailUrl?: string | undefined;
  isLoadingThumb?: boolean | undefined;
}

// Helper: Convert [1, 2, 4, 5, 6, 8] -> "1-2, 4-6, 8"
function pagesToRangeString(pages: number[]): string {
  if (!pages || pages.length === 0) return "";
  const sorted = Array.from(new Set(pages)).sort((a, b) => a - b);
  if (sorted.length === 0) return "";
  const ranges: string[] = [];
  let start: number = sorted[0]!;
  let prev: number = sorted[0]!;

  for (let i = 1; i < sorted.length; i++) {
    const curr = sorted[i]!;
    if (curr === prev + 1) {
      prev = curr;
    } else {
      ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
      start = curr;
      prev = curr;
    }
  }
  ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
  return ranges.join(", ");
}

// Helper: Convert "1-2, 4-6, 8" -> [1, 2, 4, 5, 6, 8]
function rangeStringToPages(rangeStr: string, totalPages: number): number[] {
  const result = new Set<number>();
  if (!rangeStr || !rangeStr.trim()) return [];
  const parts = rangeStr.split(",").map((s) => s.trim()).filter(Boolean);

  for (const part of parts) {
    if (part.includes("-")) {
      const tokens = part.split("-").map((s) => parseInt(s.trim(), 10));
      const startVal = tokens[0];
      const endVal = tokens[1];
      const start = Math.max(1, typeof startVal === "number" && !isNaN(startVal) ? startVal : 1);
      const end = Math.min(totalPages, typeof endVal === "number" && !isNaN(endVal) ? endVal : totalPages);
      for (let p = start; p <= end; p++) {
        result.add(p);
      }
    } else {
      const p = parseInt(part, 10);
      if (!isNaN(p) && p >= 1 && p <= totalPages) {
        result.add(p);
      }
    }
  }
  return Array.from(result).sort((a, b) => a - b);
}

// Helper: Format bytes to human readable string
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}

export function PdfToolWorkspace({ tool }: { tool: Tool }) {
  const [files, setFiles] = useState<UploadedPdfItem[]>([]);
  const [activeFileIndex, setActiveFileIndex] = useState<number>(0);
  // Primary active file
  const activeFile = files[activeFileIndex] || files[0] || null;
  const [isDragging, setIsDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [hasProcessed, setHasProcessed] = useState(false);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [resultBuffer, setResultBuffer] = useState<ArrayBuffer | null>(null);
  const [resultFileName, setResultFileName] = useState<string>("");
  const [resultSize, setResultSize] = useState<number>(0);
  const [originalTotalSize, setOriginalTotalSize] = useState<number>(0);
  const [resultPageCount, setResultPageCount] = useState<number>(1);
  const [batchResults, setBatchResults] = useState<BatchProcessedPdfResult[]>([]);
  const [activeBatchResultIndex, setActiveBatchResultIndex] = useState<number>(0);
  const [pendingLockedPdfs, setPendingLockedPdfs] = useState<PendingLockedPdf[]>([]);
  const [converterOptions, setConverterOptions] = useState<PdfConversionOptions>({
    layoutMode: "editable",
    sheetMode: "per-page",
    dpi: 150,
    transparentBg: false,
    svgMode: "hybrid-exact",
    tiffMultiPage: true,
    tiffCompression: "packbits",
    tiffColorMode: "rgb",
    pdfAStandard: "2b",
    includePageHeaders: true,
  });
  const [converterPageScope, setConverterPageScope] = useState<"all" | "custom">("all");
  const [converterCustomPagesStr, setConverterCustomPagesStr] = useState<string>("");
  const [conversionResult, setConversionResult] = useState<PdfConversionResult | null>(null);
  const [toPdfOptions, setToPdfOptions] = useState<ToPdfOptions>({
    pageSize: "a4",
    orientation: "auto",
    marginPt: 44,
    fontFamily: "Helvetica",
    fontSize: 11,
    includePageNumbers: true,
    ocrLanguage: "eng",
    ocrDpi: 200,
  });
  const [ocrProgress, setOcrProgress] = useState<{ percent: number; status: string } | null>(null);
  const [ocrExtractedText, setOcrExtractedText] = useState<string>("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [previewModalItem, setPreviewModalItem] = useState<{ buffer: ArrayBuffer; name: string; size?: number } | null>(null);
  const [creditBalance, setCreditBalance] = useState(() => AuthUser.getCredits());

  useEffect(() => {
    const handleCreditUpdate = () => {
      setCreditBalance(AuthUser.getCredits());
    };
    window.addEventListener("bg:credit_updated", handleCreditUpdate);
    window.addEventListener(REALTIME_EVENT_NAME, handleCreditUpdate);
    window.addEventListener("storage", handleCreditUpdate);
    return () => {
      window.removeEventListener("bg:credit_updated", handleCreditUpdate);
      window.removeEventListener(REALTIME_EVENT_NAME, handleCreditUpdate);
      window.removeEventListener("storage", handleCreditUpdate);
    };
  }, []);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const sigCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawingSig, setIsDrawingSig] = useState(false);
  const [hasSignatureDrawn, setHasSignatureDrawn] = useState(false);
  const [showDynamicIsland, setShowDynamicIsland] = useState<boolean>(false);
  const [hasScrolledOnce, setHasScrolledOnce] = useState<boolean>(false);
  const [islandTopPx, setIslandTopPx] = useState<number>(104);

  // Merge & Multi-file tool options
  const isPageSizeTool = tool.slug === "change-pdf-page-size";
  const isRepairTool = tool.slug === "repair-pdf";
  const isPageNumbersTool = tool.slug === "add-page-numbers-pdf" || tool.slug === "add-page-numbers";
  const isRearrangeTool = tool.slug === "rearrange-pdf-pages";
  const isRemovePagesTool = tool.slug === "remove-pdf-pages";
  const isExtractPagesTool = tool.slug === "extract-pdf-pages";
  const isExtractImagesTool = tool.slug === "extract-pdf-images";
  const isWebOptimizeTool = tool.slug === "web-optimize-pdf";
  const isRedactTool = tool.slug === "redact-pdf";
  const isCompareTool = tool.slug === "compare-pdfs";
  const isRemoveMetadataTool = tool.slug === "remove-pdf-metadata";
  const isChangeDocInfoTool = tool.slug === "change-pdf-document-info";
  const isMetadataTool = isRemoveMetadataTool || isChangeDocInfoTool;
  const isOverlayTool = tool.slug === "pdf-overlay";
  const isPagesPerSheetTool = tool.slug === "pages-per-sheet";
  const isHalvePagesTool = tool.slug === "halve-pdf-pages";
  const isRasterizeTool = tool.slug === "rasterize-pdf";
  const isFlattenTool = tool.slug === "flatten-pdf";
  const isViewAsPdfTool = tool.slug === "view-as-pdf";
  const isViewerPrefsTool = tool.slug === "set-pdf-viewer-preferences";
  const isUniversalConvertPdfToTool = tool.slug === "convert-pdf-to";
  const isPageOrganizerTool = isRearrangeTool || isRemovePagesTool || isExtractPagesTool;
  const isMultiFileTool =
    tool.slug === "merge-pdf" ||
    tool.slug === "add-watermark-pdf" ||
    tool.slug === "add-watermark" ||
    tool.slug === "add-page-numbers-pdf" ||
    tool.slug === "add-page-numbers" ||
    tool.slug === "web-optimize-pdf" ||
    tool.slug === "remove-pdf-metadata" ||
    tool.slug === "crop-pdf" ||
    tool.slug === "change-pdf-page-size" ||
    tool.slug === "repair-pdf" ||
    tool.slug === "compare-pdfs" ||
    tool.slug === "pdf-overlay" ||
    tool.slug === "flatten-pdf" ||
    tool.slug === "view-as-pdf" ||
    tool.slug === "set-pdf-viewer-preferences" ||
    (isToPdfToolSlug(tool.slug) && TO_PDF_TOOL_REGISTRY[tool.slug].multiFile);

  // Split tool state
  const isSplitTool = tool.slug === "split-pdf";
  const [splitMode, setSplitMode] = useState<"ranges" | "all" | "halve">("ranges");
  const [splitRanges, setSplitRanges] = useState<string>("1-2");
  const [splitSelectedPages, setSplitSelectedPages] = useState<number[]>([]);
  const [splitPageThumbs, setSplitPageThumbs] = useState<{ [pageNum: number]: string }>({});
  const [splitLoadingThumbs, setSplitLoadingThumbs] = useState<boolean>(false);

  // Compress tool state
  const isCompressTool = tool.slug === "compress-pdf";
  const [webOptimizeOptions, setWebOptimizeOptions] = useState<WebOptimizePdfOptions>(() => ({
    ...DEFAULT_WEB_OPTIMIZE_OPTIONS,
  }));

  // Redact PDF studio state
  const [redactions, setRedactions] = useState<PdfRedactionBox[]>([]);
  const [redactOptions, setRedactOptions] = useState<RedactPdfOptions>(() => ({
    ...DEFAULT_REDACT_OPTIONS,
  }));
  const [redactCurrentPage, setRedactCurrentPage] = useState<number>(1);
  const [redactSelectedId, setRedactSelectedId] = useState<string | null>(null);

  // Compare PDFs studio state
  const [compareOptions, setCompareOptions] = useState<ComparePdfOptions>(() => ({
    ...DEFAULT_COMPARE_OPTIONS,
  }));
  const [compareRangeStr, setCompareRangeStr] = useState<string>("");
  const [compareResult, setCompareResult] = useState<PdfComparisonResult | null>(null);
  const [isComparingPdfs, setIsComparingPdfs] = useState<boolean>(false);
  const [compareProgress, setCompareProgress] = useState<{ percent: number; status: string } | null>(null);
  const [compareRunTick, setCompareRunTick] = useState<number>(0);

  // PDF Layout Studios state (Overlay, Pages per Sheet, Halve Pages, Rasterize)
  const [overlayOptions, setOverlayOptions] = useState<PdfOverlayOptions>(() => ({
    ...DEFAULT_PDF_OVERLAY_OPTIONS,
  }));
  const [overlayLayers, setOverlayLayers] = useState<OverlayLayerItem[]>([]);
  const [selectedOverlayLayerId, setSelectedOverlayLayerId] = useState<string | null>(null);
  const [nUpOptions, setNUpOptions] = useState<PagesPerSheetOptions>(() => ({
    ...DEFAULT_PAGES_PER_SHEET_OPTIONS,
  }));
  const [halveOptions, setHalveOptions] = useState<HalvePdfOptions>(() => ({
    ...DEFAULT_HALVE_PDF_OPTIONS,
  }));
  const [rasterizeOptions, setRasterizeOptions] = useState<RasterizePdfOptions>(() => ({
    ...DEFAULT_RASTERIZE_PDF_OPTIONS,
  }));

  // Flatten PDF studio state
  const [flattenOptions, setFlattenOptions] = useState<FlattenPdfOptions>(() => ({
    ...DEFAULT_FLATTEN_PDF_OPTIONS,
  }));
  const [flattenAudit, setFlattenAudit] = useState<FlattenAuditReport | null>(null);
  const [isAuditingFlatten, setIsAuditingFlatten] = useState<boolean>(false);

  // Universal View as PDF studio state (supports PDF + Office + Images + Text + Code)
  const [viewAsPdfEntries, setViewAsPdfEntries] = useState<Record<string, ViewAsPdfRenderedEntry>>({});
  const [viewAsPdfLayout, setViewAsPdfLayout] = useState<ViewAsPdfLayoutOptions>(() => ({
    ...DEFAULT_VIEW_AS_PDF_LAYOUT,
  }));
  const viewAsPdfConvertedLayoutKeyRef = useRef<Record<string, string>>({});

  // Universal Convert PDF to... studio state
  const [universalTargetSlug, setUniversalTargetSlug] = useState<PdfConverterSlug>("pdf-to-word");
  const [universalCustomFileName, setUniversalCustomFileName] = useState<string>("");

  // Set PDF Viewer Preferences studio state
  const [viewerPrefs, setViewerPrefs] = useState<PdfViewerPreferencesOptions>(() => ({
    ...DEFAULT_VIEWER_PREFERENCES,
  }));
  const [inspectedViewerPrefs, setInspectedViewerPrefs] = useState<InspectedViewerPreferences | null>(null);
  const [isInspectingViewerPrefs, setIsInspectingViewerPrefs] = useState<boolean>(false);

  // Auto-inspect existing ViewerPreferences whenever active PDF changes on set-pdf-viewer-preferences
  useEffect(() => {
    if (!isViewerPrefsTool || !activeFile?.buffer) {
      setInspectedViewerPrefs(null);
      return;
    }
    let alive = true;
    setIsInspectingViewerPrefs(true);
    inspectPdfViewerPreferences(activeFile.buffer)
      .then((info) => {
        if (!alive) return;
        setInspectedViewerPrefs(info);
        if (info.hasExistingPreferences) {
          setViewerPrefs(info.options);
        } else {
          setViewerPrefs((prev) => ({
            ...prev,
            initialPage: Math.min(prev.initialPage, Math.max(1, info.pageCount)),
            documentTitle: info.existingTitle || prev.documentTitle,
          }));
        }
        setIsInspectingViewerPrefs(false);
      })
      .catch(() => {
        if (alive) setIsInspectingViewerPrefs(false);
      });
    return () => {
      alive = false;
    };
  }, [isViewerPrefsTool, activeFile?.id, activeFile?.buffer]);

  // Auto-convert any non-PDF file into an in-browser viewable PDF when on view-as-pdf
  useEffect(() => {
    if (!isViewAsPdfTool || files.length === 0) return;
    let alive = true;
    const layoutKey = `${viewAsPdfLayout.pageSize}|${viewAsPdfLayout.orientation}`;

    (async () => {
      for (const f of files) {
        if (!alive) break;
        const header = new Uint8Array(f.buffer.slice(0, 4));
        const hasPdfMagic =
          header.length >= 4 &&
          header[0] === 0x25 &&
          header[1] === 0x50 &&
          header[2] === 0x44 &&
          header[3] === 0x46;
        const isPdf =
          hasPdfMagic ||
          f.file.type === "application/pdf" ||
          f.name.toLowerCase().endsWith(".pdf");

        const desiredKey = isPdf ? "native-pdf" : layoutKey;
        if (viewAsPdfConvertedLayoutKeyRef.current[f.id] === desiredKey) continue;
        viewAsPdfConvertedLayoutKeyRef.current[f.id] = desiredKey;

        const fmt = detectSourceFormatInfo(f.name, f.file.type);

        if (isPdf) {
          let pc = f.pageCount || 1;
          try {
            const { PDFDocument } = await import("pdf-lib");
            const doc = await PDFDocument.load(f.buffer.slice(0), { ignoreEncryption: true });
            pc = Math.max(1, doc.getPageCount());
          } catch {
            // keep fallback
          }
          if (alive) {
            setViewAsPdfEntries((prev) => ({
              ...prev,
              [f.id]: {
                pdfBuffer: f.buffer,
                pageCount: pc,
                sourceExt: "PDF",
                sourceCategory: "pdf",
                sourceLabel: "PDF Document",
                isConverted: false,
                isConverting: false,
              },
            }));
          }
        } else {
          if (alive) {
            setViewAsPdfEntries((prev) => ({
              ...prev,
              [f.id]: {
                pdfBuffer: prev[f.id]?.pdfBuffer || new ArrayBuffer(0),
                pageCount: prev[f.id]?.pageCount || 1,
                sourceExt: fmt.ext,
                sourceCategory: fmt.category,
                sourceLabel: fmt.label,
                isConverted: true,
                isConverting: true,
              },
            }));
          }
          try {
            const conv = await convertToPdfBySlug(
              "convert-to-pdf",
              [{ buffer: f.buffer, name: f.name, type: f.file.type }],
              {
                pageSize: viewAsPdfLayout.pageSize,
                orientation: viewAsPdfLayout.orientation,
              }
            );
            const pdfBuf = conv.pdfBytes.buffer.slice(
              conv.pdfBytes.byteOffset,
              conv.pdfBytes.byteOffset + conv.pdfBytes.byteLength
            ) as ArrayBuffer;
            if (alive) {
              setViewAsPdfEntries((prev) => ({
                ...prev,
                [f.id]: {
                  pdfBuffer: pdfBuf,
                  pageCount: Math.max(1, conv.pageCount || 1),
                  sourceExt: fmt.ext,
                  sourceCategory: fmt.category,
                  sourceLabel: fmt.label,
                  isConverted: true,
                  isConverting: false,
                },
              }));
            }
          } catch (err: any) {
            if (alive) {
              setViewAsPdfEntries((prev) => ({
                ...prev,
                [f.id]: {
                  pdfBuffer: new ArrayBuffer(0),
                  pageCount: 1,
                  sourceExt: fmt.ext,
                  sourceCategory: fmt.category,
                  sourceLabel: fmt.label,
                  isConverted: true,
                  isConverting: false,
                  error: err?.message || "Unsupported or unreadable file format.",
                },
              }));
            }
          }
        }
      }
    })();

    return () => {
      alive = false;
    };
  }, [isViewAsPdfTool, files, viewAsPdfLayout.pageSize, viewAsPdfLayout.orientation]);

  // Auto-audit active PDF for interactive elements when on flatten-pdf
  useEffect(() => {
    if (!isFlattenTool || !activeFile?.buffer) {
      setFlattenAudit(null);
      return;
    }
    let alive = true;
    setIsAuditingFlatten(true);
    inspectPdfForFlattening(activeFile.buffer)
      .then((report) => {
        if (alive) {
          setFlattenAudit(report);
          setIsAuditingFlatten(false);
        }
      })
      .catch(() => {
        if (alive) {
          setFlattenAudit(null);
          setIsAuditingFlatten(false);
        }
      });
    return () => {
      alive = false;
    };
  }, [isFlattenTool, activeFile?.id, activeFile?.buffer]);

  // Reset redactions when uploading a new PDF on redact-pdf
  useEffect(() => {
    if (isRedactTool && activeFile?.id) {
      setRedactions([]);
      setRedactCurrentPage(1);
      setRedactSelectedId(null);
    }
  }, [isRedactTool, activeFile?.id]);

  // Auto-run comparison whenever 2 PDFs are loaded or comparison settings change
  useEffect(() => {
    if (!isCompareTool) return;
    const docA = files[0];
    const docB = files[1];
    if (!docA?.buffer || !docB?.buffer) {
      setCompareResult(null);
      return;
    }
    let alive = true;
    setIsComparingPdfs(true);
    setCompareProgress({ percent: 8, status: "Analyzing Document A and Document B..." });
    const maxP = Math.max(docA.pageCount || 1, docB.pageCount || 1, 50);
    const parsedRange = compareRangeStr.trim() ? rangeStringToPages(compareRangeStr, maxP) : undefined;

    compareTwoPdfs(
      docA.buffer,
      docB.buffer,
      { ...compareOptions, pageNumbers: parsedRange },
      (percent, status) => {
        if (alive) setCompareProgress({ percent, status });
      }
    )
      .then((res) => {
        if (alive) {
          setCompareResult(res);
          setIsComparingPdfs(false);
          setCompareProgress(null);
        }
      })
      .catch((err) => {
        console.error("Compare PDFs error:", err);
        if (alive) {
          setIsComparingPdfs(false);
          setCompareProgress(null);
        }
      });

    return () => {
      alive = false;
    };
  }, [
    isCompareTool,
    files[0]?.id,
    files[1]?.id,
    compareOptions.mode,
    compareOptions.ignoreCase,
    compareOptions.ignoreWhitespace,
    compareOptions.ignorePunctuation,
    compareOptions.visualSensitivity,
    compareRunTick,
  ]);
  const [compressMode, setCompressMode] = useState<"target" | "preset">("target");
  const [compressLevel, setCompressLevel] = useState<"extreme" | "recommended" | "high">("recommended");
  const [targetSizeInput, setTargetSizeInput] = useState<string>("100");
  const [targetSizeUnit, setTargetSizeUnit] = useState<"KB" | "MB">("KB");
  const [convertToGrayscale, setConvertToGrayscale] = useState<boolean>(false);
  const lastInitCompressFileId = useRef<string | null>(null);

  // Edit PDF state
  const isEditTool = tool.slug === "edit-pdf";
  // Annotate PDF Studio state
  const isAnnotateTool = tool.slug === "annotate-pdf";
  const [annotateItems, setAnnotateItems] = useState<PdfAnnotationItem[]>([]);
  const [annotateIsFullscreen, setAnnotateIsFullscreen] = useState<boolean>(true);
  // Fill Out PDF Studio state
  const isFillPdfTool = tool.slug === "fill-pdf";
  const [fillPdfIsFullscreen, setFillPdfIsFullscreen] = useState<boolean>(true);
  // Bookmark PDF Studio state
  const isBookmarkTool = tool.slug === "bookmark-pdf";
  const [bookmarkIsFullscreen, setBookmarkIsFullscreen] = useState<boolean>(true);
  const [editEdits, setEditEdits] = useState<PdfTextEditItem[]>([]);
  const [editUndoStack, setEditUndoStack] = useState<PdfTextEditItem[][]>([]);
  const [editRedoStack, setEditRedoStack] = useState<PdfTextEditItem[][]>([]);
  const [editToolMode, setEditToolMode] = useState<"select" | "crop-photo" | PdfEditElementKind>("select");
  const [editSelectedId, setEditSelectedId] = useState<string | null>(null);
  const [editCurrentPage, setEditCurrentPage] = useState<number>(1);
  const [editActiveFont, setEditActiveFont] = useState<PdfStandardFontName>("Helvetica");
  const [editActiveFontSize, setEditActiveFontSize] = useState<number>(14);
  const [editActiveColor, setEditActiveColor] = useState<string>("#0f172a");
  const [editActiveWhiteout, setEditActiveWhiteout] = useState<boolean>(true);
  const [editPageImageUrl, setEditPageImageUrl] = useState<string | null>(null);
  const [editPageWidthPts, setEditPageWidthPts] = useState<number>(595.28);
  const [editExtractedTextItems, setEditExtractedTextItems] = useState<ExtractedPdfTextItem[]>([]);
  const [editExtractedImageItems, setEditExtractedImageItems] = useState<ExtractedPdfImageItem[]>([]);
  const [editShowDetectedOverlays, setEditShowDetectedOverlays] = useState<boolean>(true);
  const [editCropDragRect, setEditCropDragRect] = useState<{
    startX: number;
    startY: number;
    curX: number;
    curY: number;
  } | null>(null);
  const [editIsLoadingPage, setEditIsLoadingPage] = useState<boolean>(false);
  const [editZoom, setEditZoom] = useState<number>(100);
  const [draggingEditId, setDraggingEditId] = useState<string | null>(null);
  const dragStartPos = useRef<{ clientX: number; clientY: number; startXPercent: number; startYPercent: number } | null>(null);
  const [resizingEditId, setResizingEditId] = useState<string | null>(null);
  const resizeStartPos = useRef<{ clientX: number; clientY: number; startWPercent: number; startHPercent: number } | null>(null);
  const editCanvasContainerRef = useRef<HTMLDivElement>(null);
  const editImageInputRef = useRef<HTMLInputElement>(null);
  const editReplaceImageInputRef = useRef<HTMLInputElement>(null);
  const [editIsFullscreen, setEditIsFullscreen] = useState<boolean>(true);
  const [editShowThumbnails, setEditShowThumbnails] = useState<boolean>(true);
  const [editShowInspector, setEditShowInspector] = useState<boolean>(true);
  const [editThumbnails, setEditThumbnails] = useState<{ [pageNum: number]: string }>({});

  const pushEditState = (nextEdits: PdfTextEditItem[]) => {
    setEditUndoStack((prev) => [...prev.slice(-29), editEdits]);
    setEditRedoStack([]);
    setEditEdits(nextEdits);
  };

  const handleEditUndo = () => {
    if (editUndoStack.length === 0) return;
    const previous = editUndoStack[editUndoStack.length - 1]!;
    setEditUndoStack((prev) => prev.slice(0, -1));
    setEditRedoStack((prev) => [...prev, editEdits]);
    setEditEdits(previous);
    setEditSelectedId(null);
  };

  const handleEditRedo = () => {
    if (editRedoStack.length === 0) return;
    const next = editRedoStack[editRedoStack.length - 1]!;
    setEditRedoStack((prev) => prev.slice(0, -1));
    setEditUndoStack((prev) => [...prev, editEdits]);
    setEditEdits(next);
    setEditSelectedId(null);
  };

  // Standard fonts matching all 12 Adobe PDF PostScript fonts (with Bold & Italic/Oblique styles)
  const STANDARD_FONTS = useMemo<Array<{
    id: PdfStandardFontName;
    name: string;
    cssFamily: string;
    isBold?: boolean;
    isItalic?: boolean;
  }>>(() => [
    { id: "Helvetica", name: "Helvetica (Clean Sans)", cssFamily: "Helvetica, Arial, sans-serif" },
    { id: "Helvetica-Bold", name: "Helvetica Bold", cssFamily: "Helvetica, Arial, sans-serif", isBold: true },
    { id: "Helvetica-Oblique", name: "Helvetica Italic", cssFamily: "Helvetica, Arial, sans-serif", isItalic: true },
    { id: "Helvetica-BoldOblique", name: "Helvetica Bold Italic", cssFamily: "Helvetica, Arial, sans-serif", isBold: true, isItalic: true },
    { id: "Times-Roman", name: "Times Roman (Classic Serif)", cssFamily: "'Times New Roman', Times, serif" },
    { id: "Times-Bold", name: "Times Roman Bold", cssFamily: "'Times New Roman', Times, serif", isBold: true },
    { id: "Times-Italic", name: "Times Roman Italic", cssFamily: "'Times New Roman', Times, serif", isItalic: true },
    { id: "Times-BoldItalic", name: "Times Roman Bold Italic", cssFamily: "'Times New Roman', Times, serif", isBold: true, isItalic: true },
    { id: "Courier", name: "Courier (Typewriter / Mono)", cssFamily: "'Courier New', Courier, monospace" },
    { id: "Courier-Bold", name: "Courier Bold", cssFamily: "'Courier New', Courier, monospace", isBold: true },
    { id: "Courier-Oblique", name: "Courier Italic", cssFamily: "'Courier New', Courier, monospace", isItalic: true },
    { id: "Courier-BoldOblique", name: "Courier Bold Italic", cssFamily: "'Courier New', Courier, monospace", isBold: true, isItalic: true },
  ], []);

  const IMAGE_SHAPE_OPTIONS = useMemo<Array<{
    id: PdfImageShape;
    label: string;
    cssRadius?: string;
    cssClipPath?: string;
  }>>(() => [
    { id: "rect", label: "Rectangle", cssRadius: "0px" },
    { id: "rounded", label: "Rounded", cssRadius: "16px" },
    { id: "circle", label: "Circle / Oval", cssRadius: "9999px" },
    { id: "pill", label: "Capsule / Pill", cssRadius: "999px" },
    { id: "diamond", label: "Diamond", cssClipPath: "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)" },
    { id: "hexagon", label: "Hexagon", cssClipPath: "polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)" },
  ], []);

  // Reset edit state and auto-launch Full-Screen PDF Editor when changing files
  useEffect(() => {
    if (activeFile && isEditTool) {
      setEditEdits([]);
      setEditUndoStack([]);
      setEditRedoStack([]);
      setEditSelectedId(null);
      setEditCurrentPage(1);
      setEditIsFullscreen(true);
    }
  }, [activeFile?.id, isEditTool]);

  // Reset annotations and auto-launch Full-Screen Annotate PDF Studio when changing files
  useEffect(() => {
    if (activeFile && isAnnotateTool) {
      setAnnotateItems([]);
      setAnnotateIsFullscreen(true);
    }
  }, [activeFile?.id, isAnnotateTool]);

  // Auto-launch Full-Screen Fill Out PDF Studio when changing files
  useEffect(() => {
    if (activeFile && isFillPdfTool) {
      setFillPdfIsFullscreen(true);
    }
  }, [activeFile?.id, isFillPdfTool]);

  // Auto-launch Full-Screen Bookmark PDF Studio when changing files
  useEffect(() => {
    if (activeFile && isBookmarkTool) {
      setBookmarkIsFullscreen(true);
    }
  }, [activeFile?.id, isBookmarkTool]);

  // Load high-resolution page rendering AND extract all existing PDF text & photo elements
  useEffect(() => {
    if (!isEditTool || !activeFile) return;
    let isMounted = true;
    setEditIsLoadingPage(true);
    extractPdfPageElements(activeFile.buffer, editCurrentPage, 2.0)
      .then((res) => {
        if (isMounted) {
          setEditPageImageUrl(res.dataUrl);
          setEditPageWidthPts(res.pageWidthPts || 595.28);
          setEditExtractedTextItems(res.textItems);
          setEditExtractedImageItems(res.imageItems);
          setEditIsLoadingPage(false);
        }
      })
      .catch((err) => {
        console.error("Failed to extract page elements for editing:", err);
        renderPdfPage(activeFile.buffer, editCurrentPage, 2.0)
          .then((fallback) => {
            if (isMounted) {
              setEditPageImageUrl(fallback.dataUrl);
              setEditExtractedTextItems([]);
              setEditExtractedImageItems([]);
              setEditIsLoadingPage(false);
            }
          })
          .catch(() => {
            if (isMounted) setEditIsLoadingPage(false);
          });
      });
    return () => {
      isMounted = false;
    };
  }, [isEditTool, activeFile?.id, editCurrentPage]);

  // Generate quick thumbnails for all pages for the left sidebar in editor
  useEffect(() => {
    if (!isEditTool || !activeFile) return;
    let isMounted = true;
    const count = activeFile.pageCount || 1;
    const generateThumbnails = async () => {
      for (let p = 1; p <= Math.min(count, 30); p++) {
        try {
          const res = await renderPdfPage(activeFile.buffer, p, 0.35);
          if (!isMounted) return;
          setEditThumbnails((prev) => ({ ...prev, [p]: res.dataUrl }));
        } catch {
          // continue
        }
      }
    };
    generateThumbnails();
    return () => {
      isMounted = false;
    };
  }, [isEditTool, activeFile?.id]);

  // Full-screen editor body lock and hotkey management
  useEffect(() => {
    if (!editIsFullscreen || !isEditTool || !activeFile) return;
    const origOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || "").toLowerCase();
      const isTyping = tag === "input" || tag === "textarea" || tag === "select";

      if (e.key === "Escape") {
        if (editSelectedId) {
          setEditSelectedId(null);
        } else {
          setEditIsFullscreen(false);
        }
      } else if ((e.key === "Delete" || e.key === "Backspace") && !isTyping && editSelectedId) {
        e.preventDefault();
        deleteEditItem(editSelectedId);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !isTyping) {
        e.preventDefault();
        if (e.shiftKey) handleEditRedo();
        else handleEditUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y" && !isTyping) {
        e.preventDefault();
        handleEditRedo();
      } else if ((e.ctrlKey || e.metaKey) && (e.key === "=" || e.key === "+")) {
        e.preventDefault();
        setEditZoom((z) => Math.min(250, z + 25));
      } else if ((e.ctrlKey || e.metaKey) && e.key === "-") {
        e.preventDefault();
        setEditZoom((z) => Math.max(50, z - 25));
      } else if ((e.ctrlKey || e.metaKey) && e.key === "0") {
        e.preventDefault();
        setEditZoom(100);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = origOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [editIsFullscreen, isEditTool, activeFile?.id, editSelectedId, editUndoStack, editRedoStack, editEdits]);

  const toggleNativeFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => { });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => { });
      }
    }
  };

  // Smooth dragging for elements
  const handleDragStart = (e: React.MouseEvent, id: string, xPercent: number, yPercent: number) => {
    e.stopPropagation();
    e.preventDefault();
    setEditUndoStack((prev) => [...prev.slice(-29), editEdits]);
    setEditRedoStack([]);
    setDraggingEditId(id);
    setEditSelectedId(id);
    dragStartPos.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startXPercent: xPercent,
      startYPercent: yPercent,
    };
  };

  // Smooth resizing for whiteout/highlight/rect/image elements
  const handleResizeStart = (e: React.MouseEvent, id: string, wPercent: number, hPercent: number) => {
    e.stopPropagation();
    e.preventDefault();
    setEditUndoStack((prev) => [...prev.slice(-29), editEdits]);
    setEditRedoStack([]);
    setResizingEditId(id);
    setEditSelectedId(id);
    resizeStartPos.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startWPercent: wPercent,
      startHPercent: hPercent,
    };
  };

  useEffect(() => {
    if (!draggingEditId && !resizingEditId) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!editCanvasContainerRef.current) return;
      const rect = editCanvasContainerRef.current.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      if (draggingEditId && dragStartPos.current) {
        const deltaXPercent = ((e.clientX - dragStartPos.current.clientX) / rect.width) * 100;
        const deltaYPercent = ((e.clientY - dragStartPos.current.clientY) / rect.height) * 100;

        const newX = Math.max(0, Math.min(95, dragStartPos.current.startXPercent + deltaXPercent));
        const newY = Math.max(0, Math.min(95, dragStartPos.current.startYPercent + deltaYPercent));

        setEditEdits((prev) =>
          prev.map((item) => (item.id === draggingEditId ? { ...item, xPercent: newX, yPercent: newY } : item))
        );
      } else if (resizingEditId && resizeStartPos.current) {
        const deltaWPercent = ((e.clientX - resizeStartPos.current.clientX) / rect.width) * 100;
        const deltaHPercent = ((e.clientY - resizeStartPos.current.clientY) / rect.height) * 100;

        const newW = Math.max(2, Math.min(95, resizeStartPos.current.startWPercent + deltaWPercent));
        const newH = Math.max(1.5, Math.min(95, resizeStartPos.current.startHPercent + deltaHPercent));

        setEditEdits((prev) =>
          prev.map((item) =>
            item.id === resizingEditId ? { ...item, widthPercent: newW, heightPercent: newH } : item
          )
        );
      }
    };

    const handleMouseUp = () => {
      setDraggingEditId(null);
      dragStartPos.current = null;
      setResizingEditId(null);
      resizeStartPos.current = null;
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [draggingEditId, resizingEditId]);

  const addEditElement = (kind: PdfEditElementKind, xPercent = 28, yPercent = 28, overrides?: Partial<PdfTextEditItem>) => {
    const newId = `edit-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    let defaultColor = editActiveColor;
    let widthPercent: number | undefined = undefined;
    let heightPercent: number | undefined = undefined;
    let opacity: number | undefined = undefined;

    if (kind === "whiteout") {
      defaultColor = "#ffffff";
      widthPercent = 24;
      heightPercent = 5;
      opacity = 1;
    } else if (kind === "highlight") {
      defaultColor = "#facc15";
      widthPercent = 26;
      heightPercent = 3.5;
      opacity = 0.38;
    } else if (kind === "rect" || kind === "circle") {
      defaultColor = editActiveColor === "#ffffff" ? "#ef4444" : editActiveColor;
      widthPercent = kind === "circle" ? 16 : 25;
      heightPercent = kind === "circle" ? 12 : 10;
      opacity = 1;
    } else if (kind === "line") {
      defaultColor = editActiveColor === "#ffffff" ? "#0f172a" : editActiveColor;
      widthPercent = 28;
      heightPercent = 2;
      opacity = 1;
    } else if (kind === "image") {
      widthPercent = 22;
      heightPercent = 12;
      opacity = 1;
    }

    const newEdit: PdfTextEditItem = {
      id: newId,
      kind,
      pageNumber: editCurrentPage,
      xPercent,
      yPercent,
      widthPercent,
      heightPercent,
      text: kind === "text" ? "Type text here" : "",
      fontFamily: editActiveFont,
      fontSize: editActiveFontSize,
      color: defaultColor,
      hasWhiteout: kind === "text" ? editActiveWhiteout : false,
      opacity,
      borderWidth: 2,
      imageShape: kind === "image" ? "rect" : undefined,
      ...overrides,
    };

    pushEditState([...editEdits, newEdit]);
    setEditSelectedId(newId);
    return newId;
  };

  // Convert an extracted PDF text line into an active in-place editable text element with matching font & style
  const activateExtractedTextItem = (txtItem: ExtractedPdfTextItem, customText?: string) => {
    const existing = editEdits.find(
      (e) => e.pageNumber === editCurrentPage && e.sourceId === txtItem.id
    );
    if (existing) {
      if (existing.isDeleted) {
        updateEditItem(existing.id, {
          isDeleted: false,
          text: customText !== undefined ? customText : txtItem.text,
        });
      } else if (customText !== undefined) {
        updateEditItem(existing.id, { text: customText });
      }
      setEditSelectedId(existing.id);
      return existing.id;
    }

    const newId = `edit-txt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const newEdit: PdfTextEditItem = {
      id: newId,
      sourceId: txtItem.id,
      kind: "text",
      pageNumber: editCurrentPage,
      xPercent: txtItem.xPercent,
      yPercent: txtItem.yPercent,
      baselineYPercent: txtItem.baselineYPercent,
      widthPercent: Math.max(4, txtItem.widthPercent + 1),
      heightPercent: txtItem.heightPercent,
      origXPercent: txtItem.xPercent,
      origYPercent: txtItem.yPercent,
      origWidthPercent: txtItem.widthPercent,
      origHeightPercent: txtItem.heightPercent,
      bgColor: "#ffffff",
      text: customText !== undefined ? customText : txtItem.text,
      fontFamily: txtItem.fontFamily,
      fontSize: txtItem.fontSize,
      color: txtItem.color || "#0f172a",
      hasWhiteout: false,
    };

    setEditActiveFont(txtItem.fontFamily);
    setEditActiveFontSize(txtItem.fontSize);
    setEditActiveColor(txtItem.color || "#0f172a");
    pushEditState([...editEdits, newEdit]);
    setEditSelectedId(newId);
    return newId;
  };

  // Convert an extracted PDF photo/image into an interactive, movable, shapeable Photo Layer
  const activateExtractedImageItem = (imgItem: ExtractedPdfImageItem, initialShape: PdfImageShape = "rect") => {
    const existing = editEdits.find(
      (e) => e.pageNumber === editCurrentPage && e.sourceId === imgItem.id
    );
    if (existing) {
      const nextBorder = initialShape !== "rect" ? Math.max(2, existing.borderWidth ?? 2) : (existing.borderWidth ?? 0);
      if (existing.isDeleted) {
        updateEditItem(existing.id, { isDeleted: false, imageShape: initialShape, borderWidth: nextBorder });
      } else {
        updateEditItem(existing.id, { imageShape: initialShape, borderWidth: nextBorder });
      }
      setEditSelectedId(existing.id);
      return existing.id;
    }

    const newId = `edit-img-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const newEdit: PdfTextEditItem = {
      id: newId,
      sourceId: imgItem.id,
      kind: "image",
      pageNumber: editCurrentPage,
      xPercent: imgItem.xPercent,
      yPercent: imgItem.yPercent,
      widthPercent: imgItem.widthPercent,
      heightPercent: imgItem.heightPercent,
      origXPercent: imgItem.xPercent,
      origYPercent: imgItem.yPercent,
      origWidthPercent: imgItem.widthPercent,
      origHeightPercent: imgItem.heightPercent,
      bgColor: imgItem.bgColor || "#ffffff",
      imageDataUrl: imgItem.imageDataUrl,
      imageShape: initialShape,
      text: "PDF Photo",
      fontFamily: "Helvetica",
      fontSize: 12,
      color: "#0a0a0a",
      hasWhiteout: false,
      borderWidth: initialShape !== "rect" ? 2 : 0,
      borderColor: "#0a0a0a",
      opacity: 1,
    };

    pushEditState([...editEdits, newEdit]);
    setEditSelectedId(newId);
    toast.success("Photo unlocked! Choose a shape (Circle, Rounded, Pill, Diamond, Hexagon), move, resize, or replace it.");
    return newId;
  };

  const handleEditImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      if (dataUrl) {
        addEditElement("image", 30, 30, {
          imageDataUrl: dataUrl,
          imageShape: "rect",
          text: file.name,
          widthPercent: 24,
          heightPercent: 14,
          borderWidth: 0,
          borderColor: "#0a0a0a",
        });
        toast.success("Image placed on page! You can shape, move, or resize it.");
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleReplaceSelectedImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editSelectedId) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      if (dataUrl) {
        updateEditItem(editSelectedId, {
          imageDataUrl: dataUrl,
          text: file.name,
        });
        toast.success("Photo replaced while keeping its position and shape!");
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleAddQuickStamp = (stampLabel: string, stampColor: string) => {
    addEditElement("text", 35, 25, {
      text: stampLabel,
      fontFamily: "Helvetica-Bold",
      fontSize: 20,
      color: stampColor,
      hasWhiteout: true,
    });
  };

  // Drag-to-crop any photo/region on the PDF page
  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (editToolMode !== "crop-photo") return;
    if ((e.target as HTMLElement).closest(".pdf-edit-box")) return;
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const xPercent = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const yPercent = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setEditCropDragRect({ startX: xPercent, startY: yPercent, curX: xPercent, curY: yPercent });
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!editCropDragRect) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPercent = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const yPercent = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setEditCropDragRect((prev) => (prev ? { ...prev, curX: xPercent, curY: yPercent } : null));
  };

  const handleCanvasMouseUp = async () => {
    if (!editCropDragRect || !editPageImageUrl) return;
    const xPercent = Math.min(editCropDragRect.startX, editCropDragRect.curX);
    const yPercent = Math.min(editCropDragRect.startY, editCropDragRect.curY);
    const widthPercent = Math.abs(editCropDragRect.curX - editCropDragRect.startX);
    const heightPercent = Math.abs(editCropDragRect.curY - editCropDragRect.startY);
    setEditCropDragRect(null);

    if (widthPercent < 2 || heightPercent < 2) return;

    try {
      const { imageDataUrl, bgColor } = await cropRegionFromPageDataUrl(
        editPageImageUrl,
        xPercent,
        yPercent,
        widthPercent,
        heightPercent
      );
      if (imageDataUrl) {
        addEditElement("image", xPercent, yPercent, {
          widthPercent,
          heightPercent,
          origXPercent: xPercent,
          origYPercent: yPercent,
          origWidthPercent: widthPercent,
          origHeightPercent: heightPercent,
          bgColor,
          imageDataUrl,
          imageShape: "rounded",
          borderWidth: 2,
          borderColor: "#0a0a0a",
          text: "Cropped PDF Photo",
        });
        setEditToolMode("select");
        toast.success("Region captured as an interactive Photo! Pick a shape, move, or resize it.");
      }
    } catch (err) {
      console.error("Failed to crop photo region:", err);
    }
  };

  const handlePageCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest(".pdf-edit-box") || (e.target as HTMLElement).closest(".pdf-detected-item")) {
      return;
    }

    if (editToolMode === "select" || editToolMode === "crop-photo") {
      setEditSelectedId(null);
      return;
    }

    if (editToolMode === "image") {
      editImageInputRef.current?.click();
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const xPercent = Math.max(0, Math.min(90, ((e.clientX - rect.left) / rect.width) * 100));
    const yPercent = Math.max(0, Math.min(90, ((e.clientY - rect.top) / rect.height) * 100));

    addEditElement(editToolMode, xPercent, yPercent);
  };

  const updateEditItem = (id: string, patch: Partial<PdfTextEditItem>) => {
    setEditEdits((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const duplicateEditItem = (id: string) => {
    const target = editEdits.find((item) => item.id === id);
    if (!target) return;
    const newId = `edit-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const copy: PdfTextEditItem = {
      ...target,
      id: newId,
      sourceId: undefined,
      origXPercent: undefined,
      origYPercent: undefined,
      origWidthPercent: undefined,
      origHeightPercent: undefined,
      xPercent: Math.min(90, target.xPercent + 3),
      yPercent: Math.min(90, target.yPercent + 3),
    };
    pushEditState([...editEdits, copy]);
    setEditSelectedId(newId);
  };

  const deleteEditItem = (id: string) => {
    const target = editEdits.find((item) => item.id === id);
    if (!target) return;
    // If this element was lifted from an original PDF text/photo, keep the background erase patch so it stays removed from the PDF
    if (
      typeof target.origXPercent === "number" &&
      typeof target.origYPercent === "number"
    ) {
      pushEditState(
        editEdits.map((item) => (item.id === id ? { ...item, isDeleted: true } : item))
      );
    } else {
      pushEditState(editEdits.filter((item) => item.id !== id));
    }
    if (editSelectedId === id) setEditSelectedId(null);
  };

  const currentPageEdits = useMemo(() => {
    return editEdits.filter((e) => e.pageNumber === editCurrentPage);
  }, [editEdits, editCurrentPage]);

  const visiblePageEdits = useMemo(() => {
    return currentPageEdits.filter((e) => !e.isDeleted);
  }, [currentPageEdits]);

  const selectedEditItem = useMemo(() => {
    return editEdits.find((e) => e.id === editSelectedId && !e.isDeleted) || null;
  }, [editEdits, editSelectedId]);

  // Reusable interactive PDF page canvas with in-place text & photo detection
  const renderEditorCanvas = (isFs: boolean) => (
    <div
      ref={editCanvasContainerRef}
      style={{ width: `${Math.round(860 * (editZoom / 100))}px` }}
      className={`relative bg-white shadow-2xl rounded-xs ring-1 ring-black/15 select-none transition-all duration-150 origin-top ${isFs ? "my-auto" : ""
        }`}
    >
      {/* Base High-Resolution Rendered PDF Page */}
      <img
        src={editPageImageUrl!}
        alt={`Page ${editCurrentPage}`}
        className="w-full h-auto block pointer-events-none"
        draggable={false}
      />

      {/* Interactive Overlay Layer */}
      <div
        onClick={handlePageCanvasClick}
        onMouseDown={handleCanvasMouseDown}
        onMouseMove={handleCanvasMouseMove}
        onMouseUp={handleCanvasMouseUp}
        className={`absolute inset-0 ${editToolMode === "select" ? "cursor-default" : "cursor-crosshair"
          }`}
        title={
          editToolMode === "select"
            ? "Click any text or photo on the PDF to edit in-place with matching font & style"
            : editToolMode === "crop-photo"
              ? "Drag a box over any photo or graphic on the PDF to unlock, move, and shape it"
              : editToolMode === "whiteout"
                ? "Click anywhere to place a resizable Whiteout / Redact block"
                : editToolMode === "highlight"
                  ? "Click anywhere to place a resizable Highlight bar"
                  : editToolMode === "rect"
                    ? "Click anywhere to place a resizable Rectangle box"
                    : editToolMode === "circle"
                      ? "Click anywhere to place a resizable Circle / Oval"
                      : editToolMode === "line"
                        ? "Click anywhere to place a Line / Divider"
                        : "Click any existing PDF text to edit in-place, or click empty space to add new text"
        }
      >
        {/* 1. Background Erase Patches covering original PDF text/photos that have been edited, moved, shaped, or deleted */}
        {currentPageEdits.map((item) => {
          if (
            typeof item.origXPercent !== "number" ||
            typeof item.origYPercent !== "number" ||
            typeof item.origWidthPercent !== "number" ||
            typeof item.origHeightPercent !== "number"
          ) {
            return null;
          }
          const padX = item.kind === "text" ? 0.08 : 0.2;
          const padY = item.kind === "text" ? 0 : 0.2;
          return (
            <div
              key={`bg-cover-${item.id}`}
              style={{
                left: `${Math.max(0, item.origXPercent - padX)}%`,
                top: `${Math.max(0, item.origYPercent - padY)}%`,
                width: `${Math.min(100, item.origWidthPercent + padX * 2)}%`,
                height: `${Math.min(100, item.origHeightPercent + padY * 2)}%`,
                backgroundColor: item.kind === "text" ? "#ffffff" : (item.bgColor || "#ffffff"),
              }}
              className="absolute pointer-events-none z-[5]"
            />
          );
        })}

        {/* 2. Detected PDF Photos / Images (Click to unlock, move, replace, or shape into Circle/Rounded/Pill/Diamond/Hexagon) */}
        {editShowDetectedOverlays &&
          (editToolMode === "select" || editToolMode === "crop-photo" || editToolMode === "image") &&
          editExtractedImageItems.map((imgItem) => {
            const alreadyEdited = currentPageEdits.some((e) => e.sourceId === imgItem.id);
            if (alreadyEdited) return null;
            return (
              <div
                key={imgItem.id}
                onClick={(e) => {
                  e.stopPropagation();
                  activateExtractedImageItem(imgItem, "rect");
                }}
                style={{
                  left: `${imgItem.xPercent}%`,
                  top: `${imgItem.yPercent}%`,
                  width: `${imgItem.widthPercent}%`,
                  height: `${imgItem.heightPercent}%`,
                }}
                className="pdf-detected-item absolute z-[12] group cursor-pointer rounded-xs border border-transparent hover:border-2 hover:border-[#ff5500] hover:bg-[#ff5500]/5 transition-all"
                title="Click to unlock this PDF photo: shape it (Circle, Rounded, Pill, Hexagon), resize, move, or replace"
              >
                <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute top-1.5 right-1.5 bg-[#0a0a0a] text-white border border-[#ff5500] rounded-lg px-2 py-1 text-[10px] font-extrabold shadow-lg flex items-center gap-1 pointer-events-none">
                  <Shapes className="h-3 w-3 text-[#ff5500]" />
                  <span>Click to Shape / Edit Photo</span>
                </div>
              </div>
            );
          })}

        {/* 3. Detected PDF Text Lines (Click any text to edit in-place with the exact same font, size, style & color) */}
        {editShowDetectedOverlays &&
          (editToolMode === "select" || editToolMode === "text") &&
          editExtractedTextItems.map((txtItem) => {
            const alreadyEdited = currentPageEdits.some((e) => e.sourceId === txtItem.id);
            if (alreadyEdited) return null;
            return (
              <div
                key={txtItem.id}
                onClick={(e) => {
                  e.stopPropagation();
                  activateExtractedTextItem(txtItem);
                }}
                style={{
                  left: `${txtItem.xPercent}%`,
                  top: `${txtItem.yPercent}%`,
                  width: `${Math.max(2, txtItem.widthPercent)}%`,
                  height: `${Math.max(1.4, txtItem.heightPercent)}%`,
                }}
                className="pdf-detected-item absolute z-[15] group cursor-text rounded-2xs border border-dashed border-transparent hover:border-[#ff5500]/80 hover:bg-[#ff5500]/5 transition-all"
                title={`Click to edit "${txtItem.text}" (${txtItem.fontFamily}, ${txtItem.fontSize}pt)`}
              >
                <span className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-5 left-0 bg-[#0a0a0a] text-white border border-[#ff5500]/60 rounded px-1.5 py-0.5 text-[9px] font-mono whitespace-nowrap pointer-events-none shadow">
                  {txtItem.fontFamily} · {txtItem.fontSize}pt
                </span>
              </div>
            );
          })}

        {/* 4. Drag-to-Crop Selection Marquee for "crop-photo" mode */}
        {editCropDragRect && (
          <div
            style={{
              left: `${Math.min(editCropDragRect.startX, editCropDragRect.curX)}%`,
              top: `${Math.min(editCropDragRect.startY, editCropDragRect.curY)}%`,
              width: `${Math.abs(editCropDragRect.curX - editCropDragRect.startX)}%`,
              height: `${Math.abs(editCropDragRect.curY - editCropDragRect.startY)}%`,
            }}
            className="absolute z-40 border-2 border-dashed border-[#ff5500] bg-[#ff5500]/15 pointer-events-none"
          />
        )}

        {/* 5. Render all active edits for this page */}
        {visiblePageEdits.map((item) => {
          const isSelected = editSelectedId === item.id;
          const kind = item.kind || "text";
          const fontObj = STANDARD_FONTS.find((f) => f.id === item.fontFamily) || STANDARD_FONTS[0]!;
          const isBoxKind =
            kind === "whiteout" ||
            kind === "highlight" ||
            kind === "rect" ||
            kind === "circle" ||
            kind === "line" ||
            kind === "image";
          const activeShape: PdfImageShape =
            item.imageShape || (kind === "circle" ? "circle" : "rect");
          const pxPerPt = (860 * (editZoom / 100)) / (editPageWidthPts || 595.28);
          const exactFontSizePx = Math.max(8, item.fontSize * pxPerPt);

          const renderSvgGeometry = (props: React.SVGProps<SVGElement>) => {
            if (activeShape === "circle") {
              return <ellipse cx="50" cy="50" rx="48.5" ry="48.5" {...(props as any)} />;
            }
            if (activeShape === "pill") {
              return <rect x="1.5" y="1.5" width="97" height="97" rx="48.5" ry="48.5" {...(props as any)} />;
            }
            if (activeShape === "rounded") {
              return <rect x="1.5" y="1.5" width="97" height="97" rx="16" ry="16" {...(props as any)} />;
            }
            if (activeShape === "diamond") {
              return <polygon points="50,1.5 98.5,50 50,98.5 1.5,50" {...(props as any)} />;
            }
            if (activeShape === "hexagon") {
              return <polygon points="25,1.5 75,1.5 98.5,50 75,98.5 25,98.5 1.5,50" {...(props as any)} />;
            }
            return <rect x="1" y="1" width="98" height="98" {...(props as any)} />;
          };

          return (
            <div
              key={item.id}
              onClick={(e) => {
                e.stopPropagation();
                setEditSelectedId(item.id);
              }}
              style={{
                left: `${item.xPercent}%`,
                top: `${item.yPercent}%`,
                width: isBoxKind ? `${item.widthPercent ?? 22}%` : undefined,
                height: isBoxKind ? `${item.heightPercent ?? 6}%` : undefined,
              }}
              className={`pdf-edit-box absolute group ${isBoxKind
                ? isSelected
                  ? activeShape !== "rect"
                    ? "z-30 outline-1 outline-dashed outline-[#ff5500]/75"
                    : "z-30 ring-2 ring-[#ff5500]"
                  : "z-20 hover:outline-1 hover:outline-dashed hover:outline-[#ff5500]/60"
                : isSelected
                  ? "z-30 border-b border-dashed border-[#ff5500]"
                  : "z-20"
                }`}
            >
              {/* Floating Action Bar above selected box (Carbon Black, White & Brand Orange) */}
              {isSelected && (
                <div
                  onMouseDown={(e) => e.stopPropagation()}
                  className="absolute -top-11 left-0 flex items-center gap-1 bg-[#0a0a0a] text-white rounded-xl p-1 shadow-2xl border border-white/15 z-50 animate-in fade-in zoom-in-95 text-[11px] whitespace-nowrap"
                >
                  {/* Drag Handle */}
                  <button
                    type="button"
                    onMouseDown={(e) => handleDragStart(e, item.id, item.xPercent, item.yPercent)}
                    className="p-1 hover:bg-white/15 rounded cursor-grab active:cursor-grabbing text-neutral-300 hover:text-white"
                    title="Drag to move"
                  >
                    <Move className="h-3.5 w-3.5" />
                  </button>

                  <div className="h-3.5 w-px bg-white/15" />

                  {kind === "text" && (
                    <>
                      {/* Font Switcher (All 12 Standard Fonts including Bold & Italic) */}
                      <ThemedSelect
                        value={item.fontFamily}
                        onChange={(e) => updateEditItem(item.id, { fontFamily: e.target.value as PdfStandardFontName })}
                        className="bg-[#171717] text-white text-[11px] rounded px-1.5 py-0.5 border border-white/20 focus:outline-none focus:border-[#ff5500] cursor-pointer"
                      >
                        {STANDARD_FONTS.map((f) => (
                          <option key={f.id} value={f.id} className="bg-[#0a0a0a] text-white">
                            {f.name}
                          </option>
                        ))}
                      </ThemedSelect>

                      {/* Font Size Stepper */}
                      <div className="flex items-center gap-0.5 bg-[#171717] rounded px-1 border border-white/10">
                        <button
                          type="button"
                          onClick={() => updateEditItem(item.id, { fontSize: Math.max(6, item.fontSize - 1) })}
                          className="px-1 hover:text-white text-neutral-300 cursor-pointer"
                        >
                          -
                        </button>
                        <span className="font-mono text-[10px] text-white">{item.fontSize}pt</span>
                        <button
                          type="button"
                          onClick={() => updateEditItem(item.id, { fontSize: Math.min(96, item.fontSize + 1) })}
                          className="px-1 hover:text-white text-neutral-300 cursor-pointer"
                        >
                          +
                        </button>
                      </div>

                      {/* Whiteout toggle */}
                      <button
                        type="button"
                        onClick={() => updateEditItem(item.id, { hasWhiteout: !item.hasWhiteout })}
                        className={`p-1 rounded cursor-pointer ${item.hasWhiteout ? "bg-[#ff5500] text-white" : "hover:bg-white/15 text-neutral-300"
                          }`}
                        title="Toggle background patch under text"
                      >
                        <Eraser className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}

                  {(kind === "image" || kind === "rect" || kind === "circle") && (
                    <>
                      {/* Shape Picker for Photos & Geometric Shapes */}
                      <ThemedSelect
                        value={activeShape}
                        onChange={(e) => {
                          const nextShape = e.target.value as PdfImageShape;
                          const nextBorder =
                            kind === "image" && nextShape !== "rect"
                              ? Math.max(2, item.borderWidth ?? 2)
                              : item.borderWidth ?? (kind === "image" ? 0 : 2);
                          updateEditItem(item.id, {
                            imageShape: nextShape,
                            borderWidth: nextBorder,
                          });
                        }}
                        className="bg-[#171717] text-white font-bold text-[11px] rounded px-2 py-0.5 border border-[#ff5500]/60 focus:outline-none cursor-pointer"
                        title="Select Shape"
                      >
                        {IMAGE_SHAPE_OPTIONS.map((s) => (
                          <option key={s.id} value={s.id} className="bg-[#0a0a0a] text-white">
                            Shape: {s.label}
                          </option>
                        ))}
                      </ThemedSelect>

                      {/* Border Width Stepper */}
                      <div className="flex items-center gap-0.5 bg-[#171717] rounded px-1 border border-white/10" title="Border Thickness">
                        <button
                          type="button"
                          onClick={() => updateEditItem(item.id, { borderWidth: Math.max(0, (item.borderWidth ?? 2) - 1) })}
                          className="px-1 hover:text-white text-neutral-300 cursor-pointer"
                        >
                          -
                        </button>
                        <span className="font-mono text-[10px] text-white">{item.borderWidth ?? (kind === "image" ? 0 : 2)}px</span>
                        <button
                          type="button"
                          onClick={() => updateEditItem(item.id, { borderWidth: Math.min(20, (item.borderWidth ?? 2) + 1) })}
                          className="px-1 hover:text-white text-neutral-300 cursor-pointer"
                        >
                          +
                        </button>
                      </div>

                      {/* Border Color */}
                      {kind === "image" && (
                        <input
                          type="color"
                          value={item.borderColor || "#0a0a0a"}
                          onChange={(e) => updateEditItem(item.id, { borderColor: e.target.value, borderWidth: Math.max(2, item.borderWidth ?? 2) })}
                          className="h-4 w-4 rounded-full border border-white/30 cursor-pointer bg-transparent p-0"
                          title="Shape Border Color"
                        />
                      )}

                      {/* Replace Photo Button */}
                      {kind === "image" && (
                        <button
                          type="button"
                          onClick={() => editReplaceImageInputRef.current?.click()}
                          className="px-2 py-0.5 bg-[#ff5500] hover:bg-[#e04800] text-white rounded text-[10px] font-bold cursor-pointer"
                          title="Replace with another uploaded photo"
                        >
                          Replace
                        </button>
                      )}
                    </>
                  )}

                  {kind !== "image" && (
                    <input
                      type="color"
                      value={item.color}
                      onChange={(e) => updateEditItem(item.id, { color: e.target.value })}
                      className="h-4 w-4 rounded-full border border-white/30 cursor-pointer bg-transparent p-0"
                      title="Color"
                    />
                  )}

                  {/* Duplicate */}
                  <button
                    type="button"
                    onClick={() => duplicateEditItem(item.id)}
                    className="p-1 hover:bg-white/15 rounded text-neutral-300 hover:text-white cursor-pointer"
                    title="Duplicate element"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>

                  {/* Delete */}
                  <button
                    type="button"
                    onClick={() => deleteEditItem(item.id)}
                    className="p-1 hover:bg-red-600 rounded text-neutral-300 hover:text-white cursor-pointer"
                    title="Delete element (Del)"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* Render body by kind */}
              {kind === "whiteout" ? (
                <div
                  onMouseDown={(e) => handleDragStart(e, item.id, item.xPercent, item.yPercent)}
                  style={{ backgroundColor: item.color || "#ffffff" }}
                  className="w-full h-full cursor-move border border-dashed border-neutral-400/50 flex items-center justify-center"
                  title="Drag to move Whiteout block · Drag corner to resize"
                />
              ) : kind === "highlight" ? (
                <div
                  onMouseDown={(e) => handleDragStart(e, item.id, item.xPercent, item.yPercent)}
                  style={{
                    backgroundColor: item.color || "#facc15",
                    opacity: item.opacity ?? 0.38,
                  }}
                  className="w-full h-full cursor-move rounded-2xs"
                  title="Drag to move Highlight · Drag corner to resize"
                />
              ) : kind === "rect" || kind === "circle" ? (
                <div
                  onMouseDown={(e) => handleDragStart(e, item.id, item.xPercent, item.yPercent)}
                  className="w-full h-full cursor-move relative"
                  title="Drag to move Shape · Drag corner to resize"
                >
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="w-full h-full block overflow-visible pointer-events-none"
                  >
                    {renderSvgGeometry({
                      fill: item.fillColor && item.fillColor !== "transparent" ? item.fillColor : "none",
                      fillOpacity: item.opacity ?? 0.2,
                      stroke: item.color || "#0a0a0a",
                      strokeWidth: Math.max(1, item.borderWidth ?? 2),
                      vectorEffect: "non-scaling-stroke",
                      strokeLinejoin: "round",
                    })}
                  </svg>
                </div>
              ) : kind === "line" ? (
                <div
                  onMouseDown={(e) => handleDragStart(e, item.id, item.xPercent, item.yPercent)}
                  className="w-full h-full cursor-move flex items-center"
                  title="Drag to move Line · Drag corner to resize length"
                >
                  <div
                    style={{
                      backgroundColor: item.color || "#0a0a0a",
                      height: `${Math.max(2, item.borderWidth ?? 2)}px`,
                    }}
                    className="w-full"
                  />
                </div>
              ) : kind === "image" ? (
                <div
                  onMouseDown={(e) => handleDragStart(e, item.id, item.xPercent, item.yPercent)}
                  className="w-full h-full cursor-move relative"
                  title="Drag to move Photo · Drag corner to resize"
                >
                  {item.imageDataUrl && (
                    <svg
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      className="w-full h-full block overflow-visible pointer-events-none"
                    >
                      <defs>
                        <clipPath id={`pdf-img-clip-${item.id}`}>
                          {renderSvgGeometry({})}
                        </clipPath>
                      </defs>
                      <image
                        href={item.imageDataUrl}
                        x="0"
                        y="0"
                        width="100"
                        height="100"
                        preserveAspectRatio="none"
                        clipPath={`url(#pdf-img-clip-${item.id})`}
                      />
                      {((item.borderWidth ?? 0) > 0 || activeShape !== "rect") &&
                        renderSvgGeometry({
                          fill: "none",
                          stroke: item.borderColor || "#0a0a0a",
                          strokeWidth: Math.max(activeShape !== "rect" ? 2 : 0, item.borderWidth ?? 0),
                          vectorEffect: "non-scaling-stroke",
                          strokeLinejoin: "round",
                        })}
                    </svg>
                  )}
                </div>
              ) : item.text.includes("\n") ? (
                <textarea
                  value={item.text}
                  onChange={(e) => updateEditItem(item.id, { text: e.target.value })}
                  rows={Math.max(1, item.text.split("\n").length)}
                  style={{
                    fontFamily: fontObj.cssFamily,
                    fontWeight: fontObj.isBold ? "bold" : "normal",
                    fontStyle: fontObj.isItalic ? "italic" : "normal",
                    fontSize: `${exactFontSizePx.toFixed(2)}px`,
                    lineHeight: "1.12",
                    color: item.color,
                    backgroundColor: item.hasWhiteout && !item.sourceId ? "#ffffff" : "transparent",
                    padding: 0,
                    margin: 0,
                    minWidth: `${Math.max(40, Math.ceil((item.text.length + 1) * exactFontSizePx * 0.56))}px`,
                  }}
                  className="resize-none border-0 focus:outline-none p-0 m-0 block bg-transparent"
                  placeholder="Type text..."
                  autoFocus={isSelected}
                />
              ) : (
                <input
                  type="text"
                  value={item.text}
                  onChange={(e) => updateEditItem(item.id, { text: e.target.value })}
                  style={{
                    fontFamily: fontObj.cssFamily,
                    fontWeight: fontObj.isBold ? "bold" : "normal",
                    fontStyle: fontObj.isItalic ? "italic" : "normal",
                    fontSize: `${exactFontSizePx.toFixed(2)}px`,
                    height: `${Math.ceil(exactFontSizePx * 1.05)}px`,
                    lineHeight: "1",
                    color: item.color,
                    backgroundColor: item.hasWhiteout && !item.sourceId ? "#ffffff" : "transparent",
                    padding: 0,
                    margin: 0,
                    width: `${Math.max(
                      Math.round(((item.widthPercent ?? 6) / 100) * 860 * (editZoom / 100)),
                      Math.ceil(Math.max(1, item.text.length) * exactFontSizePx * (fontObj.isBold ? 0.62 : 0.56)) + 8
                    )}px`,
                  }}
                  className="border-0 focus:outline-none p-0 m-0 block bg-transparent"
                  placeholder="Type text..."
                  autoFocus={isSelected}
                />
              )}

              {/* Bottom-Right Resize Handle for area elements */}
              {isBoxKind && isSelected && (
                <div
                  onMouseDown={(e) =>
                    handleResizeStart(
                      e,
                      item.id,
                      item.widthPercent ?? 22,
                      item.heightPercent ?? 6
                    )
                  }
                  className="absolute -bottom-2 -right-2 h-4 w-4 rounded-full bg-[#ff5500] border-2 border-white shadow-md cursor-nwse-resize z-50 hover:scale-125 transition-transform"
                  title="Drag to resize"
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  // Protect / Unlock state
  const [pdfPassword, setPdfPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [allowPrinting, setAllowPrinting] = useState<boolean>(true);
  const [allowCopying, setAllowCopying] = useState<boolean>(true);

  // Sign tool state
  const [sigMode, setSigMode] = useState<"draw" | "type" | "upload">("draw");
  const [sigTypedName, setSigTypedName] = useState<string>("");
  const [sigFontFamily, setSigFontFamily] = useState<string>("'Caveat', 'Segoe Print', cursive");
  const [sigColor, setSigColor] = useState<string>("#0f172a");
  const [sigPenWidth, setSigPenWidth] = useState<number>(3);
  const [sigImageDataUrl, setSigImageDataUrl] = useState<string>("");
  const [sigPageNumber, setSigPageNumber] = useState<number>(1);
  const [sigAllPages, setSigAllPages] = useState<boolean>(false);
  const [sigPosition, setSigPosition] = useState<{
    xPercent: number;
    yPercent: number;
    widthPercent: number;
    heightPercent: number;
  }>({
    xPercent: 62,
    yPercent: 78,
    widthPercent: 28,
    heightPercent: 12,
  });
  const [sigIncludeDate, setSigIncludeDate] = useState<boolean>(true);
  const [sigDateText, setSigDateText] = useState<string>(() => {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  });
  const [sigSignerName, setSigSignerName] = useState<string>("");
  const [sigPageImageUrl, setSigPageImageUrl] = useState<string | null>(null);
  const [sigIsLoadingPage, setSigIsLoadingPage] = useState<boolean>(false);
  const [sigZoom, setSigZoom] = useState<number>(100);
  const [sigStrokes, setSigStrokes] = useState<Array<{
    points: Array<{ x: number; y: number }>;
    color: string;
    width: number;
  }>>([]);
  const sigCurrentStrokeRef = useRef<Array<{ x: number; y: number }>>([]);

  // Watermark tool state (Full-Page Live Preview & All Settings)
  const isWatermarkTool = tool.slug === "add-watermark-pdf" || tool.slug === "add-watermark";
  const [wmMode, setWmMode] = useState<"text" | "image">("text");
  const [wmText, setWmText] = useState<string>("CONFIDENTIAL");
  const [wmImageDataUrl, setWmImageDataUrl] = useState<string>("");
  const [wmImageScale, setWmImageScale] = useState<number>(35);
  const [wmAngle, setWmAngle] = useState<number>(-45);
  const [wmOpacity, setWmOpacity] = useState<number>(35);
  const [wmSize, setWmSize] = useState<number>(52);
  const [wmColor, setWmColor] = useState<string>("#6b7280");
  const [wmFontFamily, setWmFontFamily] = useState<WatermarkFontFamily>("Helvetica-Bold");
  const [wmPosition, setWmPosition] = useState<WatermarkPosition>("center");
  const [wmTileSpacing, setWmTileSpacing] = useState<number>(210);
  const [wmMargin, setWmMargin] = useState<number>(44);
  const [wmPageRange, setWmPageRange] = useState<"all" | "odd" | "even" | "custom">("all");
  const [wmCustomPagesStr, setWmCustomPagesStr] = useState<string>("1");
  const [wmPageNumber, setWmPageNumber] = useState<number>(1);
  const [wmPageImageUrl, setWmPageImageUrl] = useState<string | null>(null);
  const [wmPageDimensions, setWmPageDimensions] = useState<{ width: number; height: number }>({ width: 595, height: 842 });
  const [wmIsLoadingPage, setWmIsLoadingPage] = useState<boolean>(false);
  const [wmZoom, setWmZoom] = useState<number>(100);

  // Page numbers tool state (Full-page live preview + full typography, range, facing-page & badge settings)
  const [pageNumberOptions, setPageNumberOptions] = useState<PdfPageNumberOptions>(() => ({
    ...DEFAULT_PAGE_NUMBER_OPTIONS,
  }));
  const [pageNumberCurrentPage, setPageNumberCurrentPage] = useState<number>(1);
  const [pageNumberCustomPagesStr, setPageNumberCustomPagesStr] = useState<string>("");

  // Page Organizer tools state (Rearrange PDF Pages, Remove PDF Pages, Extract PDF Pages)
  const [orgItems, setOrgItems] = useState<OrganizerPageCardItem[]>([]);
  const [orgSelectedPages, setOrgSelectedPages] = useState<number[]>([]);
  const [orgRangeInput, setOrgRangeInput] = useState<string>("");
  const [extractOutputMode, setExtractOutputMode] = useState<"single-pdf" | "separate-pdfs">("single-pdf");
  const [extractReverseOrder, setExtractReverseOrder] = useState<boolean>(false);

  // Extract PDF Images studio state
  const [extractedImages, setExtractedImages] = useState<ExtractedPdfImageAsset[]>([]);
  const [selectedExtractedImageIds, setSelectedExtractedImageIds] = useState<string[]>([]);
  const [isScanningImages, setIsScanningImages] = useState<boolean>(false);
  const [scanImagesProgress, setScanImagesProgress] = useState<{ percent: number; status: string } | null>(null);
  const [extractImgFormat, setExtractImgFormat] = useState<ExtractedImageFormatOption>("original");
  const [extractImgQuality, setExtractImgQuality] = useState<number>(92);
  const [extractImgMinDim, setExtractImgMinDim] = useState<number>(1);
  const [extractImgDedupe, setExtractImgDedupe] = useState<boolean>(true);
  const [extractImgIncludePageName, setExtractImgIncludePageName] = useState<boolean>(true);
  const [extractImgScanTick, setExtractImgScanTick] = useState<number>(0);

  // Automatically scan & extract all embedded images whenever PDF or filter settings change
  useEffect(() => {
    if (!isExtractImagesTool || !activeFile?.buffer) return;
    let alive = true;
    setIsScanningImages(true);
    setScanImagesProgress({ percent: 5, status: "Scanning PDF for embedded images..." });
    setExtractedImages([]);
    setSelectedExtractedImageIds([]);

    extractEmbeddedImagesFromPdf(activeFile.buffer, {
      minDimension: extractImgMinDim,
      deduplicate: extractImgDedupe,
      onProgress: (percent, status) => {
        if (alive) setScanImagesProgress({ percent, status });
      },
    })
      .then(({ images }) => {
        if (!alive) return;
        setExtractedImages(images);
        setSelectedExtractedImageIds(images.map((i) => i.id));
        setIsScanningImages(false);
        setScanImagesProgress(null);
      })
      .catch((err) => {
        console.error("Extract PDF images scan error:", err);
        if (alive) {
          setIsScanningImages(false);
          setScanImagesProgress(null);
        }
      });

    return () => {
      alive = false;
    };
  }, [
    isExtractImagesTool,
    activeFile?.id,
    activeFile?.buffer,
    extractImgMinDim,
    extractImgDedupe,
    extractImgScanTick,
  ]);

  // Sync organizer page cards & default selections whenever uploaded PDF or pageCount updates
  useEffect(() => {
    if (!isPageOrganizerTool || !activeFile) return;
    const total = Math.max(1, activeFile.pageCount || 1);
    setOrgItems(
      Array.from({ length: total }, (_, i) => ({
        id: `pg-${activeFile.id}-${i + 1}`,
        sourcePage: i + 1,
        rotationDelta: 0,
      }))
    );
    if (isExtractPagesTool) {
      const def = total >= 2 ? [1] : [1];
      setOrgSelectedPages(def);
      setOrgRangeInput("1");
    } else {
      setOrgSelectedPages([]);
      setOrgRangeInput("");
    }
  }, [activeFile?.id, activeFile?.pageCount, isPageOrganizerTool, isExtractPagesTool, tool.slug]);

  // Rotate tool state (All Pages Grid, Live Animated Rotation, Selected Pages)
  const isRotateTool = tool.slug === "rotate-pdf-pages" || tool.slug === "rotate-pdf";
  const [rotationAngle, setRotationAngle] = useState<90 | 180 | 270>(90);
  const [rotationScope, setRotationScope] = useState<"all" | "odd" | "even">("all");
  const [rotatePageThumbs, setRotatePageThumbs] = useState<Record<number, string>>({});
  const [rotatePageAngles, setRotatePageAngles] = useState<Record<number, number>>({});
  const [rotateSelectedPages, setRotateSelectedPages] = useState<number[]>([]);

  // Crop PDF tool state (Full-Page Preview + Interactive Area Selector + Bulk Multi-PDF)
  const isCropTool = tool.slug === "crop-pdf";
  const [cropPageNumber, setCropPageNumber] = useState<number>(1);
  const [cropPageImageUrl, setCropPageImageUrl] = useState<string | null>(null);
  const [cropPageDimensions, setCropPageDimensions] = useState<{ width: number; height: number }>({ width: 595, height: 842 });
  const [cropIsLoadingPage, setCropIsLoadingPage] = useState<boolean>(false);
  const [cropZoom, setCropZoom] = useState<number>(100);
  const [cropScope, setCropScope] = useState<"all" | "current" | "custom">("all");
  const [cropBatchMode, setCropBatchMode] = useState<"all-pdfs" | "per-pdf" | "current-pdf">("all-pdfs");
  const [cropAreasByFile, setCropAreasByFile] = useState<Record<string, CropPdfArea>>({});
  const [cropCustomPagesStr, setCropCustomPagesStr] = useState<string>("1");
  const [cropArea, setCropArea] = useState<CropPdfArea>({
    xPercent: 10,
    yPercent: 10,
    widthPercent: 80,
    heightPercent: 80,
  });

  // Sync per-PDF crop area whenever active cropArea changes in per-pdf mode
  const handleSetCropArea: React.Dispatch<React.SetStateAction<CropPdfArea>> = (updater) => {
    setCropArea((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      if (activeFile?.id) {
        setCropAreasByFile((map) => ({ ...map, [activeFile.id]: next }));
      }
      return next;
    });
  };

  // Page size & N-up state
  const [targetPageSize, setTargetPageSize] = useState<"a4" | "letter" | "a3" | "legal">("a4");
  const [pageSizeOptions, setPageSizeOptions] = useState<PdfPageSizeOptions>({
    preset: "a4",
    customWidth: 210,
    customHeight: 297,
    unit: "mm",
    orientation: "auto",
    fitMode: "fit",
    alignment: "center",
    marginTop: 0,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
    marginUnit: "mm",
    scope: "all",
  });
  const [pageSizeCurrentPage, setPageSizeCurrentPage] = useState<number>(1);
  const [pageSizeCustomPagesStr, setPageSizeCustomPagesStr] = useState<string>("");
  const [repairOptions, setRepairOptions] = useState<PdfRepairOptions>({
    mode: "auto",
    rebuildXref: true,
    flattenBrokenForms: true,
    skipCorruptPages: true,
    preserveMetadata: true,
    deepRecoveryDpi: 200,
  });
  const [repairReport, setRepairReport] = useState<PdfRepairResult | null>(null);
  const [pagesPerSheetCount, setPagesPerSheetCount] = useState<number>(2);

  // Metadata & Document Info tools state (Remove PDF Metadata + Change PDF Document Information)
  const [inspectedMetadata, setInspectedMetadata] = useState<InspectedPdfMetadata | null>(null);
  const [isInspectingMetadata, setIsInspectingMetadata] = useState<boolean>(false);
  const [removeMetaOptions, setRemoveMetaOptions] = useState<RemoveMetadataOptions>(() => ({
    ...DEFAULT_REMOVE_METADATA_OPTIONS,
  }));
  const [editDocInfo, setEditDocInfo] = useState<EditDocumentInfoPayload>({
    title: "",
    author: "",
    subject: "",
    keywords: "",
    creator: "",
    producer: "",
    creationDateIso: "",
    modificationDateIso: "",
    language: "",
    customEntries: [],
    syncXmpPacket: true,
  });

  const populateDocInfoFromMeta = (meta: InspectedPdfMetadata) => {
    setEditDocInfo({
      title: meta.title,
      author: meta.author,
      subject: meta.subject,
      keywords: meta.keywords,
      creator: meta.creator,
      producer: meta.producer,
      creationDateIso: meta.creationDateIso,
      modificationDateIso: meta.modificationDateIso,
      language: meta.language,
      customEntries: meta.customEntries.map((c) => ({ ...c })),
      syncXmpPacket: true,
    });
  };

  useEffect(() => {
    if (!isMetadataTool || !activeFile?.buffer) {
      setInspectedMetadata(null);
      return;
    }
    let alive = true;
    setIsInspectingMetadata(true);
    inspectPdfMetadata(activeFile.buffer)
      .then((meta) => {
        if (!alive) return;
        setInspectedMetadata(meta);
        if (isChangeDocInfoTool) {
          populateDocInfoFromMeta(meta);
        }
        setIsInspectingMetadata(false);
      })
      .catch((err) => {
        console.error("Inspect PDF metadata error:", err);
        if (alive) setIsInspectingMetadata(false);
      });
    return () => {
      alive = false;
    };
  }, [isMetadataTool, isChangeDocInfoTool, activeFile?.id, activeFile?.buffer]);

  // Invoice state
  const [invoiceData, setInvoiceData] = useState<InvoiceData>({
    documentTitle: "Tax Invoice",
    documentSubtitle: "",
    themeColor: "#ff5500",
    invoiceTemplate: "executive-orange",
    invoiceFont: "sans",
    taxMode: "gst_intra",
    invoiceNumber: "A00001",
    issueDate: new Date().toISOString().slice(0, 10),
    dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    currency: "₹",
    companyName: "Acme Creative Studio",
    companyCountry: "India",
    companyGstin: "",
    companyAddress: "100 Innovation Way, Suite 400",
    companyCityState: "Mumbai, Maharashtra - 400001",
    companyEmail: "billing@acmecreative.com",
    clientName: "Enterprise Client Corp",
    clientCountry: "India",
    clientGstin: "",
    clientAddress: "500 Market Boulevard",
    clientCityState: "Bengaluru, Karnataka - 560001",
    clientEmail: "accounts@clientcorp.com",
    items: [
      { id: "1", description: "UI/UX System Design & Prototyping", hsnSac: "998314", quantity: 1, rate: 12000, taxPercent: 18 },
      { id: "2", description: "Technical Documentation & Export Suite", hsnSac: "998313", quantity: 2, rate: 4500, taxPercent: 18 },
    ],
    showTotalInWords: true,
    signatureLabel: "Authorized Signatory",
    notes: "Thank you for your business. Wire transfer, UPI, or online card accepted.",
    terms: "1. Please pay within 15 days from the date of invoice, overdue interest @ 14% will be charged on delayed payments.\n2. Please quote invoice number when remitting funds.",
  });

  const isInvoiceTool = tool.slug === "create-invoice";
  const isPdfInvoiceToEInvoiceTool = tool.slug === "pdf-invoice-to-einvoice";
  const isXmlEInvoiceToPdfTool = tool.slug === "xml-einvoice-to-pdf";
  const isCreateFillablePdfTool = tool.slug === "create-fillable-pdf" || tool.slug === "pdf-job-application";
  const [isFillableStudioOpen, setIsFillableStudioOpen] = useState(true);
  const [einvoiceStandard, setEinvoiceStandard] = useState<"ubl-2.1" | "factur-x" | "peppol-bis">("ubl-2.1");
  const [resultXmlText, setResultXmlText] = useState<string>("");

  // Calculate accepted MIME types dynamically based on tool
  const acceptedFileExtensions = useMemo(() => {
    if (isViewAsPdfTool) return undefined;
    if (isInvoiceTool || isCreateFillablePdfTool) return ".pdf,.xml,.json";
    if (isPdfInvoiceToEInvoiceTool) return ".pdf,application/pdf";
    if (isXmlEInvoiceToPdfTool) return ".xml,.json,text/xml,application/xml,application/json";
    if (isToPdfToolSlug(tool.slug)) {
      return TO_PDF_TOOL_REGISTRY[tool.slug].accept;
    }
    return ".pdf,application/pdf";
  }, [tool.slug, isViewAsPdfTool, isInvoiceTool, isCreateFillablePdfTool, isPdfInvoiceToEInvoiceTool, isXmlEInvoiceToPdfTool]);

  // Target file size calculation and boundary validation for Compress PDF
  const parsedTargetSize = parseFloat(targetSizeInput);
  const currentTargetBytes =
    !isNaN(parsedTargetSize) && parsedTargetSize > 0
      ? targetSizeUnit === "MB"
        ? parsedTargetSize * 1024 * 1024
        : parsedTargetSize * 1024
      : 0;

  const isTargetAlreadyUnder =
    Boolean(activeFile && activeFile.size > 0 && currentTargetBytes >= activeFile.size);

  // Auto-initialize default target size ONCE when a new file is loaded (do not overwrite user's custom setting)
  useEffect(() => {
    if (activeFile && isCompressTool && activeFile.size > 0) {
      if (lastInitCompressFileId.current !== activeFile.id) {
        lastInitCompressFileId.current = activeFile.id;
        // If current target size is empty or not set, provide a sensible default
        if (!targetSizeInput || parseFloat(targetSizeInput) <= 0) {
          const origKB = Math.round(activeFile.size / 1024);
          const defaultKB = origKB > 100 ? 100 : Math.max(5, Math.round(origKB * 0.5));
          if (defaultKB >= 1024) {
            setTargetSizeInput(String(Number((defaultKB / 1024).toFixed(1))));
            setTargetSizeUnit("MB");
          } else {
            setTargetSizeInput(String(defaultKB));
            setTargetSizeUnit("KB");
          }
        }
      }
    }
  }, [activeFile?.id, activeFile?.size, isCompressTool, targetSizeInput]);

  // Dynamic suggestions including percentage reductions and common upload ceilings
  const smartTargetPresets = useMemo(() => {
    const origBytes = activeFile?.size || 0;
    const origKB = Math.round(origBytes / 1024);
    const presets: Array<{ label: string; val: string; unit: "KB" | "MB" }> = [];

    if (origKB > 0) {
      const p75 = Math.round(origKB * 0.75);
      const p50 = Math.round(origKB * 0.5);
      const p25 = Math.round(origKB * 0.25);

      if (p75 >= 10 && p75 < origKB) {
        presets.push({
          label: `75% (${p75 >= 1024 ? (p75 / 1024).toFixed(1) + " MB" : p75 + " KB"})`,
          val: p75 >= 1024 ? String(Number((p75 / 1024).toFixed(1))) : String(p75),
          unit: p75 >= 1024 ? "MB" : "KB",
        });
      }
      if (p50 >= 5 && p50 < p75) {
        presets.push({
          label: `50% (${p50 >= 1024 ? (p50 / 1024).toFixed(1) + " MB" : p50 + " KB"})`,
          val: p50 >= 1024 ? String(Number((p50 / 1024).toFixed(1))) : String(p50),
          unit: p50 >= 1024 ? "MB" : "KB",
        });
      }
      if (p25 >= 3 && p25 < p50) {
        presets.push({
          label: `25% (${p25 >= 1024 ? (p25 / 1024).toFixed(1) + " MB" : p25 + " KB"})`,
          val: p25 >= 1024 ? String(Number((p25 / 1024).toFixed(1))) : String(p25),
          unit: p25 >= 1024 ? "MB" : "KB",
        });
      }
    }

    // Standard round numbers popular for document submissions
    const standards: Array<{ label: string; val: string; unit: "KB" | "MB" }> = [
      { label: "50 KB", val: "50", unit: "KB" },
      { label: "100 KB", val: "100", unit: "KB" },
      { label: "200 KB", val: "200", unit: "KB" },
      { label: "500 KB", val: "500", unit: "KB" },
      { label: "1 MB", val: "1", unit: "MB" },
    ];

    for (const std of standards) {
      if (!presets.some((p) => p.val === std.val && p.unit === std.unit)) {
        presets.push(std);
      }
      if (presets.length >= 5) break;
    }

    return presets.slice(0, 5);
  }, [activeFile?.size]);

  // Shared helper: Commit ready (unencrypted / unlocked) files into the workspace and generate previews
  const commitReadyFiles = (readyItems: UploadedPdfItem[], toastLabel?: string) => {
    if (readyItems.length === 0) return;

    if (isOverlayTool) {
      setFiles([readyItems[0]!]);
      setActiveFileIndex(0);
      if (readyItems.length >= 2) {
        const extraLayers: OverlayLayerItem[] = readyItems.slice(1).map((item) => ({
          id: `ov-${item.id}`,
          name: item.name,
          kind: "pdf",
          mimeType: "application/pdf",
          buffer: item.buffer,
          pageCount: Math.max(1, item.pageCount || 1),
          visible: true,
          options: { ...DEFAULT_PDF_OVERLAY_OPTIONS },
        }));
        setOverlayLayers((prev) => [...prev, ...extraLayers]);
        setSelectedOverlayLayerId(extraLayers[0]!.id);
      }
    } else if (isCompareTool) {
      setFiles((prev) => {
        if (readyItems.length >= 2) return readyItems.slice(0, 2);
        if (prev.length === 0) return readyItems.slice(0, 1);
        return [prev[0]!, readyItems[0]!];
      });
    } else if (isViewAsPdfTool) {
      setFiles((prev) => {
        const next = [...prev, ...readyItems];
        setActiveFileIndex(next.length - 1);
        return next;
      });
    } else if (isMultiFileTool) {
      setFiles((prev) => [...prev, ...readyItems]);
    } else {
      setFiles(readyItems.slice(0, 1));
      setActiveFileIndex(0);
    }
    setHasProcessed(false);
    setResultBlob(null);
    setResultBuffer(null);
    setBatchResults([]);
    setActiveBatchResultIndex(0);
    setResultXmlText("");
    toast.success(toastLabel || `Loaded ${readyItems.length} file${readyItems.length > 1 ? "s" : ""}!`);

    // Automatically parse uploaded PDF invoice or XML e-invoice into structured invoiceData
    const primaryItem = readyItems[0];
    if (primaryItem && isPdfInvoiceToEInvoiceTool) {
      extractInvoiceDataFromPdfBuffer(primaryItem.buffer)
        .then((parsed) => {
          setInvoiceData((prev) => ({
            ...prev,
            ...parsed,
            invoiceTemplate: prev.invoiceTemplate || "executive-orange",
            themeColor: prev.themeColor || "#ff5500",
          }));
          toast.success(`Extracted invoice #${parsed.invoiceNumber} (${parsed.items.length} line item${parsed.items.length === 1 ? "" : "s"}) from PDF!`);
        })
        .catch((err) => {
          console.warn("Could not auto-extract PDF invoice fields:", err);
        });
    } else if (primaryItem && isXmlEInvoiceToPdfTool) {
      try {
        const parsed = parseXmlEInvoiceToInvoiceData(primaryItem.buffer);
        setInvoiceData((prev) => ({
          ...prev,
          ...parsed,
          invoiceTemplate: prev.invoiceTemplate || "executive-orange",
          themeColor: prev.themeColor || "#ff5500",
        }));
        toast.success(`Parsed XML E-Invoice #${parsed.invoiceNumber} (${parsed.items.length} line item${parsed.items.length === 1 ? "" : "s"})!`);
      } catch (err) {
        console.warn("Could not parse XML e-invoice:", err);
      }
    }

    // Asynchronously generate high-fidelity thumbnails & page counts (only for PDFs & previewable images)
    for (const item of readyItems) {
      const lowerName = item.name.toLowerCase();
      const isPdfItem = item.file.type === "application/pdf" || lowerName.endsWith(".pdf");
      const isHeicItem = /\.(heic|heif)$/i.test(lowerName) || /heic|heif/i.test(item.file.type);
      const isBrowserImg =
        /\.(png|jpe?g|webp|svg|gif|bmp)$/i.test(lowerName) ||
        (item.file.type.startsWith("image/") && !/tiff|heic|heif/i.test(item.file.type));

      if (isHeicItem) {
        import("heic-to/csp")
          .then(({ heicTo }) =>
            heicTo({
              blob: item.file,
              type: "image/jpeg",
              quality: 0.72,
            })
          )
          .then((jpgBlob) => {
            const thumbUrl = URL.createObjectURL(jpgBlob);
            setFiles((prev) =>
              prev.map((f) =>
                f.id === item.id ? { ...f, thumbnailUrl: thumbUrl, pageCount: 1, isLoadingThumb: false } : f
              )
            );
          })
          .catch(() => {
            setFiles((prev) =>
              prev.map((f) => (f.id === item.id ? { ...f, pageCount: 1, isLoadingThumb: false } : f))
            );
          });
        continue;
      }

      if (!isPdfItem && !isBrowserImg) {
        setFiles((prev) =>
          prev.map((f) => (f.id === item.id ? { ...f, pageCount: f.pageCount || 1, isLoadingThumb: false } : f))
        );
        continue;
      }

      if (isBrowserImg && !isPdfItem) {
        const imgUrl = URL.createObjectURL(item.file);
        setFiles((prev) =>
          prev.map((f) =>
            f.id === item.id ? { ...f, thumbnailUrl: imgUrl, pageCount: 1, isLoadingThumb: false } : f
          )
        );
        continue;
      }

      generateFileThumbnail(item.file, item.buffer, `${item.id}-${item.size}`)
        .then(({ thumbnailUrl, totalPages }) => {
          setFiles((prev) =>
            prev.map((f) =>
              f.id === item.id
                ? { ...f, thumbnailUrl, pageCount: totalPages, isLoadingThumb: false }
                : f
            )
          );
        })
        .catch((err) => {
          console.warn("Could not generate thumbnail:", err);
          setFiles((prev) =>
            prev.map((f) => (f.id === item.id ? { ...f, isLoadingThumb: false } : f))
          );
        });
    }
  };

  // Unlock a password-protected PDF submitted via the upload-time Password Dialog
  const handleUnlockPendingPdf = async (item: PendingLockedPdf, password: string) => {
    const unlockedRes = await unlockPdfDocument(item.buffer, password);
    const unlockedBuf = unlockedRes.pdfBytes.buffer.slice(
      unlockedRes.pdfBytes.byteOffset,
      unlockedRes.pdfBytes.byteOffset + unlockedRes.pdfBytes.byteLength
    ) as ArrayBuffer;
    const unlockedFile = new File([unlockedRes.pdfBytes as unknown as BlobPart], item.name, {
      type: "application/pdf",
    });

    const readyItem: UploadedPdfItem = {
      id: `${item.id}-unlocked`,
      file: unlockedFile,
      name: item.name,
      size: unlockedBuf.byteLength,
      buffer: unlockedBuf,
      pageCount: unlockedRes.pageCount,
    };

    if (tool.slug === "unlock-pdf") {
      setPdfPassword(password);
    }

    setPendingLockedPdfs((prev) => prev.filter((p) => p.id !== item.id));
    commitReadyFiles([readyItem], `Unlocked "${item.name}" — ready to process!`);
  };

  // Handle uploaded files (always snapshot FileList synchronously before any await or input reset)
  const handleFilesChosen = async (fileList: FileList | File[] | null) => {
    const incomingFiles = fileList ? Array.from(fileList) : [];
    if (incomingFiles.length === 0) return;

    const maxBatchFiles = isWatermarkTool || isCropTool || isPageSizeTool || isRepairTool || isPageNumbersTool || isWebOptimizeTool || isRemoveMetadataTool ? 25 : 10;
    if (incomingFiles.length > maxBatchFiles) {
      toast.error(`Maximum ${maxBatchFiles} files allowed per selection. Please select up to ${maxBatchFiles} files.`);
      return;
    }

    setProcessing(true);
    const newItems: UploadedPdfItem[] = [];
    const lockedItems: PendingLockedPdf[] = [];

    for (let i = 0; i < incomingFiles.length; i++) {
      const file = incomingFiles[i]!;

      if (file.size === 0) {
        toast.error(`"${file.name}" is empty (0 bytes).`);
        continue;
      }

      if (file.size > 30 * 1024 * 1024) {
        toast.error(`"${file.name}" exceeds the 30 MB limit. Please upload a smaller file.`);
        continue;
      }

      try {
        const buffer = await file.arrayBuffer();
        const header = new Uint8Array(buffer.slice(0, 5));
        const isPdfFile =
          file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

        // Check %PDF magic bytes (0x25, 0x50, 0x44, 0x46) — bypassed on Repair PDF so damaged headers can be recovered!
        if (isPdfFile) {
          if (
            !isRepairTool &&
            header.length >= 4 &&
            !(header[0] === 0x25 && header[1] === 0x50 && header[2] === 0x44 && header[3] === 0x46)
          ) {
            toast.error(`"${file.name}" has invalid PDF file signature.`);
            continue;
          }

          // Detect password-protected PDF at upload time so all PDF tools can prompt & unlock smoothly
          const encInfo = await checkPdfEncryption(buffer).catch(() => ({
            requiresPassword: false,
            isEncrypted: false,
          }));
          if (encInfo.requiresPassword) {
            lockedItems.push({
              id: `${file.name}-${Date.now()}-${i}`,
              file,
              name: file.name,
              size: file.size,
              buffer,
            });
            continue;
          } else if (encInfo.isEncrypted) {
            // Owner-restricted-only PDF (opens without user password): silently decrypt so all tools work cleanly
            try {
              const autoUnlocked = await unlockPdfDocument(buffer, "");
              const unlockedBuf = autoUnlocked.pdfBytes.buffer.slice(
                autoUnlocked.pdfBytes.byteOffset,
                autoUnlocked.pdfBytes.byteOffset + autoUnlocked.pdfBytes.byteLength
              ) as ArrayBuffer;
              const unlockedFile = new File(
                [autoUnlocked.pdfBytes as unknown as BlobPart],
                file.name,
                { type: "application/pdf" }
              );
              newItems.push({
                id: `${file.name}-${Date.now()}-${i}`,
                file: unlockedFile,
                name: file.name,
                size: unlockedBuf.byteLength,
                buffer: unlockedBuf,
                pageCount: autoUnlocked.pageCount,
              });
              continue;
            } catch {
              // If silent unlock fails, prompt for password cleanly
              lockedItems.push({
                id: `${file.name}-${Date.now()}-${i}`,
                file,
                name: file.name,
                size: file.size,
                buffer,
              });
              continue;
            }
          }
        }

        newItems.push({
          id: `${file.name}-${Date.now()}-${i}`,
          file,
          name: file.name,
          size: file.size,
          buffer,
        });
      } catch (err) {
        console.error("Error reading file:", err);
        toast.error(`Could not read file: ${file.name}`);
      }
    }

    if (newItems.length > 0) {
      commitReadyFiles(newItems);
    }

    if (lockedItems.length > 0) {
      setPendingLockedPdfs((prev) =>
        isMultiFileTool ? [...prev, ...lockedItems] : lockedItems.slice(0, 1)
      );
    }

    setProcessing(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFilesChosen(e.dataTransfer.files);
    }
  };

  // Drag and drop page reordering state
  const [draggedFileIndex, setDraggedFileIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  // Drag and drop reorder files
  const handleReorderFiles = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= files.length ||
      toIndex >= files.length
    ) {
      return;
    }
    setFiles((prev) => {
      const updated = [...prev];
      const [moved] = updated.splice(fromIndex, 1);
      if (!moved) return prev;
      updated.splice(toIndex, 0, moved);
      return updated;
    });
    setActiveFileIndex(toIndex);
  };

  // Reorder files for Merge PDF
  const moveFile = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= files.length) return;
    const updated = [...files];
    const temp = updated[index]!;
    updated[index] = updated[targetIndex]!;
    updated[targetIndex] = temp;
    setFiles(updated);
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    if (activeFileIndex >= files.length - 1) {
      setActiveFileIndex(Math.max(0, files.length - 2));
    }
  };

  // Split tool: Asynchronously load all page thumbnails and sync page selection
  useEffect(() => {
    if (!isSplitTool || !activeFile) {
      setSplitPageThumbs({});
      setSplitSelectedPages([]);
      return;
    }

    let isCancelled = false;
    setSplitLoadingThumbs(true);

    const initSplitPreviews = async () => {
      let totalPages = activeFile.pageCount;
      if (!totalPages) {
        try {
          const doc = await PDFDocument.load(activeFile.buffer, { ignoreEncryption: true });
          totalPages = doc.getPageCount();
          const detectedCount: number = totalPages;
          setFiles((prev) =>
            prev.map((f) => (f.id === activeFile.id ? { ...f, pageCount: detectedCount } : f))
          );
        } catch {
          totalPages = 1;
        }
      }

      if (isCancelled) return;

      const safeTotal = Math.max(1, totalPages || 1);
      const parsed = rangeStringToPages(splitRanges, safeTotal);
      const initial = parsed.length > 0 ? parsed : (safeTotal > 1 ? [1, 2] : [1]);
      setSplitSelectedPages(initial);
      setSplitRanges(pagesToRangeString(initial));

      for (let p = 1; p <= safeTotal; p++) {
        if (isCancelled) break;
        try {
          const res = await renderPdfPage(activeFile.buffer, p, 0.4);
          if (isCancelled) break;
          setSplitPageThumbs((prev) => ({ ...prev, [p]: res.dataUrl }));
        } catch (err) {
          console.warn(`Could not render preview for page ${p}:`, err);
        }
      }

      if (!isCancelled) {
        setSplitLoadingThumbs(false);
      }
    };

    initSplitPreviews();

    return () => {
      isCancelled = true;
    };
  }, [isSplitTool, activeFile?.id]);

  const handleToggleSplitPage = (pageNum: number) => {
    setSplitSelectedPages((prev) => {
      const next = prev.includes(pageNum)
        ? prev.filter((p) => p !== pageNum)
        : [...prev, pageNum].sort((a, b) => a - b);
      setSplitRanges(pagesToRangeString(next));
      return next;
    });
  };

  const handleSelectAllSplitPages = () => {
    const total = activeFile?.pageCount || 1;
    const all = Array.from({ length: total }, (_, i) => i + 1);
    setSplitSelectedPages(all);
    setSplitRanges(pagesToRangeString(all));
  };

  const handleDeselectAllSplitPages = () => {
    setSplitSelectedPages([]);
    setSplitRanges("");
  };

  const handleSelectOddSplitPages = () => {
    const total = activeFile?.pageCount || 1;
    const odds = Array.from({ length: total }, (_, i) => i + 1).filter((p) => p % 2 !== 0);
    setSplitSelectedPages(odds);
    setSplitRanges(pagesToRangeString(odds));
  };

  const handleSelectEvenSplitPages = () => {
    const total = activeFile?.pageCount || 1;
    const evens = Array.from({ length: total }, (_, i) => i + 1).filter((p) => p % 2 === 0);
    setSplitSelectedPages(evens);
    setSplitRanges(pagesToRangeString(evens));
  };

  const handleSplitAllPages = () => {
    const total = activeFile?.pageCount || 1;
    const all = Array.from({ length: total }, (_, i) => i + 1);
    setSplitSelectedPages(all);
    setSplitRanges(pagesToRangeString(all));
    setSplitMode("all");
    toast.success(`Selected all ${total} pages for splitting`);
  };

  const handleSplitRangesInputChange = (newVal: string) => {
    setSplitRanges(newVal);
    const total = activeFile?.pageCount || 1;
    const parsed = rangeStringToPages(newVal, total);
    setSplitSelectedPages(parsed);
  };

  // Generate random secure password
  const generateStrongPassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%^&*";
    let pwd = "";
    const randVals = new Uint32Array(16);
    crypto.getRandomValues(randVals);
    for (let i = 0; i < 16; i++) {
      pwd += chars[randVals[i]! % chars.length];
    }
    setPdfPassword(pwd);
    setConfirmPassword(pwd);
    setShowPassword(true);
    navigator.clipboard.writeText(pwd);
    toast.success("Generated & copied strong 16-character password!");
  };

  // Load high-resolution page rendering for Sign PDF
  useEffect(() => {
    if (tool.slug !== "sign-pdf" || !activeFile) return;
    let isMounted = true;
    setSigIsLoadingPage(true);
    const targetPage = Math.min(Math.max(1, sigPageNumber), activeFile.pageCount || 1);
    renderPdfPage(activeFile.buffer, targetPage, 2.0)
      .then((res) => {
        if (isMounted) {
          setSigPageImageUrl(res.dataUrl);
          setSigIsLoadingPage(false);
        }
      })
      .catch((err) => {
        console.error("Failed to render page for sign-pdf:", err);
        if (isMounted) setSigIsLoadingPage(false);
      });
    return () => {
      isMounted = false;
    };
  }, [tool.slug, activeFile?.id, sigPageNumber]);

  // Reset page number to 1 when changing file in Sign PDF
  useEffect(() => {
    if (tool.slug === "sign-pdf" && activeFile) {
      setSigPageNumber(1);
    }
  }, [tool.slug, activeFile?.id]);

  // Crop PDF: Reset page number when switching file (preserve shared cropArea in all-pdfs mode, restore saved area in per-pdf mode)
  useEffect(() => {
    if (!isCropTool || !activeFile) {
      setCropPageImageUrl(null);
      return;
    }
    setCropPageNumber(1);
    if (cropBatchMode === "per-pdf" && cropAreasByFile[activeFile.id]) {
      setCropArea(cropAreasByFile[activeFile.id]!);
    }
  }, [isCropTool, activeFile?.id]);

  useEffect(() => {
    if (!isCropTool || !activeFile) return;
    let isMounted = true;
    setCropIsLoadingPage(true);
    const targetPage = Math.min(Math.max(1, cropPageNumber), activeFile.pageCount || 1);
    renderPdfPage(activeFile.buffer, targetPage, 2.0)
      .then((res) => {
        if (isMounted) {
          setCropPageImageUrl(res.dataUrl);
          setCropPageDimensions({
            width: Math.round(res.width / 2),
            height: Math.round(res.height / 2),
          });
          if (!activeFile.pageCount && res.totalPages) {
            setFiles((prev) =>
              prev.map((f) => (f.id === activeFile.id ? { ...f, pageCount: res.totalPages } : f))
            );
          }
          setCropIsLoadingPage(false);
        }
      })
      .catch((err) => {
        console.error("Failed to render page for crop-pdf:", err);
        if (isMounted) setCropIsLoadingPage(false);
      });
    return () => {
      isMounted = false;
    };
  }, [isCropTool, activeFile?.id, cropPageNumber]);

  // Watermark PDF: Reset page number on file change & render high-res full page
  useEffect(() => {
    if (!isWatermarkTool || !activeFile) {
      setWmPageImageUrl(null);
      return;
    }
    setWmPageNumber(1);
  }, [isWatermarkTool, activeFile?.id]);

  useEffect(() => {
    if (!isWatermarkTool || !activeFile) return;
    let isMounted = true;
    setWmIsLoadingPage(true);
    const targetPage = Math.min(Math.max(1, wmPageNumber), activeFile.pageCount || 1);
    renderPdfPage(activeFile.buffer, targetPage, 2.0)
      .then((res) => {
        if (isMounted) {
          setWmPageImageUrl(res.dataUrl);
          setWmPageDimensions({
            width: Math.round(res.width / 2),
            height: Math.round(res.height / 2),
          });
          if (!activeFile.pageCount && res.totalPages) {
            setFiles((prev) =>
              prev.map((f) => (f.id === activeFile.id ? { ...f, pageCount: res.totalPages } : f))
            );
          }
          setWmIsLoadingPage(false);
        }
      })
      .catch((err) => {
        console.error("Failed to render page for watermark-pdf:", err);
        if (isMounted) setWmIsLoadingPage(false);
      });
    return () => {
      isMounted = false;
    };
  }, [isWatermarkTool, activeFile?.id, wmPageNumber]);

  // Rotate PDF: Load all page thumbnails and initialize per-page angles + selection
  useEffect(() => {
    if (!isRotateTool || !activeFile) {
      setRotatePageThumbs({});
      setRotatePageAngles({});
      setRotateSelectedPages([]);
      return;
    }
    let isCancelled = false;

    const initRotateGrid = async () => {
      let totalPages = activeFile.pageCount;
      if (!totalPages) {
        try {
          const doc = await PDFDocument.load(activeFile.buffer, { ignoreEncryption: true });
          totalPages = doc.getPageCount();
          const detectedCount: number = totalPages;
          setFiles((prev) =>
            prev.map((f) => (f.id === activeFile.id ? { ...f, pageCount: detectedCount } : f))
          );
        } catch {
          totalPages = 1;
        }
      }
      if (isCancelled) return;
      const safeTotal = Math.max(1, totalPages || 1);
      setRotatePageAngles({});
      setRotateSelectedPages(Array.from({ length: safeTotal }, (_, i) => i + 1));

      for (let p = 1; p <= safeTotal; p++) {
        if (isCancelled) break;
        try {
          const res = await renderPdfPage(activeFile.buffer, p, 0.5);
          if (isCancelled) break;
          setRotatePageThumbs((prev) => ({ ...prev, [p]: res.dataUrl }));
        } catch (err) {
          console.warn(`Could not render rotate thumbnail for page ${p}:`, err);
        }
      }
    };

    initRotateGrid();
    return () => {
      isCancelled = true;
    };
  }, [isRotateTool, activeFile?.id]);

  // Rotate PDF helper actions (cumulative degrees for smooth forward/backward CSS animation)
  const handleRotatePagesByDelta = (pageNums: number[], delta: number) => {
    if (pageNums.length === 0) {
      toast.error("Please select at least one page to rotate.");
      return;
    }
    setRotatePageAngles((prev) => {
      const next = { ...prev };
      for (const p of pageNums) {
        next[p] = (next[p] || 0) + delta;
      }
      return next;
    });
  };

  const handleResetRotatePages = (pageNums?: number[]) => {
    if (!pageNums) {
      setRotatePageAngles({});
      return;
    }
    setRotatePageAngles((prev) => {
      const next = { ...prev };
      for (const p of pageNums) {
        next[p] = 0;
      }
      return next;
    });
  };

  const handleToggleRotatePageSelection = (pageNum: number) => {
    setRotateSelectedPages((prev) =>
      prev.includes(pageNum)
        ? prev.filter((p) => p !== pageNum)
        : [...prev, pageNum].sort((a, b) => a - b)
    );
  };

  // Real-time update for typed cursive signature
  useEffect(() => {
    if (sigMode !== "type") return;
    if (!sigTypedName.trim()) {
      setSigImageDataUrl("");
      return;
    }
    const offscreen = document.createElement("canvas");
    offscreen.width = 700;
    offscreen.height = 180;
    const ctx = offscreen.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, offscreen.width, offscreen.height);
    ctx.font = `italic 56px ${sigFontFamily}`;
    ctx.fillStyle = sigColor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(sigTypedName.trim(), offscreen.width / 2, offscreen.height / 2);
    setSigImageDataUrl(offscreen.toDataURL("image/png"));
  }, [sigMode, sigTypedName, sigFontFamily, sigColor]);

  // Canvas signature handling
  useEffect(() => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.lineWidth = sigPenWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = sigColor;
  }, [sigColor, sigPenWidth, sigMode]);

  const startDrawSig = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch { }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    ctx.beginPath();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = sigColor;
    ctx.lineWidth = sigPenWidth;
    ctx.moveTo(x, y);

    sigCurrentStrokeRef.current = [{ x, y }];
    setIsDrawingSig(true);
    setHasSignatureDrawn(true);
  };

  const drawSig = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingSig) return;
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    const pts = sigCurrentStrokeRef.current;
    pts.push({ x, y });

    if (pts.length >= 3) {
      const p0 = pts[pts.length - 2]!;
      const p1 = pts[pts.length - 1]!;
      const midX = (p0.x + p1.x) / 2;
      const midY = (p0.y + p1.y) / 2;
      ctx.quadraticCurveTo(p0.x, p0.y, midX, midY);
      ctx.stroke();
    } else {
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  };

  const stopDrawSig = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingSig) return;
    setIsDrawingSig(false);
    const canvas = sigCanvasRef.current;
    if (canvas && e) {
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch { }
    }

    const pts = sigCurrentStrokeRef.current;
    if (pts.length > 0) {
      const strokeItem = {
        points: [...pts],
        color: sigColor,
        width: sigPenWidth,
      };
      setSigStrokes((prev) => [...prev, strokeItem]);
      if (canvas) {
        setSigImageDataUrl(canvas.toDataURL("image/png"));
      }
    }
    sigCurrentStrokeRef.current = [];
  };

  const undoSigStroke = () => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    setSigStrokes((prev) => {
      if (prev.length <= 1) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        setHasSignatureDrawn(false);
        setSigImageDataUrl("");
        return [];
      }
      const next = prev.slice(0, -1);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const stroke of next) {
        if (stroke.points.length === 0) continue;
        ctx.beginPath();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = stroke.color;
        ctx.lineWidth = stroke.width;
        ctx.moveTo(stroke.points[0]!.x, stroke.points[0]!.y);
        for (let i = 1; i < stroke.points.length; i++) {
          if (i >= 2) {
            const p0 = stroke.points[i - 1]!;
            const p1 = stroke.points[i]!;
            const midX = (p0.x + p1.x) / 2;
            const midY = (p0.y + p1.y) / 2;
            ctx.quadraticCurveTo(p0.x, p0.y, midX, midY);
          } else {
            ctx.lineTo(stroke.points[i]!.x, stroke.points[i]!.y);
          }
        }
        ctx.stroke();
      }
      setSigImageDataUrl(canvas.toDataURL("image/png"));
      return next;
    });
  };

  const clearSigCanvas = () => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setSigStrokes([]);
    sigCurrentStrokeRef.current = [];
    setHasSignatureDrawn(false);
    setSigImageDataUrl("");
  };

  // Execute fillable PDF form generation from builder studio
  const handleGenerateFillablePdf = async (formConfig: FillableFormConfig) => {
    const cost = AdminStore.getToolCreditCost(tool.slug);
    const isFree = cost === 0;

    if (!isFree) {
      if (!AuthUser.isLoggedIn()) {
        if (AuthUser.getGuestRemainingUses() <= 0) {
          if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("bg:show_guest_login_dialog", {
                detail: {
                  toolName: tool.name,
                  toolSlug: tool.slug,
                },
              })
            );
          }
          return;
        }
      } else if (!AuthUser.hasCredits(cost)) {
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("bg:show_add_credits_dialog", {
              detail: {
                toolName: tool.name,
                toolSlug: tool.slug,
                creditCost: cost,
                currentCredits: AuthUser.getCredits(),
              },
            })
          );
        }
        return;
      }
    }

    setProcessing(true);
    try {
      const res = await generateFillableFormPdf(formConfig);
      const cleanTitle = (formConfig.settings.title || "Fillable_Form").replace(/[^a-zA-Z0-9_-]/g, "_");
      const outName = `${cleanTitle}.pdf`;
      const outBuffer = res.pdfBytes.buffer.slice(
        res.pdfBytes.byteOffset,
        res.pdfBytes.byteOffset + res.pdfBytes.byteLength
      ) as ArrayBuffer;
      const blob = new Blob([new Uint8Array(outBuffer)], { type: "application/pdf" });

      setResultBlob(blob);
      setResultBuffer(outBuffer);
      setResultFileName(outName);
      setResultSize(blob.size);
      setOriginalTotalSize(blob.size);
      setResultPageCount(res.pageCount);
      setHasProcessed(true);

      // Decrement credits or guest quota
      try {
        Telemetry.trackToolUsage(tool.slug, tool.name);
        const cost = AdminStore.getToolCreditCost(tool.slug);
        if (cost > 0) {
          AuthUser.deductCredit(cost, tool.slug);
        }
        AdminStore.recordToolDailyUsage(tool.slug);
      } catch (trackErr) {
        console.warn("Tracking error:", trackErr);
      }

      fireConfetti();
      toast.success("Fillable PDF Form created successfully!");
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Failed to create fillable PDF form.");
    } finally {
      setProcessing(false);
    }
  };

  // Execute processing according to current tool
  const handleProcess = async () => {
    // Invoice and form builder tools don't require an uploaded file
    if (!isInvoiceTool && !isCreateFillablePdfTool && files.length === 0) {
      toast.error("Please upload at least one file to process.");
      return;
    }

    const cost = AdminStore.getToolCreditCost(tool.slug);
    const isFree = cost === 0;

    if (!isFree) {
      if (!AuthUser.isLoggedIn()) {
        if (AuthUser.getGuestRemainingUses() <= 0) {
          if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("bg:show_guest_login_dialog", {
                detail: {
                  toolName: tool.name,
                  toolSlug: tool.slug,
                },
              })
            );
          }
          return;
        }
      } else if (!AuthUser.hasCredits(cost)) {
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("bg:show_add_credits_dialog", {
              detail: {
                toolName: tool.name,
                toolSlug: tool.slug,
                creditCost: cost,
                currentCredits: AuthUser.getCredits(),
              },
            })
          );
        }
        return;
      }
    }

    setProcessing(true);
    try {
      let outputPdfBytes: Uint8Array;
      let outName = "processed_document.pdf";
      let pageCount = 1;
      let batchProcessedList: BatchProcessedPdfResult[] = [];
      let batchZipBlob: Blob | null = null;
      const baseName = activeFile ? activeFile.name.replace(/\.[^.]+$/, "") : "document";

      // 1. INVOICE TOOLS
      if (isInvoiceTool) {
        const invRes = await generateInvoicePdf(invoiceData);
        outputPdfBytes = invRes.pdfBytes;
        outName = `Invoice_${invoiceData.invoiceNumber || "INV-001"}.pdf`;
        pageCount = 1;
      }
      // EDIT PDF (In-place text additions, whiteouts, highlights, boxes, images, and font styling)
      else if (tool.slug === "edit-pdf") {
        if (!activeFile) throw new Error("No file selected.");
        const editRes = await applyEditsToPdf(activeFile.buffer, editEdits);
        outputPdfBytes = editRes.pdfBytes;
        outName = `${baseName}_edited.pdf`;
        pageCount = editRes.pageCount;
      }
      // ANNOTATE PDF (Full-screen PDF annotation studio: highlights, markup, notes, callouts, shapes, ink, stamps, images)
      else if (isAnnotateTool) {
        if (!activeFile) throw new Error("No file selected.");
        const annRes = await applyAnnotationsToPdf(activeFile.buffer, annotateItems);
        outputPdfBytes = annRes.pdfBytes;
        outName = `${baseName}_annotated.pdf`;
        pageCount = annRes.pageCount;
      }
      // 2. MERGE PDF
      else if (tool.slug === "merge-pdf") {
        if (files.length < 2) {
          toast.error("Please add at least 2 PDF files to merge.");
          setProcessing(false);
          return;
        }
        const mergeRes = await mergePdfDocuments(files.map((f) => ({ name: f.name, buffer: f.buffer })));
        outputPdfBytes = mergeRes.pdfBytes;
        outName = `${baseName}_merged.pdf`;
        pageCount = mergeRes.pageCount;
      }
      // 3. SPLIT PDF
      else if (tool.slug === "split-pdf") {
        if (!activeFile) throw new Error("No file selected.");
        if (!splitRanges.trim()) {
          toast.error("Please select at least one page to split.");
          setProcessing(false);
          return;
        }
        const splitRes = await splitPdfDocument(activeFile.buffer, splitRanges);
        outputPdfBytes = splitRes.pdfBytes;
        outName = `${baseName}_split.pdf`;
        pageCount = splitRes.pageCount;
      }
      // 4. COMPRESS PDF
      else if (tool.slug === "compress-pdf") {
        if (!activeFile) throw new Error("No file selected.");

        let targetSizeBytes: number | undefined = undefined;
        if (compressMode === "target") {
          const parsed = parseFloat(targetSizeInput);
          if (isNaN(parsed) || parsed <= 0) {
            toast.error("Please enter a valid target file size.");
            setProcessing(false);
            return;
          }
          targetSizeBytes = Math.round(parsed * (targetSizeUnit === "MB" ? 1024 * 1024 : 1024));
        }

        const compRes = await compressPdfDocument(activeFile.buffer, {
          qualityLevel: compressLevel,
          targetSizeBytes,
          convertToGrayscale,
        });
        outputPdfBytes = compRes.pdfBytes;
        outName = `${baseName}_compressed.pdf`;
        pageCount = compRes.pageCount;
      }
      // 4B. WEB OPTIMIZE PDF (Vector-preserving streaming rebuild, embedded image optimization, bloat cleanup & viewer settings)
      else if (isWebOptimizeTool) {
        if (!activeFile || files.length === 0) throw new Error("No file selected.");
        if (files.length > 1) {
          const usedNames = new Set<string>();
          const zipEntries: { name: string; data: Uint8Array }[] = [];
          let totalBatchPages = 0;

          for (let fIdx = 0; fIdx < files.length; fIdx++) {
            const item = files[fIdx]!;
            const fBase = item.name.replace(/\.[^.]+$/, "") || `document_${fIdx + 1}`;
            const optRes = await webOptimizePdf(item.buffer, webOptimizeOptions);

            let uniqueName = `${fBase}_web_optimized.pdf`;
            let suffix = 2;
            while (usedNames.has(uniqueName.toLowerCase())) {
              uniqueName = `${fBase}_${suffix}_web_optimized.pdf`;
              suffix++;
            }
            usedNames.add(uniqueName.toLowerCase());

            const itemBuf = optRes.pdfBytes.buffer.slice(
              optRes.pdfBytes.byteOffset,
              optRes.pdfBytes.byteOffset + optRes.pdfBytes.byteLength
            ) as ArrayBuffer;
            const itemBlob = new Blob([optRes.pdfBytes as unknown as BlobPart], {
              type: "application/pdf",
            });

            batchProcessedList.push({
              id: `${item.id}-webopt`,
              name: uniqueName,
              size: itemBlob.size,
              pageCount: optRes.pageCount,
              buffer: itemBuf,
              blob: itemBlob,
            });
            zipEntries.push({ name: uniqueName, data: optRes.pdfBytes });
            totalBatchPages += optRes.pageCount;
          }

          const zipBytes = buildZip(zipEntries);
          batchZipBlob = new Blob([zipBytes as unknown as BlobPart], { type: "application/zip" });
          outputPdfBytes = zipBytes;
          outName = `web_optimized_${files.length}_pdfs.zip`;
          pageCount = totalBatchPages;
        } else {
          const optRes = await webOptimizePdf(activeFile.buffer, webOptimizeOptions);
          outputPdfBytes = optRes.pdfBytes;
          outName = `${baseName}_web_optimized.pdf`;
          pageCount = optRes.pageCount;
        }
      }
      // 4C. REDACT PDF (Forensic Permanent Burn-In + Metadata Sanitization)
      else if (isRedactTool) {
        if (!activeFile) throw new Error("No file selected.");
        if (redactions.length === 0) {
          toast.error("Please draw at least one redaction box or use Search / PII Auto-Detect first.");
          setProcessing(false);
          return;
        }
        const redRes = await applyRedactionsToPdf(activeFile.buffer, redactions, redactOptions);
        outputPdfBytes = redRes.pdfBytes;
        outName = `${baseName}_redacted.pdf`;
        pageCount = redRes.pageCount;
      }
      // 4D. COMPARE PDFs (Generate downloadable Executive PDF Comparison Report)
      else if (isCompareTool) {
        if (files.length < 2 || !files[0] || !files[1]) {
          toast.error("Please upload both Document A (Original) and Document B (Revised) to compare.");
          setProcessing(false);
          return;
        }
        const docA = files[0];
        const docB = files[1];
        const maxP = Math.max(docA.pageCount || 1, docB.pageCount || 1, 50);
        const parsedRange = compareRangeStr.trim() ? rangeStringToPages(compareRangeStr, maxP) : undefined;
        const hasFreshStructuredResult = Boolean(
          compareResult &&
            Array.isArray(compareResult.pages) &&
            compareResult.pages.every((p) => Array.isArray(p.changes))
        );
        const effectiveResult = hasFreshStructuredResult
          ? compareResult!
          : await compareTwoPdfs(docA.buffer, docB.buffer, {
              ...compareOptions,
              pageNumbers: parsedRange,
            });
        const reportRes = await generatePdfComparisonReport(
          docA.name,
          docB.name,
          effectiveResult,
          compareOptions
        );
        outputPdfBytes = reportRes.pdfBytes;
        const nameA = docA.name.replace(/\.[^.]+$/, "");
        const nameB = docB.name.replace(/\.[^.]+$/, "");
        outName = `Comparison_${nameA}_vs_${nameB}.pdf`;
        pageCount = reportRes.pageCount;
      }
      // 4E. REMOVE PDF METADATA (Forensic Privacy Scrubber — Single or Multi-PDF Batch ZIP)
      else if (isRemoveMetadataTool) {
        if (!activeFile || files.length === 0) throw new Error("No file selected.");
        if (files.length > 1) {
          const usedNames = new Set<string>();
          const zipEntries: { name: string; data: Uint8Array }[] = [];
          let totalBatchPages = 0;

          for (let fIdx = 0; fIdx < files.length; fIdx++) {
            const item = files[fIdx]!;
            const fBase = item.name.replace(/\.[^.]+$/, "") || `document_${fIdx + 1}`;
            const rmRes = await removePdfMetadata(item.buffer, removeMetaOptions);

            let uniqueName = `${fBase}_clean_metadata.pdf`;
            let suffix = 2;
            while (usedNames.has(uniqueName.toLowerCase())) {
              uniqueName = `${fBase}_${suffix}_clean_metadata.pdf`;
              suffix++;
            }
            usedNames.add(uniqueName.toLowerCase());

            const itemBuf = rmRes.pdfBytes.buffer.slice(
              rmRes.pdfBytes.byteOffset,
              rmRes.pdfBytes.byteOffset + rmRes.pdfBytes.byteLength
            ) as ArrayBuffer;
            const itemBlob = new Blob([rmRes.pdfBytes as unknown as BlobPart], {
              type: "application/pdf",
            });

            batchProcessedList.push({
              id: `${item.id}-cleanmeta`,
              name: uniqueName,
              size: itemBlob.size,
              pageCount: rmRes.pageCount,
              buffer: itemBuf,
              blob: itemBlob,
            });
            zipEntries.push({ name: uniqueName, data: rmRes.pdfBytes });
            totalBatchPages += rmRes.pageCount;
          }

          const zipBytes = buildZip(zipEntries);
          batchZipBlob = new Blob([zipBytes as unknown as BlobPart], { type: "application/zip" });
          outputPdfBytes = zipBytes;
          outName = `cleaned_metadata_${files.length}_pdfs.zip`;
          pageCount = totalBatchPages;
        } else {
          const rmRes = await removePdfMetadata(activeFile.buffer, removeMetaOptions);
          outputPdfBytes = rmRes.pdfBytes;
          outName = `${baseName}_clean_metadata.pdf`;
          pageCount = rmRes.pageCount;
        }
      }
      // 4F. CHANGE PDF DOCUMENT INFORMATION (Edit Title, Author, Subject, Keywords, Dates, Custom Keys & XMP Sync)
      else if (isChangeDocInfoTool) {
        if (!activeFile) throw new Error("No file selected.");
        const updRes = await updatePdfDocumentInfo(activeFile.buffer, editDocInfo);
        outputPdfBytes = updRes.pdfBytes;
        outName = `${baseName}_updated_info.pdf`;
        pageCount = updRes.pageCount;
      }
      // 5. PROTECT PDF (Real ISO 32000-1 128-bit encryption with permissions)
      else if (tool.slug === "protect-pdf" || tool.slug === "generate-password") {
        if (!activeFile) throw new Error("No file selected.");
        if (!pdfPassword.trim()) {
          toast.error("Please enter a password to protect the PDF.");
          setProcessing(false);
          return;
        }
        const protRes = await protectPdfDocument(activeFile.buffer, pdfPassword, {
          allowPrinting,
          allowCopying,
        });
        outputPdfBytes = protRes.pdfBytes;
        outName = `${baseName}_protected.pdf`;
        pageCount = protRes.pageCount;
      }
      // 5B. UNLOCK PDF (Verify password via pdfjs-dist & strip all locks/restrictions)
      else if (tool.slug === "unlock-pdf") {
        if (!activeFile) throw new Error("No file selected.");
        const unlockRes = await unlockPdfDocument(activeFile.buffer, pdfPassword);
        outputPdfBytes = unlockRes.pdfBytes;
        outName = `${baseName}_unlocked.pdf`;
        pageCount = unlockRes.pageCount;
      }
      // 6. ROTATE PDF (Per-page animated rotations)
      else if (isRotateTool) {
        if (!activeFile) throw new Error("No file selected.");
        const hasAnyRotation = Object.values(rotatePageAngles).some(
          (deg) => ((Math.round(deg) % 360) + 360) % 360 !== 0
        );
        if (!hasAnyRotation) {
          toast.error("Please rotate at least one page before saving.");
          setProcessing(false);
          return;
        }
        const rotRes = await rotatePdfPages(activeFile.buffer, rotatePageAngles);
        outputPdfBytes = rotRes.pdfBytes;
        outName = `${baseName}_rotated.pdf`;
        pageCount = rotRes.pageCount;
      }
      // 6B. REARRANGE PDF PAGES (Drag-and-drop reorder, rotate, duplicate, blank page insert)
      else if (isRearrangeTool) {
        if (!activeFile) throw new Error("No file selected.");
        if (orgItems.length === 0) {
          toast.error("Please keep at least 1 page in the document.");
          setProcessing(false);
          return;
        }
        const rearRes = await rearrangePdfPages(
          activeFile.buffer,
          orgItems.map((it) => ({
            sourcePage: it.sourcePage,
            rotationDelta: it.rotationDelta,
          }))
        );
        outputPdfBytes = rearRes.pdfBytes;
        outName = `${baseName}_rearranged.pdf`;
        pageCount = rearRes.pageCount;
      }
      // 6C. REMOVE PDF PAGES (Delete selected pages/ranges or auto-detected blank pages)
      else if (isRemovePagesTool) {
        if (!activeFile) throw new Error("No file selected.");
        const total = Math.max(1, activeFile.pageCount || 1);
        if (orgSelectedPages.length === 0) {
          toast.error("Please select at least one page to remove.");
          setProcessing(false);
          return;
        }
        if (orgSelectedPages.length >= total) {
          toast.error("Cannot remove every page. Leave at least 1 page in the PDF.");
          setProcessing(false);
          return;
        }
        const remRes = await removePdfPages(activeFile.buffer, orgSelectedPages);
        outputPdfBytes = remRes.pdfBytes;
        outName = `${baseName}_pages_removed.pdf`;
        pageCount = remRes.pageCount;
      }
      // 6D. EXTRACT PDF PAGES (Merge into new PDF or Separate 1-page PDFs bundled in ZIP)
      else if (isExtractPagesTool) {
        if (!activeFile) throw new Error("No file selected.");
        if (orgSelectedPages.length === 0) {
          toast.error("Please select at least one page to extract.");
          setProcessing(false);
          return;
        }
        const orderedPages = extractReverseOrder
          ? [...orgSelectedPages].reverse()
          : [...orgSelectedPages];

        if (extractOutputMode === "separate-pdfs" && orderedPages.length > 1) {
          const splitItems = await extractPdfPagesAsSeparateFiles(activeFile.buffer, orderedPages);
          const zipEntries: { name: string; data: Uint8Array }[] = [];
          for (const sp of splitItems) {
            const pName = `${baseName}_page_${sp.pageNumber}.pdf`;
            const itemBuf = sp.pdfBytes.buffer.slice(
              sp.pdfBytes.byteOffset,
              sp.pdfBytes.byteOffset + sp.pdfBytes.byteLength
            ) as ArrayBuffer;
            const itemBlob = new Blob([sp.pdfBytes as unknown as BlobPart], {
              type: "application/pdf",
            });
            batchProcessedList.push({
              id: `${activeFile.id}-extract-p${sp.pageNumber}`,
              name: pName,
              size: itemBlob.size,
              pageCount: 1,
              buffer: itemBuf,
              blob: itemBlob,
            });
            zipEntries.push({ name: pName, data: sp.pdfBytes });
          }
          const zipBytes = buildZip(zipEntries);
          batchZipBlob = new Blob([zipBytes as unknown as BlobPart], { type: "application/zip" });
          outputPdfBytes = zipBytes;
          outName = `${baseName}_extracted_${splitItems.length}_pages.zip`;
          pageCount = splitItems.length;
        } else {
          const extRes = await extractPdfPages(activeFile.buffer, orderedPages);
          outputPdfBytes = extRes.pdfBytes;
          outName = `${baseName}_extracted.pdf`;
          pageCount = extRes.pageCount;
        }
      }
      // 6E. EXTRACT PDF IMAGES (Export selected embedded images as single image or multi-image ZIP)
      else if (isExtractImagesTool) {
        if (!activeFile) throw new Error("No file selected.");
        const selectedSet = new Set(selectedExtractedImageIds);
        const chosen = extractedImages.filter((img) => selectedSet.has(img.id));
        if (chosen.length === 0) {
          toast.error("Please select at least one extracted image to download.");
          setProcessing(false);
          return;
        }

        const usedNames = new Set<string>();
        const zipEntries: { name: string; data: Uint8Array }[] = [];

        for (let idx = 0; idx < chosen.length; idx++) {
          const asset = chosen[idx]!;
          const conv = await convertExtractedImageAsset(
            asset,
            extractImgFormat,
            extractImgQuality / 100
          );
          let imgName = extractImgIncludePageName
            ? `${baseName}_p${asset.pageNumber}_img${String(asset.indexOnPage).padStart(2, "0")}.${conv.extension}`
            : `${baseName}_image_${String(idx + 1).padStart(2, "0")}.${conv.extension}`;
          let suffix = 2;
          while (usedNames.has(imgName.toLowerCase())) {
            imgName = `${baseName}_p${asset.pageNumber}_img${asset.indexOnPage}_${suffix}.${conv.extension}`;
            suffix++;
          }
          usedNames.add(imgName.toLowerCase());

          const itemBuf = conv.bytes.buffer.slice(
            conv.bytes.byteOffset,
            conv.bytes.byteOffset + conv.bytes.byteLength
          ) as ArrayBuffer;
          const itemBlob = new Blob([conv.bytes as unknown as BlobPart], {
            type: conv.mimeType,
          });

          batchProcessedList.push({
            id: asset.id,
            name: imgName,
            size: itemBlob.size,
            pageCount: 1,
            buffer: itemBuf,
            blob: itemBlob,
            extension: conv.extension,
            mimeType: conv.mimeType,
            previewDataUrl: conv.dataUrl,
          });
          zipEntries.push({ name: imgName, data: conv.bytes });
        }

        if (batchProcessedList.length === 1) {
          const single = batchProcessedList[0]!;
          outputPdfBytes = zipEntries[0]!.data;
          outName = single.name;
          pageCount = 1;
          setConversionResult({
            bytes: outputPdfBytes,
            fileName: single.name,
            mimeType: single.mimeType || "image/png",
            extension: single.extension || "png",
            formatLabel: `Extracted Image (${(single.extension || "PNG").toUpperCase()})`,
            pageCount: 1,
            previewKind: "image",
            previewImageUrl: single.previewDataUrl,
            summaryStats: {
              mode: `${chosen[0]!.width}×${chosen[0]!.height} px`,
            },
          });
        } else {
          const zipBytes = buildZip(zipEntries);
          batchZipBlob = new Blob([zipBytes as unknown as BlobPart], {
            type: "application/zip",
          });
          outputPdfBytes = zipBytes;
          outName = `${baseName}_extracted_${batchProcessedList.length}_images.zip`;
          pageCount = batchProcessedList.length;
          setConversionResult({
            bytes: zipBytes,
            fileName: outName,
            mimeType: "application/zip",
            extension: "zip",
            formatLabel: `Extracted Images (${batchProcessedList.length} files)`,
            pageCount: batchProcessedList.length,
            previewKind: "image",
            previewImageUrl: batchProcessedList[0]!.previewDataUrl,
            summaryStats: {
              mode: `${extractImgFormat.toUpperCase()} • ${batchProcessedList.length} images`,
            },
          });
        }
      }
      // 7. WATERMARK PDF (Single or Multi-PDF Batch Text/Image watermark)
      else if (isWatermarkTool) {
        if (!activeFile || files.length === 0) throw new Error("No file selected.");
        if (wmMode === "image" && !wmImageDataUrl) {
          toast.error("Please upload a watermark image or switch to Text Watermark.");
          setProcessing(false);
          return;
        }

        if (files.length > 1) {
          const usedNames = new Set<string>();
          const zipEntries: { name: string; data: Uint8Array }[] = [];
          let totalBatchPages = 0;

          for (let fIdx = 0; fIdx < files.length; fIdx++) {
            const item = files[fIdx]!;
            const fBase = item.name.replace(/\.[^.]+$/, "") || `document_${fIdx + 1}`;
            const fTotal = item.pageCount || 1;
            const customPages = wmPageRange === "custom" ? rangeStringToPages(wmCustomPagesStr, fTotal) : undefined;

            const wmRes = await addWatermarkToPdf(item.buffer, wmText || "CONFIDENTIAL", {
              mode: wmMode,
              imageDataUrl: wmMode === "image" ? wmImageDataUrl : undefined,
              imageScale: wmImageScale,
              angle: wmAngle,
              opacity: wmOpacity / 100,
              size: wmSize,
              color: wmColor,
              fontFamily: wmFontFamily,
              position: wmPosition,
              tileSpacing: wmTileSpacing,
              margin: wmMargin,
              pageRange: wmPageRange,
              customPages,
            });

            let uniqueName = `${fBase}_watermarked.pdf`;
            let suffix = 2;
            while (usedNames.has(uniqueName.toLowerCase())) {
              uniqueName = `${fBase}_${suffix}_watermarked.pdf`;
              suffix++;
            }
            usedNames.add(uniqueName.toLowerCase());

            const itemBuffer = wmRes.pdfBytes.buffer.slice(
              wmRes.pdfBytes.byteOffset,
              wmRes.pdfBytes.byteOffset + wmRes.pdfBytes.byteLength
            ) as ArrayBuffer;
            const itemBlob = new Blob([wmRes.pdfBytes as unknown as BlobPart], { type: "application/pdf" });

            batchProcessedList.push({
              id: `${item.id}-wm`,
              name: uniqueName,
              size: itemBlob.size,
              pageCount: wmRes.pageCount,
              buffer: itemBuffer,
              blob: itemBlob,
            });
            zipEntries.push({ name: uniqueName, data: wmRes.pdfBytes });
            totalBatchPages += wmRes.pageCount;
          }

          const zipBytes = buildZip(zipEntries);
          batchZipBlob = new Blob([zipBytes as unknown as BlobPart], { type: "application/zip" });
          outputPdfBytes = zipBytes;
          outName = `watermarked_${files.length}_pdfs.zip`;
          pageCount = totalBatchPages;
        } else {
          const total = activeFile.pageCount || 1;
          const customPages = wmPageRange === "custom" ? rangeStringToPages(wmCustomPagesStr, total) : undefined;
          const wmRes = await addWatermarkToPdf(activeFile.buffer, wmText || "CONFIDENTIAL", {
            mode: wmMode,
            imageDataUrl: wmMode === "image" ? wmImageDataUrl : undefined,
            imageScale: wmImageScale,
            angle: wmAngle,
            opacity: wmOpacity / 100,
            size: wmSize,
            color: wmColor,
            fontFamily: wmFontFamily,
            position: wmPosition,
            tileSpacing: wmTileSpacing,
            margin: wmMargin,
            pageRange: wmPageRange,
            customPages,
          });
          outputPdfBytes = wmRes.pdfBytes;
          outName = `${baseName}_watermarked.pdf`;
          pageCount = wmRes.pageCount;
        }
      }
      // 8. ADD PAGE NUMBERS (Single or Multi-PDF Batch with full position, style, facing-page, font, badge & margin settings)
      else if (isPageNumbersTool) {
        if (!activeFile || files.length === 0) throw new Error("No file selected.");
        if (files.length > 1) {
          const usedNames = new Set<string>();
          const zipEntries: { name: string; data: Uint8Array }[] = [];
          let totalBatchPages = 0;

          for (let fIdx = 0; fIdx < files.length; fIdx++) {
            const item = files[fIdx]!;
            const fBase = item.name.replace(/\.[^.]+$/, "") || `document_${fIdx + 1}`;
            const fTotal = item.pageCount || 1;
            const customPages =
              pageNumberOptions.scope === "custom"
                ? rangeStringToPages(pageNumberCustomPagesStr, fTotal)
                : undefined;

            const pnRes = await addPageNumbersToPdf(item.buffer, {
              ...pageNumberOptions,
              customPages,
            });

            let uniqueName = `${fBase}_numbered.pdf`;
            let suffix = 2;
            while (usedNames.has(uniqueName.toLowerCase())) {
              uniqueName = `${fBase}_${suffix}_numbered.pdf`;
              suffix++;
            }
            usedNames.add(uniqueName.toLowerCase());

            const itemBuffer = pnRes.pdfBytes.buffer.slice(
              pnRes.pdfBytes.byteOffset,
              pnRes.pdfBytes.byteOffset + pnRes.pdfBytes.byteLength
            ) as ArrayBuffer;
            const itemBlob = new Blob([pnRes.pdfBytes as unknown as BlobPart], {
              type: "application/pdf",
            });

            batchProcessedList.push({
              id: `${item.id}-numbered`,
              name: uniqueName,
              size: itemBlob.size,
              pageCount: pnRes.pageCount,
              buffer: itemBuffer,
              blob: itemBlob,
            });
            zipEntries.push({ name: uniqueName, data: pnRes.pdfBytes });
            totalBatchPages += pnRes.pageCount;
          }

          const zipBytes = buildZip(zipEntries);
          batchZipBlob = new Blob([zipBytes as unknown as BlobPart], { type: "application/zip" });
          outputPdfBytes = zipBytes;
          outName = `numbered_${files.length}_pdfs.zip`;
          pageCount = totalBatchPages;
        } else {
          const total = activeFile.pageCount || 1;
          const customPages =
            pageNumberOptions.scope === "custom"
              ? rangeStringToPages(pageNumberCustomPagesStr, total)
              : undefined;
          if (
            pageNumberOptions.scope === "custom" &&
            (!customPages || customPages.length === 0)
          ) {
            toast.error(`Please enter a valid page range between 1 and ${total} (e.g., 2-${Math.max(2, total)}).`);
            setProcessing(false);
            return;
          }
          const pnRes = await addPageNumbersToPdf(activeFile.buffer, {
            ...pageNumberOptions,
            customPages,
          });
          outputPdfBytes = pnRes.pdfBytes;
          outName = `${baseName}_numbered.pdf`;
          pageCount = pnRes.pageCount;
        }
      }
      // 9. FLATTEN PDF (Smart Vector Flatten OR Full Visual High-DPI Burn-In, Single or Batch ZIP)
      else if (isFlattenTool) {
        if (!activeFile || files.length === 0) throw new Error("No file selected.");
        setOcrProgress({ percent: 5, status: "Starting Flatten PDF engine..." });
        try {
          if (files.length > 1) {
            const usedNames = new Set<string>();
            const zipEntries: { name: string; data: Uint8Array }[] = [];
            let totalBatchPages = 0;

            for (let fIdx = 0; fIdx < files.length; fIdx++) {
              const item = files[fIdx]!;
              const fBase = item.name.replace(/\.[^.]+$/, "") || `document_${fIdx + 1}`;
              setOcrProgress({
                percent: Math.max(5, Math.round(((fIdx + 0.5) / files.length) * 90)),
                status: `Flattening PDF ${fIdx + 1} of ${files.length}: ${item.name}...`,
              });
              const flatRes = await flattenPdfAdvanced(item.buffer, flattenOptions);

              let uniqueName = `${fBase}_flattened.pdf`;
              let suffix = 2;
              while (usedNames.has(uniqueName.toLowerCase())) {
                uniqueName = `${fBase}_${suffix}_flattened.pdf`;
                suffix++;
              }
              usedNames.add(uniqueName.toLowerCase());

              const itemBuffer = flatRes.pdfBytes.buffer.slice(
                flatRes.pdfBytes.byteOffset,
                flatRes.pdfBytes.byteOffset + flatRes.pdfBytes.byteLength
              ) as ArrayBuffer;
              const itemBlob = new Blob([flatRes.pdfBytes as unknown as BlobPart], {
                type: "application/pdf",
              });

              batchProcessedList.push({
                id: `${item.id}-flattened`,
                name: uniqueName,
                size: itemBlob.size,
                pageCount: flatRes.pageCount,
                buffer: itemBuffer,
                blob: itemBlob,
              });
              zipEntries.push({ name: uniqueName, data: flatRes.pdfBytes });
              totalBatchPages += flatRes.pageCount;
            }

            const zipBytes = buildZip(zipEntries);
            batchZipBlob = new Blob([zipBytes as unknown as BlobPart], { type: "application/zip" });
            outputPdfBytes = zipBytes;
            outName = `flattened_${files.length}_pdfs.zip`;
            pageCount = totalBatchPages;
          } else {
            const flatRes = await flattenPdfAdvanced(
              activeFile.buffer,
              flattenOptions,
              (percent, status) => setOcrProgress({ percent, status })
            );
            outputPdfBytes = flatRes.pdfBytes;
            outName = `${baseName}_flattened${flattenOptions.mode === "visual" ? `_${flattenOptions.visualDpi}dpi` : ""}.pdf`;
            pageCount = flatRes.pageCount;
          }
        } finally {
          setOcrProgress(null);
        }
      }
      // 9B. REPAIR PDF (Multi-Stage Forensic Binary XRef Rebuild + Vector + Deep Visual + Asset Salvage)
      else if (isRepairTool) {
        if (!activeFile || files.length === 0) throw new Error("No file selected.");
        if (files.length > 1) {
          const usedNames = new Set<string>();
          const zipEntries: { name: string; data: Uint8Array }[] = [];
          let totalBatchPages = 0;
          const allActions: string[] = [];

          for (let fIdx = 0; fIdx < files.length; fIdx++) {
            const item = files[fIdx]!;
            const fBase = item.name.replace(/\.[^.]+$/, "") || `document_${fIdx + 1}`;
            const repRes = await repairPdfDocument(item.buffer, repairOptions);

            let uniqueName = `${fBase}_repaired.pdf`;
            let suffix = 2;
            while (usedNames.has(uniqueName.toLowerCase())) {
              uniqueName = `${fBase}_${suffix}_repaired.pdf`;
              suffix++;
            }
            usedNames.add(uniqueName.toLowerCase());

            const itemBuffer = repRes.pdfBytes.buffer.slice(
              repRes.pdfBytes.byteOffset,
              repRes.pdfBytes.byteOffset + repRes.pdfBytes.byteLength
            ) as ArrayBuffer;
            const itemBlob = new Blob([repRes.pdfBytes as unknown as BlobPart], { type: "application/pdf" });

            batchProcessedList.push({
              id: `${item.id}-repaired`,
              name: uniqueName,
              size: itemBlob.size,
              pageCount: repRes.pageCount,
              buffer: itemBuffer,
              blob: itemBlob,
            });
            zipEntries.push({ name: uniqueName, data: repRes.pdfBytes });
            totalBatchPages += repRes.pageCount;
            allActions.push(`${item.name}: ${repRes.strategyLabel} (${repRes.pageCount} page${repRes.pageCount === 1 ? "" : "s"} recovered)`);
          }

          const zipBytes = buildZip(zipEntries);
          batchZipBlob = new Blob([zipBytes as unknown as BlobPart], { type: "application/zip" });
          outputPdfBytes = zipBytes;
          outName = `repaired_${files.length}_pdfs.zip`;
          pageCount = totalBatchPages;
          setRepairReport({
            pdfBytes: zipBytes,
            pageCount: totalBatchPages,
            skippedPages: [],
            originalSize: files.reduce((acc, f) => acc + f.size, 0),
            repairedSize: zipBytes.byteLength,
            strategyUsed: "xref-reconstruct-and-rebuild",
            strategyLabel: `Batch Repaired ${files.length} PDFs`,
            actionsPerformed: allActions,
            diagnosticBefore: null as any,
          });
        } else {
          const repRes = await repairPdfDocument(activeFile.buffer, repairOptions);
          outputPdfBytes = repRes.pdfBytes;
          outName = `${baseName}_repaired.pdf`;
          pageCount = repRes.pageCount;
          setRepairReport(repRes);
        }
      }
      // 10A. CROP PDF (Single or Multi-PDF Bulk Visual Crop)
      else if (isCropTool) {
        if (!activeFile || files.length === 0) throw new Error("No file selected.");

        if (files.length > 1 && cropBatchMode !== "current-pdf") {
          const usedNames = new Set<string>();
          const zipEntries: { name: string; data: Uint8Array }[] = [];
          let totalBatchPages = 0;

          for (let fIdx = 0; fIdx < files.length; fIdx++) {
            const item = files[fIdx]!;
            const fBase = item.name.replace(/\.[^.]+$/, "") || `document_${fIdx + 1}`;
            const fTotal = item.pageCount || 1;
            const customPages = cropScope === "custom" ? rangeStringToPages(cropCustomPagesStr, fTotal) : undefined;
            const effectiveArea =
              cropBatchMode === "per-pdf" ? cropAreasByFile[item.id] || cropArea : cropArea;

            const cropRes = await cropPdfPages(item.buffer, {
              area: effectiveArea,
              scope: cropScope,
              currentPage: Math.min(cropPageNumber, fTotal),
              customPages,
            });

            let uniqueName = `${fBase}_cropped.pdf`;
            let suffix = 2;
            while (usedNames.has(uniqueName.toLowerCase())) {
              uniqueName = `${fBase}_${suffix}_cropped.pdf`;
              suffix++;
            }
            usedNames.add(uniqueName.toLowerCase());

            const itemBuffer = cropRes.pdfBytes.buffer.slice(
              cropRes.pdfBytes.byteOffset,
              cropRes.pdfBytes.byteOffset + cropRes.pdfBytes.byteLength
            ) as ArrayBuffer;
            const itemBlob = new Blob([cropRes.pdfBytes as unknown as BlobPart], { type: "application/pdf" });

            batchProcessedList.push({
              id: `${item.id}-crop`,
              name: uniqueName,
              size: itemBlob.size,
              pageCount: cropRes.pageCount,
              buffer: itemBuffer,
              blob: itemBlob,
            });
            zipEntries.push({ name: uniqueName, data: cropRes.pdfBytes });
            totalBatchPages += cropRes.pageCount;
          }

          const zipBytes = buildZip(zipEntries);
          batchZipBlob = new Blob([zipBytes as unknown as BlobPart], { type: "application/zip" });
          outputPdfBytes = zipBytes;
          outName = `cropped_${files.length}_pdfs.zip`;
          pageCount = totalBatchPages;
        } else {
          const total = activeFile.pageCount || 1;
          const customPages = cropScope === "custom" ? rangeStringToPages(cropCustomPagesStr, total) : undefined;
          const cropRes = await cropPdfPages(activeFile.buffer, {
            area: cropArea,
            scope: cropScope,
            currentPage: cropPageNumber,
            customPages,
          });
          outputPdfBytes = cropRes.pdfBytes;
          outName = `${baseName}_cropped.pdf`;
          pageCount = cropRes.pageCount;
        }
      }
      // 10B. CHANGE PAGE SIZE (Single or Multi-PDF Bulk Vector Resize)
      else if (tool.slug === "change-pdf-page-size") {
        if (!activeFile || files.length === 0) throw new Error("No file selected.");
        const sizeLabel =
          tool.slug === "change-pdf-page-size"
            ? pageSizeOptions.preset === "custom"
              ? `${pageSizeOptions.customWidth || 210}x${pageSizeOptions.customHeight || 297}${pageSizeOptions.unit || "mm"}`
              : pageSizeOptions.preset || "a4"
            : targetPageSize;

        if (tool.slug === "change-pdf-page-size" && files.length > 1) {
          const usedNames = new Set<string>();
          const zipEntries: { name: string; data: Uint8Array }[] = [];
          let totalBatchPages = 0;

          for (let fIdx = 0; fIdx < files.length; fIdx++) {
            const item = files[fIdx]!;
            const fBase = item.name.replace(/\.[^.]+$/, "") || `document_${fIdx + 1}`;
            const fTotal = item.pageCount || 1;
            const customPages =
              pageSizeOptions.scope === "custom"
                ? rangeStringToPages(pageSizeCustomPagesStr, fTotal)
                : undefined;

            const sizeRes = await changePdfPageDimensions(item.buffer, {
              ...pageSizeOptions,
              currentPage: Math.min(pageSizeCurrentPage, fTotal),
              customPages,
            });

            let uniqueName = `${fBase}_${sizeLabel}.pdf`;
            let suffix = 2;
            while (usedNames.has(uniqueName.toLowerCase())) {
              uniqueName = `${fBase}_${suffix}_${sizeLabel}.pdf`;
              suffix++;
            }
            usedNames.add(uniqueName.toLowerCase());

            const itemBuffer = sizeRes.pdfBytes.buffer.slice(
              sizeRes.pdfBytes.byteOffset,
              sizeRes.pdfBytes.byteOffset + sizeRes.pdfBytes.byteLength
            ) as ArrayBuffer;
            const itemBlob = new Blob([sizeRes.pdfBytes as unknown as BlobPart], { type: "application/pdf" });

            batchProcessedList.push({
              id: `${item.id}-resize`,
              name: uniqueName,
              size: itemBlob.size,
              pageCount: sizeRes.pageCount,
              buffer: itemBuffer,
              blob: itemBlob,
            });
            zipEntries.push({ name: uniqueName, data: sizeRes.pdfBytes });
            totalBatchPages += sizeRes.pageCount;
          }

          const zipBytes = buildZip(zipEntries);
          batchZipBlob = new Blob([zipBytes as unknown as BlobPart], { type: "application/zip" });
          outputPdfBytes = zipBytes;
          outName = `resized_${files.length}_pdfs_${sizeLabel}.zip`;
          pageCount = totalBatchPages;
        } else if (tool.slug === "change-pdf-page-size") {
          const total = activeFile.pageCount || 1;
          const customPages =
            pageSizeOptions.scope === "custom"
              ? rangeStringToPages(pageSizeCustomPagesStr, total)
              : undefined;
          if (pageSizeOptions.scope === "custom" && (!customPages || customPages.length === 0)) {
            toast.error(`Please enter a valid page range between 1 and ${total} (e.g., 1-${Math.min(2, total)}).`);
            setProcessing(false);
            return;
          }
          const sizeRes = await changePdfPageDimensions(activeFile.buffer, {
            ...pageSizeOptions,
            currentPage: Math.min(pageSizeCurrentPage, total),
            customPages,
          });
          outputPdfBytes = sizeRes.pdfBytes;
          outName = `${baseName}_${sizeLabel}.pdf`;
          pageCount = sizeRes.pageCount;
        } else {
          const sizeRes = await changePdfPageDimensions(activeFile.buffer, targetPageSize);
          outputPdfBytes = sizeRes.pdfBytes;
          outName = `${baseName}_${targetPageSize}.pdf`;
          pageCount = sizeRes.pageCount;
        }
      }
      // 10C. MULTI-LAYER PDF & IMAGE OVERLAY (Multiple PDF/Image layers, unequal page mapping, ranges, exact X/Y, offsets)
      else if (isOverlayTool) {
        const baseDoc = files[0];
        if (!baseDoc) throw new Error("Please upload a Base PDF first.");
        const visibleCount = overlayLayers.filter((l) => l.visible).length;
        if (visibleCount === 0) {
          toast.error("Please add at least one visible PDF or image overlay layer before processing.");
          setProcessing(false);
          return;
        }
        const overlayRes = await overlayMultipleLayers(baseDoc.buffer, overlayLayers);
        outputPdfBytes = overlayRes.pdfBytes;
        outName = `${baseName}_overlaid.pdf`;
        pageCount = overlayRes.pageCount;
      }
      // 10D. PAGES PER SHEET (Vector N-Up Imposition: 2, 4, 6, 8, 9, 16 per sheet)
      else if (isPagesPerSheetTool) {
        if (!activeFile) throw new Error("No file selected.");
        const nUpRes = await arrangePagesPerSheet(activeFile.buffer, nUpOptions);
        outputPdfBytes = nUpRes.pdfBytes;
        outName = `${baseName}_${nUpOptions.pagesPerSheet}up.pdf`;
        pageCount = nUpRes.pageCount;
      }
      // 10E. HALVE PDF PAGES (Vector Left/Right or Top/Bottom Split with gutter trim & cover skip)
      else if (isHalvePagesTool) {
        if (!activeFile) throw new Error("No file selected.");
        const halveRes = await halvePdfPages(activeFile.buffer, halveOptions);
        outputPdfBytes = halveRes.pdfBytes;
        outName = `${baseName}_halved.pdf`;
        pageCount = halveRes.pageCount;
      }
      // 10F. RASTERIZE PDF (Flatten every page into high-DPI uneditable raster images)
      else if (isRasterizeTool) {
        if (!activeFile) throw new Error("No file selected.");
        setOcrProgress({ percent: 5, status: "Initializing rasterization engine..." });
        try {
          const rastRes = await rasterizePdfDocument(
            activeFile.buffer,
            rasterizeOptions,
            (percent, status) => {
              setOcrProgress({ percent, status });
            }
          );
          outputPdfBytes = rastRes.pdfBytes;
          outName = `${baseName}_rasterized_${rasterizeOptions.dpi}dpi.pdf`;
          pageCount = rastRes.pageCount;
        } finally {
          setOcrProgress(null);
        }
      }
      // 10G. UNIVERSAL VIEW AS PDF (Export currently viewed PDF or auto-converted file as downloadable PDF)
      else if (isViewAsPdfTool) {
        if (!activeFile) throw new Error("No file selected.");
        const existingEntry = viewAsPdfEntries[activeFile.id];
        if (existingEntry && !existingEntry.isConverting && existingEntry.pdfBuffer.byteLength > 0) {
          outputPdfBytes = new Uint8Array(existingEntry.pdfBuffer);
          outName = activeFile.name.toLowerCase().endsWith(".pdf")
            ? activeFile.name
            : `${baseName}.pdf`;
          pageCount = existingEntry.pageCount || 1;
        } else {
          const conv = await convertToPdfBySlug(
            "convert-to-pdf",
            [{ buffer: activeFile.buffer, name: activeFile.name, type: activeFile.file.type }],
            {
              pageSize: viewAsPdfLayout.pageSize,
              orientation: viewAsPdfLayout.orientation,
            }
          );
          outputPdfBytes = conv.pdfBytes;
          outName = `${baseName}.pdf`;
          pageCount = conv.pageCount;
        }
      }
      // 10H. SET PDF VIEWER PREFERENCES (ISO 32000-1 /PageLayout, /PageMode, /OpenAction, /ViewerPreferences — Single or Batch ZIP)
      else if (isViewerPrefsTool) {
        if (!activeFile || files.length === 0) throw new Error("No file selected.");
        if (files.length > 1) {
          const usedNames = new Set<string>();
          const zipEntries: { name: string; data: Uint8Array }[] = [];
          let totalBatchPages = 0;

          for (let fIdx = 0; fIdx < files.length; fIdx++) {
            const item = files[fIdx]!;
            const fBase = item.name.replace(/\.[^.]+$/, "") || `document_${fIdx + 1}`;
            const vpRes = await applyPdfViewerPreferences(item.buffer, viewerPrefs);

            let uniqueName = `${fBase}_configured.pdf`;
            let suffix = 2;
            while (usedNames.has(uniqueName.toLowerCase())) {
              uniqueName = `${fBase}_${suffix}_configured.pdf`;
              suffix++;
            }
            usedNames.add(uniqueName.toLowerCase());

            const itemBuffer = vpRes.pdfBytes.buffer.slice(
              vpRes.pdfBytes.byteOffset,
              vpRes.pdfBytes.byteOffset + vpRes.pdfBytes.byteLength
            ) as ArrayBuffer;
            const itemBlob = new Blob([vpRes.pdfBytes as unknown as BlobPart], {
              type: "application/pdf",
            });

            batchProcessedList.push({
              id: `${item.id}-viewer-prefs`,
              name: uniqueName,
              size: itemBlob.size,
              pageCount: vpRes.pageCount,
              buffer: itemBuffer,
              blob: itemBlob,
            });
            zipEntries.push({ name: uniqueName, data: vpRes.pdfBytes });
            totalBatchPages += vpRes.pageCount;
          }

          const zipBytes = buildZip(zipEntries);
          batchZipBlob = new Blob([zipBytes as unknown as BlobPart], { type: "application/zip" });
          outputPdfBytes = zipBytes;
          outName = `configured_${files.length}_pdfs.zip`;
          pageCount = totalBatchPages;
        } else {
          const vpRes = await applyPdfViewerPreferences(activeFile.buffer, viewerPrefs);
          outputPdfBytes = vpRes.pdfBytes;
          outName = `${baseName}_configured.pdf`;
          pageCount = vpRes.pageCount;
        }
      }
      // 11. ALL 23+ X-TO-PDF CONVERTERS & SEARCHABLE PDF OCR (Word/DOCX/DOC, Excel/XLSX/XLS, PowerPoint/PPTX/PPT, PNG/WebP/HEIC/SVG/TIFF/JPG, ODT/ODG/ODS/ODP, Text/TEX, RTF, EPUB, Markdown, PUB, PDF OCR)
      else if (isToPdfToolSlug(tool.slug)) {
        if (files.length === 0) throw new Error("Please upload a file first.");
        setOcrExtractedText("");
        if (tool.slug === "pdf-ocr") {
          setOcrProgress({ percent: 5, status: "Starting Tesseract OCR engine..." });
        }
        try {
          const inputFiles = files.map((f) => ({
            buffer: f.buffer,
            type: f.file.type,
            name: f.name,
          }));
          const toPdfRes = await convertToPdfBySlug(tool.slug, inputFiles, {
            ...toPdfOptions,
            onProgress:
              tool.slug === "pdf-ocr"
                ? (percent, status) => setOcrProgress({ percent, status })
                : undefined,
          });
          outputPdfBytes = toPdfRes.pdfBytes;
          outName = toPdfRes.fileName;
          pageCount = toPdfRes.pageCount;
          if (tool.slug === "pdf-ocr") {
            const extracted = toPdfRes.extractedText || "";
            setConversionResult({
              bytes: toPdfRes.pdfBytes,
              fileName: toPdfRes.fileName,
              mimeType: "text/plain;charset=utf-8",
              extension: "txt",
              formatLabel: "Extracted OCR Text (TXT)",
              pageCount: toPdfRes.pageCount,
              previewKind: "text",
              previewText: extracted,
              summaryStats: {
                words: toPdfRes.stats?.words ?? 0,
                mode:
                  toPdfRes.stats?.confidence && toPdfRes.stats.confidence > 0
                    ? `${(toPdfOptions.ocrLanguage || "eng").toUpperCase()} • ${toPdfRes.stats.confidence}% confidence`
                    : `${(toPdfOptions.ocrLanguage || "eng").toUpperCase()} OCR`,
              },
            });
            setOcrExtractedText("");
          } else if (toPdfRes.extractedText) {
            setOcrExtractedText(toPdfRes.extractedText);
          }
        } finally {
          setOcrProgress(null);
        }
      }
      // 12. PDF INVOICE TO E-INVOICE (ZUGFeRD Hybrid PDF/A-3 + XML or standalone UBL / XRechnung / Peppol XML)
      else if (isPdfInvoiceToEInvoiceTool) {
        const formatChoice = invoiceData.einvoiceOutputFormat || "zugferd-en16931";
        if (formatChoice === "zugferd-en16931") {
          const hybridRes = await generateZugferdHybridPdf(invoiceData, activeFile?.buffer);
          outputPdfBytes = hybridRes.pdfBytes;
          outName = `${baseName}_zugferd_en16931.pdf`;
          pageCount = hybridRes.pageCount;
          setResultXmlText(hybridRes.xmlString);
        } else {
          const { xmlString, xmlBytes } = convertInvoiceDataToUblXml(invoiceData, formatChoice);
          outputPdfBytes = xmlBytes;
          outName = `${baseName}_${formatChoice}_einvoice.xml`;
          pageCount = 1;
          setResultXmlText(xmlString);
        }
      }
      // 13. XML E-INVOICE TO PDF (Render parsed UBL/Factur-X/ZUGFeRD XML into formatted A4 PDF Invoice)
      else if (isXmlEInvoiceToPdfTool) {
        if (!activeFile) throw new Error("Please upload an XML or E-Invoice file first.");
        const invRes = await generateInvoicePdf(invoiceData);
        outputPdfBytes = invRes.pdfBytes;
        outName = `${baseName}_visual_invoice.pdf`;
        pageCount = invRes.pageCount;
        setResultXmlText("");
      }
      // 14. SIGN PDF (Embed electronic signature stamp, date & signer metadata)
      else if (tool.slug === "sign-pdf") {
        if (!activeFile) throw new Error("Please upload a PDF document first.");
        let effectiveSig = sigImageDataUrl;
        if (!effectiveSig && sigMode === "type" && sigTypedName.trim()) {
          const offscreen = document.createElement("canvas");
          offscreen.width = 700;
          offscreen.height = 180;
          const ctx = offscreen.getContext("2d");
          if (ctx) {
            ctx.font = `italic 56px ${sigFontFamily}`;
            ctx.fillStyle = sigColor;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(sigTypedName.trim(), offscreen.width / 2, offscreen.height / 2);
            effectiveSig = offscreen.toDataURL("image/png");
          }
        }
        if (!effectiveSig) {
          toast.error("Please draw, type, or upload your signature before applying.");
          setProcessing(false);
          return;
        }

        const signRes = await signPdfDocument(activeFile.buffer, {
          pageNumber: sigPageNumber,
          signatureDataUrl: effectiveSig,
          xPercent: sigPosition.xPercent,
          yPercent: sigPosition.yPercent,
          widthPercent: sigPosition.widthPercent,
          heightPercent: sigPosition.heightPercent,
          signAllPages: sigAllPages,
          includeDate: sigIncludeDate,
          dateText: sigIncludeDate ? sigDateText : undefined,
          signerName: sigSignerName.trim() || undefined,
        });

        outputPdfBytes = signRes.pdfBytes;
        outName = `${baseName}_signed.pdf`;
        pageCount = signRes.pageCount;
      }
      // 14B. ALL DEDICATED PDF-TO-X CONVERTERS + UNIVERSAL "Convert PDF to..." HUB (Word/DOCX, Excel/XLSX, PowerPoint/PPTX, JPG, PNG, SVG, TIFF, HTML, TXT, MD, EPUB, PDF/A, ODT, ODS, ODP, RTF)
      else if (isPdfConverterSlug(tool.slug) || isUniversalConvertPdfToTool) {
        if (!activeFile) throw new Error("Please upload a PDF document first.");
        const total = activeFile.pageCount || 1;
        const selectedPages =
          converterPageScope === "custom" && converterCustomPagesStr.trim()
            ? rangeStringToPages(converterCustomPagesStr, total)
            : undefined;
        if (converterPageScope === "custom" && (!selectedPages || selectedPages.length === 0)) {
          toast.error(`Please enter a valid page range between 1 and ${total} (e.g., 1-${Math.min(2, total)}).`);
          setProcessing(false);
          return;
        }

        const effectiveSlug: PdfConverterSlug = isUniversalConvertPdfToTool
          ? universalTargetSlug
          : (tool.slug as PdfConverterSlug);
        const effectiveBase = (
          isUniversalConvertPdfToTool && universalCustomFileName.trim()
            ? universalCustomFileName.trim()
            : baseName
        ).replace(/[\\/:*?"<>|]/g, "_");

        const convRes = await convertPdfBySlug(effectiveSlug, activeFile.buffer, effectiveBase, {
          ...converterOptions,
          pageNumbers: selectedPages,
        });

        outputPdfBytes = convRes.bytes;
        outName = convRes.fileName;
        pageCount = convRes.pageCount;
        setConversionResult(convRes);

        if (convRes.batchItems && convRes.batchItems.length > 1) {
          for (const bi of convRes.batchItems) {
            batchProcessedList.push({
              id: bi.id,
              name: bi.name,
              size: bi.size,
              pageCount: bi.pageCount,
              buffer: bi.buffer,
              blob: bi.blob,
              extension: bi.extension,
              mimeType: bi.mimeType,
              previewDataUrl: bi.previewDataUrl,
            });
          }
          batchZipBlob = new Blob([convRes.bytes as unknown as BlobPart], { type: "application/zip" });
        }
      }
      // 15. GENERAL FALLBACK (Compress/Re-pack)
      else {
        if (!activeFile) throw new Error("No file selected.");
        const compRes = await compressPdfDocument(activeFile.buffer, "recommended");
        outputPdfBytes = compRes.pdfBytes;
        outName = `${baseName}_ready.pdf`;
        pageCount = compRes.pageCount;
        setConversionResult(null);
      }

      const isAnyPdfConverter = isPdfConverterSlug(tool.slug) || isUniversalConvertPdfToTool;
      if (!isAnyPdfConverter && tool.slug !== "pdf-ocr" && !isExtractImagesTool) {
        setConversionResult(null);
      }
      if (!isRepairTool) {
        setRepairReport(null);
      }

      // Convert to blob and buffer for preview
      const isPureXmlOutput =
        isPdfInvoiceToEInvoiceTool && (invoiceData.einvoiceOutputFormat || "zugferd-en16931") !== "zugferd-en16931";
      const isOcrTextOnlyOutput = tool.slug === "pdf-ocr";
      const isBatchZipOutput = batchProcessedList.length > 1 && batchZipBlob !== null;
      const convertedMime = isOcrTextOnlyOutput
        ? "text/plain;charset=utf-8"
        : isExtractImagesTool
          ? outName.endsWith(".zip")
            ? "application/zip"
            : batchProcessedList[0]?.mimeType || "image/png"
          : isAnyPdfConverter
            ? outName.endsWith(".zip")
              ? "application/zip"
              : outName.endsWith(".docx")
                ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                : outName.endsWith(".xlsx")
                  ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  : outName.endsWith(".pptx")
                    ? "application/vnd.openxmlformats-officedocument.presentationml.presentation"
                    : outName.endsWith(".html")
                      ? "text/html;charset=utf-8"
                      : outName.endsWith(".txt")
                        ? "text/plain;charset=utf-8"
                        : outName.endsWith(".md")
                          ? "text/markdown;charset=utf-8"
                          : outName.endsWith(".epub")
                            ? "application/epub+zip"
                            : outName.endsWith(".jpg") || outName.endsWith(".jpeg")
                              ? "image/jpeg"
                              : outName.endsWith(".png")
                                ? "image/png"
                                : outName.endsWith(".svg")
                                  ? "image/svg+xml;charset=utf-8"
                                  : outName.endsWith(".tiff")
                                    ? "image/tiff"
                                    : outName.endsWith(".odt")
                                      ? "application/vnd.oasis.opendocument.text"
                                      : outName.endsWith(".ods")
                                        ? "application/vnd.oasis.opendocument.spreadsheet"
                                        : outName.endsWith(".odp")
                                          ? "application/vnd.oasis.opendocument.presentation"
                                          : outName.endsWith(".rtf")
                                            ? "application/rtf"
                                            : "application/pdf"
            : isPureXmlOutput
              ? "application/xml;charset=utf-8"
              : "application/pdf";
      const blob = isBatchZipOutput
        ? batchZipBlob!
        : new Blob([outputPdfBytes as unknown as BlobPart], {
          type: convertedMime,
        });
      const origSize = isBatchZipOutput
        ? files.reduce((acc, f) => acc + f.size, 0)
        : activeFile
          ? activeFile.size
          : files.reduce((acc, f) => acc + f.size, 0) || 50000;
      const outBuffer = isPureXmlOutput || isOcrTextOnlyOutput
        ? null
        : isBatchZipOutput
          ? batchProcessedList[0]!.buffer
          : (outputPdfBytes.buffer.slice(
            outputPdfBytes.byteOffset,
            outputPdfBytes.byteOffset + outputPdfBytes.byteLength
          ) as ArrayBuffer);

      setBatchResults(batchProcessedList);
      setActiveBatchResultIndex(0);
      setResultBlob(blob);
      setResultBuffer(outBuffer);
      setResultFileName(outName);
      setResultSize(blob.size);
      setOriginalTotalSize(origSize);
      setResultPageCount(pageCount);
      setHasProcessed(true);
      setEditIsFullscreen(false);
      setAnnotateIsFullscreen(false);
      setShowDynamicIsland(false);
      setHasScrolledOnce(false);

      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }

      // Trigger celebratory confetti burst once the completion screen settles
      setTimeout(() => {
        try {
          fireConfetti({ particleCount: 110 });
        } catch (confettiErr) {
          console.warn("Confetti error:", confettiErr);
        }
      }, 120);

      // Track usage and deduct credit
      try {
        Telemetry.trackToolUsage(tool.slug, tool.name);
        const cost = AdminStore.getToolCreditCost(tool.slug);
        if (cost > 0) {
          AuthUser.deductCredit(cost, tool.slug);
        }
        AdminStore.recordToolDailyUsage(tool.slug);
      } catch (trackErr) {
        console.warn("PDF tool tracking error:", trackErr);
      }

      toast.success(`${tool.name} completed successfully!`);
    } catch (err: any) {
      console.error("Processing error:", err);
      toast.error(err.message || "Failed to process PDF. Please check file format.");
    } finally {
      setProcessing(false);
    }
  };

  // Download resulting PDF or Batch ZIP
  const handleDownload = () => {
    if (!resultBlob) return;
    const url = URL.createObjectURL(resultBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = resultFileName || "document.pdf";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    toast.success(`Downloaded ${resultFileName}!`);
  };

  // Download an individual PDF from batch results
  const handleDownloadBatchItem = (idx: number) => {
    const item = batchResults[idx];
    if (!item) return;
    const url = URL.createObjectURL(item.blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = item.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    toast.success(`Downloaded ${item.name}!`);
  };

  // Direct instant download from inside the Full-Screen PDF Editor Studio
  const handleQuickDownloadEditedPdf = async () => {
    if (!activeFile) return;
    setProcessing(true);
    try {
      const baseName = activeFile.name.replace(/\.[^.]+$/, "") || "document";
      const outName = `${baseName}_edited.pdf`;
      const editRes = await applyEditsToPdf(activeFile.buffer, editEdits);
      const blob = new Blob([editRes.pdfBytes as unknown as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = outName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast.success(`Downloaded ${outName}!`);
    } catch (err: any) {
      console.error("Quick download error:", err);
      toast.error(err.message || "Failed to export edited PDF.");
    } finally {
      setProcessing(false);
    }
  };

  // Direct instant download from inside the Full-Screen Annotate PDF Studio
  const handleQuickDownloadAnnotatedPdf = async () => {
    if (!activeFile) return;
    setProcessing(true);
    try {
      const baseName = activeFile.name.replace(/\.[^.]+$/, "") || "document";
      const outName = `${baseName}_annotated.pdf`;
      const annRes = await applyAnnotationsToPdf(activeFile.buffer, annotateItems);
      const blob = new Blob([annRes.pdfBytes as unknown as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = outName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast.success(`Downloaded ${outName}!`);
    } catch (err: any) {
      console.error("Quick annotate download error:", err);
      toast.error(err.message || "Failed to export annotated PDF.");
    } finally {
      setProcessing(false);
    }
  };

  // Export & finish from Full-Screen Fill Out PDF Studio (Done button -> Completed Preview & Download View)
  const handleDoneFillPdf = async (payload: FillStudioExportPayload) => {
    if (!activeFile) return;

    const cost = AdminStore.getToolCreditCost(tool.slug);
    const isFree = cost === 0;
    if (!isFree) {
      if (!AuthUser.isLoggedIn()) {
        if (AuthUser.getGuestRemainingUses() <= 0) {
          if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("bg:show_guest_login_dialog", {
                detail: { toolName: tool.name, toolSlug: tool.slug },
              })
            );
          }
          return;
        }
      } else if (!AuthUser.hasCredits(cost)) {
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("bg:show_add_credits_dialog", {
              detail: {
                toolName: tool.name,
                toolSlug: tool.slug,
                creditCost: cost,
                currentCredits: AuthUser.getCredits(),
              },
            })
          );
        }
        return;
      }
    }

    setProcessing(true);
    try {
      const baseName = activeFile.name.replace(/\.[^.]+$/, "") || "document";
      const outName = `${baseName}_filled.pdf`;
      const fillRes = await exportFilledPdf(activeFile.buffer, payload);
      const outBuffer = fillRes.pdfBytes.buffer.slice(
        fillRes.pdfBytes.byteOffset,
        fillRes.pdfBytes.byteOffset + fillRes.pdfBytes.byteLength
      ) as ArrayBuffer;
      const blob = new Blob([fillRes.pdfBytes as unknown as BlobPart], {
        type: "application/pdf",
      });

      setBatchResults([]);
      setActiveBatchResultIndex(0);
      setConversionResult(null);
      setRepairReport(null);
      setResultBlob(blob);
      setResultBuffer(outBuffer);
      setResultFileName(outName);
      setResultSize(blob.size);
      setOriginalTotalSize(activeFile.size);
      setResultPageCount(fillRes.pageCount);
      setHasProcessed(true);
      setFillPdfIsFullscreen(false);
      setShowDynamicIsland(false);
      setHasScrolledOnce(false);

      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }

      setTimeout(() => {
        try {
          fireConfetti({ particleCount: 110 });
        } catch {
          // ignore
        }
      }, 120);

      try {
        Telemetry.trackToolUsage(tool.slug, tool.name);
        if (cost > 0) {
          AuthUser.deductCredit(cost, tool.slug);
        }
        AdminStore.recordToolDailyUsage(tool.slug);
      } catch (trackErr) {
        console.warn("Fill PDF tracking error:", trackErr);
      }

      toast.success("Filled PDF saved and ready to download!");
    } catch (err: any) {
      console.error("Fill PDF export error:", err);
      toast.error(err.message || "Failed to export filled PDF.");
    } finally {
      setProcessing(false);
    }
  };

  // Direct instant download from inside the Full-Screen Fill Out PDF Studio
  const handleQuickSaveFilledPdf = async (payload: FillStudioExportPayload) => {
    if (!activeFile) return;
    setProcessing(true);
    try {
      const baseName = activeFile.name.replace(/\.[^.]+$/, "") || "document";
      const outName = `${baseName}_filled.pdf`;
      const fillRes = await exportFilledPdf(activeFile.buffer, payload);
      const blob = new Blob([fillRes.pdfBytes as unknown as BlobPart], {
        type: "application/pdf",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = outName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast.success(`Downloaded ${outName}!`);
    } catch (err: any) {
      console.error("Quick fill download error:", err);
      toast.error(err.message || "Failed to export filled PDF.");
    } finally {
      setProcessing(false);
    }
  };

  // Direct instant download from inside Full-Screen Bookmark PDF Studio ("DOWNLOAD ✓" CTA)
  const handleQuickDownloadBookmarkedPdf = async (opts: ExportBookmarkedPdfOptions) => {
    if (!activeFile) return;
    setProcessing(true);
    try {
      const baseName = activeFile.name.replace(/\.[^.]+$/, "") || "document";
      const outName = `${baseName}_bookmarked.pdf`;
      const bmRes = await exportBookmarkedPdf(activeFile.buffer, opts);
      const blob = new Blob([bmRes.pdfBytes as unknown as BlobPart], {
        type: "application/pdf",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = outName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast.success(
        `Downloaded ${outName} with ${bmRes.bookmarkCount} bookmark${bmRes.bookmarkCount === 1 ? "" : "s"}!`
      );
    } catch (err: any) {
      console.error("Quick bookmark download error:", err);
      toast.error(err.message || "Failed to export bookmarked PDF.");
    } finally {
      setProcessing(false);
    }
  };

  // Export & transition to Completed Preview View from Bookmark PDF Studio
  const handleFinishBookmarkedPdf = async (opts: ExportBookmarkedPdfOptions) => {
    if (!activeFile) return;

    const cost = AdminStore.getToolCreditCost(tool.slug);
    const isFree = cost === 0;
    if (!isFree) {
      if (!AuthUser.isLoggedIn()) {
        if (AuthUser.getGuestRemainingUses() <= 0) {
          if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("bg:show_guest_login_dialog", {
                detail: { toolName: tool.name, toolSlug: tool.slug },
              })
            );
          }
          return;
        }
      } else if (!AuthUser.hasCredits(cost)) {
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("bg:show_add_credits_dialog", {
              detail: {
                toolName: tool.name,
                toolSlug: tool.slug,
                creditCost: cost,
                currentCredits: AuthUser.getCredits(),
              },
            })
          );
        }
        return;
      }
    }

    setProcessing(true);
    try {
      const baseName = activeFile.name.replace(/\.[^.]+$/, "") || "document";
      const outName = `${baseName}_bookmarked.pdf`;
      const bmRes = await exportBookmarkedPdf(activeFile.buffer, opts);
      const outBuffer = bmRes.pdfBytes.buffer.slice(
        bmRes.pdfBytes.byteOffset,
        bmRes.pdfBytes.byteOffset + bmRes.pdfBytes.byteLength
      ) as ArrayBuffer;
      const blob = new Blob([bmRes.pdfBytes as unknown as BlobPart], {
        type: "application/pdf",
      });

      setBatchResults([]);
      setActiveBatchResultIndex(0);
      setConversionResult(null);
      setRepairReport(null);
      setResultBlob(blob);
      setResultBuffer(outBuffer);
      setResultFileName(outName);
      setResultSize(blob.size);
      setOriginalTotalSize(activeFile.size);
      setResultPageCount(bmRes.pageCount);
      setHasProcessed(true);
      setBookmarkIsFullscreen(false);
      setShowDynamicIsland(false);
      setHasScrolledOnce(false);

      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }

      setTimeout(() => {
        try {
          fireConfetti({ particleCount: 110 });
        } catch {
          // ignore
        }
      }, 120);

      try {
        Telemetry.trackToolUsage(tool.slug, tool.name);
        if (cost > 0) {
          AuthUser.deductCredit(cost, tool.slug);
        }
        AdminStore.recordToolDailyUsage(tool.slug);
      } catch (trackErr) {
        console.warn("Bookmark PDF tracking error:", trackErr);
      }

      toast.success(
        `Saved bookmarked PDF (${bmRes.bookmarkCount} bookmark${bmRes.bookmarkCount === 1 ? "" : "s"})!`
      );
    } catch (err: any) {
      console.error("Bookmark PDF export error:", err);
      toast.error(err.message || "Failed to export bookmarked PDF.");
    } finally {
      setProcessing(false);
    }
  };

  // One-click print PDF (uses active PDF in batch mode)
  const handlePrint = () => {
    const activeBlob =
      batchResults.length > 1
        ? batchResults[activeBatchResultIndex]?.blob || batchResults[0]?.blob || null
        : resultBlob;
    if (!activeBlob) return;
    const url = URL.createObjectURL(activeBlob);
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.src = url;
    document.body.appendChild(iframe);
    iframe.onload = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        window.open(url, "_blank");
      }
      setTimeout(() => {
        iframe.remove();
        URL.revokeObjectURL(url);
      }, 60000);
    };
  };

  // Open PDF in new browser tab (uses active PDF in batch mode)
  const handleOpenInNewTab = () => {
    const activeBlob =
      batchResults.length > 1
        ? batchResults[activeBatchResultIndex]?.blob || batchResults[0]?.blob || null
        : resultBlob;
    if (!activeBlob) return;
    const url = URL.createObjectURL(activeBlob);
    window.open(url, "_blank");
  };

  const copyShareLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
    toast.success("Tool link copied to clipboard!");
  };

  // Dynamic Island scroll & header-offset listener when output is rendered
  useEffect(() => {
    if (!hasProcessed) {
      setShowDynamicIsland(false);
      setHasScrolledOnce(false);
      return;
    }

    const updatePositionAndVisibility = () => {
      const headerEl = document.querySelector("header");
      const headerBottom = headerEl ? headerEl.getBoundingClientRect().bottom : 0;
      const nextTop = headerBottom > 0 ? Math.max(14, Math.round(headerBottom + 14)) : 16;
      setIslandTopPx(nextTop);

      let isPastWorkspace = false;
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        // Show only after user scrolls past the main workspace / primary Download button
        isPastWorkspace = rect.bottom < 160 || window.scrollY > 560;
      } else {
        isPastWorkspace = window.scrollY > 560;
      }

      setShowDynamicIsland(isPastWorkspace);
      if (isPastWorkspace) {
        setHasScrolledOnce(true);
      }
    };

    window.addEventListener("scroll", updatePositionAndVisibility, { passive: true });
    window.addEventListener("resize", updatePositionAndVisibility, { passive: true });
    updatePositionAndVisibility();

    return () => {
      window.removeEventListener("scroll", updatePositionAndVisibility);
      window.removeEventListener("resize", updatePositionAndVisibility);
    };
  }, [hasProcessed]);

  const pdfWorkspaceScope = {
    tool,
    files,
    setFiles,
    activeFileIndex,
    setActiveFileIndex,
    activeFile,
    processing,
    hasProcessed,
    setHasProcessed,
    setResultBlob,
    resultBuffer,
    setResultBuffer,
    resultFileName,
    resultSize,
    originalTotalSize,
    resultPageCount,
    copiedLink,
    setPreviewModalItem,
    fileInputRef,
    sigCanvasRef,
    hasSignatureDrawn,
    isMultiFileTool,
    isSplitTool,
    splitMode,
    setSplitMode,
    splitRanges,
    splitSelectedPages,
    splitPageThumbs,
    isCompressTool,
    compressMode,
    setCompressMode,
    compressLevel,
    setCompressLevel,
    targetSizeInput,
    setTargetSizeInput,
    targetSizeUnit,
    setTargetSizeUnit,
    convertToGrayscale,
    setConvertToGrayscale,
    editEdits,
    editUndoStack,
    editRedoStack,
    editToolMode,
    setEditToolMode,
    editSelectedId,
    setEditSelectedId,
    editCurrentPage,
    setEditCurrentPage,
    editActiveFont,
    setEditActiveFont,
    editActiveFontSize,
    setEditActiveFontSize,
    editActiveColor,
    setEditActiveColor,
    editPageImageUrl,
    editExtractedTextItems,
    editExtractedImageItems,
    editShowDetectedOverlays,
    setEditShowDetectedOverlays,
    editIsLoadingPage,
    editZoom,
    setEditZoom,
    editImageInputRef,
    editReplaceImageInputRef,
    editIsFullscreen,
    setEditIsFullscreen,
    editShowThumbnails,
    setEditShowThumbnails,
    editShowInspector,
    setEditShowInspector,
    editThumbnails,
    pushEditState,
    handleEditUndo,
    handleEditRedo,
    STANDARD_FONTS,
    IMAGE_SHAPE_OPTIONS,
    toggleNativeFullscreen,
    addEditElement,
    activateExtractedTextItem,
    activateExtractedImageItem,
    handleAddQuickStamp,
    updateEditItem,
    duplicateEditItem,
    deleteEditItem,
    currentPageEdits,
    visiblePageEdits,
    selectedEditItem,
    renderEditorCanvas,
    pdfPassword,
    setPdfPassword,
    showPassword,
    setShowPassword,
    allowPrinting,
    setAllowPrinting,
    allowCopying,
    setAllowCopying,
    sigMode,
    setSigMode,
    sigTypedName,
    setSigTypedName,
    sigFontFamily,
    setSigFontFamily,
    sigColor,
    setSigColor,
    sigPenWidth,
    setSigPenWidth,
    sigImageDataUrl,
    setSigImageDataUrl,
    sigPageNumber,
    setSigPageNumber,
    sigAllPages,
    setSigAllPages,
    sigPosition,
    setSigPosition,
    sigIncludeDate,
    setSigIncludeDate,
    sigDateText,
    setSigDateText,
    sigSignerName,
    setSigSignerName,
    sigPageImageUrl,
    sigIsLoadingPage,
    sigZoom,
    setSigZoom,
    sigStrokes,
    isWatermarkTool,
    wmMode,
    setWmMode,
    wmText,
    setWmText,
    wmImageDataUrl,
    setWmImageDataUrl,
    wmImageScale,
    setWmImageScale,
    wmAngle,
    setWmAngle,
    wmOpacity,
    setWmOpacity,
    wmSize,
    setWmSize,
    wmColor,
    setWmColor,
    wmFontFamily,
    setWmFontFamily,
    wmPosition,
    setWmPosition,
    wmTileSpacing,
    setWmTileSpacing,
    wmMargin,
    setWmMargin,
    wmPageRange,
    setWmPageRange,
    wmCustomPagesStr,
    setWmCustomPagesStr,
    wmPageNumber,
    setWmPageNumber,
    wmPageImageUrl,
    wmPageDimensions,
    wmIsLoadingPage,
    wmZoom,
    setWmZoom,
    isPageNumbersTool,
    pageNumberOptions,
    setPageNumberOptions,
    pageNumberCurrentPage,
    setPageNumberCurrentPage,
    pageNumberCustomPagesStr,
    setPageNumberCustomPagesStr,
    isRearrangeTool,
    isRemovePagesTool,
    isExtractPagesTool,
    isPageOrganizerTool,
    orgItems,
    setOrgItems,
    orgSelectedPages,
    setOrgSelectedPages,
    orgRangeInput,
    setOrgRangeInput,
    extractOutputMode,
    setExtractOutputMode,
    extractReverseOrder,
    setExtractReverseOrder,
    isExtractImagesTool,
    extractedImages,
    setExtractedImages,
    selectedExtractedImageIds,
    setSelectedExtractedImageIds,
    isScanningImages,
    scanImagesProgress,
    extractImgFormat,
    setExtractImgFormat,
    extractImgQuality,
    setExtractImgQuality,
    extractImgMinDim,
    setExtractImgMinDim,
    extractImgDedupe,
    setExtractImgDedupe,
    extractImgIncludePageName,
    setExtractImgIncludePageName,
    onRescanImages: () => setExtractImgScanTick((t) => t + 1),
    isWebOptimizeTool,
    webOptimizeOptions,
    setWebOptimizeOptions,
    isRedactTool,
    redactions,
    setRedactions,
    redactOptions,
    setRedactOptions,
    redactCurrentPage,
    setRedactCurrentPage,
    redactSelectedId,
    setRedactSelectedId,
    isCompareTool,
    compareOptions,
    setCompareOptions,
    compareRangeStr,
    setCompareRangeStr,
    compareResult,
    isComparingPdfs,
    compareProgress,
    onRerunCompare: () => setCompareRunTick((t) => t + 1),
    isRemoveMetadataTool,
    isChangeDocInfoTool,
    isMetadataTool,
    inspectedMetadata,
    isInspectingMetadata,
    removeMetaOptions,
    setRemoveMetaOptions,
    editDocInfo,
    setEditDocInfo,
    onReloadOriginalDocInfo: () => {
      if (inspectedMetadata) populateDocInfoFromMeta(inspectedMetadata);
    },
    isOverlayTool,
    overlayOptions,
    setOverlayOptions,
    overlayLayers,
    setOverlayLayers,
    selectedOverlayLayerId,
    setSelectedOverlayLayerId,
    isPagesPerSheetTool,
    nUpOptions,
    setNUpOptions,
    isHalvePagesTool,
    halveOptions,
    setHalveOptions,
    isRasterizeTool,
    rasterizeOptions,
    setRasterizeOptions,
    isFlattenTool,
    flattenOptions,
    setFlattenOptions,
    flattenAudit,
    isAuditingFlatten,
    isViewAsPdfTool,
    viewAsPdfEntries,
    viewAsPdfLayout,
    setViewAsPdfLayout,
    isViewerPrefsTool,
    viewerPrefs,
    setViewerPrefs,
    inspectedViewerPrefs,
    isInspectingViewerPrefs,
    isUniversalConvertPdfToTool,
    universalTargetSlug,
    setUniversalTargetSlug,
    universalCustomFileName,
    setUniversalCustomFileName,
    isRotateTool,
    rotationAngle,
    setRotationAngle,
    rotatePageThumbs,
    rotatePageAngles,
    rotateSelectedPages,
    setRotateSelectedPages,
    handleRotatePagesByDelta,
    handleResetRotatePages,
    handleToggleRotatePageSelection,
    isCropTool,
    cropPageNumber,
    setCropPageNumber,
    cropPageImageUrl,
    cropPageDimensions,
    cropIsLoadingPage,
    cropZoom,
    setCropZoom,
    cropScope,
    setCropScope,
    cropBatchMode,
    setCropBatchMode,
    cropAreasByFile,
    cropCustomPagesStr,
    setCropCustomPagesStr,
    cropArea,
    setCropArea: handleSetCropArea,
    targetPageSize,
    setTargetPageSize,
    isPageSizeTool,
    pageSizeOptions,
    setPageSizeOptions,
    pageSizeCurrentPage,
    setPageSizeCurrentPage,
    pageSizeCustomPagesStr,
    setPageSizeCustomPagesStr,
    isRepairTool,
    repairOptions,
    setRepairOptions,
    repairReport,
    setRepairReport,
    invoiceData,
    setInvoiceData,
    isInvoiceTool,
    isPdfInvoiceToEInvoiceTool,
    isXmlEInvoiceToPdfTool,
    einvoiceStandard,
    setEinvoiceStandard,
    resultXmlText,
    currentTargetBytes,
    isTargetAlreadyUnder,
    smartTargetPresets,
    draggedFileIndex,
    setDraggedFileIndex,
    dragOverIndex,
    setDragOverIndex,
    handleReorderFiles,
    moveFile,
    removeFile,
    handleToggleSplitPage,
    handleSelectAllSplitPages,
    handleDeselectAllSplitPages,
    handleSelectOddSplitPages,
    handleSelectEvenSplitPages,
    handleSplitAllPages,
    handleSplitRangesInputChange,
    generateStrongPassword,
    startDrawSig,
    drawSig,
    stopDrawSig,
    undoSigStroke,
    clearSigCanvas,
    handleProcess,
    handleDownload,
    handleDownloadBatchItem,
    batchResults,
    setBatchResults,
    activeBatchResultIndex,
    setActiveBatchResultIndex,
    converterOptions,
    setConverterOptions,
    converterPageScope,
    setConverterPageScope,
    converterCustomPagesStr,
    setConverterCustomPagesStr,
    conversionResult,
    setConversionResult,
    toPdfOptions,
    setToPdfOptions,
    ocrProgress,
    ocrExtractedText,
    setOcrExtractedText,
    handleQuickDownloadEditedPdf,
    handlePrint,
    handleOpenInNewTab,
    copyShareLink
  };

  return (
    <div ref={containerRef} className="w-full flex flex-col gap-6 py-2">
      {/* TOP DYNAMIC ISLAND FLOATING BAR (Animated on Scroll, Header-Aware) */}
      {typeof document !== "undefined" && hasProcessed && createPortal(
        <div
          style={{ top: `${islandTopPx}px` }}
          className="dynamic-island-wrapper fixed inset-x-0 flex justify-center items-center z-[90] pointer-events-none px-3 sm:px-4"
        >
          <aside
            aria-label="Quick download dynamic island"
            className={`pointer-events-auto dynamic-island-box flex items-center gap-2 sm:gap-3.5 rounded-full border border-white/15 bg-black text-white p-1.5 sm:p-2 mx-auto ${showDynamicIsland
              ? "island-enter"
              : hasScrolledOnce
                ? "island-exit"
                : "opacity-0 -translate-y-12 scale-90 pointer-events-none"
              }`}
          >
            {/* 1. PDF Thumbnail & Details */}
            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
              <div className="relative h-9 w-9 sm:h-11 sm:w-11 shrink-0 overflow-hidden rounded-full border border-white/25 bg-neutral-900 shadow-inner flex items-center justify-center">
                {files[0]?.thumbnailUrl ? (
                  <img
                    src={files[0].thumbnailUrl}
                    alt="Processed PDF thumbnail"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#ff5500]/20 text-[#ff5500]">
                    <FileText className="h-4 w-4 sm:h-5 sm:w-5" />
                  </div>
                )}
              </div>
              <div className="hidden sm:flex flex-col justify-center text-left pr-1">
                <span className="text-xs sm:text-sm font-extrabold text-white truncate max-w-[140px] lg:max-w-[210px] leading-tight">
                  {resultFileName || files[0]?.name || `${tool.name} Result`}
                </span>
                <span className="text-[11px] font-mono font-bold text-emerald-400 leading-tight flex items-center gap-1.5 flex-wrap mt-0.5">
                  {isCompressTool && originalTotalSize > 0 ? (
                    <>
                      <span className="text-neutral-400 line-through">
                        {formatBytes(originalTotalSize)}
                      </span>
                      <span className="text-white/40">→</span>
                      <span className="text-emerald-400 font-extrabold">{formatBytes(resultSize)}</span>
                      {originalTotalSize > resultSize && (
                        <span className="rounded-full bg-emerald-500/20 text-emerald-300 px-1.5 py-0.2 text-[10px] font-black">
                          -{Math.max(0, Math.round(((originalTotalSize - resultSize) / originalTotalSize) * 100))}%
                        </span>
                      )}
                      <span className="text-white/40">•</span>
                      <span className="text-neutral-300">
                        {resultPageCount} {resultPageCount === 1 ? "page" : "pages"}
                      </span>
                    </>
                  ) : (
                    <>
                      <span>{formatBytes(resultSize)}</span>
                      <span className="text-white/40">•</span>
                      <span className="text-neutral-300">
                        {resultPageCount} {resultPageCount === 1 ? "page" : "pages"}
                      </span>
                    </>
                  )}
                </span>
              </div>
            </div>

            {/* 2. Primary Download PDF Button */}
            <button
              type="button"
              onClick={handleDownload}
              className="wobbly-btn h-9 sm:h-11 flex items-center gap-2 rounded-full bg-white text-[#0a0a0a] hover:bg-neutral-100 px-4 sm:px-5 text-xs sm:text-sm font-black shadow-lg active:scale-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4 text-[#ff5500] shrink-0" />
              <span>
                {batchResults.length > 1
                  ? `Download All (${batchResults.length} ZIP)`
                  : conversionResult
                    ? `Download ${conversionResult.extension === "pdf" ? "PDF/A" : conversionResult.extension.toUpperCase()}`
                    : "Download PDF"}
              </span>
            </button>

            {/* 3. Reset / Process Another (Concentric Circular Button) */}
            <button
              type="button"
              onClick={() => {
                setHasProcessed(false);
                setResultBlob(null);
                setResultBuffer(null);
                setBatchResults([]);
                setActiveBatchResultIndex(0);
                setConversionResult(null);
                setOcrExtractedText("");
                setRepairReport(null);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="wobbly-btn flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white hover:text-[#0a0a0a] hover:scale-105 active:scale-90 transition-all shadow-sm cursor-pointer"
              title="Process another PDF"
              aria-label="Process another PDF"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </aside>
        </div>,
        document.body
      )}
      {/* Upload-Time Password Prompt Dialog for Encrypted PDFs (Works across ALL PDF tools) */}
      <PdfPasswordUnlockModal
        lockedQueue={pendingLockedPdfs}
        onUnlock={handleUnlockPendingPdf}
        onSkip={(item) => {
          setPendingLockedPdfs((prev) => prev.filter((p) => p.id !== item.id));
          toast.info(`Skipped locked file "${item.name}".`);
        }}
        onCancelAll={() => {
          setPendingLockedPdfs([]);
        }}
      />

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple={isMultiFileTool}
        accept={acceptedFileExtensions}
        onChange={(e) => {
          const picked = e.target.files ? Array.from(e.target.files) : [];
          e.target.value = "";
          if (picked.length > 0) {
            handleFilesChosen(picked);
          }
        }}
        className="hidden"
      />

      {/* 1. UPLOAD VIEW (When no file uploaded or editing) */}
      {!hasProcessed && files.length === 0 && !isInvoiceTool && !isCreateFillablePdfTool && (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`group cursor-pointer flex flex-col items-center justify-center text-center rounded-3xl border-3 border-dashed px-8 py-24 sm:py-32 w-full transition-all duration-300 ${isDragging
            ? "border-accent bg-accent/10 scale-[1.01] shadow-2xl"
            : "border-border bg-card/60 hover:border-foreground hover:bg-card shadow-lg"
            }`}
        >
          <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-foreground text-background shadow-xl transition-all group-hover:scale-110">
            <Upload className="h-10 w-10 text-background" />
            <span className="absolute -inset-1 rounded-3xl bg-foreground/20 blur-lg animate-pulse" />
          </div>

          <h2 className="mt-8 font-display text-3xl font-extrabold md:text-4xl text-foreground">
            {isViewAsPdfTool
              ? "Drop Any File Here to View as PDF"
              : tool.slug === "webp-to-pdf"
              ? "Select WEBP Images or Drag & Drop Here"
              : tool.slug === "image-to-pdf" ||
                tool.slug === "images-to-pdf" ||
                tool.slug === "jpg-to-pdf" ||
                tool.slug === "png-to-pdf" ||
                tool.slug === "heic-to-pdf"
                ? "Select Images or Drag & Drop Multiple Photos Here"
                : isMultiFileTool
                  ? "Select PDF Files or Drag & Drop Multiple PDFs Here"
                  : `Select PDF File or Drag & Drop Here`}
          </h2>

          <p className="mt-3 max-w-md text-sm font-semibold text-muted-foreground md:text-base">
            Accepts <span className="font-extrabold text-foreground">{tool.accepts}</span> · Returns{" "}
            <span className="font-extrabold text-foreground">{tool.outputs}</span>
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
              className="inline-flex items-center gap-3 rounded-full bg-foreground px-8 sm:px-10 py-4 sm:py-5 text-base font-extrabold text-background shadow-2xl transition-all hover:scale-105 cursor-pointer"
            >
              <span>
                {isViewAsPdfTool
                  ? "Select Any File (PDF, Office, Image, Text)"
                  : isToPdfToolSlug(tool.slug)
                  ? TO_PDF_TOOL_REGISTRY[tool.slug].uploadLabel
                  : isMultiFileTool
                    ? "Select PDF Files"
                    : "Select PDF Document"}
              </span>
              <span aria-hidden>→</span>
            </button>
          </div>

          <p className="mt-4 inline-flex items-center justify-center gap-1.5 text-xs font-bold text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
            <span>Enterprise-grade security &amp; privacy · Safe File Processing</span>
          </p>
        </div>
      )}

      {/* 2. ACTIVE SETTINGS & CONFIGURATION WORKSPACE */}
      {(!hasProcessed && (files.length > 0 || isInvoiceTool || isCreateFillablePdfTool)) && (
        isCreateFillablePdfTool ? (
          <>
            {isFillableStudioOpen && (
              <FillableFormStudio
                tool={tool}
                processing={processing}
                onGeneratePdf={handleGenerateFillablePdf}
                onClose={() => setIsFillableStudioOpen(false)}
              />
            )}
            <div className="flex flex-col items-center justify-center text-center rounded-3xl border border-border bg-card/60 p-12 sm:p-16 shadow-lg my-6">
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-[#ff5500] text-white shadow-xl mb-6">
                <FileText className="h-10 w-10" />
              </div>
              <h2 className="font-display text-3xl font-extrabold text-foreground">
                {tool.slug === "pdf-job-application"
                  ? "Create PDF Job Application Studio"
                  : "Create Fillable PDF Form Studio"}
              </h2>
              <p className="mt-3 max-w-lg text-sm text-muted-foreground">
                {tool.slug === "pdf-job-application"
                  ? "Customize your professional fillable PDF Job Application form with personal details, position info, experience, education, signature, and instant PDF export."
                  : "Design professional interactive AcroForm PDF forms with drag and drop, custom fields, live test mode, and instant PDF download."}
              </p>
              <button
                type="button"
                onClick={() => setIsFillableStudioOpen(true)}
                className="mt-8 inline-flex items-center gap-3 rounded-full bg-[#ff5500] hover:bg-[#e04b00] px-8 py-4 text-sm font-extrabold text-white shadow-xl hover:scale-105 transition-all cursor-pointer"
              >
                <Maximize2 className="h-4 w-4" />
                <span>Launch Full-Screen Studio</span>
              </button>
            </div>
          </>
        ) : isEditTool ? (
          /* DEDICATED FULL-SCREEN PDF EDITOR STUDIO */
          <>
            {/* Hidden Image Input for Inserting Images / Signatures onto PDF Page */}
            <input
              ref={editImageInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/*"
              onChange={handleEditImageUpload}
              className="hidden"
            />
            <input
              ref={editReplaceImageInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/*"
              onChange={handleReplaceSelectedImageUpload}
              className="hidden"
            />

            {/* Inline Fallback / Minimized Studio View (when user exits Full Screen) */}
            {!editIsFullscreen ? (
              <div className="w-full max-w-[1600px] mx-auto space-y-4 animate-in fade-in duration-200">
                <div className="sticky top-4 z-30 rounded-3xl border border-border/80 bg-card/95 backdrop-blur-xl p-3 sm:p-4 shadow-xl flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 flex-wrap">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-secondary/60 hover:bg-secondary px-3 py-1.5 text-xs font-bold text-foreground transition-all cursor-pointer shadow-2xs"
                    >
                      <Upload className="h-3.5 w-3.5 text-[#ff5500]" />
                      <span>Change PDF</span>
                    </button>

                    <div className="flex items-center rounded-xl bg-secondary p-1 border border-border">
                      <button
                        type="button"
                        disabled={editCurrentPage <= 1}
                        onClick={() => setEditCurrentPage((p) => Math.max(1, p - 1))}
                        className="rounded-lg p-1 text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <span className="px-2 text-xs font-mono font-bold text-foreground">
                        Page {editCurrentPage} of {activeFile?.pageCount || 1}
                      </span>
                      <button
                        type="button"
                        disabled={editCurrentPage >= (activeFile?.pageCount || 1)}
                        onClick={() => setEditCurrentPage((p) => Math.min(activeFile?.pageCount || 1, p + 1))}
                        className="rounded-lg p-1 text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setEditIsFullscreen(true)}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#0a0a0a] hover:bg-[#1f1f1f] text-white px-4 py-2 text-xs font-black transition-all cursor-pointer shadow-lg hover:scale-105 active:scale-95"
                    >
                      <Maximize2 className="h-3.5 w-3.5 text-[#ff5500]" />
                      <span>Launch Full Screen PDF Editor</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => addEditElement("text")}
                      className="inline-flex items-center gap-1 rounded-xl border border-border bg-secondary hover:bg-secondary/80 px-3 py-1.5 text-xs font-bold text-foreground cursor-pointer"
                    >
                      <Type className="h-3.5 w-3.5 text-[#ff5500]" />
                      <span>+ Add Text</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditToolMode("crop-photo")}
                      className="inline-flex items-center gap-1 rounded-xl border border-border bg-secondary hover:bg-secondary/80 px-3 py-1.5 text-xs font-bold text-foreground cursor-pointer"
                    >
                      <Shapes className="h-3.5 w-3.5 text-[#ff5500]" />
                      <span>Select / Shape Photo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => addEditElement("whiteout")}
                      className="inline-flex items-center gap-1 rounded-xl border border-border bg-secondary hover:bg-secondary/80 px-3 py-1.5 text-xs font-bold text-foreground cursor-pointer"
                    >
                      <Eraser className="h-3.5 w-3.5" />
                      <span>+ Whiteout Box</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => editImageInputRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-xl border border-border bg-secondary hover:bg-secondary/80 px-3 py-1.5 text-xs font-bold text-foreground cursor-pointer"
                    >
                      <ImageIcon className="h-3.5 w-3.5 text-[#ff5500]" />
                      <span>+ Image</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={processing}
                      onClick={handleProcess}
                      className="inline-flex items-center gap-2 rounded-2xl bg-[#ff5500] hover:bg-[#e04b00] disabled:opacity-50 text-white px-5 py-2.5 text-xs sm:text-sm font-black shadow-lg shadow-[#ff5500]/25 cursor-pointer"
                    >
                      <Check className="h-4 w-4 stroke-[3]" />
                      <span>Save &amp; Export PDF ({editEdits.length})</span>
                    </button>
                  </div>
                </div>

                <div className="w-full overflow-auto custom-scrollbar rounded-3xl border-2 border-border bg-[#0a0a0a]/5 dark:bg-[#0a0a0a]/40 p-4 sm:p-8 flex justify-center min-h-[700px] shadow-inner">
                  {editIsLoadingPage ? (
                    <div className="flex flex-col items-center justify-center py-32 space-y-3">
                      <Loader2 className="h-8 w-8 text-[#ff5500] animate-spin" />
                      <span className="text-sm font-bold text-muted-foreground">Rendering High-Resolution Page...</span>
                    </div>
                  ) : editPageImageUrl ? (
                    renderEditorCanvas(false)
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="rounded-3xl border border-border bg-card p-8 text-center space-y-3">
                <p className="text-sm font-bold text-muted-foreground">
                  Full-Screen PDF Editor Studio is active.
                </p>
                <button
                  type="button"
                  onClick={() => setEditIsFullscreen(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#ff5500] hover:bg-[#e04b00] text-white px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  <Maximize2 className="h-4 w-4" />
                  <span>Return to Full Screen Studio</span>
                </button>
              </div>
            )}

            {/* FULL-SCREEN DEDICATED PDF EDITOR STUDIO PORTAL (WHITE, ORANGE & BLACK THEME) */}
            <PdfStudioPortal {...pdfWorkspaceScope} />
          </>
        ) : isAnnotateTool && activeFile ? (
          /* DEDICATED FULL-SCREEN ANNOTATE PDF STUDIO */
          <>
            {annotateIsFullscreen && (
              <AnnotatePdfStudio
                file={activeFile}
                annotations={annotateItems}
                setAnnotations={setAnnotateItems}
                processing={processing}
                onExportAnnotatedPdf={handleProcess}
                onQuickDownloadAnnotatedPdf={handleQuickDownloadAnnotatedPdf}
                onUploadNewPdf={() => fileInputRef.current?.click()}
                onClose={() => setAnnotateIsFullscreen(false)}
              />
            )}

            <div className="flex flex-col items-center justify-center text-center rounded-3xl border border-border bg-card/70 p-10 sm:p-14 shadow-lg my-6">
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-[#ff5500] text-white shadow-xl mb-5">
                <FileText className="h-10 w-10" />
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-foreground">
                Annotate PDF Studio
              </h2>
              <p className="mt-2 max-w-lg text-sm text-muted-foreground">
                Editing <span className="font-bold text-foreground">{activeFile.name}</span>
                {activeFile.pageCount ? ` (${activeFile.pageCount} page${activeFile.pageCount === 1 ? "" : "s"})` : ""} ·{" "}
                <span className="font-bold text-[#ff5500]">{annotateItems.length}</span> annotation
                {annotateItems.length === 1 ? "" : "s"} added.
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setAnnotateIsFullscreen(true)}
                  className="inline-flex items-center gap-2.5 rounded-full bg-[#ff5500] hover:bg-[#e04b00] px-7 py-3.5 text-sm font-extrabold text-white shadow-xl hover:scale-105 transition-all cursor-pointer"
                >
                  <Maximize2 className="h-4 w-4" />
                  <span>Open Full-Screen Annotator</span>
                </button>
                <button
                  type="button"
                  disabled={processing}
                  onClick={handleProcess}
                  className="inline-flex items-center gap-2 rounded-full bg-[#0a0a0a] hover:bg-[#1f1f1f] text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200 px-6 py-3.5 text-sm font-extrabold shadow-lg transition-all cursor-pointer disabled:opacity-50"
                >
                  {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4 stroke-[2.5]" />}
                  <span>Save &amp; Export PDF ({annotateItems.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary hover:bg-secondary/80 px-5 py-3.5 text-sm font-bold text-foreground transition-all cursor-pointer"
                >
                  <Upload className="h-4 w-4 text-[#ff5500]" />
                  <span>Change PDF</span>
                </button>
              </div>
            </div>
          </>
        ) : isFillPdfTool && activeFile ? (
          /* DEDICATED FULL-SCREEN FILL OUT PDF STUDIO (AUTO-DETECT ACROFORM FIELDS + TEXT + SIGN + IMAGE + SHAPES) */
          <>
            {fillPdfIsFullscreen && (
              <FillOutPdfStudio
                file={activeFile}
                processing={processing}
                onDone={handleDoneFillPdf}
                onQuickSave={handleQuickSaveFilledPdf}
                onUploadNewPdf={() => fileInputRef.current?.click()}
                onClose={() => setFillPdfIsFullscreen(false)}
              />
            )}

            <div className="flex flex-col items-center justify-center text-center rounded-3xl border border-border bg-card/70 p-10 sm:p-14 shadow-lg my-6">
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-[#ff5500] text-white shadow-xl mb-5">
                <FileText className="h-10 w-10" />
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-foreground">
                Fill Out PDF Studio
              </h2>
              <p className="mt-2 max-w-lg text-sm text-muted-foreground">
                Ready to fill <span className="font-bold text-foreground">{activeFile.name}</span>
                {activeFile.pageCount ? ` (${activeFile.pageCount} page${activeFile.pageCount === 1 ? "" : "s"})` : ""} — automatically detects editable form fields, plus add text, signatures, images, checkmarks, and shapes.
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setFillPdfIsFullscreen(true)}
                  className="inline-flex items-center gap-2.5 rounded-full bg-[#ff5500] hover:bg-[#e04b00] px-7 py-3.5 text-sm font-extrabold text-white shadow-xl hover:scale-105 transition-all cursor-pointer"
                >
                  <Maximize2 className="h-4 w-4" />
                  <span>Open Full-Screen Form Filler</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary hover:bg-secondary/80 px-5 py-3.5 text-sm font-bold text-foreground transition-all cursor-pointer"
                >
                  <Upload className="h-4 w-4 text-[#ff5500]" />
                  <span>Change PDF</span>
                </button>
              </div>
            </div>
          </>
        ) : isBookmarkTool && activeFile ? (
          /* DEDICATED FULL-SCREEN BOOKMARK PDF STUDIO (ISO /OUTLINES + CLICKABLE TOC + AUTO-DETECT HEADINGS + EDITOR) */
          <>
            {bookmarkIsFullscreen && (
              <BookmarkPdfStudio
                file={activeFile}
                processing={processing}
                onDownloadNow={handleQuickDownloadBookmarkedPdf}
                onExportAndFinish={handleFinishBookmarkedPdf}
                onUploadNewPdf={() => fileInputRef.current?.click()}
                onClose={() => setBookmarkIsFullscreen(false)}
              />
            )}

            <div className="flex flex-col items-center justify-center text-center rounded-3xl border border-border bg-card/70 p-10 sm:p-14 shadow-lg my-6">
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-[#ff5500] text-white shadow-xl mb-5">
                <FileText className="h-10 w-10" />
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-foreground">
                Bookmark PDF Studio
              </h2>
              <p className="mt-2 max-w-lg text-sm text-muted-foreground">
                Editing <span className="font-bold text-foreground">{activeFile.name}</span>
                {activeFile.pageCount ? ` (${activeFile.pageCount} page${activeFile.pageCount === 1 ? "" : "s"})` : ""} — add nested bookmarks, auto-detect headings, generate a clickable Table of Contents page, and annotate pages.
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setBookmarkIsFullscreen(true)}
                  className="inline-flex items-center gap-2.5 rounded-full bg-[#ff5500] hover:bg-[#e04b00] px-7 py-3.5 text-sm font-extrabold text-white shadow-xl hover:scale-105 transition-all cursor-pointer"
                >
                  <Maximize2 className="h-4 w-4" />
                  <span>Open Full-Screen Bookmark Studio</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary hover:bg-secondary/80 px-5 py-3.5 text-sm font-bold text-foreground transition-all cursor-pointer"
                >
                  <Upload className="h-4 w-4 text-[#ff5500]" />
                  <span>Change PDF</span>
                </button>
              </div>
            </div>
          </>
        ) : isInvoiceTool ? (
          <RefrensInvoiceStudio
            tool={tool}
            invoiceData={invoiceData}
            setInvoiceData={setInvoiceData}
            processing={processing}
            handleProcess={handleProcess}
          />
        ) : isPdfInvoiceToEInvoiceTool ? (
          <PdfToEInvoiceStudio
            tool={tool}
            files={files}
            setFiles={setFiles}
            activeFile={activeFile}
            fileInputRef={fileInputRef}
            invoiceData={invoiceData}
            setInvoiceData={setInvoiceData}
            processing={processing}
            handleProcess={handleProcess}
            setPreviewModalItem={setPreviewModalItem}
          />
        ) : (
          <PdfActiveWorkspaceGrid {...pdfWorkspaceScope} />
        )
      )}

      {/* 3. PROCESSED COMPLETION VIEW (Full-Page Animated Studio Layout) */}
      <PdfCompletedView {...pdfWorkspaceScope} />

      {/* Standalone Fullscreen Large PDF Viewer Modal */}
      {previewModalItem && (
        <PdfPreviewViewer
          buffer={previewModalItem.buffer}
          fileName={previewModalItem.name}
          fileSize={previewModalItem.size}
          initialFullscreen={true}
          onClose={() => setPreviewModalItem(null)}
        />
      )}
    </div>
  );
}
