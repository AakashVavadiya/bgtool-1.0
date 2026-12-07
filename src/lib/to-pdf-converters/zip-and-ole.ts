// Zero-dependency ZIP archive reader (STORE + DEFLATE) and OLE2 Compound File Binary Format (CFBF) parser
// supporting DOCX, XLSX, PPTX, ODT, ODG, ODS, ODP, EPUB, and legacy DOC, XLS (BIFF8), PPT, PUB binaries.

export interface ZipArchive {
  entries: Map<string, Uint8Array>;
  listPaths: () => string[];
  getBytes: (path: string) => Uint8Array | null;
  getText: (path: string) => string | null;
}

async function inflateRawBytes(compressed: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream !== "undefined") {
    try {
      const ds = new DecompressionStream("deflate-raw");
      const stream = new Blob([compressed as unknown as BlobPart]).stream().pipeThrough(ds);
      const ab = await new Response(stream).arrayBuffer();
      return new Uint8Array(ab);
    } catch {
      const ds2 = new DecompressionStream("deflate");
      const stream2 = new Blob([compressed as unknown as BlobPart]).stream().pipeThrough(ds2);
      const ab2 = await new Response(stream2).arrayBuffer();
      return new Uint8Array(ab2);
    }
  }
  throw new Error("Browser DecompressionStream is unavailable for DEFLATE ZIP entry.");
}

/**
 * Read all entries from a ZIP archive (DOCX/XLSX/PPTX/ODF/EPUB).
 * Supports both STORE (method 0) and DEFLATE (method 8).
 */
export async function readZipArchive(buffer: ArrayBuffer): Promise<ZipArchive> {
  const data = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const dec = new TextDecoder("utf-8", { fatal: false });
  const entries = new Map<string, Uint8Array>();

  if (data.length < 22) {
    throw new Error("Invalid or truncated ZIP archive.");
  }

  // Locate End of Central Directory (PK\x05\x06)
  let eocdOffset = -1;
  const minOffset = Math.max(0, data.length - 65557);
  for (let i = data.length - 22; i >= minOffset; i--) {
    if (data[i] === 0x50 && data[i + 1] === 0x4b && data[i + 2] === 0x05 && data[i + 3] === 0x06) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error("Not a valid ZIP container (missing End of Central Directory).");
  }

  const cdSize = view.getUint32(eocdOffset + 12, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  if (cdOffset >= data.length) {
    throw new Error("Corrupted ZIP central directory offset.");
  }

  let pos = cdOffset;
  const cdEnd = Math.min(data.length, cdOffset + cdSize);

  while (pos + 46 <= cdEnd) {
    if (view.getUint32(pos, true) !== 0x02014b50) break;
    const method = view.getUint16(pos + 10, true);
    const compSize = view.getUint32(pos + 20, true);
    const nameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const localHeaderOffset = view.getUint32(pos + 42, true);

    if (pos + 46 + nameLen > data.length) break;
    const rawName = dec.decode(data.subarray(pos + 46, pos + 46 + nameLen));
    const normName = rawName.replace(/\\/g, "/").replace(/^\/+/, "");

    if (!normName.endsWith("/") && localHeaderOffset + 30 <= data.length) {
      const localNameLen = view.getUint16(localHeaderOffset + 26, true);
      const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
      const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
      if (dataStart + compSize <= data.length) {
        const rawSlice = data.subarray(dataStart, dataStart + compSize);
        try {
          if (method === 0) {
            entries.set(normName, new Uint8Array(rawSlice));
          } else if (method === 8) {
            const inflated = await inflateRawBytes(rawSlice);
            entries.set(normName, inflated);
          }
        } catch {
          // Skip unreadable individual entry rather than aborting entire archive
        }
      }
    }

    const step = 46 + nameLen + extraLen + commentLen;
    if (step <= 0) break;
    pos += step;
  }

  const lookupMap = new Map<string, string>();
  for (const k of entries.keys()) lookupMap.set(k.toLowerCase(), k);

  return {
    entries,
    listPaths: () => Array.from(entries.keys()),
    getBytes: (path: string) => {
      const clean = path.replace(/\\/g, "/").replace(/^\/+/, "");
      const direct = entries.get(clean);
      if (direct) return direct;
      const ciKey = lookupMap.get(clean.toLowerCase());
      return ciKey ? entries.get(ciKey) || null : null;
    },
    getText: (path: string) => {
      const clean = path.replace(/\\/g, "/").replace(/^\/+/, "");
      const direct = entries.get(clean) || (() => {
        const ciKey = lookupMap.get(clean.toLowerCase());
        return ciKey ? entries.get(ciKey) : undefined;
      })();
      return direct ? dec.decode(direct) : null;
    },
  };
}

export function isZipBuffer(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 4) return false;
  const u = new Uint8Array(buffer, 0, 4);
  return u[0] === 0x50 && u[1] === 0x4b && (u[2] === 0x03 || u[2] === 0x05);
}

