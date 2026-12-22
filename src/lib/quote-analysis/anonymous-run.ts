import "server-only";

import { takeMemoryRateLimit } from "@/lib/memory-rate-limit";
import {
  isQuoteAnalysisAvailable,
  microUsdFromTokens,
  reserveMicroUsd,
} from "@/lib/quote-analysis/config";
import {
  reserveAnonymousQuoteSpend,
  settleAnonymousQuoteSpend,
  takeAnonymousQuoteSlot,
} from "@/lib/quote-analysis/anon-budget";
import {
  QUOTE_ACK_ERROR_ZH,
  QUOTE_ANON_LIMIT_ZH,
  QUOTE_BUDGET_ZH,
  QUOTE_FAILED_ZH,
  QUOTE_NOT_QUOTATION_ZH,
  QUOTE_PDF_SIZE_ZH,
  QUOTE_PDF_TYPE_ZH,
  QUOTE_RATE_LIMIT_ZH,
  QUOTE_UNAVAILABLE_API_ZH,
} from "@/lib/quote-analysis/copy";
import {
  inspectQuoteUpload,
  type QuoteModelInput,
  type QuoteUploadFile,
} from "@/lib/quote-analysis/document";
import type { QuoteModelResult } from "@/lib/quote-analysis/provider";
import { parseQuoteModelObject } from "@/lib/quote-analysis/schema";
import {
  hashQuotePendingToken,
  newQuotePendingToken,
  savePendingQuoteAnalysis,
} from "@/lib/quote-analysis/pending-store";

const ANALYZE_WINDOW_MS = 60_000;
const ANALYZE_LIMIT = 5;
const MAX_DECLARED_BYTES = 4_500_000;

/**
 * What a logged-out browser may see before email verification: a count only.
 * No item ids, statuses, labels, or company name.
 */
export type AnonymousAnalysisBody = {
  error?: string;
  message?: string;
  pending?: true;
  unclearCount?: number;
};

export type AnonymousAnalysisResult = {
  status: number;
  body: AnonymousAnalysisBody;
  /** Set only when a result was stored. The route puts it in an httpOnly cookie. */
  pendingToken?: string;
};

export function countUnclearQuoteItems(
  items: ReadonlyArray<{ status: string }>,
): number {
  return items.filter((item) => item.status === "vague" || item.status === "missing").length;
}

/**
 * Logged-out step. Runs the full checklist analysis once, stores the result
 * against a hashed browser token, and returns only the unclear count.
 */
export async function runAnonymousQuoteAnalysis(input: {
  acknowledged: boolean;
  files: QuoteUploadFile[];
  ip: string;
  env?: Record<string, string | undefined>;
  now?: number;
  model: (document: QuoteModelInput) => Promise<QuoteModelResult>;
}): Promise<AnonymousAnalysisResult> {
  const env = input.env ?? process.env;
  const now = input.now ?? Date.now();
  if (!isQuoteAnalysisAvailable(env)) {
    return { status: 503, body: { error: "quote_unavailable", message: QUOTE_UNAVAILABLE_API_ZH } };
  }
  if (!takeMemoryRateLimit(`quote-extract:${input.ip}`, ANALYZE_LIMIT, ANALYZE_WINDOW_MS, now)) {
    return { status: 429, body: { error: "rate_limited", message: QUOTE_RATE_LIMIT_ZH } };
  }
  if (!input.acknowledged) {
    return { status: 400, body: { error: "acknowledgement_required", message: QUOTE_ACK_ERROR_ZH } };
  }
  if (input.files.length === 0) {
    return { status: 400, body: { error: "invalid_pdf", message: QUOTE_PDF_TYPE_ZH } };
  }
  const totalBytes = input.files.reduce((sum, file) => sum + file.bytes.byteLength, 0);
  if (totalBytes > MAX_DECLARED_BYTES) {
    return { status: 413, body: { error: "invalid_pdf", message: QUOTE_PDF_SIZE_ZH } };
  }

  // File checks come before the network slot and the budget hold, so an invalid file uses neither.
  const document = inspectQuoteUpload(input.files);
  if (!document.ok) {
    return { status: document.status, body: { error: "invalid_pdf", message: document.message } };
  }

  const slot = await takeAnonymousQuoteSlot(input.ip, env, new Date(now));
  if (slot === "limited") {
    return { status: 429, body: { error: "anon_limited", message: QUOTE_ANON_LIMIT_ZH } };
  }
  if (slot !== "ok") {
    return { status: 503, body: { error: "quote_unavailable", message: QUOTE_FAILED_ZH } };
  }

  const reserve = reserveMicroUsd(document.pageCount);
  const hold = await reserveAnonymousQuoteSpend(reserve, env);
  if (hold === "budget") {
    return { status: 503, body: { error: "quote_paused", message: QUOTE_BUDGET_ZH } };
  }
  if (hold === "unavailable") {
    return { status: 503, body: { error: "quote_unavailable", message: QUOTE_FAILED_ZH } };
  }

  let modelResult: QuoteModelResult;
  try {
    modelResult = await input.model(document.input);
  } catch {
    await settleAnonymousQuoteSpend(hold, null);
    return { status: 503, body: { error: "quote_llm_failed", message: QUOTE_FAILED_ZH } };
  }
  const actual =
    modelResult.inputTokens == null || modelResult.outputTokens == null
      ? null
      : microUsdFromTokens(modelResult.inputTokens, modelResult.outputTokens);
  await settleAnonymousQuoteSpend(hold, actual);

  const parsed = parseQuoteModelObject(modelResult.object);
  if (parsed.kind === "invalid") {
    return { status: 503, body: { error: "quote_llm_failed", message: QUOTE_FAILED_ZH } };
  }
  if (parsed.kind === "not_quotation") {
    // The model already ran, so the network slot stays used.
    return { status: 200, body: { error: "not_quotation", message: QUOTE_NOT_QUOTATION_ZH } };
  }

  const token = newQuotePendingToken();
  const saved = await savePendingQuoteAnalysis({
    tokenHash: hashQuotePendingToken(token),
    pageCount: document.pageCount,
    items: parsed.items,
    companyName: parsed.companyName,
    inputTokens: modelResult.inputTokens,
    outputTokens: modelResult.outputTokens,
    costMicroUsd: actual ?? reserve,
  });
  if (!saved) {
    return { status: 503, body: { error: "quote_unavailable", message: QUOTE_FAILED_ZH } };
  }

  return {
    status: 200,
    body: { pending: true, unclearCount: countUnclearQuoteItems(parsed.items) },
    pendingToken: token,
  };
}
