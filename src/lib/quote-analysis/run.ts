import "server-only";

import { takeMemoryRateLimit } from "@/lib/memory-rate-limit";
import {
  QUOTE_FREE_ANALYSES_PER_DAY,
  isQuoteAnalysisAvailable,
  microUsdFromTokens,
  quoteDailyBudgetMicroUsd,
  quoteDailyCallCap,
  quoteFreeDailyBudgetMicroUsd,
  reserveMicroUsd,
} from "@/lib/quote-analysis/config";
import {
  QUOTE_ACK_ERROR_ZH,
  QUOTE_AUTH_REQUIRED_ZH,
  QUOTE_BUDGET_ZH,
  QUOTE_FAILED_ZH,
  QUOTE_NOT_QUOTATION_ZH,
  QUOTE_PDF_SIZE_ZH,
  QUOTE_PDF_TYPE_ZH,
  QUOTE_QUOTA_ZH,
  QUOTE_RATE_LIMIT_ZH,
  QUOTE_UNAVAILABLE_API_ZH,
} from "@/lib/quote-analysis/copy";
import {
  inspectQuoteUpload,
  type QuoteModelInput,
  type QuoteUploadFile,
} from "@/lib/quote-analysis/document";
import {
  parseQuoteModelObject,
  quoteFindingText,
  quoteItemLabel,
  type StoredQuoteItem,
} from "@/lib/quote-analysis/schema";
import type { QuoteModelResult } from "@/lib/quote-analysis/provider";
import type { QuoteStore } from "@/lib/quote-analysis/store";

const ANALYZE_WINDOW_MS = 60_000;
const ANALYZE_LIMIT = 5;
const MAX_DECLARED_BYTES = 4_500_000;

export type QuoteModel = (
  document: QuoteModelInput,
) => Promise<QuoteModelResult>;

export type QuoteAnalysisBody = {
  error?: string;
  message?: string;
  id?: string;
  /** Current response only. Not stored on the checklist row. */
  companyName?: string | null;
  items?: Array<{ id: string; label: string; status: string; finding: string }>;
};

export type QuoteAnalysisResponse = {
  status: number;
  body: QuoteAnalysisBody;
};


export async function runQuoteAnalysis(input: {
  userId: string | null;
  acknowledged: boolean;
  files: QuoteUploadFile[];
  ip: string;
  env?: Record<string, string | undefined>;
  now?: number;
  model: QuoteModel;
  store: QuoteStore;
}): Promise<QuoteAnalysisResponse> {
  const env = input.env ?? process.env;
  const now = input.now ?? Date.now();

  if (!isQuoteAnalysisAvailable(env)) {
    return json(503, { error: "quote_unavailable", message: QUOTE_UNAVAILABLE_API_ZH });
  }
  if (!input.userId) {
    return json(401, { error: "auth_required", message: QUOTE_AUTH_REQUIRED_ZH });
  }
  if (!takeMemoryRateLimit(`quote:${input.ip}`, ANALYZE_LIMIT, ANALYZE_WINDOW_MS, now)) {
    return json(429, { error: "rate_limited", message: QUOTE_RATE_LIMIT_ZH });
  }
  if (!input.acknowledged) {
    return json(400, {
      error: "acknowledgement_required",
      message: QUOTE_ACK_ERROR_ZH,
    });
  }
  if (input.files.length === 0) {
    return json(400, { error: "invalid_pdf", message: QUOTE_PDF_TYPE_ZH });
  }
  const totalBytes = input.files.reduce((sum, file) => sum + file.bytes.byteLength, 0);
  if (totalBytes > MAX_DECLARED_BYTES) {
    return json(413, { error: "invalid_pdf", message: QUOTE_PDF_SIZE_ZH });
  }

  // File checks come before quota and budget, so an invalid file uses neither.
  const pdf = inspectQuoteUpload(input.files);
  if (!pdf.ok) {
    return json(pdf.status, { error: "invalid_pdf", message: pdf.message });
  }

  if (
    !takeMemoryRateLimit(
      `quote-user:${input.userId}`,
      ANALYZE_LIMIT,
      ANALYZE_WINDOW_MS,
      now,
    )
  ) {
    return json(429, { error: "rate_limited", message: QUOTE_RATE_LIMIT_ZH });
  }

  const reserve = reserveMicroUsd(pdf.pageCount);
  const begun = await input.store.begin({
    userId: input.userId,
    reserveMicroUsd: reserve,
    dailyLimit: QUOTE_FREE_ANALYSES_PER_DAY,
    capMicroUsd: quoteDailyBudgetMicroUsd(env),
    freeCapMicroUsd: quoteFreeDailyBudgetMicroUsd(env),
    callCap: quoteDailyCallCap(env),
  });
  if (!begun.ok) {
    if (begun.reason === "quota") {
      return json(429, { error: "quota", message: QUOTE_QUOTA_ZH });
    }
    if (begun.reason === "budget") {
      return json(503, { error: "quote_paused", message: QUOTE_BUDGET_ZH });
    }
    return json(503, { error: "quote_unavailable", message: QUOTE_FAILED_ZH });
  }

  let modelResult: QuoteModelResult;
  try {
    modelResult = await input.model(pdf.input);
  } catch {
    await input.store.finish({
      claimId: begun.claimId,
      outcome: "failed",
      actualMicroUsd: null,
      pageCount: pdf.pageCount,
      items: null,
      inputTokens: null,
      outputTokens: null,
    });
    return json(503, { error: "quote_llm_failed", message: QUOTE_FAILED_ZH });
  }

  // A missing count is not zero. Null tells SQL to book the reservation.
  const actual =
    modelResult.inputTokens == null || modelResult.outputTokens == null
      ? null
      : microUsdFromTokens(modelResult.inputTokens, modelResult.outputTokens);
  const parsed = parseQuoteModelObject(modelResult.object);

  if (parsed.kind === "invalid") {
    await input.store.finish({
      claimId: begun.claimId,
      outcome: "failed",
      actualMicroUsd: actual,
      pageCount: pdf.pageCount,
      items: null,
      inputTokens: modelResult.inputTokens,
      outputTokens: modelResult.outputTokens,
    });
    return json(503, { error: "quote_llm_failed", message: QUOTE_FAILED_ZH });
  }

  if (parsed.kind === "not_quotation") {
    await input.store.finish({
      claimId: begun.claimId,
      outcome: "failed",
      actualMicroUsd: actual,
      pageCount: pdf.pageCount,
      items: null,
      inputTokens: modelResult.inputTokens,
      outputTokens: modelResult.outputTokens,
    });
    return json(200, { error: "not_quotation", message: QUOTE_NOT_QUOTATION_ZH });
  }

  const stored = await input.store.finish({
    claimId: begun.claimId,
    outcome: "succeeded",
    actualMicroUsd: actual,
    pageCount: pdf.pageCount,
    items: parsed.items,
    inputTokens: modelResult.inputTokens,
    outputTokens: modelResult.outputTokens,
  });
  if (!stored.analysisId) {
    return json(503, { error: "quote_llm_failed", message: QUOTE_FAILED_ZH });
  }

  return json(200, {
    id: stored.analysisId,
    companyName: parsed.companyName,
    items: parsed.items.map(presentItem),
  });
}

function presentItem(item: StoredQuoteItem) {
  return {
    id: item.id,
    label: quoteItemLabel(item.id),
    status: item.status,
    finding: quoteFindingText(item),
  };
}

function json(status: number, body: QuoteAnalysisBody): QuoteAnalysisResponse {
  return { status, body };
}