export function isOle2Buffer(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 8) return false;
  const u = new Uint8Array(buffer, 0, 8);
  return (
    u[0] === 0xd0 &&
    u[1] === 0xcf &&
    u[2] === 0x11 &&
    u[3] === 0xe0 &&
    u[4] === 0xa1 &&
    u[5] === 0xb1 &&
    u[6] === 0x1a &&
    u[7] === 0xe1
  );
}

/**
 * Genuine OLE2 Compound File Binary Format (MS-CFB) reader for legacy .doc, .xls, .ppt, and .pub files.
 * Extracts named streams via FAT and Mini-FAT chains.
 */
export function parseOleCompoundFile(buffer: ArrayBuffer): Map<string, Uint8Array> {
  const streams = new Map<string, Uint8Array>();
  if (!isOle2Buffer(buffer) || buffer.byteLength < 512) return streams;

  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  const sectorShift = view.getUint16(30, true);
  const miniSectorShift = view.getUint16(32, true);
  const sectorSize = 1 << (sectorShift >= 9 && sectorShift <= 12 ? sectorShift : 9);
  const miniSectorSize = 1 << (miniSectorShift >= 4 && miniSectorShift <= 9 ? miniSectorShift : 6);
  const firstDirSector = view.getUint32(48, true);
  const miniStreamCutoff = view.getUint32(56, true) || 4096;
  const firstMiniFatSector = view.getUint32(60, true);
  const numMiniFatSectors = view.getUint32(64, true);
  const firstDifatSector = view.getUint32(68, true);
  const numDifatSectors = view.getUint32(72, true);

  const ENDOFCHAIN = 0xfffffffe;
  const FREESECT = 0xffffffff;

  const sectorOffset = (secId: number) => 512 + secId * sectorSize;
  const maxSectors = Math.floor((bytes.length - 512) / sectorSize);

  // 1. Collect FAT sector IDs from header DIFAT (109 entries at offset 76) + extended DIFAT chain
  const fatSectorIds: number[] = [];
  for (let i = 0; i < 109; i++) {
    const id = view.getUint32(76 + i * 4, true);
    if (id < maxSectors && id !== FREESECT && id !== ENDOFCHAIN) fatSectorIds.push(id);
  }
  let difatSec = firstDifatSector;
  let difatGuard = 0;
  while (difatSec !== ENDOFCHAIN && difatSec !== FREESECT && difatSec < maxSectors && difatGuard < Math.min(numDifatSectors + 2, 128)) {
    difatGuard++;
    const off = sectorOffset(difatSec);
    if (off + sectorSize > bytes.length) break;
    const perSec = sectorSize / 4 - 1;
    for (let i = 0; i < perSec; i++) {
      const id = view.getUint32(off + i * 4, true);
      if (id < maxSectors && id !== FREESECT && id !== ENDOFCHAIN) fatSectorIds.push(id);
    }
    difatSec = view.getUint32(off + perSec * 4, true);
  }

  // 2. Build flat FAT table
  const entriesPerSector = sectorSize / 4;
  const fat = new Uint32Array(fatSectorIds.length * entriesPerSector);
  for (let i = 0; i < fatSectorIds.length; i++) {
    const off = sectorOffset(fatSectorIds[i]!);
    if (off + sectorSize > bytes.length) continue;
    for (let j = 0; j < entriesPerSector; j++) {
      fat[i * entriesPerSector + j] = view.getUint32(off + j * 4, true);
    }
  }

  const readFatChain = (startSec: number, maxLen?: number): Uint8Array => {
    const chunks: Uint8Array[] = [];
    let sec = startSec;
    let total = 0;
    const visited = new Set<number>();
    while (sec !== ENDOFCHAIN && sec !== FREESECT && sec < maxSectors && !visited.has(sec)) {
      visited.add(sec);
      const off = sectorOffset(sec);
      if (off + sectorSize > bytes.length) break;
      chunks.push(bytes.subarray(off, off + sectorSize));
      total += sectorSize;
      if (maxLen !== undefined && total >= maxLen) break;
      sec = sec < fat.length ? fat[sec]! : ENDOFCHAIN;
    }
    const finalLen = maxLen !== undefined ? Math.min(total, maxLen) : total;
    const out = new Uint8Array(finalLen);
    let p = 0;
    for (const c of chunks) {
      const take = Math.min(c.length, finalLen - p);
      if (take <= 0) break;
      out.set(c.subarray(0, take), p);
      p += take;
    }
    return out;
  };

  // 3. Read Mini-FAT
  const miniFatRaw =
    firstMiniFatSector !== ENDOFCHAIN && firstMiniFatSector !== FREESECT && numMiniFatSectors > 0
      ? readFatChain(firstMiniFatSector, numMiniFatSectors * sectorSize)
      : new Uint8Array(0);
  const miniFat = new Uint32Array(Math.floor(miniFatRaw.length / 4));
  const mfView = new DataView(miniFatRaw.buffer, miniFatRaw.byteOffset, miniFatRaw.byteLength);
  for (let i = 0; i < miniFat.length; i++) miniFat[i] = mfView.getUint32(i * 4, true);

  // 4. Read Directory Entries (128 bytes each)
  const dirBytes = readFatChain(firstDirSector);
  const dirView = new DataView(dirBytes.buffer, dirBytes.byteOffset, dirBytes.byteLength);
  const numEntries = Math.floor(dirBytes.length / 128);

  let rootMiniStream: Uint8Array = new Uint8Array(0);
  interface DirEntry {
    name: string;
    objType: number;
    startSec: number;
    size: number;
  }
  const parsedDirs: DirEntry[] = [];

  for (let i = 0; i < numEntries; i++) {
    const base = i * 128;
    const nameLenBytes = dirView.getUint16(base + 64, true);
    const objType = dirBytes[base + 66]!; // 1=storage, 2=stream, 5=root
    const startSec = dirView.getUint32(base + 116, true);
    const sizeLow = dirView.getUint32(base + 120, true);
    if (objType === 0 || nameLenBytes < 2 || nameLenBytes > 64) continue;

    let name = "";
    for (let c = 0; c < nameLenBytes - 2; c += 2) {
      const code = dirView.getUint16(base + c, true);
      if (code === 0) break;
      name += String.fromCharCode(code);
    }
    if (objType === 5 && sizeLow > 0) {
      rootMiniStream = readFatChain(startSec, sizeLow);
    } else if (objType === 2 && sizeLow > 0) {
      parsedDirs.push({ name, objType, startSec, size: sizeLow });
    }
  }

  const readMiniChain = (startSec: number, len: number): Uint8Array => {
    const out = new Uint8Array(len);
    let sec = startSec;
    let p = 0;
    const visited = new Set<number>();
    while (sec !== ENDOFCHAIN && sec !== FREESECT && p < len && !visited.has(sec)) {
      visited.add(sec);
      const off = sec * miniSectorSize;
      if (off + miniSectorSize > rootMiniStream.length && off >= rootMiniStream.length) break;
      const take = Math.min(miniSectorSize, len - p, rootMiniStream.length - off);
      if (take <= 0) break;
      out.set(rootMiniStream.subarray(off, off + take), p);
      p += take;
      sec = sec < miniFat.length ? miniFat[sec]! : ENDOFCHAIN;
    }
    return out;
  };

  for (const entry of parsedDirs) {
    try {
      const streamData =
        entry.size < miniStreamCutoff && rootMiniStream.length > 0
          ? readMiniChain(entry.startSec, entry.size)
          : readFatChain(entry.startSec, entry.size);
      streams.set(entry.name, streamData);
    } catch {
      // Ignore damaged stream
    }
  }

  return streams;
}

