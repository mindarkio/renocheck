/**
 * Server-side checks for quotation photos and screenshots.
 * The real format comes from the file header, never the extension or the declared MIME type.
 * Dimensions come from the header; a full decode then confirms the file is not damaged.
 * No model call is used to judge clarity. No new dependency: zlib is built into Node.
 */
import { inflateSync } from "node:zlib";

export const QUOTE_IMAGE_MAX_COUNT = 6;
export const QUOTE_IMAGE_MAX_TOTAL_BYTES = 4_000_000;
export const QUOTE_IMAGE_MIN_SHORT_SIDE = 600;
/** Guards against decompression bombs before decoding. */
const QUOTE_IMAGE_MAX_PIXELS = 40_000_000;

export type QuoteImageMediaType = "image/jpeg" | "image/png" | "image/webp";

export type ImageRejectReason =
  | "type"
  | "heic"
  | "damaged"
  | "too_small"
  | "too_large_pixels";

export type ImageCheck =
  | {
      ok: true;
      mediaType: QuoteImageMediaType;
      width: number;
      height: number;
    }
  | { ok: false; reason: ImageRejectReason };

function startsWith(bytes: Uint8Array, signature: readonly number[], offset = 0): boolean {
  if (bytes.length < offset + signature.length) return false;
  return signature.every((byte, index) => bytes[offset + index] === byte);
}

function ascii(bytes: Uint8Array, offset: number, length: number): string {
  let out = "";
  for (let i = 0; i < length; i += 1) out += String.fromCharCode(bytes[offset + i] ?? 0);
  return out;
}

const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

export function sniffImageType(
  bytes: Uint8Array,
): QuoteImageMediaType | "heic" | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, PNG_SIG)) return "image/png";
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && ascii(bytes, 8, 4) === "WEBP") {
    return "image/webp";
  }
  if (bytes.length >= 12 && ascii(bytes, 4, 4) === "ftyp") {
    const brand = ascii(bytes, 8, 4);
    const heicBrands = ["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1", "heif"];
    if (heicBrands.includes(brand)) return "heic";
  }
  return null;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array, start: number, end: number): number {
  let c = 0xffffffff;
  for (let i = start; i < end; i += 1) c = CRC_TABLE[(c ^ bytes[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}


function checkPng(bytes: Uint8Array): ImageCheck {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 8;
  let width = 0;
  let height = 0;
  let sawHeader = false;
  let sawEnd = false;
  const idat: Uint8Array[] = [];
  while (offset + 12 <= bytes.length) {
    const length = view.getUint32(offset);
    const type = ascii(bytes, offset + 4, 4);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > bytes.length) return { ok: false, reason: "damaged" };
    if (crc32(bytes, offset + 4, dataEnd) !== view.getUint32(dataEnd)) {
      return { ok: false, reason: "damaged" };
    }
    if (!sawHeader) {
      if (type !== "IHDR" || length !== 13) return { ok: false, reason: "damaged" };
      width = view.getUint32(dataStart);
      height = view.getUint32(dataStart + 4);
      sawHeader = true;
    } else if (type === "IDAT") {
      idat.push(bytes.subarray(dataStart, dataEnd));
    } else if (type === "IEND") {
      sawEnd = true;
      break;
    }
    offset = dataEnd + 4;
  }
  if (!sawHeader || !sawEnd || idat.length === 0) return { ok: false, reason: "damaged" };
  if (width < 1 || height < 1) return { ok: false, reason: "damaged" };
  if (width * height > QUOTE_IMAGE_MAX_PIXELS) return { ok: false, reason: "too_large_pixels" };
  try {
    const total = idat.reduce((sum, part) => sum + part.length, 0);
    const joined = new Uint8Array(total);
    let at = 0;
    for (const part of idat) {
      joined.set(part, at);
      at += part.length;
    }
    const inflated = inflateSync(joined, { maxOutputLength: QUOTE_IMAGE_MAX_PIXELS * 8 + 1_000_000 });
    if (inflated.length === 0) return { ok: false, reason: "damaged" };
  } catch {
    return { ok: false, reason: "damaged" };
  }
  return finish("image/png", width, height);
}

function checkJpeg(bytes: Uint8Array): ImageCheck {
  let offset = 2;
  let width = 0;
  let height = 0;
  let sawFrame = false;
  let sawScan = false;
  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) return { ok: false, reason: "damaged" };
    let marker = bytes[offset + 1]!;
    while (marker === 0xff && offset + 2 < bytes.length) {
      offset += 1;
      marker = bytes[offset + 1]!;
    }
    offset += 2;
    if (marker === 0xd9) break; // EOI before any scan
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (offset + 2 > bytes.length) return { ok: false, reason: "damaged" };
    const length = (bytes[offset]! << 8) | bytes[offset + 1]!;
    if (length < 2 || offset + length > bytes.length) return { ok: false, reason: "damaged" };
    const isSof =
      marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isSof) {
      if (length < 7) return { ok: false, reason: "damaged" };
      height = (bytes[offset + 3]! << 8) | bytes[offset + 4]!;
      width = (bytes[offset + 5]! << 8) | bytes[offset + 6]!;
      sawFrame = true;
    }
    if (marker === 0xda) {
      sawScan = true;
      break;
    }
    offset += length;
  }
  if (!sawFrame || !sawScan) return { ok: false, reason: "damaged" };
  // The entropy-coded data must end with EOI (allow trailing padding bytes).
  let end = bytes.length - 1;
  while (end > 0 && bytes[end] === 0x00) end -= 1;
  if (!(bytes[end] === 0xd9 && bytes[end - 1] === 0xff)) return { ok: false, reason: "damaged" };
  if (width < 1 || height < 1) return { ok: false, reason: "damaged" };
  if (width * height > QUOTE_IMAGE_MAX_PIXELS) return { ok: false, reason: "too_large_pixels" };
  return finish("image/jpeg", width, height);
}

