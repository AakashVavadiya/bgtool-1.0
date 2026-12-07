// Forensic PDF Metadata Inspector, Privacy Scrubber (Remove PDF Metadata),
// and Full Document Properties & XMP Editor (Change PDF Document Information).
import {
  PDFDocument,
  PDFName,
  PDFDict,
  PDFArray,
  PDFString,
  PDFHexString,
  PDFRawStream,
  PDFObject,
  decodePDFRawStream,
} from "pdf-lib";
import { toWinAnsiSafe } from "./to-pdf-converters/pdf-layout-builder";

export interface CustomMetadataEntry {
  id: string;
  key: string;
  value: string;
}

export interface InspectedPdfMetadata {
  pageCount: number;
  fileSize: number;
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
  creationDateIso: string; // YYYY-MM-DDTHH:mm or ""
  modificationDateIso: string; // YYYY-MM-DDTHH:mm or ""
  language: string;
  customEntries: CustomMetadataEntry[];
  hasXmpMetadata: boolean;
  xmpByteSize: number;
  xmpPreviewSnippet: string;
  hasPieceInfo: boolean;
  hasThumbnails: boolean;
  hasComments: boolean;
  commentCount: number;
  hasJavaScript: boolean;
  totalMetadataItemsFound: number;
}

export interface RemoveMetadataOptions {
  removeStandardInfo: boolean;
  removeCustomProperties: boolean;
  removeXmpMetadata: boolean;
  removePieceInfo: boolean;
  removeThumbnails: boolean;
  removeComments: boolean;
  removeJavaScript: boolean;
  removeLanguage: boolean;
}

export const DEFAULT_REMOVE_METADATA_OPTIONS: RemoveMetadataOptions = {
  removeStandardInfo: true,
  removeCustomProperties: true,
  removeXmpMetadata: true,
  removePieceInfo: true,
  removeThumbnails: true,
  removeComments: true,
  removeJavaScript: true,
  removeLanguage: true,
};

export interface EditDocumentInfoPayload {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
  creationDateIso: string;
  modificationDateIso: string;
  language: string;
  customEntries: CustomMetadataEntry[];
  /** Sync an Adobe XMP XML /Metadata stream matching the edited values (or strip stale XMP when false) */
  syncXmpPacket: boolean;
}

const STANDARD_INFO_KEYS = new Set([
  "Title",
  "Author",
  "Subject",
  "Keywords",
  "Creator",
  "Producer",
  "CreationDate",
  "ModDate",
  "Trapped",
]);

