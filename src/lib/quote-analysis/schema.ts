import { z } from "zod";
import { redactFeedbackComment } from "@/lib/feedback/redact";
import { COMPANY_NAME_MAX_LENGTH } from "@/lib/report-schema";
import { QUOTE_CHECK_ITEMS, type QuoteCheckStatus } from "@/lib/quote-selfcheck";
import { isQuoteArithmeticEnabled } from "@/lib/quote-analysis/config";
import {
  QUOTE_FINDING_ARITHMETIC_CLEAR_ZH,
  QUOTE_FINDING_ARITHMETIC_MISMATCH_ZH,
  QUOTE_FINDING_CLEAR_ZH,
  QUOTE_FINDING_EVIDENCE_LABEL_ZH,
  QUOTE_FINDING_IDENTITY_KNOWN_ZH,
  QUOTE_FINDING_MISSING_ZH,
  QUOTE_FINDING_NA_ZH,
  QUOTE_FINDING_VAGUE_WITH_EVIDENCE_ZH,
  QUOTE_FINDING_VAGUE_ZH,
} from "@/lib/quote-analysis/copy";

export const QUOTE_ANALYSIS_VERSION = "1.0.0";

/** Model may return a longer excerpt. Stored and shown text is capped below. */
export const QUOTE_EVIDENCE_RAW_MAX = 2000;
/** 20 checklist rows plus arithmetic, each with a short redacted excerpt, stay well under the DB cap. */
export const QUOTE_EVIDENCE_STORED_MAX = 120;

const ARITHMETIC_ID = "arithmetic";
const QUOTE_IDENTITY_ID = "quote_identity";

const STATUS_VALUES = ["clear", "vague", "missing", "na"] as const;

export function activeQuoteCheckIds(
  env: Record<string, string | undefined> = process.env,
): string[] {
  const ids: string[] = QUOTE_CHECK_ITEMS.map((item) => item.id);
  if (isQuoteArithmeticEnabled(env)) ids.push(ARITHMETIC_ID);
  return ids;
}

export type StoredQuoteItem = {
  id: string;
  status: QuoteCheckStatus;
  /** Redacted excerpt from this quotation. Absent on rows saved before excerpts were stored. */
  evidence?: string | null;
};

export type QuoteFindingOptions = {
  /** Extracted or confirmed company name is already known, so identity copy must not imply otherwise. */
  companyNameKnown?: boolean;
};

export type ParsedQuoteModel =
  | { kind: "not_quotation" }
  | { kind: "quotation"; items: StoredQuoteItem[]; companyName: string | null }
  | { kind: "invalid" };

/** Control chars, bidi overrides/isolates, and zero-width characters. */
const COMPANY_NAME_STRIP =
  /[\u0000-\u001f\u007f-\u009f\u061c\u200b-\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/gu;

/** Cleans the company name for display and for the company-name columns on quote_analyses. */
export function normalizeQuoteCompanyName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.replace(COMPANY_NAME_STRIP, "").replace(/\s+/gu, " ").trim();
  if (!text) return null;
  const chars = Array.from(text);
  if (chars.length <= COMPANY_NAME_MAX_LENGTH) return text;
  return chars.slice(0, COMPANY_NAME_MAX_LENGTH).join("");
}

function statusSchema() {
  return z.enum(STATUS_VALUES);
}

export const quoteExtractSchema = z.object({
  companyName: z.string().nullable(),
});

export function quoteLlmSchema(ids: readonly string[]) {
  const idTuple = ids as [string, ...string[]];
  return z.object({
    isQuotation: z.boolean(),
    companyName: z.string().nullable(),
    items: z
      .array(
        z.object({
          id: z.enum(idTuple),
          status: statusSchema(),
          evidence: z.string().max(QUOTE_EVIDENCE_RAW_MAX).nullable().optional(),
        }),
      )
      .max(ids.length),
  });
}

