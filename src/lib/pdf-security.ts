import {
  PDFDocument,
  PDFArray,
  PDFDict,
  PDFHexString,
  PDFName,
  PDFNumber,
  PDFObject,
  PDFRawStream,
  PDFStream,
  PDFString,
} from "pdf-lib";

// Standard ISO 32000-1 §7.6.3.3 32-byte PDF password padding string
const PDF_PASSWORD_PADDING = new Uint8Array([
  0x28, 0xbf, 0x4e, 0x5e, 0x4e, 0x75, 0x8a, 0x41,
  0x64, 0x00, 0x4e, 0x56, 0xff, 0xfa, 0x01, 0x08,
  0x2e, 0x2e, 0x00, 0xb6, 0xd0, 0x68, 0x3e, 0x80,
  0x2f, 0x0c, 0xa9, 0xfe, 0x64, 0x53, 0x69, 0x7a,
]);

// RFC 1321 MD5 shift amounts & sine constants
const MD5_S = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];

const MD5_K = new Uint32Array(64);
for (let i = 0; i < 64; i++) {
  MD5_K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;
}

/**
 * Pure RFC 1321 MD5 hash -> 16-byte Uint8Array
 */
export function md5(input: Uint8Array): Uint8Array {
  const origLen = input.length;
  const bitLenLo = (origLen << 3) >>> 0;
  const bitLenHi = (origLen >>> 29) >>> 0;

  // Pad to 56 mod 64 bytes, then append 8-byte little-endian bit length
  const padLen = ((56 - ((origLen + 1) % 64)) + 64) % 64;
  const totalLen = origLen + 1 + padLen + 8;
  const msg = new Uint8Array(totalLen);
  msg.set(input, 0);
  msg[origLen] = 0x80;

  const view = new DataView(msg.buffer);
  view.setUint32(totalLen - 8, bitLenLo, true);
  view.setUint32(totalLen - 4, bitLenHi, true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  const M = new Uint32Array(16);

  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let j = 0; j < 16; j++) {
      M[j] = view.getUint32(offset + j * 4, true);
    }

    let A = a0;
    let B = b0;
    let C = c0;
    let D = d0;

    for (let i = 0; i < 64; i++) {
      let F: number;
      let g: number;
      if (i < 16) {
        F = (B & C) | (~B & D);
        g = i;
      } else if (i < 32) {
        F = (D & B) | (~D & C);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        F = B ^ C ^ D;
        g = (3 * i + 5) % 16;
      } else {
        F = C ^ (B | ~D);
        g = (7 * i) % 16;
      }

      const temp = D;
      D = C;
      C = B;
      const sum = (A + F + MD5_K[i]! + M[g]!) >>> 0;
      const shift = MD5_S[i]!;
      const rot = ((sum << shift) | (sum >>> (32 - shift))) >>> 0;
      B = (B + rot) >>> 0;
      A = temp;
    }

    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }

  const out = new Uint8Array(16);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, a0, true);
  outView.setUint32(4, b0, true);
  outView.setUint32(8, c0, true);
  outView.setUint32(12, d0, true);
  return out;
}

/**
 * RC4 stream cipher (encrypt & decrypt are identical)
 */
export function rc4(key: Uint8Array, data: Uint8Array): Uint8Array {
  const S = new Uint8Array(256);
  for (let i = 0; i < 256; i++) S[i] = i;

  let j = 0;
  const keyLen = key.length;
  for (let i = 0; i < 256; i++) {
    j = (j + S[i]! + key[i % keyLen]!) & 0xff;
    const tmp = S[i]!;
    S[i] = S[j]!;
    S[j] = tmp;
  }

  const out = new Uint8Array(data.length);
  let i = 0;
  j = 0;
  for (let k = 0; k < data.length; k++) {
    i = (i + 1) & 0xff;
    j = (j + S[i]!) & 0xff;
    const tmp = S[i]!;
    S[i] = S[j]!;
    S[j] = tmp;
    const keystreamByte = S[(S[i]! + S[j]!) & 0xff]!;
    out[k] = data[k]! ^ keystreamByte;
  }
  return out;
}

function concatBytes(...arrays: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const arr of arrays) total += arr.length;
  const res = new Uint8Array(total);
  let offset = 0;
  for (const arr of arrays) {
    res.set(arr, offset);
    offset += arr.length;
  }
  return res;
}

