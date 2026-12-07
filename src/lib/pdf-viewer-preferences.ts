// ISO 32000-1 PDF Viewer Preferences & Initial View Engine
// Inspects and writes real PDF Catalog entries:
// - /PageLayout (SinglePage, OneColumn, TwoPageLeft, TwoColumnLeft, TwoPageRight, TwoColumnRight)
// - /PageMode (UseNone, UseOutlines, UseThumbs, FullScreen, UseOC, UseAttachments)
// - /OpenAction (Destination Array for Initial Page & Default Magnification: /Fit, /FitH, /FitV, /XYZ)
// - /ViewerPreferences (HideToolbar, HideMenubar, HideWindowUI, FitWindow, CenterWindow, DisplayDocTitle,
//   Direction, NonFullScreenPageMode, PrintScaling, Duplex, PickTrayByPDFSize, NumCopies)
import {
  PDFArray,
  PDFBool,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNull,
  PDFNumber,
  PDFRef,
} from "pdf-lib";

export type PdfPageLayout =
  | "SinglePage"
  | "OneColumn"
  | "TwoPageLeft"
  | "TwoColumnLeft"
  | "TwoPageRight"
  | "TwoColumnRight";

export type PdfPageMode =
  | "UseNone"
  | "UseOutlines"
  | "UseThumbs"
  | "FullScreen"
  | "UseOC"
  | "UseAttachments";

export type PdfNonFullScreenMode = "UseNone" | "UseOutlines" | "UseThumbs" | "UseOC";

export type PdfInitialZoomMode =
  | "default"
  | "fit-page"
  | "fit-width"
  | "fit-height"
  | "actual-size"
  | "custom";

export type PdfReadingDirection = "L2R" | "R2L";
export type PdfPrintScaling = "AppDefault" | "None";
export type PdfDuplexMode =
  | "Default"
  | "Simplex"
  | "DuplexFlipShortEdge"
  | "DuplexFlipLongEdge";

export interface PdfViewerPreferencesOptions {
  // Initial View
  pageLayout: PdfPageLayout;
  pageMode: PdfPageMode;
  nonFullScreenPageMode: PdfNonFullScreenMode;
  initialPage: number; // 1-indexed
  zoomMode: PdfInitialZoomMode;
  customZoomPercent: number; // 25..400
  direction: PdfReadingDirection;

  // Window & Reader Chrome Flags
  hideToolbar: boolean;
  hideMenubar: boolean;
  hideWindowUI: boolean;
  fitWindow: boolean;
  centerWindow: boolean;
  displayDocTitle: boolean;
  /** Optional title metadata written when displayDocTitle is enabled and user enters a title */
  documentTitle: string;

  // Print Dialog Defaults
  printScaling: PdfPrintScaling;
  duplex: PdfDuplexMode;
  pickTrayByPDFSize: boolean;
  numCopies: number; // 1..99
}

export const DEFAULT_VIEWER_PREFERENCES: PdfViewerPreferencesOptions = {
  pageLayout: "OneColumn",
  pageMode: "UseNone",
  nonFullScreenPageMode: "UseNone",
  initialPage: 1,
  zoomMode: "fit-width",
  customZoomPercent: 100,
  direction: "L2R",

  hideToolbar: false,
  hideMenubar: false,
  hideWindowUI: false,
  fitWindow: false,
  centerWindow: false,
  displayDocTitle: true,
  documentTitle: "",

  printScaling: "AppDefault",
  duplex: "Default",
  pickTrayByPDFSize: false,
  numCopies: 1,
};

export interface ViewerPreferencesPreset {
  id: string;
  label: string;
  sub: string;
  patch: Partial<PdfViewerPreferencesOptions>;
}