export function parseQuoteModelObject(
  value: unknown,
  ids: readonly string[] = activeQuoteCheckIds(),
): ParsedQuoteModel {
  const parsed = quoteLlmSchema(ids).safeParse(value);
  if (!parsed.success) return { kind: "invalid" };

  const byId = new Map<string, { status: QuoteCheckStatus; evidence: string | null }>();
  for (const item of parsed.data.items) {
    if (!byId.has(item.id)) {
      byId.set(item.id, {
        status: item.status,
        evidence: normalizeQuoteEvidence(item.evidence),
      });
    }
  }

  const items: StoredQuoteItem[] = ids.map((id) => {
    const row = byId.get(id);
    const item: StoredQuoteItem = {
      id,
      status: row?.status ?? "missing",
    };
    if (row?.evidence) item.evidence = row.evidence;
    return item;
  });

  const informative = items.some(
    (item) => item.status === "clear" || item.status === "vague",
  );
  if (!parsed.data.isQuotation && !informative) {
    return { kind: "not_quotation" };
  }
  return {
    kind: "quotation",
    items,
    companyName: normalizeQuoteCompanyName(parsed.data.companyName),
  };
}

/**
 * Short redacted excerpt safe to store and show. Empty, non-text, and
 * punctuation-only values are dropped. Personal data is masked first.
 */
export function normalizeQuoteEvidence(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const redacted = redactFeedbackComment(value).replace(/\s+/gu, " ").trim();
  if (!redacted || !/[\p{L}\p{N}]/u.test(redacted)) return null;
  const chars = Array.from(redacted);
  if (chars.length <= QUOTE_EVIDENCE_STORED_MAX) return redacted;
  return chars.slice(0, QUOTE_EVIDENCE_STORED_MAX).join("");
}

function evidenceImpliesUnknownCompany(text: string): boolean {
  return (
    /(?:沒有|未有|未列|未知|找不到|缺少|未見|不詳|欠|冇).{0,4}(?:公司(?:名稱|名)|商號)/u.test(text) ||
    /(?:公司(?:名稱|名)|商號).{0,4}(?:沒有|未有|未知|不詳|欠|找不到)/u.test(text)
  );
}

function withEvidence(sentence: string, evidence: string | null): string {
  return evidence ? `${sentence}${QUOTE_FINDING_EVIDENCE_LABEL_ZH}${evidence}` : sentence;
}

export function quoteFindingText(item: StoredQuoteItem, options?: QuoteFindingOptions): string {
  const evidence = normalizeQuoteEvidence(item.evidence);
  if (item.id === ARITHMETIC_ID) {
    const sentence =
      item.status === "clear"
        ? QUOTE_FINDING_ARITHMETIC_CLEAR_ZH
        : item.status === "na"
          ? QUOTE_FINDING_NA_ZH
          : QUOTE_FINDING_ARITHMETIC_MISMATCH_ZH;
    return withEvidence(sentence, evidence);
  }
  if (
    item.id === QUOTE_IDENTITY_ID &&
    options?.companyNameKnown &&
    (item.status === "vague" || item.status === "missing")
  ) {
    const safe = evidence && !evidenceImpliesUnknownCompany(evidence) ? evidence : null;
    return withEvidence(QUOTE_FINDING_IDENTITY_KNOWN_ZH, safe);
  }
  const sentence =
    item.status === "clear"
      ? QUOTE_FINDING_CLEAR_ZH
      : item.status === "vague"
        ? evidence
          ? QUOTE_FINDING_VAGUE_WITH_EVIDENCE_ZH
          : QUOTE_FINDING_VAGUE_ZH
        : item.status === "missing"
          ? QUOTE_FINDING_MISSING_ZH
          : QUOTE_FINDING_NA_ZH;
  return withEvidence(sentence, evidence);
}

export function groupQuoteAnalysisItems<T extends { id: string; status: string }>(
  items: readonly T[],
): { ask: T[]; settled: T[] } {
  const rank = new Map<string, number>(QUOTE_CHECK_ITEMS.map((item, index) => [item.id, index]));
  const sortInChecklistOrder = (rows: T[]) =>
    [...rows].sort((a, b) => (rank.get(a.id) ?? 1_000) - (rank.get(b.id) ?? 1_000));
  const ofStatus = (status: string) => sortInChecklistOrder(items.filter((item) => item.status === status));
  return {
    ask: [...ofStatus("vague"), ...ofStatus("missing")],
    settled: [...ofStatus("clear"), ...ofStatus("na")],
  };
}

export function quoteItemLabel(id: string): string {
  if (id === ARITHMETIC_ID) return "加總是否相符";
  return QUOTE_CHECK_ITEMS.find((row) => row.id === id)?.label ?? id;
}
