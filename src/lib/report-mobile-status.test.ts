import { describe, expect, it } from "vitest";
import { REPORT_VERSION } from "./constants";
import { buildEvaluationStub } from "./evaluation-stub";
import {
  CR_STATUS_CHIP_MATCHED_ZH,
  CR_STATUS_CHIP_UNAVAILABLE_ZH,
  CR_STATUS_CHIP_UNCONFIRMED_ZH,
} from "./report-trust-copy-zh";
import type { RiskReport } from "./report-schema";
import {
  MOBILE_EMPTY_STATUS_ZH,
  mobileForumStatus,
  mobileIdentityStatus,
  mobileLegalStatus,
  mobileMwcStatus,
} from "./report-mobile-status";

function report(overrides: Partial<RiskReport> = {}): RiskReport {
  const evaluation = buildEvaluationStub({
    overallGrade: "C",
    confidence: "low",
    mwcMatched: false,
    boundHitCount: 0,
    highlightCount: 0,
  });
  return {
    reportVersion: REPORT_VERSION,
    entity: {
      displayName: "合成測試",
      matchType: "company_name",
      queryEcho: "合成測試",
      searchLabelUsed: "合成測試",
      nameAlignment: "user_only",
    },
    grade: "C",
    confidence: "low",
    evaluation: {
      ...evaluation,
      riskBandZh: "中性",
      reputationTrack: { disputeLevel: "none_detected", recentDisputeCount: 0 },
    },
    summaryZh: "公開資料摘要。",
    official: { mwcMatched: false, legalEvents: [], legalLookupStatus: "ok" },
    signals: {
      discussionCount: 0,
      themes: [],
      retrievalEvidence: [],
      contractChecklist: ["?"],
      actionableClauses: [],
      boundHitCount: 0,
    },
    disclaimerVersion: "1.0.0",
    generatedAt: "2026-10-18T12:00:00.000Z",
    ...overrides,
  };
}

const crBase = {
  retrievedAt: "2026-10-18T12:00:00.000Z",
  hints: [] as const,
  icrisHomeUrl: "https://www.icris.cr.gov.hk/",
};

describe("mobile verification defaults", () => {
  it("starts closed for 未有對應紀錄", () => {
    const empty = report();
    expect(mobileMwcStatus(empty)).toMatchObject({
      label: MOBILE_EMPTY_STATUS_ZH,
      open: false,
    });
    expect(mobileIdentityStatus(empty)).toMatchObject({
      label: MOBILE_EMPTY_STATUS_ZH,
      open: false,
    });
    expect(mobileLegalStatus(empty)).toMatchObject({
      label: MOBILE_EMPTY_STATUS_ZH,
      open: false,
    });
    expect(mobileForumStatus(empty).open).toBe(false);
  });

  it("starts closed for incomplete lookups（今次未齊）", () => {
    const crDown = report({
      official: {
        mwcMatched: false,
        legalEvents: [],
        legalLookupStatus: "ok",
        companiesRegistry: {
          ...crBase,
          lookupStatus: "timeout",
          hints: [],
        },
      },
    });
    expect(mobileIdentityStatus(crDown)).toMatchObject({
      label: CR_STATUS_CHIP_UNAVAILABLE_ZH,
      open: false,
    });

    const legalDown = report({
      official: { mwcMatched: false, legalEvents: [], legalLookupStatus: "error" },
    });
    expect(mobileLegalStatus(legalDown)).toMatchObject({
      label: "今次未齊",
      open: false,
    });
  });

  it("stays open for a register row, an unconfirmed identity, or a discussion lead", () => {
    const matched = report({
      official: {
        mwcMatched: true,
        details: { companyName: "合成測試有限公司", registrationNo: "MWC 1/2020" },
        legalEvents: [
          {
            sourceType: "court_judgment",
            caseRef: "HCLA 1/2024",
            court: "高院",
            eventDate: "2024-01-01",
            judgmentCategory: "employment_renovation",
            partyRole: "defendant",
            outcomeHint: "defendant_liable",
            hearingKeyPointsZh: ["合成"],
            sourceUrl: "https://example.com/j",
            matchReasonZh: "合成",
          },
        ],
        legalLookupStatus: "ok",
        companiesRegistry: {
          ...crBase,
          lookupStatus: "ok",
          matched: true,
          brNo: "00000000",
          hints: [],
        },
      },
      signals: {
        discussionCount: 1,
        themes: [],
        highlights: [{ summaryZh: "合成提及", url: "https://example.com/x" }],
        retrievalEvidence: [],
        contractChecklist: ["?"],
        actionableClauses: [],
        boundHitCount: 1,
      },
    });
    expect(mobileMwcStatus(matched).open).toBe(true);
    expect(mobileIdentityStatus(matched)).toMatchObject({
      label: CR_STATUS_CHIP_MATCHED_ZH,
      open: true,
    });
    expect(mobileLegalStatus(matched).open).toBe(true);
    expect(mobileForumStatus(matched).open).toBe(true);

    const unconfirmed = report({
      official: {
        mwcMatched: false,
        legalEvents: [],
        companiesRegistry: {
          ...crBase,
          lookupStatus: "ok",
          matched: false,
          matchAmbiguous: true,
          hints: [],
        },
      },
    });
    expect(mobileIdentityStatus(unconfirmed)).toMatchObject({
      label: CR_STATUS_CHIP_UNCONFIRMED_ZH,
      open: true,
    });
  });
});