/**
 * Scan any binary container (such as .pub or .doc) for embedded JPEG/PNG images.
 */
export function extractEmbeddedImagesFromBinary(
  bytes: Uint8Array,
  maxImages = 12
): { kind: "jpeg" | "png"; data: Uint8Array }[] {
  const results: { kind: "jpeg" | "png"; data: Uint8Array }[] = [];

  // 1. Scan PNG signatures (89 50 4E 47 0D 0A 1A 0A ... 49 45 4E 44 AE 42 60 82)
  for (let i = 0; i < bytes.length - 24 && results.length < maxImages; i++) {
    if (
      bytes[i] === 0x89 &&
      bytes[i + 1] === 0x50 &&
      bytes[i + 2] === 0x4e &&
      bytes[i + 3] === 0x47 &&
      bytes[i + 4] === 0x0d &&
      bytes[i + 5] === 0x0a &&
      bytes[i + 6] === 0x1a &&
      bytes[i + 7] === 0x0a
    ) {
      // Find IEND chunk
      for (let j = i + 8; j < bytes.length - 8; j++) {
        if (
          bytes[j] === 0x49 &&
          bytes[j + 1] === 0x45 &&
          bytes[j + 2] === 0x4e &&
          bytes[j + 3] === 0x44 &&
          bytes[j + 4] === 0xae &&
          bytes[j + 5] === 0x42 &&
          bytes[j + 6] === 0x60 &&
          bytes[j + 7] === 0x82
        ) {
          const end = j + 8;
          if (end - i > 200 && end - i < 8 * 1024 * 1024) {
            results.push({ kind: "png", data: bytes.slice(i, end) });
          }
          i = end;
          break;
        }
      }
    }
  }

  // 2. Scan JPEG signatures (FF D8 FF E0/E1/DB ... FF D9)
  for (let i = 0; i < bytes.length - 16 && results.length < maxImages; i++) {
    if (
      bytes[i] === 0xff &&
      bytes[i + 1] === 0xd8 &&
      bytes[i + 2] === 0xff &&
      (bytes[i + 3] === 0xe0 || bytes[i + 3] === 0xe1 || bytes[i + 3] === 0xdb || bytes[i + 3] === 0xee)
    ) {
      for (let j = i + 4; j < bytes.length - 1; j++) {
        if (bytes[j] === 0xff && bytes[j + 1] === 0xd9) {
          const end = j + 2;
          if (end - i > 1024 && end - i < 8 * 1024 * 1024) {
            results.push({ kind: "jpeg", data: bytes.slice(i, end) });
          }
          i = end;
          break;
        }
      }
    }
  }

  return results;
}

