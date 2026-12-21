/**
 * Browser-side preparation of quotation photos and screenshots.
 * Shrinks the longest side to 2000 px and re-encodes as JPEG (quality 0.8),
 * so phone photos fit the 4 MB total. Runs entirely in the browser.
 */
export const QUOTE_IMAGE_CLIENT_MAX_SIDE = 2000;
export const QUOTE_IMAGE_CLIENT_JPEG_QUALITY = 0.8;
export const QUOTE_CLIENT_MAX_IMAGES = 6;
export const QUOTE_CLIENT_MAX_TOTAL_BYTES = 4_000_000;

export type PreparedSelection =
  | { ok: true; files: File[] }
  | { ok: false; reason: "mixed" | "too_many" | "type" | "heic" | "decode" | "size" };

function ext(name: string): string {
  const i = name.lastIndexOf(".");
  return i >= 0 ? name.slice(i + 1).toLowerCase() : "";
}

export function isPdfLike(file: File): boolean {
  return file.type === "application/pdf" || ext(file.name) === "pdf";
}

export function isHeicLike(file: File): boolean {
  const type = file.type.toLowerCase();
  return type === "image/heic" || type === "image/heif" || ext(file.name) === "heic" || ext(file.name) === "heif";
}

export function isImageLike(file: File): boolean {
  const type = file.type.toLowerCase();
  if (["image/jpeg", "image/png", "image/webp"].includes(type)) return true;
  return ["jpg", "jpeg", "png", "webp"].includes(ext(file.name));
}

async function decode(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; close: () => void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch {
      // Fall through to the <img> path.
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return {
      source: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      close: () => URL.revokeObjectURL(url),
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

export async function prepareQuoteImage(file: File, index: number): Promise<File> {
  const decoded = await decode(file);
  try {
    const longest = Math.max(decoded.width, decoded.height);
    const scale = longest > QUOTE_IMAGE_CLIENT_MAX_SIDE ? QUOTE_IMAGE_CLIENT_MAX_SIDE / longest : 1;
    const width = Math.max(1, Math.round(decoded.width * scale));
    const height = Math.max(1, Math.round(decoded.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(decoded.source, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", QUOTE_IMAGE_CLIENT_JPEG_QUALITY),
    );
    if (!blob) throw new Error("encode");
    return new File([blob], `quote-page-${index + 1}.jpg`, { type: "image/jpeg" });
  } finally {
    decoded.close();
  }
}

/** Validates the selection and compresses images. PDFs pass through unchanged. */
export async function prepareQuoteSelection(list: readonly File[]): Promise<PreparedSelection> {
  if (list.length === 0) return { ok: false, reason: "type" };
  const pdfs = list.filter(isPdfLike);
  if (pdfs.length > 0) {
    if (pdfs.length !== list.length) return { ok: false, reason: "mixed" };
    if (list.length > 1) return { ok: false, reason: "too_many" };
    return { ok: true, files: [list[0]!] };
  }
  if (list.some(isHeicLike)) return { ok: false, reason: "heic" };
  if (!list.every(isImageLike)) return { ok: false, reason: "type" };
  if (list.length > QUOTE_CLIENT_MAX_IMAGES) return { ok: false, reason: "too_many" };
  const out: File[] = [];
  for (let i = 0; i < list.length; i += 1) {
    try {
      out.push(await prepareQuoteImage(list[i]!, i));
    } catch {
      return { ok: false, reason: "decode" };
    }
  }
  const total = out.reduce((sum, file) => sum + file.size, 0);
  if (total > QUOTE_CLIENT_MAX_TOTAL_BYTES) return { ok: false, reason: "size" };
  return { ok: true, files: out };
}