function bytesToHex(bytes: Uint8Array): string {
  let hex = "";
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i]!.toString(16).padStart(2, "0").toUpperCase();
  }
  return hex;
}

function padPassword(password: string): Uint8Array {
  const padded = new Uint8Array(32);
  const len = Math.min(32, password.length);
  for (let i = 0; i < len; i++) {
    padded[i] = password.charCodeAt(i) & 0xff;
  }
  for (let i = len; i < 32; i++) {
    padded[i] = PDF_PASSWORD_PADDING[i - len]!;
  }
  return padded;
}

function randomBytes(length: number): Uint8Array {
  const buf = new Uint8Array(length);
  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(buf);
  } else {
    for (let i = 0; i < length; i++) {
      buf[i] = Math.floor(Math.random() * 256);
    }
  }
  return buf;
}

function xorKey(key: Uint8Array, val: number): Uint8Array {
  const out = new Uint8Array(key.length);
  for (let i = 0; i < key.length; i++) {
    out[i] = key[i]! ^ val;
  }
  return out;
}

export interface EncryptPdfOptions {
  userPassword: string;
  ownerPassword?: string | undefined;
  allowPrinting?: boolean | undefined;
  allowCopying?: boolean | undefined;
  allowModifying?: boolean | undefined;
  allowAnnotating?: boolean | undefined;
}

/**
 * Encrypt a PDF document with standard ISO 32000-1 V=2, R=3, 128-bit RC4 password protection.
 * Compatible with Chrome, Edge, Firefox, Safari, macOS Preview, Adobe Acrobat, and pdfjs-dist.
 */
