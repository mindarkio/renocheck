import "server-only";

import {
  QUOTE_PDF_ENCRYPTED_ZH,
  QUOTE_PDF_MAGIC_ZH,
  QUOTE_PDF_PAGES_ZH,
  QUOTE_PDF_SIZE_ZH,
  QUOTE_PDF_TYPE_ZH,
  QUOTE_PDF_UNREADABLE_ZH,
  QUOTE_FILE_MIXED_ZH,
  QUOTE_FILE_TOO_MANY_ZH,
  QUOTE_IMAGE_DAMAGED_ZH,
  QUOTE_IMAGE_HEIC_ZH,
  QUOTE_IMAGE_TOO_SMALL_ZH,
  QUOTE_IMAGE_TOTAL_SIZE_ZH,
  QUOTE_IMAGE_TYPE_ZH,
} from "@/lib/quote-analysis/copy";
import {
  inspectQuoteImage,
  QUOTE_IMAGE_MAX_COUNT,
  QUOTE_IMAGE_MAX_TOTAL_BYTES,
  type ImageRejectReason,
  type QuoteImageMediaType,
} from "@/lib/quote-analysis/image";
import { hasPdfMagic, inspectPdf, type PdfRejectReason } from "@/lib/quote-analysis/pdf";

export type QuoteUploadFile = { bytes: Uint8Array; mediaType: string };

export type QuoteModelInput =
  | { kind: "pdf"; bytes: Uint8Array }
  | {
      kind: "images";
      images: Array<{ bytes: Uint8Array; mediaType: QuoteImageMediaType }>;
    };

export type QuoteDocumentCheck =
  | { ok: true; pageCount: number; input: QuoteModelInput }
  | { ok: false; status: number; message: string };

const PDF_MESSAGE: Record<PdfRejectReason, string> = {
  type: QUOTE_PDF_TYPE_ZH,
  magic: QUOTE_PDF_MAGIC_ZH,
  size: QUOTE_PDF_SIZE_ZH,
  pages: QUOTE_PDF_PAGES_ZH,
  encrypted: QUOTE_PDF_ENCRYPTED_ZH,
  unreadable: QUOTE_PDF_UNREADABLE_ZH,
};

const IMAGE_MESSAGE: Record<ImageRejectReason, string> = {
  type: QUOTE_IMAGE_TYPE_ZH,
  heic: QUOTE_IMAGE_HEIC_ZH,
  damaged: QUOTE_IMAGE_DAMAGED_ZH,
  too_small: QUOTE_IMAGE_TOO_SMALL_ZH,
  too_large_pixels: QUOTE_IMAGE_DAMAGED_ZH,
};

function looksLikePdf(file: QuoteUploadFile): boolean {
  return file.mediaType.toLowerCase() === "application/pdf" || hasPdfMagic(file.bytes);
}

/**
 * Validates the uploaded files before any slot, budget, or model call.
 * One PDF, or 1 to 6 images of the same quotation. Never a mix.
 */
export function inspectQuoteUpload(files: readonly QuoteUploadFile[]): QuoteDocumentCheck {
  if (files.length === 0) {
    return { ok: false, status: 400, message: QUOTE_PDF_TYPE_ZH };
  }
  const pdfs = files.filter(looksLikePdf);
  if (pdfs.length > 0 && pdfs.length !== files.length) {
    return { ok: false, status: 400, message: QUOTE_FILE_MIXED_ZH };
  }
  if (pdfs.length > 0) {
    if (files.length > 1) {
      return { ok: false, status: 400, message: QUOTE_FILE_TOO_MANY_ZH };
    }
    const file = files[0]!;
    const pdf = inspectPdf(file.bytes, file.mediaType);
    if (!pdf.ok) {
      const status = pdf.reason === "size" ? 413 : 400;
      return { ok: false, status, message: PDF_MESSAGE[pdf.reason] };
    }
    return { ok: true, pageCount: pdf.pageCount, input: { kind: "pdf", bytes: file.bytes } };
  }

  if (files.length > QUOTE_IMAGE_MAX_COUNT) {
    return { ok: false, status: 400, message: QUOTE_FILE_TOO_MANY_ZH };
  }
  const total = files.reduce((sum, file) => sum + file.bytes.byteLength, 0);
  if (total > QUOTE_IMAGE_MAX_TOTAL_BYTES) {
    return { ok: false, status: 413, message: QUOTE_IMAGE_TOTAL_SIZE_ZH };
  }
  const images: Array<{ bytes: Uint8Array; mediaType: QuoteImageMediaType }> = [];
  for (const file of files) {
    const check = inspectQuoteImage(file.bytes);
    if (!check.ok) {
      return { ok: false, status: 400, message: IMAGE_MESSAGE[check.reason] };
    }
    images.push({ bytes: file.bytes, mediaType: check.mediaType });
  }
  return { ok: true, pageCount: images.length, input: { kind: "images", images } };
}
