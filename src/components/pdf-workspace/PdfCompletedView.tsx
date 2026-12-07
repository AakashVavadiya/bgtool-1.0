// Completed PDF output studio preview, download/print actions, and follow-up workflow cards.
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Download, Check, RefreshCw, Lock, Eye, Scissors, Maximize2, Copy, Split, Printer, ExternalLink, ShieldCheck, Archive, FileText, Code2, CheckCircle2, Columns2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { PdfPreviewViewer } from "@/components/PdfPreviewViewer";
import { XmlCodeEditorViewer } from "@/components/pdf-workspace/XmlCodeEditorViewer";
import { SpreadsheetPreviewViewer } from "@/components/pdf-workspace/SpreadsheetPreviewViewer";
import type { PdfConversionResult } from "@/lib/pdf-converters";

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

// Helper: Format bytes to human readable string
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}


export function PdfCompletedView(props: any) {
  const {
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
    isCompressTool,
    isPdfInvoiceToEInvoiceTool,
    resultXmlText,
    handleDownload,
    handleDownloadBatchItem,
    batchResults = [],
    activeBatchResultIndex = 0,
    setActiveBatchResultIndex,
    handlePrint,
    handleOpenInNewTab,
    copyShareLink,
    conversionResult = null,
    setConversionResult,
    ocrExtractedText = "",
    setOcrExtractedText,
    repairReport = null,
    setRepairReport,
  } = props;

  const [htmlViewMode, setHtmlViewMode] = useState<"rendered" | "source">("rendered");
  const [copiedContent, setCopiedContent] = useState(false);
  const [eInvoiceOutputTab, setEInvoiceOutputTab] = useState<"split" | "pdf" | "xml">("split");
  const [editableXml, setEditableXml] = useState<string>(resultXmlText || "");
  const [isXmlFullEditorOpen, setIsXmlFullEditorOpen] = useState<boolean>(false);
  const pdfCardWrapperRef = useRef<HTMLDivElement>(null);
  const [syncedPdfCardHeight, setSyncedPdfCardHeight] = useState<number>(380);

  useEffect(() => {
    setEditableXml(resultXmlText || "");
  }, [resultXmlText]);

  // Keep XML card height matched pixel-for-pixel to the PDF preview card in Split View
  useEffect(() => {
    if (eInvoiceOutputTab !== "split") return;
    const el = pdfCardWrapperRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const sync = () => {
      const h = Math.round(el.getBoundingClientRect().height);
      if (h >= 240 && h <= 900) {
        setSyncedPdfCardHeight(h);
      }
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, [eInvoiceOutputTab, resultBuffer, resultXmlText]);

  const conv = conversionResult as PdfConversionResult | null;
  const previewKind = conv?.previewKind || "pdf";
  const isPdfPreview = previewKind === "pdf";

  const isBatchMode = Array.isArray(batchResults) && batchResults.length > 1;
  const activeBatchItem = isBatchMode
    ? batchResults[activeBatchResultIndex] || batchResults[0]
    : null;
  const previewBuffer = isBatchMode ? activeBatchItem?.buffer : resultBuffer;
  const previewName = isBatchMode ? activeBatchItem?.name || resultFileName : resultFileName;
  const previewSize = isBatchMode ? activeBatchItem?.size || resultSize : resultSize;
  const activeImageUrl = isBatchMode
    ? activeBatchItem?.previewDataUrl || conv?.previewImageUrl
    : conv?.previewImageUrl;
  const itemExtLabel = (activeBatchItem?.extension || conv?.extension || "PDF").toUpperCase();
  const canBrowserOpen = isPdfPreview || previewKind === "html" || previewKind === "text" || (previewKind === "image" && conv?.extension !== "tiff" && !isBatchMode);

  const hasDualEInvoiceOutput = Boolean(isPdfPreview && previewBuffer && editableXml);
  const xmlFileName =
    !previewBuffer && resultFileName && /\.xml$/i.test(resultFileName)
      ? resultFileName
      : "factur-x.xml";
  const xmlSizeBytes = editableXml ? new Blob([editableXml]).size : 0;

  const handleDownloadXml = (xmlPayload?: string) => {
    const content = typeof xmlPayload === "string" ? xmlPayload : editableXml;
    if (!content) return;
    const xmlBlob = new Blob([content], { type: "application/xml;charset=utf-8" });
    const url = URL.createObjectURL(xmlBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = xmlFileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  const handleCopyPreviewText = () => {
    const textToCopy = previewKind === "html" ? conv?.previewHtml || conv?.previewText || "" : conv?.previewText || "";
    if (!textToCopy) return;
    navigator.clipboard.writeText(textToCopy);
    setCopiedContent(true);
    setTimeout(() => setCopiedContent(false), 2000);
  };

  return (
    <>
      {hasProcessed && (
        <div className="w-full max-w-[1600px] mx-auto animate-in fade-in-50 slide-in-from-bottom-6 duration-300">
          {/* Main 2-Column Responsive Studio Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 8 Columns: Live Expansive Document Studio Previewer */}
            <div className="lg:col-span-8 xl:col-span-8 flex flex-col gap-3">
              {/* Top Preview Header Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <Eye className="h-4 w-4 text-emerald-500" />
                  <span className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                    {hasDualEInvoiceOutput
                      ? "Dual E-Invoice Output Studio (PDF + XML)"
                      : editableXml && !previewBuffer
                        ? "E-Invoice XML Code Studio"
                        : conv
                          ? `${conv.formatLabel} Studio Preview`
                          : "High-Resolution Document Studio Preview"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground flex-wrap">
                  {hasDualEInvoiceOutput ? (
                    <div className="inline-flex items-center rounded-xl border border-border bg-secondary/60 p-0.5">
                      {(
                        [
                          { id: "split", label: "Split View", Icon: Columns2 },
                          { id: "pdf", label: "1. PDF", Icon: FileText },
                          { id: "xml", label: "2. XML Code", Icon: Code2 },
                        ] as const
                      ).map(({ id, label, Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setEInvoiceOutputTab(id)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition cursor-pointer ${
                            eInvoiceOutputTab === id
                              ? "bg-[#ff5500] text-white shadow-xs"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    isPdfPreview &&
                    previewBuffer && (
                      <>
                        <span className="hidden sm:inline">Use zoom &amp; thumbnail strip below</span>
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewModalItem({
                              buffer: previewBuffer,
                              name: previewName,
                              size: previewSize,
                            });
                          }}
                          className="inline-flex items-center gap-1 text-accent font-bold hover:underline cursor-pointer"
                        >
                          <Maximize2 className="h-3.5 w-3.5" />
                          <span>Fullscreen</span>
                        </button>
                      </>
                    )
                  )}
                  {previewKind === "html" && (
                    <div className="inline-flex items-center rounded-xl border border-border bg-secondary/50 p-0.5">
                      <button
                        type="button"
                        onClick={() => setHtmlViewMode("rendered")}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer transition-all ${
                          htmlViewMode === "rendered" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        Live Web Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => setHtmlViewMode("source")}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer transition-all ${
                          htmlViewMode === "source" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        HTML Source
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* 0. DUAL E-INVOICE OUTPUT STUDIO (Properly Aligned Output 1: PDF + Output 2: Colored VS Code XML) */}
              {hasDualEInvoiceOutput && (
                <div
                  className={
                    eInvoiceOutputTab === "split"
                      ? "grid grid-cols-1 xl:grid-cols-2 gap-4 items-start"
                      : "w-full"
                  }
                >
                  {(eInvoiceOutputTab === "split" || eInvoiceOutputTab === "pdf") && (
                    <div className="flex flex-col gap-2 min-w-0">
                      <div className="flex items-center justify-between rounded-2xl border border-border bg-card px-3.5 py-2 shadow-2xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.5 text-[10px] font-black uppercase shrink-0">
                            Output 1 · PDF
                          </span>
                          <span className="text-xs font-extrabold text-foreground truncate" title={previewName}>
                            {previewName}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewModalItem({
                              buffer: previewBuffer,
                              name: previewName,
                              size: previewSize,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-border bg-secondary/60 hover:bg-secondary px-2 py-1 text-[11px] font-bold text-foreground cursor-pointer shrink-0"
                        >
                          <Maximize2 className="h-3 w-3 text-[#ff5500]" />
                          <span>Full View</span>
                        </button>
                      </div>
                      <div ref={pdfCardWrapperRef}>
                        <PdfPreviewViewer
                          key={`${previewName}-${eInvoiceOutputTab}`}
                          buffer={previewBuffer}
                          fileName={previewName}
                          fileSize={previewSize}
                          compact={eInvoiceOutputTab === "split"}
                          className="w-full shadow-xl"
                        />
                      </div>
                    </div>
                  )}

                  {(eInvoiceOutputTab === "split" || eInvoiceOutputTab === "xml") && (
                    <div className="flex flex-col gap-2 min-w-0">
                      <div className="flex items-center justify-between rounded-2xl border border-border bg-card px-3.5 py-2 shadow-2xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="rounded-md bg-[#ff5500]/15 text-[#ff5500] px-1.5 py-0.5 text-[10px] font-black uppercase shrink-0">
                            Output 2 · XML
                          </span>
                          <span className="text-xs font-extrabold text-foreground truncate" title={xmlFileName}>
                            {xmlFileName}
                          </span>
                        </div>
                        <span className="text-[10.5px] font-mono font-bold text-muted-foreground shrink-0">
                          {formatBytes(xmlSizeBytes)}
                        </span>
                      </div>
                      <XmlCodeEditorViewer
                        xml={editableXml}
                        onChange={setEditableXml}
                        fileName={xmlFileName}
                        subtitle="EN 16931 / ZUGFeRD XML"
                        onDownloadXml={handleDownloadXml}
                        fixedOuterHeightPx={eInvoiceOutputTab === "split" ? syncedPdfCardHeight : undefined}
                        inlineHeightClass="h-[540px] max-h-[540px]"
                        isFullscreenOpen={isXmlFullEditorOpen}
                        onFullscreenOpenChange={setIsXmlFullEditorOpen}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* 1. Standard Single PDF / PDF/A Preview */}
              {!hasDualEInvoiceOutput && isPdfPreview && previewBuffer && (
                <PdfPreviewViewer
                  key={previewName}
                  buffer={previewBuffer}
                  fileName={previewName}
                  fileSize={previewSize}
                  compact={false}
                  className="w-full shadow-xl"
                />
              )}

              {/* 1A. Forensic Repair Report Card (shown below Repaired PDF Preview) */}
              {repairReport && (
                <div className="rounded-3xl border border-emerald-500/30 bg-card p-5 sm:p-6 shadow-lg space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4.5 w-4.5 text-emerald-500" />
                      <span className="text-xs font-black uppercase tracking-wider text-foreground">
                        PDF Repair Report
                      </span>
                    </div>
                    <span className="rounded-full bg-[#ff5500]/12 border border-[#ff5500]/30 px-2.5 py-0.5 text-[10px] font-black text-[#ff5500]">
                      {repairReport.strategyLabel}
                    </span>
                  </div>
                  <ul className="space-y-1.5">
                    {(repairReport.actionsPerformed || []).map((act: string, i: number) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-foreground">
                        <Check className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5 stroke-[3]" />
                        <span>{act}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* 1B. Extracted OCR Text Panel (shown below Searchable PDF Preview after PDF OCR) */}
              {ocrExtractedText && (
                <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-lg space-y-3 overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-[#ff5500]" />
                      <span className="text-xs font-black uppercase tracking-wider text-foreground">
                        Extracted OCR Text (Searchable Layer Embedded in PDF)
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(ocrExtractedText);
                          setCopiedContent(true);
                          setTimeout(() => setCopiedContent(false), 2000);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-secondary hover:bg-secondary/80 px-3 py-1.5 text-xs font-bold text-foreground cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>{copiedContent ? "Copied!" : "Copy Text"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const txtBlob = new Blob([ocrExtractedText], { type: "text/plain;charset=utf-8" });
                          const url = URL.createObjectURL(txtBlob);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = `${(resultFileName || "ocr_result").replace(/\.pdf$/i, "")}.txt`;
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff5500] hover:bg-[#e04b00] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download TXT</span>
                      </button>
                    </div>
                  </div>
                  <pre className="max-h-[360px] overflow-auto font-mono text-xs leading-relaxed text-foreground whitespace-pre-wrap break-words custom-scrollbar bg-secondary/25 rounded-2xl p-4">
                    {ocrExtractedText}
                  </pre>
                </div>
              )}

              {/* 2. Image / Vector Preview (PNG, SVG, TIFF) */}
              {previewKind === "image" && (
                <div className="rounded-3xl border border-border bg-card shadow-xl overflow-hidden">
                  <div className="flex items-center justify-between border-b border-border/80 bg-secondary/35 px-4 py-3">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-foreground truncate">{previewName}</p>
                      <p className="text-[11px] font-mono text-muted-foreground">
                        {formatBytes(previewSize)}
                        {conv?.summaryStats?.dpi ? ` • ${conv.summaryStats.dpi} DPI` : ""}
                        {conv?.summaryStats?.mode ? ` • ${conv.summaryStats.mode}` : ""}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#ff5500]/15 border border-[#ff5500]/30 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[#ff5500]">
                      {itemExtLabel}
                    </span>
                  </div>
                  <div
                    className="p-5 sm:p-8 flex items-center justify-center min-h-[420px] max-h-[700px] overflow-auto"
                    style={{
                      backgroundImage:
                        "linear-gradient(45deg, rgba(148,163,184,0.12) 25%, transparent 25%), linear-gradient(-45deg, rgba(148,163,184,0.12) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(148,163,184,0.12) 75%), linear-gradient(-45deg, transparent 75%, rgba(148,163,184,0.12) 75%)",
                      backgroundSize: "18px 18px",
                      backgroundPosition: "0 0, 0 9px, 9px -9px, -9px 0px",
                    }}
                  >
                    {activeImageUrl ? (
                      <img
                        src={activeImageUrl}
                        alt={previewName}
                        className="max-w-full max-h-[620px] object-contain rounded-xl shadow-2xl border border-border/70 bg-white"
                      />
                    ) : (
                      <div className="text-center text-xs text-muted-foreground">
                        Image ready to download ({previewName})
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 3. HTML Live Preview + Source Code */}
              {previewKind === "html" && conv && (
                <div className="rounded-3xl border border-border bg-card shadow-xl overflow-hidden">
                  <div className="flex items-center justify-between border-b border-border/80 bg-secondary/35 px-4 py-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <Code2 className="h-4 w-4 text-[#ff5500] shrink-0" />
                      <span className="text-xs font-extrabold text-foreground truncate">{resultFileName}</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyPreviewText}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-foreground text-background hover:bg-[#ff5500] hover:text-white px-3 py-1.5 text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>{copiedContent ? "Copied HTML!" : "Copy HTML"}</span>
                    </button>
                  </div>
                  {htmlViewMode === "rendered" ? (
                    <iframe
                      title="Converted HTML Preview"
                      srcDoc={conv.previewHtml || ""}
                      sandbox=""
                      className="w-full h-[600px] bg-white border-0"
                    />
                  ) : (
                    <pre className="max-h-[600px] overflow-auto bg-slate-950 text-emerald-300/95 p-5 font-mono text-xs leading-relaxed custom-scrollbar">
                      {conv.previewHtml || conv.previewText || ""}
                    </pre>
                  )}
                </div>
              )}

              {/* 4. Text / Markdown / RTF Live Viewer */}
              {previewKind === "text" && conv && (
                <div className="rounded-3xl border border-border bg-card shadow-xl overflow-hidden">
                  <div className="flex items-center justify-between border-b border-border/80 bg-secondary/35 px-4 py-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="h-4 w-4 text-[#ff5500] shrink-0" />
                      <span className="text-xs font-extrabold text-foreground truncate">{resultFileName}</span>
                      {conv.summaryStats?.words !== undefined && (
                        <span className="rounded-md bg-secondary px-2 py-0.5 text-[10px] font-mono font-bold text-muted-foreground">
                          {conv.summaryStats.words.toLocaleString()} words
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyPreviewText}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-foreground text-background hover:bg-[#ff5500] hover:text-white px-3 py-1.5 text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>{copiedContent ? "Copied!" : "Copy Text"}</span>
                    </button>
                  </div>
                  <pre className="max-h-[600px] overflow-auto p-5 sm:p-6 font-mono text-xs leading-relaxed text-foreground whitespace-pre-wrap break-words custom-scrollbar bg-background/60">
                    {conv.previewText || "(Empty output)"}
                  </pre>
                </div>
              )}

              {/* 5. Office / OpenDocument / EPUB Studio Summary & Extracted Content Preview */}
              {previewKind === "office-summary" && conv && (
                <div className="rounded-3xl border border-border bg-card shadow-xl overflow-hidden">
                  <div className="border-b border-border/80 bg-gradient-to-r from-[#ff5500]/10 via-card to-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#ff5500] text-white font-black text-xs uppercase shadow-md shadow-[#ff5500]/25">
                        .{conv.extension}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                          <span className="text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                            Spec-Valid {conv.formatLabel} Ready
                          </span>
                        </div>
                        <h4 className="font-display text-base font-extrabold text-foreground truncate mt-0.5">
                          {resultFileName}
                        </h4>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <span className="rounded-xl border border-border bg-background px-3 py-1.5 text-[11px] font-bold text-foreground">
                        {resultPageCount} {resultPageCount === 1 ? "Page" : "Pages"}
                      </span>
                      {conv.summaryStats?.sheets !== undefined && (
                        <span className="rounded-xl border border-border bg-background px-3 py-1.5 text-[11px] font-bold text-foreground">
                          {conv.summaryStats.sheets} {conv.summaryStats.sheets === 1 ? "Sheet" : "Sheets"}
                        </span>
                      )}
                      {conv.summaryStats?.slides !== undefined && (
                        <span className="rounded-xl border border-border bg-background px-3 py-1.5 text-[11px] font-bold text-foreground">
                          {conv.summaryStats.slides} {conv.summaryStats.slides === 1 ? "Slide" : "Slides"}
                        </span>
                      )}
                      {conv.summaryStats?.words !== undefined && conv.summaryStats.words > 0 && (
                        <span className="rounded-xl border border-border bg-background px-3 py-1.5 text-[11px] font-bold text-foreground">
                          {conv.summaryStats.words.toLocaleString()} Words
                        </span>
                      )}
                      {conv.summaryStats?.mode && (
                        <span className="rounded-xl border border-[#ff5500]/30 bg-[#ff5500]/10 px-3 py-1.5 text-[11px] font-bold text-[#ff5500]">
                          {conv.summaryStats.mode}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="p-4 sm:p-5 space-y-3">
                    {conv.previewSheets && conv.previewSheets.length > 0 ? (
                      <SpreadsheetPreviewViewer
                        sheets={conv.previewSheets}
                        fileName={resultFileName}
                      />
                    ) : (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                            Converted Content Preview
                          </span>
                          {conv.previewText && (
                            <button
                              type="button"
                              onClick={handleCopyPreviewText}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#ff5500] hover:underline cursor-pointer"
                            >
                              <Copy className="h-3 w-3" />
                              <span>{copiedContent ? "Copied!" : "Copy Preview"}</span>
                            </button>
                          )}
                        </div>
                        <pre className="max-h-[460px] overflow-auto rounded-2xl border border-border/70 bg-secondary/25 p-4 font-mono text-xs leading-relaxed text-foreground whitespace-pre-wrap break-words custom-scrollbar">
                          {conv.previewText || `Your ${conv.formatLabel} file has been generated and is ready to download.`}
                        </pre>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* 6. Standalone E-Invoice XML VS Code Viewer (when XML-only output without PDF) */}
              {editableXml && !hasDualEInvoiceOutput && (
                <XmlCodeEditorViewer
                  xml={editableXml}
                  onChange={setEditableXml}
                  fileName={xmlFileName}
                  subtitle="EN 16931 / XRechnung / UBL XML"
                  onDownloadXml={handleDownloadXml}
                  inlineHeightClass="h-[580px]"
                  isFullscreenOpen={isXmlFullEditorOpen}
                  onFullscreenOpenChange={setIsXmlFullEditorOpen}
                />
              )}
            </div>

            {/* Right 4 Columns: Command Panel & Smart Next Actions */}
            <div className="lg:col-span-4 xl:col-span-4 space-y-4">
              {/* Card 1: Action Center & Document Details */}
              <div className="rounded-3xl border border-border/80 bg-card p-5 sm:p-6 shadow-lg space-y-4">
                <div className="flex items-start gap-3.5 pb-4 border-b border-border/80">
                  <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-md shadow-emerald-500/25 ring-4 ring-emerald-500/15">
                    <Check className="h-6 w-6 stroke-[3]" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        Process Complete
                      </span>
                    </div>
                    <h3 className="font-display text-sm sm:text-base font-extrabold text-foreground truncate" title={resultFileName}>
                      {resultFileName}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-muted-foreground">
                      <span>
                        {resultPageCount} {resultPageCount === 1 ? "Page" : "Pages"}
                      </span>
                      <span>•</span>
                      {isCompressTool && originalTotalSize > 0 ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                          {formatBytes(resultSize)}
                          {originalTotalSize > resultSize && (
                            <span className="ml-1 text-[10px] rounded bg-emerald-500/15 px-1 py-0.2">
                              -{Math.max(0, Math.round(((originalTotalSize - resultSize) / originalTotalSize) * 100))}%
                            </span>
                          )}
                        </span>
                      ) : (
                        <span className="font-bold text-foreground">{formatBytes(resultSize)}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {/* Primary Download */}
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="w-full flex items-center justify-between rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-3.5 font-black text-sm shadow-lg shadow-emerald-600/25 hover:shadow-emerald-600/40 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      {isBatchMode ? <Archive className="h-4 w-4" /> : <Download className="h-4 w-4" />}
                      <span>
                        {isBatchMode
                          ? `Download All as ZIP (${batchResults.length} ${itemExtLabel}s)`
                          : conv
                            ? `Download ${conv.extension === "pdf" ? "PDF/A" : conv.extension.toUpperCase()}`
                            : isPdfInvoiceToEInvoiceTool
                              ? resultBuffer
                                ? "Download ZUGFeRD Hybrid PDF"
                                : "Download E-Invoice XML"
                              : "Download PDF"}
                      </span>
                    </div>
                    <span className="font-mono text-xs opacity-90">{formatBytes(resultSize)}</span>
                  </button>

                  {/* Output 2: Dedicated E-Invoice XML Download + Full VS Code Editor Launch */}
                  {editableXml && (
                    <div className="rounded-2xl border border-[#ff5500]/30 bg-[#ff5500]/6 p-3 space-y-2">
                      <div className="flex items-center justify-between text-[10.5px] font-black uppercase tracking-wider text-[#ff5500]">
                        <span className="inline-flex items-center gap-1">
                          <Code2 className="h-3.5 w-3.5" />
                          <span>{hasDualEInvoiceOutput ? "Output 2 · E-Invoice XML" : "XML Code Editor"}</span>
                        </span>
                        <span className="font-mono">{formatBytes(xmlSizeBytes)}</span>
                      </div>

                      {hasDualEInvoiceOutput && (
                        <button
                          type="button"
                          onClick={() => handleDownloadXml()}
                          className="w-full flex items-center justify-between rounded-xl bg-[#ff5500] hover:bg-[#e04b00] text-white px-4 py-2.5 text-xs font-extrabold shadow-md shadow-[#ff5500]/20 transition cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2">
                            <Download className="h-3.5 w-3.5" />
                            <span>Download {xmlFileName}</span>
                          </span>
                          <span className="font-mono text-[11px] opacity-90">XML</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          if (hasDualEInvoiceOutput && eInvoiceOutputTab === "pdf") {
                            setEInvoiceOutputTab("xml");
                          }
                          setIsXmlFullEditorOpen(true);
                        }}
                        className="w-full flex items-center justify-between rounded-xl border border-border bg-card hover:border-[#ff5500] hover:text-[#ff5500] px-4 py-2.5 text-xs font-extrabold text-foreground transition cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Maximize2 className="h-3.5 w-3.5 text-[#ff5500]" />
                          <span>Open XML in Full Editor</span>
                        </span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  {/* Individual Files List in Batch Mode */}
                  {isBatchMode && (
                    <div className="rounded-2xl border border-border bg-secondary/35 p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                          Individual Files ({batchResults.length})
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          Click to preview or download
                        </span>
                      </div>
                      <div className="space-y-1.5 max-h-52 overflow-y-auto custom-scrollbar pr-1">
                        {batchResults.map((item: any, idx: number) => {
                          const isViewing = idx === activeBatchResultIndex;
                          const badgeExt = (item.extension || itemExtLabel || "PDF").toUpperCase();
                          return (
                            <div
                              key={item.id}
                              onClick={() => setActiveBatchResultIndex && setActiveBatchResultIndex(idx)}
                              className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 cursor-pointer transition-all ${
                                isViewing
                                  ? "border-[#ff5500]/50 bg-[#ff5500]/5"
                                  : "border-border/70 bg-card hover:border-foreground/30"
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-foreground truncate" title={item.name}>
                                  {item.name}
                                </p>
                                <p className="text-[10px] font-mono text-muted-foreground">
                                  {item.pageCount} {item.pageCount === 1 ? "page" : "pages"} • {formatBytes(item.size)}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDownloadBatchItem && handleDownloadBatchItem(idx);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-foreground text-background hover:bg-[#ff5500] hover:text-white px-2.5 py-1.5 text-[10px] font-extrabold shrink-0 cursor-pointer transition-colors"
                                title={`Download ${item.name}`}
                              >
                                <Download className="h-3 w-3" />
                                <span>{badgeExt}</span>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Print Document (when browser-printable) */}
                  {isPdfPreview && (
                    <button
                      type="button"
                      onClick={handlePrint}
                      className="w-full flex items-center justify-between rounded-2xl border border-border bg-secondary/50 hover:bg-secondary px-5 py-3 text-xs font-bold text-foreground transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Printer className="h-4 w-4 text-muted-foreground" />
                        <span>Print Document</span>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                    </button>
                  )}

                  {/* Open in New Tab (when browser-previewable) */}
                  {canBrowserOpen && (
                    <button
                      type="button"
                      onClick={handleOpenInNewTab}
                      className="w-full flex items-center justify-between rounded-2xl border border-border bg-secondary/50 hover:bg-secondary px-5 py-3 text-xs font-bold text-foreground transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <ExternalLink className="h-4 w-4 text-muted-foreground" />
                        <span>Open in Browser Tab</span>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                    </button>
                  )}

                  {/* Share Link */}
                  <button
                    type="button"
                    onClick={copyShareLink}
                    className="w-full flex items-center justify-between rounded-2xl border border-border bg-secondary/50 hover:bg-secondary px-5 py-3 text-xs font-bold text-foreground transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Copy className="h-4 w-4 text-muted-foreground" />
                      <span>{copiedLink ? "Link Copied to Clipboard!" : "Share Tool Link"}</span>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                </div>

                <div className="pt-2 border-t border-border">
                  {/* Process Another File */}
                  <button
                    type="button"
                    onClick={() => {
                      setHasProcessed(false);
                      setResultBlob(null);
                      setResultBuffer(null);
                      if (setConversionResult) setConversionResult(null);
                      if (setOcrExtractedText) setOcrExtractedText("");
                      if (setRepairReport) setRepairReport(null);
                    }}
                    className="w-full flex items-center justify-center gap-2 rounded-2xl border border-border/80 bg-card hover:bg-secondary/80 py-3 text-xs font-bold text-muted-foreground hover:text-foreground transition-all cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Process Another Document</span>
                  </button>
                </div>
              </div>

              {/* Card 2: Next Workflow Steps */}
              <div className="rounded-3xl border border-border/80 bg-card p-5 sm:p-6 shadow-lg space-y-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-extrabold text-foreground">
                    Continue With This File
                  </h3>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase">
                    Suggested
                  </span>
                </div>

                <div className="space-y-2">
                  <Link
                    to="/tools/$slug"
                    params={{ slug: "compress-pdf" }}
                    className="flex items-center justify-between p-3 rounded-2xl border border-border/60 bg-secondary/30 hover:bg-secondary hover:border-emerald-500/40 transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-muted text-foreground group-hover:bg-emerald-500/10 group-hover:text-emerald-500 transition-colors">
                        <Scissors className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-foreground group-hover:text-emerald-500 transition-colors">
                          Compress PDF
                        </div>
                        <div className="text-[10px] text-muted-foreground">Reduce size by up to 90%</div>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
                  </Link>

                  <Link
                    to="/tools/$slug"
                    params={{ slug: "protect-pdf" }}
                    className="flex items-center justify-between p-3 rounded-2xl border border-border/60 bg-secondary/30 hover:bg-secondary hover:border-emerald-500/40 transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-muted text-foreground group-hover:bg-emerald-500/10 group-hover:text-emerald-500 transition-colors">
                        <Lock className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-foreground group-hover:text-emerald-500 transition-colors">
                          Protect PDF
                        </div>
                        <div className="text-[10px] text-muted-foreground">Add password &amp; encryption</div>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
                  </Link>

                  <Link
                    to="/tools/$slug"
                    params={{ slug: "split-pdf" }}
                    className="flex items-center justify-between p-3 rounded-2xl border border-border/60 bg-secondary/30 hover:bg-secondary hover:border-emerald-500/40 transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-muted text-foreground group-hover:bg-emerald-500/10 group-hover:text-emerald-500 transition-colors">
                        <Split className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-foreground group-hover:text-emerald-500 transition-colors">
                          Split &amp; Extract
                        </div>
                        <div className="text-[10px] text-muted-foreground">Extract specific pages</div>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                </div>
              </div>

              {/* Card 3: Privacy Seal */}
              <div className="rounded-3xl border border-emerald-500/20 bg-emerald-500/5 p-4 sm:p-5 flex items-start gap-3.5 text-left">
                <ShieldCheck className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-xs font-bold text-foreground">
                      Enterprise-Grade Security &amp; Privacy
                    </h4>
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                      Professional &amp; Trust-Focused
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Your files and data are handled with security-focused safeguards. We prioritize your privacy and take measures to protect your information throughout the processing workflow.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
