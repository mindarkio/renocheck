import type { SupabaseClient } from "@supabase/supabase-js";
import type { RiskReport } from "@/lib/report-schema";
import { buildCompanyKey } from "./company-key";
import { shouldUpsertPublicCompanyPage } from "./eligibility";
import {
  buildCompanySlug,
  buildNameOnlyAliasSlug,
} from "./slug";
import type {
  CompanyPublicLegalEvent,
  CompanyPublicPageRow,
  CompanyPublicPageUpsert,
} from "./types";

const TABLE = "company_public_pages";
const ALIAS_TABLE = "company_public_page_aliases";

function isMissingRelationError(
  error: { code?: string; message?: string } | null,
): boolean {
  if (!error) return false;
  const msg = (error.message ?? "").toLowerCase();
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("could not find the table")
  );
}

export function buildPublicPageUpsertFromReport(
  report: RiskReport,
  fingerprint?: string,
): CompanyPublicPageUpsert | null {
  if (!shouldUpsertPublicCompanyPage(report)) return null;

  const displayName = report.entity.displayName.trim();
  const cr = report.official.companiesRegistry;
  const brNo = cr?.brNo?.trim() || null;
  const mwcReg = report.official.details?.registrationNo?.trim() || null;
  const slug = buildCompanySlug({
    displayName,
    brNo,
    mwcRegistrationNo: mwcReg,
  });
  const companyKey = buildCompanyKey({
    brNo,
    mwcRegistrationNo: mwcReg,
    displayName,
  });

  const legalEvents: CompanyPublicLegalEvent[] = (
    report.official.legalEvents ?? []
  )
    .slice(0, 10)
    .map((ev) => ({
      caseRef: ev.caseRef,
      court: ev.court,
      eventDate: ev.eventDate,
      sourceUrl: ev.sourceUrl,
    }));

  const nameAlias = buildNameOnlyAliasSlug(displayName);
  const aliasSlugs =
    nameAlias && nameAlias !== slug ? [nameAlias] : [];

  return {
    slug,
    company_key: companyKey,
    display_name: displayName,
    br_no: brNo,
    mwc_registration_no: mwcReg,
    mwc_matched: report.official.mwcMatched === true,
    mwc_company_name: report.official.details?.companyName?.trim() || null,
    mwc_expiry_date: report.official.details?.expiryDate ?? null,
    cr_matched: cr?.matched === true,
    cr_match_tier: cr?.matchTier ?? null,
    cr_name_zh: cr?.nameZh?.trim() || null,
    cr_name_en: cr?.nameEn?.trim() || null,
    cr_company_type: cr?.companyType?.trim() || null,
    cr_incorporation_date: cr?.incorporationDate ?? null,
    cr_icris_home_url: cr?.icrisHomeUrl?.trim() || null,
    legal_events: legalEvents,
    last_verified_at: new Date().toISOString(),
    published: true,
    source_fingerprint: fingerprint ?? null,
    aliasSlugs,
  };
}

export type PublicPageWriteMode =
  /** Normal user search: create or update, and publish if eligible. */
  | "publish"
  /** Registry retry: refresh an already published page only; never create or publish. */
  | "refresh_published_only";