export async function encryptPdfDocumentBytes(
  buffer: ArrayBuffer,
  options: EncryptPdfOptions
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const userPassword = options.userPassword ?? "";
  if (!userPassword) {
    throw new Error("Please enter a password to protect the PDF.");
  }
  const ownerPassword =
    options.ownerPassword && options.ownerPassword.length > 0
      ? options.ownerPassword
      : `${userPassword}_bg_owner_${Date.now()}`;

  // 1. Check if input is already encrypted
  const probeDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  if (probeDoc.isEncrypted) {
    throw new Error(
      "This PDF is already password-protected. Please unlock it first using Unlock PDF before setting a new password."
    );
  }

  probeDoc.setProducer("bg.tools PDF Security Suite");

  // 2. Normalize into classic cross-reference table (no ObjStm) so every stream is a finalized PDFRawStream
  const normalizedBytes = await probeDoc.save({
    useObjectStreams: false,
    updateFieldAppearances: false,
  });

  const doc = await PDFDocument.load(normalizedBytes, { ignoreEncryption: true });
  const pageCount = doc.getPageCount();
  const context = doc.context;

  // 3. Ensure trailer has a 16-byte Document /ID array
  const fileId = randomBytes(16);
  const fileIdHex = PDFHexString.of(bytesToHex(fileId));
  const idArray = PDFArray.withContext(context);
  idArray.push(fileIdHex);
  idArray.push(fileIdHex);
  context.trailerInfo.ID = idArray;

  // 4. Compute ISO 32000-1 Table 22 permissions integer P (signed 32-bit)
  // Base -3904 (0xFFFFF0C0): bits 1-2 = 0, bits 7-8 = 1, bits 13-32 = 1, all user permission bits off
  let perm = -3904;
  if (options.allowPrinting !== false) {
    perm |= (1 << 2) | (1 << 11); // Bit 3 (print) + Bit 12 (high-res print)
  }
  if (options.allowCopying !== false) {
    perm |= (1 << 4) | (1 << 9); // Bit 5 (copy) + Bit 10 (extract accessibility)
  }
  if (options.allowModifying) {
    perm |= (1 << 3) | (1 << 10); // Bit 4 (modify) + Bit 11 (assemble)
  }
  if (options.allowAnnotating) {
    perm |= (1 << 5) | (1 << 8); // Bit 6 (annotations) + Bit 9 (fill forms)
  }
  const signedP = perm | 0;
  const pBytesLE = new Uint8Array(4);
  new DataView(pBytesLE.buffer).setInt32(0, signedP, true);

  // 5. Algorithm 3: Compute /O (32 bytes, R=3, keyLen=16)
  const paddedOwner = padPassword(ownerPassword);
  let ownerHash = md5(paddedOwner);
  for (let i = 0; i < 50; i++) {
    ownerHash = md5(ownerHash);
  }
  const ownerKey = ownerHash.slice(0, 16);

  const paddedUser = padPassword(userPassword);
  let oBytes = rc4(ownerKey, paddedUser);
  for (let i = 1; i <= 19; i++) {
    oBytes = rc4(xorKey(ownerKey, i), oBytes);
  }

  // 6. Algorithm 2: Compute 16-byte File Encryption Key (R=3)
  let keyHash = md5(concatBytes(paddedUser, oBytes, pBytesLE, fileId));
  for (let i = 0; i < 50; i++) {
    keyHash = md5(keyHash.slice(0, 16));
  }
  const fileKey = keyHash.slice(0, 16);

  // 7. Algorithm 5: Compute /U (32 bytes, R=3)
  const uDigest = md5(concatBytes(PDF_PASSWORD_PADDING, fileId));
  let u16 = rc4(fileKey, uDigest);
  for (let i = 1; i <= 19; i++) {
    u16 = rc4(xorKey(fileKey, i), u16);
  }
  const uBytes = concatBytes(u16, new Uint8Array(16));

  // 8. Algorithm 1: Encrypt every string & stream in all existing indirect objects
  const computeObjectKey = (objNum: number, genNum: number): Uint8Array => {
    const suffix = new Uint8Array([
      objNum & 0xff,
      (objNum >>> 8) & 0xff,
      (objNum >>> 16) & 0xff,
      genNum & 0xff,
      (genNum >>> 8) & 0xff,
    ]);
    // For 128-bit key (n=16), min(n+5, 16) = 16 bytes
    return md5(concatBytes(fileKey, suffix));
  };

  const encryptObjectRecursive = (obj: PDFObject, objKey: Uint8Array): PDFObject => {
    if (obj instanceof PDFString || obj instanceof PDFHexString) {
      const raw = obj.asBytes();
      const enc = rc4(objKey, raw);
      return PDFHexString.of(bytesToHex(enc));
    }

    if (obj instanceof PDFArray) {
      for (let i = 0; i < obj.size(); i++) {
        const el = obj.get(i);
        const encryptedEl = encryptObjectRecursive(el, objKey);
        if (encryptedEl !== el) {
          obj.set(i, encryptedEl);
        }
      }
      return obj;
    }

    if (obj instanceof PDFDict) {
      for (const [key, val] of obj.entries()) {
        const encryptedVal = encryptObjectRecursive(val, objKey);
        if (encryptedVal !== val) {
          obj.set(key, encryptedVal);
        }
      }
      return obj;
    }

    if (obj instanceof PDFStream) {
      encryptObjectRecursive(obj.dict, objKey);
      const rawContents = obj.getContents();
      const encryptedContents = rc4(objKey, rawContents);
      obj.dict.set(PDFName.of("Length"), PDFNumber.of(encryptedContents.length));
      return PDFRawStream.of(obj.dict, encryptedContents);
    }

    return obj;
  };

  const indirectEntries = context.enumerateIndirectObjects();
  for (const [ref, obj] of indirectEntries) {
    const objKey = computeObjectKey(ref.objectNumber, ref.generationNumber);
    const encryptedObj = encryptObjectRecursive(obj, objKey);
    if (encryptedObj !== obj) {
      context.assign(ref, encryptedObj);
    }
  }

  // 9. Register unencrypted /Encrypt dictionary in trailer AFTER encrypting all existing objects
  const encryptDict = context.obj({
    Filter: PDFName.of("Standard"),
    V: PDFNumber.of(2),
    R: PDFNumber.of(3),
    Length: PDFNumber.of(128),
    P: PDFNumber.of(signedP),
    O: PDFHexString.of(bytesToHex(oBytes)),
    U: PDFHexString.of(bytesToHex(uBytes)),
  });
  const encryptRef = context.register(encryptDict);
  context.trailerInfo.Encrypt = encryptRef;

  // 10. Save with classic xref table (no object streams) so object numbers stay 100% preserved
  const pdfBytes = await doc.save({
    useObjectStreams: false,
    updateFieldAppearances: false,
  });

  return { pdfBytes, pageCount };
}
