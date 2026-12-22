import { describe, expect, it } from "vitest";
import { REPORT_VERSION } from "@/lib/constants";
import { buildEvaluationStub } from "@/lib/evaluation-stub";
import { CR_ESERVICES_URL } from "@/lib/report-trust-copy-zh";
import type { CompaniesRegistryOfficial, RiskReport } from "@/lib/report-schema";
import {
  qualifiesForPublicCompanyPage,
  shouldUpsertPublicCompanyPage,
} from "./eligibility";
import { buildPublicPageUpsertFromReport } from "./snapshot";
import { COMPANY_PAGE_FORBIDDEN_PHRASES_ZH } from "./copy-zh";

function crBase(
  overrides: Partial<CompaniesRegistryOfficial> = {},
): CompaniesRegistryOfficial {
  return {
    lookupStatus: "ok",
    retrievedAt: "2026-12-22T00:00:00.000Z",
    hints: [],
    icrisHomeUrl: CR_ESERVICES_URL,
    ...overrides,
  };
}

function qualifyingReport(
  overrides: Partial<RiskReport> & {
    official?: Partial<RiskReport["official"]>;
    entity?: Partial<RiskReport["entity"]>;
  } = {},
): RiskReport {
  const { official: officialOverride, entity: entityOverride, ...rest } =
    overrides;
  const evaluation = buildEvaluationStub({
    overallGrade: "C",
    confidence: "medium",
    mwcMatched: officialOverride?.mwcMatched ?? true,
    boundHitCount: 0,
    highlightCount: 0,
  });
  return {
    reportVersion: REPORT_VERSION,
    entity: {
      displayName: "名富工程服務有限公司",
      matchType: "company_name",
      queryEcho: "名富工程服務有限公司",
      searchLabelUsed: "名富工程服務有限公司",
      nameAlignment: "mwc_authoritative",
      ...entityOverride,
    },
    grade: "C",
    confidence: "medium",
    evaluation,
    summaryZh: "公開資料摘要。",
    official: {
      mwcMatched: true,
      details: {
        companyName: "名富工程服務有限公司",
        registrationNo: "MWC 4020/2011",
        expiryDate: "2027-12-31",
        authorizedSignatory: "SHOULD_NOT_PUBLISH",
      },
      companiesRegistry: crBase({
        matched: true,
        matchTier: "B",
        brNo: "22300931",
        nameZh: "名富工程服務有限公司",
        nameEn: "MING FU ENGINEERING SERVICES LIMITED",
        companyType: "私人股份有限公司",
        incorporationDate: "2011-05-01",
      }),
      legalEvents: [
        {
          sourceType: "court_judgment",
          caseRef: "DCCJ 1/2020",
          court: "區域法院",
          eventDate: "2020-01-15",
          judgmentCategory: "general_contract_debt",
          partyRole: "defendant",
          hearingKeyPointsZh: ["公開判詞摘要"],
          sourceUrl: "https://legalref.judiciary.hk/example",
          matchReasonZh: "公司名稱",
        },
      ],
      ...officialOverride,
    },
    signals: {
      discussionCount: 3,
      themes: ["裝修"],
      highlights: [
        {
          summaryZh: "網上討論不應公開",
          url: "https://example.com/t/1",
        },
      ],
      retrievalEvidence: [],
      actionableClauses: [],
      contractChecklist: ["有無書面合約？"],
    },
    disclaimerVersion: "1.0.0",
    generatedAt: "2026-12-22T00:00:00.000Z",
    ...rest,
  };
}

describe("public company page eligibility", () => {
  it("accepts the first-batch bar: MWC + CR tier B + BR + stable name", () => {
    expect(qualifiesForPublicCompanyPage(qualifyingReport()).ok).toBe(true);
    expect(shouldUpsertPublicCompanyPage(qualifyingReport())).toBe(true);
  });

  it("rejects phone-only, ambiguous, tier C, and CR-error-only rows", () => {
    expect(
      qualifiesForPublicCompanyPage(
        qualifyingReport({
          entity: {
            displayName: "91234567",
            matchType: "phone",
            queryEcho: "91234567",
            searchLabelUsed: "91234567",
            nameAlignment: "user_only",
          },
        }),
      ).ok,
    ).toBe(false);

    expect(
      qualifiesForPublicCompanyPage(
        qualifyingReport({
          entity: {
            displayName: "名富工程服務有限公司",
            matchType: "company_name",
            queryEcho: "名富",
            searchLabelUsed: "名富",
            nameAlignment: "ambiguous",
          },
        }),
      ).ok,
    ).toBe(false);

    expect(
      qualifiesForPublicCompanyPage(
        qualifyingReport({
          official: {
            mwcMatched: true,
            details: {
              companyName: "名富工程服務有限公司",
              registrationNo: "MWC 4020/2011",
            },
            companiesRegistry: crBase({
              matched: true,
              matchTier: "C",
              brNo: "22300931",
            }),
          },
        }),
      ).ok,
    ).toBe(false);

    expect(
      qualifiesForPublicCompanyPage(
        qualifyingReport({
          official: {
            mwcMatched: false,
            details: undefined,
            companiesRegistry: crBase({
              lookupStatus: "error",
              matched: false,
            }),
            legalEvents: undefined,
          },
        }),
      ).ok,
    ).toBe(false);
  });

  it("does not upsert when lookup is degraded", () => {
    const degraded = qualifyingReport({
      official: {
        mwcMatched: true,
        details: {
          companyName: "名富工程服務有限公司",
          registrationNo: "MWC 4020/2011",
        },
        legalLookupStatus: "timeout",
        companiesRegistry: crBase({
          matched: true,
          matchTier: "B",
          brNo: "22300931",
        }),
      },
    });
    expect(shouldUpsertPublicCompanyPage(degraded)).toBe(false);
  });

  it("builds a public snapshot without private or discussion fields", () => {
    const row = buildPublicPageUpsertFromReport(
      qualifyingReport(),
      "aabbccddeeff00112233445566778899",
    );
    expect(row).not.toBeNull();
    expect(row!.slug).toBe("22300931-名富工程服務有限公司");
    expect(row!.br_no).toBe("22300931");
    expect(row!.mwc_registration_no).toBe("MWC 4020/2011");
    expect(JSON.stringify(row)).not.toContain("SHOULD_NOT_PUBLISH");
    expect(JSON.stringify(row)).not.toContain("網上討論不應公開");
    expect(row!.legal_events[0]?.sourceUrl).toContain("legalref.judiciary.hk");
    for (const phrase of COMPANY_PAGE_FORBIDDEN_PHRASES_ZH) {
      expect(JSON.stringify(row)).not.toContain(phrase);
    }
  });
});