/**
 * Extract readable UTF-16LE and ASCII text runs from legacy binary streams (.doc / .pub fallback).
 */
export function extractReadableTextRuns(bytes: Uint8Array): string[] {
  const paragraphs: string[] = [];

  // Pass 1: UTF-16LE runs (used by Word 97-2003, Publisher Quill, PowerPoint)
  const utf16Runs: string[] = [];
  let cur = "";
  for (let i = 0; i + 1 < bytes.length; i += 2) {
    const code = bytes[i]! | (bytes[i + 1]! << 8);
    if ((code >= 0x20 && code <= 0x7e) || code === 0x09 || (code >= 0x00a0 && code <= 0x024f)) {
      cur += String.fromCharCode(code);
    } else if (code === 0x0d || code === 0x0a) {
      if (cur.trim().length >= 4) utf16Runs.push(cur.trim());
      cur = "";
    } else {
      if (cur.trim().length >= 8) utf16Runs.push(cur.trim());
      cur = "";
    }
  }
  if (cur.trim().length >= 6) utf16Runs.push(cur.trim());

  const isUsefulText = (s: string) => {
    if (s.length < 3) return false;
    if (/^(Root Entry|WordDocument|1Table|0Table|SummaryInformation|DocumentSummaryInformation|CompObj|MsoDataStore|Quill|Contents|Workbook|PowerPoint Document|Current User|Pictures)$/i.test(s)) {
      return false;
    }
    const letters = (s.match(/[a-zA-Z0-9]/g) || []).length;
    return letters / s.length >= 0.55;
  };

  for (const r of utf16Runs) {
    if (isUsefulText(r)) paragraphs.push(r);
  }

  // Pass 2: ASCII / Windows-1252 runs if UTF-16LE yielded little
  if (paragraphs.length < 2) {
    let ascii = "";
    for (let i = 0; i < bytes.length; i++) {
      const b = bytes[i]!;
      if ((b >= 0x20 && b <= 0x7e) || b === 0x09) {
        ascii += String.fromCharCode(b);
      } else if (b === 0x0d || b === 0x0a) {
        const t = ascii.trim();
        if (t.length >= 4 && isUsefulText(t)) paragraphs.push(t);
        ascii = "";
      } else {
        const t = ascii.trim();
        if (t.length >= 10 && isUsefulText(t)) paragraphs.push(t);
        ascii = "";
      }
    }
    const last = ascii.trim();
    if (last.length >= 6 && isUsefulText(last)) paragraphs.push(last);
  }

  // Deduplicate adjacent identical strings
  const deduped: string[] = [];
  for (const p of paragraphs) {
    if (deduped[deduped.length - 1] !== p) deduped.push(p);
  }
  return deduped;
}