export async function upsertCompanyPublicPage(
  supabase: SupabaseClient,
  report: RiskReport,
  fingerprint?: string,
  mode: PublicPageWriteMode = "publish",
): Promise<{ upserted: boolean; skipped?: string; missingTable?: boolean }> {
  const built = buildPublicPageUpsertFromReport(report, fingerprint);
  if (!built) {
    return { upserted: false, skipped: "not_eligible" };
  }

  const { aliasSlugs, ...page } = built;

  const { data: existing, error: existingErr } = await supabase
    .from(TABLE)
    .select("slug, published")
    .eq("company_key", page.company_key)
    .maybeSingle();

  if (existingErr) {
    if (isMissingRelationError(existingErr)) {
      return { upserted: false, missingTable: true, skipped: "table_missing" };
    }
    console.warn(
      JSON.stringify({
        event: "company_public_page_lookup_failed",
        message: existingErr.message,
      }),
    );
    return { upserted: false, skipped: "lookup_error" };
  }

  const existingPublished = existing ? existing.published === true : false;
  if (mode === "refresh_published_only" && !existingPublished) {
    return { upserted: false, skipped: "retry_not_published" };
  }

  // Keep the first published slug stable; never overwrite a failed lookup into an existing page.
  const slugToUse = (existing?.slug as string | undefined) ?? page.slug;
  const payload = {
    ...page,
    // A genuine user search publishes an eligible backfilled (unpublished) row.
    published: mode === "publish" ? true : existingPublished,
    slug: slugToUse,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase
    .from(TABLE)
    .upsert(payload, { onConflict: "company_key" });

  if (error) {
    if (isMissingRelationError(error)) {
      return { upserted: false, missingTable: true, skipped: "table_missing" };
    }
    console.warn(
      JSON.stringify({
        event: "company_public_page_upsert_failed",
        message: error.message,
        code: error.code,
      }),
    );
    return { upserted: false, skipped: "upsert_error" };
  }

  if (aliasSlugs?.length) {
    for (const alias of aliasSlugs) {
      if (alias === slugToUse) continue;
      const { error: aliasErr } = await supabase.from(ALIAS_TABLE).upsert(
        { alias_slug: alias, canonical_slug: slugToUse },
        { onConflict: "alias_slug" },
      );
      if (aliasErr && !isMissingRelationError(aliasErr)) {
        console.warn(
          JSON.stringify({
            event: "company_public_page_alias_failed",
            message: aliasErr.message,
          }),
        );
      }
    }
  }

  return { upserted: true };
}

export async function getPublishedCompanyPageBySlug(
  supabase: SupabaseClient,
  slug: string,
): Promise<
  | { kind: "page"; page: CompanyPublicPageRow }
  | { kind: "redirect"; canonicalSlug: string }
  | { kind: "missing" }
  | { kind: "table_missing" }
> {
  const { data, error } = await supabase
    .from(TABLE)
    .select(
      "slug, company_key, display_name, br_no, mwc_registration_no, mwc_matched, mwc_company_name, mwc_expiry_date, cr_matched, cr_match_tier, cr_name_zh, cr_name_en, cr_company_type, cr_incorporation_date, cr_icris_home_url, legal_events, last_verified_at, published, source_fingerprint",
    )
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();

  if (error) {
    if (isMissingRelationError(error)) return { kind: "table_missing" };
    console.warn(
      JSON.stringify({
        event: "company_public_page_read_failed",
        message: error.message,
      }),
    );
    return { kind: "missing" };
  }

  if (data) {
    return { kind: "page", page: normalizeRow(data) };
  }

  const { data: alias, error: aliasErr } = await supabase
    .from(ALIAS_TABLE)
    .select("canonical_slug")
    .eq("alias_slug", slug)
    .maybeSingle();

  if (aliasErr) {
    if (isMissingRelationError(aliasErr)) return { kind: "table_missing" };
    return { kind: "missing" };
  }

  if (alias?.canonical_slug) {
    return { kind: "redirect", canonicalSlug: String(alias.canonical_slug) };
  }

  return { kind: "missing" };
}

export async function listPublishedCompanyPagesForSitemap(
  supabase: SupabaseClient,
): Promise<Array<{ slug: string; lastVerifiedAt: string }>> {
  const { data, error } = await supabase
    .from(TABLE)
    .select("slug, last_verified_at")
    .eq("published", true)
    .order("last_verified_at", { ascending: false })
    .limit(5000);

  if (error) {
    if (isMissingRelationError(error)) return [];
    console.warn(
      JSON.stringify({
        event: "company_public_page_sitemap_failed",
        message: error.message,
      }),
    );
    return [];
  }

  return (data ?? []).map((row) => ({
    slug: String(row.slug),
    lastVerifiedAt: String(row.last_verified_at),
  }));
}

function normalizeRow(data: Record<string, unknown>): CompanyPublicPageRow {
  const legal = Array.isArray(data.legal_events) ? data.legal_events : [];
  return {
    slug: String(data.slug),
    company_key: String(data.company_key),
    display_name: String(data.display_name),
    br_no: (data.br_no as string | null) ?? null,
    mwc_registration_no: (data.mwc_registration_no as string | null) ?? null,
    mwc_matched: Boolean(data.mwc_matched),
    mwc_company_name: (data.mwc_company_name as string | null) ?? null,
    mwc_expiry_date: (data.mwc_expiry_date as string | null) ?? null,
    cr_matched: Boolean(data.cr_matched),
    cr_match_tier:
      (data.cr_match_tier as CompanyPublicPageRow["cr_match_tier"]) ?? null,
    cr_name_zh: (data.cr_name_zh as string | null) ?? null,
    cr_name_en: (data.cr_name_en as string | null) ?? null,
    cr_company_type: (data.cr_company_type as string | null) ?? null,
    cr_incorporation_date: (data.cr_incorporation_date as string | null) ?? null,
    cr_icris_home_url: (data.cr_icris_home_url as string | null) ?? null,
    legal_events: legal as CompanyPublicLegalEvent[],
    last_verified_at: String(data.last_verified_at),
    published: Boolean(data.published),
    source_fingerprint: (data.source_fingerprint as string | null) ?? null,
  };
}

const ORIGIN_TABLE = "company_public_page_quote_origins";

/** Record that this fingerprint was searched from the quote confirm step. */
export async function recordQuoteOrigin(
  supabase: SupabaseClient,
  fingerprint: string,
): Promise<void> {
  const { error } = await supabase
    .from(ORIGIN_TABLE)
    .upsert({ fingerprint }, { onConflict: "fingerprint" });
  if (error && !isMissingRelationError(error)) {
    console.warn(
      JSON.stringify({
        event: "company_public_page_quote_origin_write_failed",
        message: error.message,
      }),
    );
  }
}

/** A genuine later user search of the same fingerprint clears the quote-origin flag. */
export async function clearQuoteOrigin(
  supabase: SupabaseClient,
  fingerprint: string,
): Promise<void> {
  const { error } = await supabase
    .from(ORIGIN_TABLE)
    .delete()
    .eq("fingerprint", fingerprint);
  if (error && !isMissingRelationError(error)) {
    console.warn(
      JSON.stringify({
        event: "company_public_page_quote_origin_clear_failed",
        message: error.message,
      }),
    );
  }
}

/**
 * True when the fingerprint is recorded as quote-origin. If the origin table is
 * missing or unreadable, returns true (fail closed: a retry must not publish).
 */
export async function isQuoteOriginFingerprint(
  supabase: SupabaseClient,
  fingerprint: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from(ORIGIN_TABLE)
    .select("fingerprint")
    .eq("fingerprint", fingerprint)
    .maybeSingle();
  if (error) {
    if (!isMissingRelationError(error)) {
      console.warn(
        JSON.stringify({
          event: "company_public_page_quote_origin_read_failed",
          message: error.message,
        }),
      );
    }
    return true;
  }
  return Boolean(data);
}
