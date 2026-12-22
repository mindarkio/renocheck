import type { RiskReport } from "@/lib/report-schema";
import { isSyntheticProbeTerm } from "@/lib/synthetic-probe";
import {
  isReportCrLookupDegraded,
  isReportLookupDegraded,
} from "@/lib/search-cache";

/**
 * Stage-one public company page gate.
 *
 * Filter steps (production search_cache, 22 Dec 2026 HKT, read-only):
 * 1. Named rows → dedupe by BR > MWC reg > normalized name → 426 companies
 * 2. Official match (MWC / CR matched / legal events) → 182
 * 3. Drop phone-only, ambiguous nameAlignment, CR ambiguous, CR tier C,
 *    CR error with no other official data, short names (<4), test/probe → 84
 * 4. First batch (this function): MWC matched + CR matched tier B + BR present
 *    + nameAlignment in (match, mwc_authoritative) + CR status ok → 36
 */
export type PublicPageEligibility =
  | { ok: true }
  | { ok: false; reason: string };

const MIN_NAME_LEN = 4;

export function qualifiesForPublicCompanyPage(
  report: RiskReport,
): PublicPageEligibility {
  const displayName = report.entity.displayName?.trim() ?? "";
  if (!displayName) return { ok: false, reason: "unnamed" };
  if (displayName.length < MIN_NAME_LEN) {
    return { ok: false, reason: "short_name" };
  }
  if (isSyntheticProbeTerm(displayName)) {
    return { ok: false, reason: "probe" };
  }
  const lower = displayName.toLowerCase();
  if (lower.includes("test") || lower.includes("probe") || lower.includes("zzq")) {
    return { ok: false, reason: "test_name" };
  }

  if (report.entity.matchType === "phone") {
    return { ok: false, reason: "phone_only" };
  }

  if (report.entity.nameAlignment === "ambiguous") {
    return { ok: false, reason: "name_alignment_ambiguous" };
  }

  const cr = report.official.companiesRegistry;
  if (cr?.matchAmbiguous) {
    return { ok: false, reason: "cr_ambiguous" };
  }
  if (cr?.matchTier === "C") {
    return { ok: false, reason: "cr_tier_c" };
  }

  const mwcMatched = report.official.mwcMatched === true;
  const crMatched = cr?.matched === true;
  const legalCount = report.official.legalEvents?.length ?? 0;
  const hasOfficial = mwcMatched || crMatched || legalCount > 0;
  if (!hasOfficial) return { ok: false, reason: "no_official" };

  // Registry failed and no other official data → never publish
  if (
    (cr?.lookupStatus === "error" || cr?.lookupStatus === "timeout") &&
    !mwcMatched &&
    legalCount === 0
  ) {
    return { ok: false, reason: "cr_failed_only" };
  }

  // First-batch bar: most complete + most reliable name match
  if (!mwcMatched) return { ok: false, reason: "first_batch_needs_mwc" };
  if (!crMatched) return { ok: false, reason: "first_batch_needs_cr" };
  if (cr?.matchTier !== "B" && cr?.matchTier !== "A") {
    return { ok: false, reason: "first_batch_needs_cr_tier_ab" };
  }
  if (cr?.lookupStatus !== "ok") {
    return { ok: false, reason: "first_batch_needs_cr_ok" };
  }
  const brNo = cr?.brNo?.trim();
  if (!brNo) return { ok: false, reason: "first_batch_needs_br" };

  if (
    report.entity.nameAlignment !== "match" &&
    report.entity.nameAlignment !== "mwc_authoritative"
  ) {
    return { ok: false, reason: "first_batch_needs_stable_name" };
  }

  const mwcReg = report.official.details?.registrationNo?.trim();
  if (!mwcReg) return { ok: false, reason: "first_batch_needs_mwc_reg" };

  return { ok: true };
}

/** Fresh search may update a page only when the lookup succeeded and still qualifies. */
export function shouldUpsertPublicCompanyPage(report: RiskReport): boolean {
  if (isReportLookupDegraded(report)) return false;
  if (isReportCrLookupDegraded(report)) return false;
  return qualifiesForPublicCompanyPage(report).ok;
}