export const VIEWER_PREFERENCES_PRESETS: ViewerPreferencesPreset[] = [
  {
    id: "standard",
    label: "Standard Reader",
    sub: "Continuous, Fit Width, Doc Title",
    patch: {
      pageLayout: "OneColumn",
      pageMode: "UseNone",
      zoomMode: "fit-width",
      direction: "L2R",
      hideToolbar: false,
      hideMenubar: false,
      hideWindowUI: false,
      fitWindow: false,
      centerWindow: false,
      displayDocTitle: true,
      printScaling: "AppDefault",
      duplex: "Default",
    },
  },
  {
    id: "book",
    label: "Book / Brochure",
    sub: "Cover + Facing Spreads, Thumbs",
    patch: {
      pageLayout: "TwoPageRight",
      pageMode: "UseThumbs",
      zoomMode: "fit-page",
      direction: "L2R",
      hideToolbar: false,
      hideMenubar: false,
      hideWindowUI: false,
      fitWindow: true,
      centerWindow: true,
      displayDocTitle: true,
      printScaling: "AppDefault",
      duplex: "DuplexFlipLongEdge",
    },
  },
  {
    id: "kiosk",
    label: "Fullscreen Deck",
    sub: "Fullscreen, Clean Chrome, Fit Page",
    patch: {
      pageLayout: "SinglePage",
      pageMode: "FullScreen",
      nonFullScreenPageMode: "UseNone",
      zoomMode: "fit-page",
      hideToolbar: true,
      hideMenubar: true,
      hideWindowUI: true,
      fitWindow: true,
      centerWindow: true,
      displayDocTitle: true,
    },
  },
  {
    id: "print",
    label: "Print-Ready 100%",
    sub: "No Scaling, Actual Size, Auto Tray",
    patch: {
      pageLayout: "SinglePage",
      pageMode: "UseNone",
      zoomMode: "actual-size",
      hideToolbar: false,
      hideMenubar: false,
      hideWindowUI: false,
      fitWindow: false,
      centerWindow: false,
      displayDocTitle: true,
      printScaling: "None",
      duplex: "Simplex",
      pickTrayByPDFSize: true,
      numCopies: 1,
    },
  },
];

export interface InspectedViewerPreferences {
  pageCount: number;
  hasExistingPreferences: boolean;
  existingTitle: string;
  options: PdfViewerPreferencesOptions;
}

function readName(val: unknown): string | null {
  if (val instanceof PDFName) return val.decodeText();
  return null;
}

function readBool(val: unknown, fallback = false): boolean {
  if (val instanceof PDFBool) return val.asBoolean();
  return fallback;
}

function readNumber(val: unknown, fallback: number): number {
  if (val instanceof PDFNumber) return val.asNumber();
  return fallback;
}

const VALID_LAYOUTS = new Set<PdfPageLayout>([
  "SinglePage",
  "OneColumn",
  "TwoPageLeft",
  "TwoColumnLeft",
  "TwoPageRight",
  "TwoColumnRight",
]);

const VALID_MODES = new Set<PdfPageMode>([
  "UseNone",
  "UseOutlines",
  "UseThumbs",
  "FullScreen",
  "UseOC",
  "UseAttachments",
]);

const VALID_NON_FS = new Set<PdfNonFullScreenMode>([
  "UseNone",
  "UseOutlines",
  "UseThumbs",
  "UseOC",
]);

const VALID_DUPLEX = new Set<PdfDuplexMode>([
  "Default",
  "Simplex",
  "DuplexFlipShortEdge",
  "DuplexFlipLongEdge",
]);

/**
 * Inspects an uploaded PDF's existing Catalog & /ViewerPreferences dictionary
 * so the UI displays and edits the document's true current settings.
 */