function dateToLocalInput(d: Date | undefined): string {
  if (!d || Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function decodePdfStringValue(val: unknown): string {
  try {
    if (val instanceof PDFString || val instanceof PDFHexString) {
      return val.decodeText().trim();
    }
    if (val instanceof PDFName) {
      return val.decodeText().trim();
    }
  } catch {
    // ignore
  }
  return "";
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildXmpXmlPacket(info: EditDocumentInfoPayload): string {
  const kwList = info.keywords
    .split(/[,;]+/)
    .map((k) => k.trim())
    .filter(Boolean);
  const createIso = info.creationDateIso
    ? new Date(info.creationDateIso).toISOString()
    : "";
  const modIso = info.modificationDateIso
    ? new Date(info.modificationDateIso).toISOString()
    : new Date().toISOString();

  return `<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
    <rdf:Description rdf:about=""
      xmlns:dc="http://purl.org/dc/elements/1.1/"
      xmlns:pdf="http://ns.adobe.com/pdf/1.3/"
      xmlns:xmp="http://ns.adobe.com/xap/1.0/">
      ${info.title ? `<dc:title><rdf:Alt><rdf:li xml:lang="x-default">${escapeXml(info.title)}</rdf:li></rdf:Alt></dc:title>` : ""}
      ${info.author ? `<dc:creator><rdf:Seq><rdf:li>${escapeXml(info.author)}</rdf:li></rdf:Seq></dc:creator>` : ""}
      ${info.subject ? `<dc:description><rdf:Alt><rdf:li xml:lang="x-default">${escapeXml(info.subject)}</rdf:li></rdf:Alt></dc:description>` : ""}
      ${kwList.length > 0 ? `<pdf:Keywords>${escapeXml(kwList.join(", "))}</pdf:Keywords>` : ""}
      ${info.producer ? `<pdf:Producer>${escapeXml(info.producer)}</pdf:Producer>` : ""}
      ${info.creator ? `<xmp:CreatorTool>${escapeXml(info.creator)}</xmp:CreatorTool>` : ""}
      ${createIso ? `<xmp:CreateDate>${escapeXml(createIso)}</xmp:CreateDate>` : ""}
      ${modIso ? `<xmp:ModifyDate>${escapeXml(modIso)}</xmp:ModifyDate>` : ""}
    </rdf:Description>
  </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;
}

/**
 * Inspect all standard, custom, XMP XML, and hidden privacy metadata in a PDF buffer
 */
export async function inspectPdfMetadata(buffer: ArrayBuffer): Promise<InspectedPdfMetadata> {
  const doc = await PDFDocument.load(buffer, {
    ignoreEncryption: true,
    updateMetadata: false,
  });

  const safeGet = <T,>(fn: () => T, fallback: T): T => {
    try {
      return fn() ?? fallback;
    } catch {
      return fallback;
    }
  };

  const title = safeGet(() => doc.getTitle() || "", "");
  const author = safeGet(() => doc.getAuthor() || "", "");
  const subject = safeGet(() => doc.getSubject() || "", "");
  const keywords = safeGet(() => doc.getKeywords() || "", "");
  const creator = safeGet(() => doc.getCreator() || "", "");
  const producer = safeGet(() => doc.getProducer() || "", "");
  const creationDateIso = dateToLocalInput(safeGet(() => doc.getCreationDate(), undefined));
  const modificationDateIso = dateToLocalInput(safeGet(() => doc.getModificationDate(), undefined));

  const langObj = doc.catalog.lookup(PDFName.of("Lang"));
  const language = decodePdfStringValue(langObj);

  // Extract custom keys from /Info dictionary
  const customEntries: CustomMetadataEntry[] = [];
  const infoRef = doc.context.trailerInfo.Info;
  const infoDict = infoRef ? doc.context.lookup(infoRef) : undefined;
  if (infoDict instanceof PDFDict) {
    let idx = 1;
    for (const [k, rawVal] of infoDict.entries()) {
      const keyName = k.decodeText();
      if (STANDARD_INFO_KEYS.has(keyName)) continue;
      const resolved = doc.context.lookup(rawVal);
      const strVal = decodePdfStringValue(resolved);
      if (keyName) {
        customEntries.push({
          id: `custom-${idx++}`,
          key: keyName,
          value: strVal,
        });
      }
    }
  }

  // Inspect XMP XML /Metadata stream
  let hasXmpMetadata = false;
  let xmpByteSize = 0;
  let xmpPreviewSnippet = "";
  const xmpObj = doc.catalog.lookup(PDFName.of("Metadata"));
  if (xmpObj instanceof PDFRawStream) {
    hasXmpMetadata = true;
    try {
      const decoded = xmpObj.dict.lookup(PDFName.of("Filter"))
        ? decodePDFRawStream(xmpObj).decode()
        : xmpObj.getContents();
      xmpByteSize = decoded.byteLength;
      xmpPreviewSnippet = new TextDecoder("utf-8", { fatal: false })
        .decode(decoded.subarray(0, 1200))
        .trim();
    } catch {
      xmpByteSize = xmpObj.getContents().byteLength;
    }
  }

  // Inspect PieceInfo, Thumbnails, Comments, JavaScript
  let hasPieceInfo = Boolean(doc.catalog.lookup(PDFName.of("PieceInfo")));
  let hasThumbnails = Boolean(doc.catalog.lookup(PDFName.of("Thumb")));
  let commentCount = 0;
  let hasJavaScript = Boolean(doc.catalog.lookup(PDFName.of("OpenAction")));

  const namesDict = doc.catalog.lookup(PDFName.of("Names"));
  if (namesDict instanceof PDFDict && namesDict.lookup(PDFName.of("JavaScript"))) {
    hasJavaScript = true;
  }

  const pages = doc.getPages();
  for (const p of pages) {
    if (p.node.lookup(PDFName.of("PieceInfo"))) hasPieceInfo = true;
    if (p.node.lookup(PDFName.of("Thumb"))) hasThumbnails = true;
    if (p.node.lookup(PDFName.of("Metadata"))) hasXmpMetadata = true;
    const annots = p.node.lookup(PDFName.of("Annots"));
    if (annots instanceof PDFArray) {
      for (let i = 0; i < annots.size(); i++) {
        const a = annots.lookup(i);
        if (!(a instanceof PDFDict)) continue;
        const st = a.lookup(PDFName.of("Subtype"));
        const name = st instanceof PDFName ? st.decodeText() : "";
        if (name && name !== "Link" && name !== "Widget") {
          commentCount++;
        }
      }
    }
  }

  const standardCount = [
    title,
    author,
    subject,
    keywords,
    creator,
    producer,
    creationDateIso,
    modificationDateIso,
    language,
  ].filter((v) => v.trim().length > 0).length;

  const hiddenCount =
    (hasXmpMetadata ? 1 : 0) +
    (hasPieceInfo ? 1 : 0) +
    (hasThumbnails ? 1 : 0) +
    (commentCount > 0 ? 1 : 0) +
    (hasJavaScript ? 1 : 0);

  return {
    pageCount: pages.length,
    fileSize: buffer.byteLength,
    title,
    author,
    subject,
    keywords,
    creator,
    producer,
    creationDateIso,
    modificationDateIso,
    language,
    customEntries,
    hasXmpMetadata,
    xmpByteSize,
    xmpPreviewSnippet,
    hasPieceInfo,
    hasThumbnails,
    hasComments: commentCount > 0,
    commentCount,
    hasJavaScript,
    totalMetadataItemsFound: standardCount + customEntries.length + hiddenCount,
  };
}

/**
 * Forensically remove selected metadata categories from a PDF without altering page content.
 */
export async function removePdfMetadata(
  buffer: ArrayBuffer,
  options?: Partial<RemoveMetadataOptions>
): Promise<{ pdfBytes: Uint8Array; pageCount: number; removedItems: string[] }> {
  const opts: RemoveMetadataOptions = {
    ...DEFAULT_REMOVE_METADATA_OPTIONS,
    ...(options || {}),
  };

  // Load with updateMetadata: false so pdf-lib does NOT inject its own Producer/ModDate!
  const doc = await PDFDocument.load(buffer, {
    ignoreEncryption: true,
    updateMetadata: false,
  });

  const removedItems: string[] = [];

  // 1. Standard & Custom /Info dictionary scrubbing
  const infoRef = doc.context.trailerInfo.Info;
  const infoDict = infoRef ? doc.context.lookup(infoRef) : undefined;

  if (opts.removeStandardInfo && opts.removeCustomProperties) {
    // Delete the entire /Info reference from the trailer for 100% clean scrubbing!
    if (infoRef) {
      delete doc.context.trailerInfo.Info;
      removedItems.push("Deleted complete PDF /Info dictionary (Author, Title, Software, Dates & Custom)");
    }
  } else if (infoDict instanceof PDFDict) {
    if (opts.removeStandardInfo) {
      for (const k of STANDARD_INFO_KEYS) {
        infoDict.delete(PDFName.of(k));
      }
      removedItems.push("Cleared standard Info fields (Title, Author, Subject, Creator, Producer, Dates)");
    }
    if (opts.removeCustomProperties) {
      const keysToDelete: PDFName[] = [];
      for (const [k] of infoDict.entries()) {
        if (!STANDARD_INFO_KEYS.has(k.decodeText())) {
          keysToDelete.push(k);
        }
      }
      for (const k of keysToDelete) infoDict.delete(k);
      if (keysToDelete.length > 0) {
        removedItems.push(`Removed ${keysToDelete.length} custom metadata propert${keysToDelete.length === 1 ? "y" : "ies"}`);
      }
    }
    if (infoDict.keys().length === 0) {
      delete doc.context.trailerInfo.Info;
    }
  }

  // 2. XMP XML /Metadata packets (Catalog + Pages)
  if (opts.removeXmpMetadata) {
    let removedXmp = false;
    if (doc.catalog.lookup(PDFName.of("Metadata"))) {
      doc.catalog.delete(PDFName.of("Metadata"));
      removedXmp = true;
    }
    for (const p of doc.getPages()) {
      if (p.node.lookup(PDFName.of("Metadata"))) {
        p.node.delete(PDFName.of("Metadata"));
        removedXmp = true;
      }
    }
    if (removedXmp) removedItems.push("Stripped XMP XML metadata packet(s)");
  }

  // 3. Language tag
  if (opts.removeLanguage && doc.catalog.lookup(PDFName.of("Lang"))) {
    doc.catalog.delete(PDFName.of("Lang"));
    removedItems.push("Removed document /Lang tag");
  }

  // 4. App Private Data (/PieceInfo)
  if (opts.removePieceInfo) {
    let removedPiece = false;
    if (doc.catalog.lookup(PDFName.of("PieceInfo"))) {
      doc.catalog.delete(PDFName.of("PieceInfo"));
      removedPiece = true;
    }
    for (const p of doc.getPages()) {
      if (p.node.lookup(PDFName.of("PieceInfo"))) {
        p.node.delete(PDFName.of("PieceInfo"));
        removedPiece = true;
      }
    }
    if (removedPiece) removedItems.push("Stripped private application PieceInfo data");
  }

  // 5. Embedded Page Thumbnails (/Thumb)
  if (opts.removeThumbnails) {
    let removedThumbs = false;
    if (doc.catalog.lookup(PDFName.of("Thumb"))) {
      doc.catalog.delete(PDFName.of("Thumb"));
      removedThumbs = true;
    }
    for (const p of doc.getPages()) {
      if (p.node.lookup(PDFName.of("Thumb"))) {
        p.node.delete(PDFName.of("Thumb"));
        removedThumbs = true;
      }
    }
    if (removedThumbs) removedItems.push("Removed embedded page thumbnails");
  }

  // 6. Reviewer Comments (preserving clickable /Link & form /Widget annotations)
  if (opts.removeComments) {
    let count = 0;
    for (const p of doc.getPages()) {
      const annots = p.node.lookup(PDFName.of("Annots"));
      if (!(annots instanceof PDFArray)) continue;
      const kept: PDFObject[] = [];
      for (let i = 0; i < annots.size(); i++) {
        const raw = annots.get(i);
        const resolved = annots.lookup(i);
        if (resolved instanceof PDFDict) {
          const st = resolved.lookup(PDFName.of("Subtype"));
          const name = st instanceof PDFName ? st.decodeText() : "";
          if (name === "Link" || name === "Widget") {
            kept.push(raw);
          } else {
            count++;
          }
        }
      }
      if (kept.length === 0) p.node.delete(PDFName.of("Annots"));
      else p.node.set(PDFName.of("Annots"), doc.context.obj(kept));
    }
    if (count > 0) removedItems.push(`Removed ${count} reviewer comment annotation${count === 1 ? "" : "s"}`);
  }

  // 7. JavaScript actions
  if (opts.removeJavaScript) {
    let removedJs = false;
    if (doc.catalog.lookup(PDFName.of("OpenAction"))) {
      doc.catalog.delete(PDFName.of("OpenAction"));
      removedJs = true;
    }
    if (doc.catalog.lookup(PDFName.of("AA"))) {
      doc.catalog.delete(PDFName.of("AA"));
      removedJs = true;
    }
    const names = doc.catalog.lookup(PDFName.of("Names"));
    if (names instanceof PDFDict && names.lookup(PDFName.of("JavaScript"))) {
      names.delete(PDFName.of("JavaScript"));
      removedJs = true;
    }
    if (removedJs) removedItems.push("Stripped document JavaScript actions");
  }

  const pdfBytes = await doc.save({ useObjectStreams: true });
  return {
    pdfBytes,
    pageCount: doc.getPageCount(),
    removedItems,
  };
}

/**
 * Update all PDF Document Information fields, custom /Info keys, /Lang, and optional synced XMP XML packet.
 */
export async function updatePdfDocumentInfo(
  buffer: ArrayBuffer,
  info: EditDocumentInfoPayload
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const doc = await PDFDocument.load(buffer, {
    ignoreEncryption: true,
    updateMetadata: false,
  });

  // Ensure /Info dictionary exists
  let infoRef = doc.context.trailerInfo.Info;
  const lookedUpInfo = infoRef ? doc.context.lookup(infoRef) : undefined;
  let infoDict: PDFDict;
  if (lookedUpInfo instanceof PDFDict) {
    infoDict = lookedUpInfo;
  } else {
    infoDict = doc.context.obj({});
    infoRef = doc.context.register(infoDict);
    doc.context.trailerInfo.Info = infoRef;
  }

  const setOrDeleteStr = (key: string, val: string) => {
    const clean = val.trim();
    if (clean) {
      infoDict.set(PDFName.of(key), PDFHexString.fromText(clean));
    } else {
      infoDict.delete(PDFName.of(key));
    }
  };

  setOrDeleteStr("Title", info.title);
  setOrDeleteStr("Author", info.author);
  setOrDeleteStr("Subject", info.subject);
  setOrDeleteStr("Keywords", info.keywords);
  setOrDeleteStr("Creator", info.creator);
  setOrDeleteStr("Producer", info.producer);

  if (info.creationDateIso) {
    const d = new Date(info.creationDateIso);
    if (!Number.isNaN(d.getTime())) doc.setCreationDate(d);
  } else {
    infoDict.delete(PDFName.of("CreationDate"));
  }

  if (info.modificationDateIso) {
    const d = new Date(info.modificationDateIso);
    if (!Number.isNaN(d.getTime())) doc.setModificationDate(d);
  } else {
    infoDict.delete(PDFName.of("ModDate"));
  }

  // Replace custom keys cleanly
  const oldCustomKeys: PDFName[] = [];
  for (const [k] of infoDict.entries()) {
    if (!STANDARD_INFO_KEYS.has(k.decodeText())) oldCustomKeys.push(k);
  }
  for (const k of oldCustomKeys) infoDict.delete(k);

  for (const entry of info.customEntries) {
    const safeKey = toWinAnsiSafe(entry.key).replace(/[^a-zA-Z0-9._-]/g, "").trim();
    const safeVal = entry.value.trim();
    if (safeKey && safeVal && !STANDARD_INFO_KEYS.has(safeKey)) {
      infoDict.set(PDFName.of(safeKey), PDFHexString.fromText(safeVal));
    }
  }

  // Document language tag (/Lang)
  if (info.language.trim()) {
    doc.catalog.set(PDFName.of("Lang"), PDFString.of(toWinAnsiSafe(info.language.trim())));
  } else {
    doc.catalog.delete(PDFName.of("Lang"));
  }

  // XMP XML Metadata packet sync or stale-XMP removal
  if (info.syncXmpPacket) {
    const xmlStr = buildXmpXmlPacket(info);
    const xmlBytes = new TextEncoder().encode(xmlStr);
    const xmpDict = doc.context.obj({
      Type: PDFName.of("Metadata"),
      Subtype: PDFName.of("XML"),
      Length: xmlBytes.byteLength,
    });
    const xmpStream = PDFRawStream.of(xmpDict, xmlBytes);
    const xmpRef = doc.context.register(xmpStream);
    doc.catalog.set(PDFName.of("Metadata"), xmpRef);
  } else {
    doc.catalog.delete(PDFName.of("Metadata"));
  }

  const pdfBytes = await doc.save({ useObjectStreams: true });
  return {
    pdfBytes,
    pageCount: doc.getPageCount(),
  };
}
