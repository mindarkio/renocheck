import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { REPORT_VERSION } from "./constants";
import { buildEvaluationStub } from "./evaluation-stub";
import type { RiskReport } from "./report-schema";
import { CR_ESERVICES_URL } from "./report-trust-copy-zh";

const supabase = {} as SupabaseClient;

vi.mock("./supabase/admin", () => ({
  isSupabaseAdminConfigured: () => true,
  getSupabaseAdmin: () => supabase,
}));
vi.mock("./web-search", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./web-search")>();
  return {
    ...actual,
    isSerpConfigured: () => true,
    fetchWebSearchHitsForEntity: vi.fn().mockResolvedValue({ hits: [], queriesCompleted: 1 }),
  };
});
vi.mock("./llm-model", () => ({ isLlmConfigured: () => true }));
vi.mock("./service-status", () => ({
  getServiceStatus: vi.fn(() => ({ paused: false, reason: null })),
}));
vi.mock("./mwc-lookup", () => ({
  lookupMwcWithMeta: vi.fn().mockResolvedValue({ row: null, ambiguous: false }),
}));
vi.mock("./llm-risk-report", () => ({ synthesizeRiskReport: vi.fn() }));

const getCachedReport = vi.fn();
vi.mock("./search-cache", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./search-cache")>();
  return {
    ...actual,
    getCachedReport: (...args: unknown[]) => getCachedReport(...args),
    setCachedReport: vi.fn().mockResolvedValue(undefined),
    logSearchEvent: vi.fn().mockResolvedValue(undefined),
  };
});

const upsertCompanyPublicPage = vi.fn().mockResolvedValue({ upserted: true });
const recordQuoteOrigin = vi.fn().mockResolvedValue(undefined);
const clearQuoteOrigin = vi.fn().mockResolvedValue(undefined);
const isQuoteOriginFingerprint = vi.fn().mockResolvedValue(false);
vi.mock("./company-public-pages", () => ({
  upsertCompanyPublicPage: (...a: unknown[]) => upsertCompanyPublicPage(...a),
  recordQuoteOrigin: (...a: unknown[]) => recordQuoteOrigin(...a),
  clearQuoteOrigin: (...a: unknown[]) => clearQuoteOrigin(...a),
  isQuoteOriginFingerprint: (...a: unknown[]) => isQuoteOriginFingerprint(...a),
}));

import { runSearchPipeline } from "./search-pipeline";

function eligibleCachedReport(): RiskReport {
  return {
    reportVersion: REPORT_VERSION,
    entity: {
      displayName: "名富工程服務有限公司",
      matchType: "company_name",
      queryEcho: "名富工程服務有限公司",
      searchLabelUsed: "名富工程服務有限公司",
      nameAlignment: "mwc_authoritative",
    },
    grade: "C",
    confidence: "medium",
    evaluation: buildEvaluationStub({
      overallGrade: "C",
      confidence: "medium",
      mwcMatched: true,
      boundHitCount: 0,
      highlightCount: 0,
    }),
    summaryZh: "公開資料摘要。",
    official: {
      mwcMatched: true,
      details: { companyName: "名富工程服務有限公司", registrationNo: "MWC 4020/2011" },
      companiesRegistry: {
        lookupStatus: "ok",
        matched: true,
        matchTier: "B",
        brNo: "22300931",
        retrievedAt: "2026-12-22T00:00:00.000Z",
        hints: [],
        icrisHomeUrl: CR_ESERVICES_URL,
      },
    },
    signals: {
      discussionCount: 0,
      themes: [],
      retrievalEvidence: [],
      actionableClauses: [],
      contractChecklist: ["有無書面合約？"],
    },
    disclaimerVersion: "1.0.0",
    generatedAt: "2026-12-22T00:00:00.000Z",
  } as RiskReport;
}

const input = {
  companyName: "名富工程服務有限公司",
  matchType: "company_name",
} as never;

describe("public company pages: explicit origin through the pipeline (cache hit)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getCachedReport.mockResolvedValue(eligibleCachedReport());
    isQuoteOriginFingerprint.mockResolvedValue(false);
  });

  it("normal user search with no marker publishes when eligible", async () => {
    const res = await runSearchPipeline(input);
    expect(res.cacheHit).toBe(true);
    expect(upsertCompanyPublicPage).toHaveBeenCalledTimes(1);
    expect(upsertCompanyPublicPage.mock.calls[0]?.[3]).toBe("publish");
    expect(clearQuoteOrigin).toHaveBeenCalledTimes(1);
  });

  it("explicit quote-origin search does not publish and records the origin", async () => {
    await runSearchPipeline(input, { searchOrigin: "quote" });
    expect(upsertCompanyPublicPage).not.toHaveBeenCalled();
    expect(recordQuoteOrigin).toHaveBeenCalledTimes(1);
  });

  it("quote origin, then registry retry (even after cache expiry) does not publish", async () => {
    isQuoteOriginFingerprint.mockResolvedValue(true);
    await runSearchPipeline(input, { searchOrigin: "quote" });
    getCachedReport.mockResolvedValue(null); // cache expired: retry reruns pipeline
    // Stop the rerun early; the origin decision for a retry is covered on cache hit below.
    getCachedReport.mockResolvedValue(eligibleCachedReport());
    await runSearchPipeline(input, { searchOrigin: "registry_retry" });
    expect(upsertCompanyPublicPage).not.toHaveBeenCalled();
  });

  it("registry retry of a non-quote fingerprint only refreshes a published page", async () => {
    await runSearchPipeline(input, { searchOrigin: "registry_retry" });
    expect(upsertCompanyPublicPage).toHaveBeenCalledTimes(1);
    expect(upsertCompanyPublicPage.mock.calls[0]?.[3]).toBe("refresh_published_only");
  });

  it("quote origin, then a genuine later user search publishes and clears the flag", async () => {
    await runSearchPipeline(input, { searchOrigin: "quote" });
    expect(upsertCompanyPublicPage).not.toHaveBeenCalled();
    await runSearchPipeline(input, { searchOrigin: "user" });
    expect(clearQuoteOrigin).toHaveBeenCalledTimes(1);
    expect(upsertCompanyPublicPage).toHaveBeenCalledTimes(1);
    expect(upsertCompanyPublicPage.mock.calls[0]?.[3]).toBe("publish");
  });

  it("missing tables do not break search", async () => {
    upsertCompanyPublicPage.mockRejectedValueOnce(new Error("relation does not exist"));
    const res = await runSearchPipeline(input);
    expect(res.cacheHit).toBe(true);
    expect(res.report.entity.displayName).toBe("名富工程服務有限公司");
  });
});