export async function inspectPdfViewerPreferences(
  buffer: ArrayBuffer
): Promise<InspectedViewerPreferences> {
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const pageCount = doc.getPageCount();
  const existingTitle = (doc.getTitle() || "").trim();

  const opts: PdfViewerPreferencesOptions = {
    ...DEFAULT_VIEWER_PREFERENCES,
    documentTitle: existingTitle,
  };

  let hasExistingPreferences = false;

  // 1. /PageLayout
  const layoutName = readName(doc.catalog.get(PDFName.of("PageLayout")));
  if (layoutName && VALID_LAYOUTS.has(layoutName as PdfPageLayout)) {
    opts.pageLayout = layoutName as PdfPageLayout;
    hasExistingPreferences = true;
  }

  // 2. /PageMode
  const modeName = readName(doc.catalog.get(PDFName.of("PageMode")));
  if (modeName && VALID_MODES.has(modeName as PdfPageMode)) {
    opts.pageMode = modeName as PdfPageMode;
    hasExistingPreferences = true;
  }

  // 3. /OpenAction Destination Array ([pageRef /Fit | /FitH | /FitV | /XYZ ...])
  const openRaw = doc.catalog.get(PDFName.of("OpenAction"));
  const openObj = openRaw instanceof PDFRef ? doc.context.lookup(openRaw) : openRaw;
  if (openObj instanceof PDFArray && openObj.size() >= 2) {
    hasExistingPreferences = true;
    const targetRef = openObj.get(0);
    const pages = doc.getPages();
    for (let i = 0; i < pages.length; i++) {
      if (pages[i]!.ref === targetRef) {
        opts.initialPage = i + 1;
        break;
      }
    }
    const fitType = readName(openObj.lookup(1));
    if (fitType === "Fit" || fitType === "FitB") {
      opts.zoomMode = "fit-page";
    } else if (fitType === "FitH" || fitType === "FitBH") {
      opts.zoomMode = "fit-width";
    } else if (fitType === "FitV" || fitType === "FitBV") {
      opts.zoomMode = "fit-height";
    } else if (fitType === "XYZ" && openObj.size() >= 5) {
      const zObj = openObj.lookup(4);
      if (zObj instanceof PDFNumber) {
        const z = zObj.asNumber();
        if (Math.abs(z - 1) < 0.005) {
          opts.zoomMode = "actual-size";
          opts.customZoomPercent = 100;
        } else if (z > 0) {
          opts.zoomMode = "custom";
          opts.customZoomPercent = Math.max(25, Math.min(400, Math.round(z * 100)));
        }
      }
    }
  } else {
    opts.zoomMode = "default";
  }

  // 4. /ViewerPreferences Dictionary
  const vpRaw = doc.catalog.get(PDFName.of("ViewerPreferences"));
  const vpObj = vpRaw instanceof PDFRef ? doc.context.lookup(vpRaw) : vpRaw;
  if (vpObj instanceof PDFDict) {
    hasExistingPreferences = true;
    opts.hideToolbar = readBool(vpObj.lookup(PDFName.of("HideToolbar")), false);
    opts.hideMenubar = readBool(vpObj.lookup(PDFName.of("HideMenubar")), false);
    opts.hideWindowUI = readBool(vpObj.lookup(PDFName.of("HideWindowUI")), false);
    opts.fitWindow = readBool(vpObj.lookup(PDFName.of("FitWindow")), false);
    opts.centerWindow = readBool(vpObj.lookup(PDFName.of("CenterWindow")), false);
    opts.displayDocTitle = readBool(vpObj.lookup(PDFName.of("DisplayDocTitle")), false);

    const dir = readName(vpObj.lookup(PDFName.of("Direction")));
    if (dir === "R2L" || dir === "L2R") opts.direction = dir;

    const nfs = readName(vpObj.lookup(PDFName.of("NonFullScreenPageMode")));
    if (nfs && VALID_NON_FS.has(nfs as PdfNonFullScreenMode)) {
      opts.nonFullScreenPageMode = nfs as PdfNonFullScreenMode;
    }

    const ps = readName(vpObj.lookup(PDFName.of("PrintScaling")));
    if (ps === "None" || ps === "AppDefault") opts.printScaling = ps;

    const dup = readName(vpObj.lookup(PDFName.of("Duplex")));
    if (dup && VALID_DUPLEX.has(dup as PdfDuplexMode)) {
      opts.duplex = dup as PdfDuplexMode;
    }

    opts.pickTrayByPDFSize = readBool(vpObj.lookup(PDFName.of("PickTrayByPDFSize")), false);
    const copies = Math.round(readNumber(vpObj.lookup(PDFName.of("NumCopies")), 1));
    opts.numCopies = Math.max(1, Math.min(99, copies));
  }

  return {
    pageCount,
    hasExistingPreferences,
    existingTitle,
    options: opts,
  };
}

/**
 * Applies ISO 32000-1 Viewer Preferences, PageLayout, PageMode, and OpenAction destination
 * directly onto the PDF Catalog without altering any page content or vector fidelity.
 */