function checkWebp(bytes: Uint8Array): ImageCheck {
  if (bytes.length < 20) return { ok: false, reason: "damaged" };
  const riffSize = (bytes[4]! | (bytes[5]! << 8) | (bytes[6]! << 16) | (bytes[7]! << 24)) >>> 0;
  if (riffSize + 8 > bytes.length) return { ok: false, reason: "damaged" };
  const chunk = ascii(bytes, 12, 4);
  const chunkSize = (bytes[16]! | (bytes[17]! << 8) | (bytes[18]! << 16) | (bytes[19]! << 24)) >>> 0;
  const data = 20;
  if (data + chunkSize > bytes.length) return { ok: false, reason: "damaged" };
  let width = 0;
  let height = 0;
  if (chunk === "VP8 ") {
    if (chunkSize < 10) return { ok: false, reason: "damaged" };
    if (!(bytes[data + 3] === 0x9d && bytes[data + 4] === 0x01 && bytes[data + 5] === 0x2a)) {
      return { ok: false, reason: "damaged" };
    }
    width = (bytes[data + 6]! | (bytes[data + 7]! << 8)) & 0x3fff;
    height = (bytes[data + 8]! | (bytes[data + 9]! << 8)) & 0x3fff;
  } else if (chunk === "VP8L") {
    if (chunkSize < 5 || bytes[data] !== 0x2f) return { ok: false, reason: "damaged" };
    const b1 = bytes[data + 1]!;
    const b2 = bytes[data + 2]!;
    const b3 = bytes[data + 3]!;
    const b4 = bytes[data + 4]!;
    width = 1 + (((b2 & 0x3f) << 8) | b1);
    height = 1 + (((b4 & 0x0f) << 10) | (b3 << 2) | ((b2 & 0xc0) >> 6));
  } else if (chunk === "VP8X") {
    if (chunkSize < 10) return { ok: false, reason: "damaged" };
    width = 1 + (bytes[data + 4]! | (bytes[data + 5]! << 8) | (bytes[data + 6]! << 16));
    height = 1 + (bytes[data + 7]! | (bytes[data + 8]! << 8) | (bytes[data + 9]! << 16));
    // Find the image chunk that follows.
    let offset = data + chunkSize + (chunkSize & 1);
    let found = false;
    while (offset + 8 <= bytes.length) {
      const inner = ascii(bytes, offset, 4);
      const size = (bytes[offset + 4]! | (bytes[offset + 5]! << 8) | (bytes[offset + 6]! << 16) | (bytes[offset + 7]! << 24)) >>> 0;
      if (offset + 8 + size > bytes.length) return { ok: false, reason: "damaged" };
      if (inner === "VP8 " || inner === "VP8L" || inner === "ANMF") {
        found = true;
        break;
      }
      offset += 8 + size + (size & 1);
    }
    if (!found) return { ok: false, reason: "damaged" };
  } else {
    return { ok: false, reason: "damaged" };
  }
  if (width < 1 || height < 1) return { ok: false, reason: "damaged" };
  if (width * height > QUOTE_IMAGE_MAX_PIXELS) return { ok: false, reason: "too_large_pixels" };
  return finish("image/webp", width, height);
}

function finish(mediaType: QuoteImageMediaType, width: number, height: number): ImageCheck {
  if (Math.min(width, height) < QUOTE_IMAGE_MIN_SHORT_SIDE) {
    return { ok: false, reason: "too_small" };
  }
  return { ok: true, mediaType, width, height };
}

export function inspectQuoteImage(bytes: Uint8Array): ImageCheck {
  const kind = sniffImageType(bytes);
  if (kind === "heic") return { ok: false, reason: "heic" };
  if (kind === null) return { ok: false, reason: "type" };
  if (kind === "image/png") return checkPng(bytes);
  if (kind === "image/jpeg") return checkJpeg(bytes);
  return checkWebp(bytes);
}
