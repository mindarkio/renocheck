import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { assertNotProdDbOutsideProd } from "@/lib/db-guard";
import { QUOTE_MODEL_ID } from "@/lib/quote-analysis/config";
import { normalizeQuoteCompanyName, type StoredQuoteItem } from "@/lib/quote-analysis/schema";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const QUOTE_PENDING_COOKIE = "rc_quote_pending";
export const QUOTE_PENDING_MAX_AGE_SECONDS = 24 * 60 * 60;

const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;

export function newQuotePendingToken(): string {
  return randomBytes(32).toString("base64url");
}

export function isQuotePendingToken(value: string | undefined | null): value is string {
  return typeof value === "string" && TOKEN_RE.test(value);
}

export function hashQuotePendingToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function quotePendingCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: QUOTE_PENDING_MAX_AGE_SECONDS,
  };
}

function dbAllowed(): boolean {
  try {
    assertNotProdDbOutsideProd();
    return true;
  } catch {
    return false;
  }
}

export type PendingQuoteResult = {
  items: StoredQuoteItem[];
  companyName: string | null;
};

export async function savePendingQuoteAnalysis(input: {
  tokenHash: string;
  pageCount: number;
  items: StoredQuoteItem[];
  companyName: string | null;
  inputTokens: number | null;
  outputTokens: number | null;
  costMicroUsd: number | null;
}): Promise<boolean> {
  if (!dbAllowed()) return false;
  const admin = getSupabaseAdmin();
  if (!admin) return false;
  const { data, error } = await admin.rpc("save_quote_pending_analysis", {
    p_token_hash: input.tokenHash,
    p_page_count: input.pageCount,
    p_items: input.items,
    p_company_name: normalizeQuoteCompanyName(input.companyName),
    p_input_tokens: input.inputTokens,
    p_output_tokens: input.outputTokens,
    p_cost_micro: input.costMicroUsd,
    p_model_id: QUOTE_MODEL_ID,
  });
  return !error && typeof data === "string";
}

function readItems(value: unknown): StoredQuoteItem[] | null {
  if (!Array.isArray(value)) return null;
  const items: StoredQuoteItem[] = [];
  for (const row of value) {
    if (!row || typeof row !== "object") return null;
    const record = row as { id?: unknown; status?: unknown };
    if (typeof record.id !== "string" || typeof record.status !== "string") return null;
    items.push({ id: record.id, status: record.status as StoredQuoteItem["status"] });
  }
  return items;
}

/** Reads the unexpired pending result for this browser. Returns null when missing or expired. */
export async function readPendingQuoteAnalysis(
  tokenHash: string,
): Promise<PendingQuoteResult | null> {
  if (!dbAllowed()) return null;
  const admin = getSupabaseAdmin();
  if (!admin) return null;
  const { data, error } = await admin
    .from("quote_pending_analyses")
    .select("items, extracted_company_name, expires_at")
    .eq("token_hash", tokenHash)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (error || !data) return null;
  const items = readItems((data as { items?: unknown }).items);
  if (!items) return null;
  const name = (data as { extracted_company_name?: unknown }).extracted_company_name;
  return { items, companyName: typeof name === "string" ? name : null };
}

/** Moves the pending result to the signed-in account. No model call. */
export async function claimPendingQuoteAnalysis(
  tokenHash: string,
  userId: string,
): Promise<string | null> {
  if (!dbAllowed()) return null;
  const admin = getSupabaseAdmin();
  if (!admin) return null;
  const { data, error } = await admin.rpc("claim_quote_pending_analysis", {
    p_token_hash: tokenHash,
    p_user_id: userId,
  });
  if (error || typeof data !== "string") return null;
  return data;
}

export async function deletePendingQuoteAnalysis(tokenHash: string): Promise<void> {
  if (!dbAllowed()) return;
  const admin = getSupabaseAdmin();
  if (!admin) return;
  await admin.from("quote_pending_analyses").delete().eq("token_hash", tokenHash);
}

/** Daily cleanup of expired unverified results. Missing table (migration not applied) is not a failure. */
export async function purgeExpiredPendingQuoteAnalyses(): Promise<
  { ok: true; deleted: number; pendingMigration: boolean } | { ok: false }
> {
  if (!dbAllowed()) return { ok: false };
  const admin = getSupabaseAdmin();
  if (!admin) return { ok: false };
  const { data, error } = await admin.rpc("purge_quote_pending_analyses");
  if (error) {
    if (error.code === "PGRST202" || error.code === "42883") {
      return { ok: true, deleted: 0, pendingMigration: true };
    }
    return { ok: false };
  }
  const n = typeof data === "string" ? Number(data) : data;
  return { ok: true, deleted: typeof n === "number" && Number.isFinite(n) ? n : 0, pendingMigration: false };
}