export async function applyPdfViewerPreferences(
  buffer: ArrayBuffer,
  options?: Partial<PdfViewerPreferencesOptions>
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const opts: PdfViewerPreferencesOptions = {
    ...DEFAULT_VIEWER_PREFERENCES,
    ...(options || {}),
  };

  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const pages = doc.getPages();
  const totalPages = pages.length;
  if (totalPages === 0) throw new Error("PDF has no pages.");

  // 1. Catalog /PageLayout & /PageMode
  doc.catalog.set(PDFName.of("PageLayout"), PDFName.of(opts.pageLayout));
  doc.catalog.set(PDFName.of("PageMode"), PDFName.of(opts.pageMode));

  // 2. Catalog /OpenAction (Initial Page & Zoom Destination Array)
  const targetIdx = Math.max(0, Math.min(totalPages - 1, Math.round(opts.initialPage || 1) - 1));
  const targetPageRef = pages[targetIdx]!.ref;

  if (opts.zoomMode === "default" && targetIdx === 0) {
    // Only delete OpenAction if it was a destination array (avoid breaking custom actions unless user chose one)
    const curOpen = doc.catalog.get(PDFName.of("OpenAction"));
    const curObj = curOpen instanceof PDFRef ? doc.context.lookup(curOpen) : curOpen;
    if (curObj instanceof PDFArray) {
      doc.catalog.delete(PDFName.of("OpenAction"));
    }
  } else {
    let destArray: PDFArray;
    if (opts.zoomMode === "fit-page") {
      destArray = doc.context.obj([targetPageRef, PDFName.of("Fit")]);
    } else if (opts.zoomMode === "fit-width") {
      destArray = doc.context.obj([targetPageRef, PDFName.of("FitH"), PDFNull]);
    } else if (opts.zoomMode === "fit-height") {
      destArray = doc.context.obj([targetPageRef, PDFName.of("FitV"), PDFNull]);
    } else if (opts.zoomMode === "actual-size") {
      destArray = doc.context.obj([targetPageRef, PDFName.of("XYZ"), PDFNull, PDFNull, PDFNumber.of(1)]);
    } else if (opts.zoomMode === "custom") {
      const z = Math.max(0.25, Math.min(4, (opts.customZoomPercent || 100) / 100));
      destArray = doc.context.obj([
        targetPageRef,
        PDFName.of("XYZ"),
        PDFNull,
        PDFNull,
        PDFNumber.of(Number(z.toFixed(3))),
      ]);
    } else {
      // Non-page-1 opening with reader default zoom
      destArray = doc.context.obj([targetPageRef, PDFName.of("XYZ"), PDFNull, PDFNull, PDFNull]);
    }
    doc.catalog.set(PDFName.of("OpenAction"), destArray);
  }

  // 3. Catalog /ViewerPreferences Dictionary
  const vpDict = doc.context.obj({});
  vpDict.set(PDFName.of("HideToolbar"), opts.hideToolbar ? PDFBool.True : PDFBool.False);
  vpDict.set(PDFName.of("HideMenubar"), opts.hideMenubar ? PDFBool.True : PDFBool.False);
  vpDict.set(PDFName.of("HideWindowUI"), opts.hideWindowUI ? PDFBool.True : PDFBool.False);
  vpDict.set(PDFName.of("FitWindow"), opts.fitWindow ? PDFBool.True : PDFBool.False);
  vpDict.set(PDFName.of("CenterWindow"), opts.centerWindow ? PDFBool.True : PDFBool.False);
  vpDict.set(PDFName.of("DisplayDocTitle"), opts.displayDocTitle ? PDFBool.True : PDFBool.False);
  vpDict.set(PDFName.of("Direction"), PDFName.of(opts.direction));

  if (opts.pageMode === "FullScreen") {
    vpDict.set(PDFName.of("NonFullScreenPageMode"), PDFName.of(opts.nonFullScreenPageMode));
  }

  vpDict.set(PDFName.of("PrintScaling"), PDFName.of(opts.printScaling));
  if (opts.duplex !== "Default") {
    vpDict.set(PDFName.of("Duplex"), PDFName.of(opts.duplex));
  }
  vpDict.set(
    PDFName.of("PickTrayByPDFSize"),
    opts.pickTrayByPDFSize ? PDFBool.True : PDFBool.False
  );
  const safeCopies = Math.max(1, Math.min(99, Math.round(opts.numCopies || 1)));
  if (safeCopies > 1) {
    vpDict.set(PDFName.of("NumCopies"), PDFNumber.of(safeCopies));
  }

  doc.catalog.set(PDFName.of("ViewerPreferences"), vpDict);

  // 4. Optional Document Title sync for DisplayDocTitle
  if (opts.displayDocTitle && opts.documentTitle.trim()) {
    doc.setTitle(opts.documentTitle.trim());
  }

  const pdfBytes = await doc.save({ useObjectStreams: true });
  return {
    pdfBytes,
    pageCount: totalPages,
  };
}
