// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

import { ReportCard } from "./ReportCard";
import { REPORT_VERSION } from "@/lib/constants";
import { buildEvaluationStub } from "@/lib/evaluation-stub";
import type { RiskReport } from "@/lib/report-schema";
import { NON_LIMITED_NOTICE_HEADING_ZH } from "@/lib/report-trust-copy-zh";

function mockMatchMedia(matches: boolean) {
  window.matchMedia = ((query: string) => ({
    matches,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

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
      displayName: "合成設計",
      matchType: "company_name",
      queryEcho: "合成設計",
      searchLabelUsed: "合成設計",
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
    official: {
      mwcMatched: false,
      legalEvents: [],
      legalLookupStatus: "ok",
      companiesRegistry: {
        lookupStatus: "ok",
        matched: true,
        nameZh: "合成設計有限公司",
        nameEn: "SYNTH DESIGN LIMITED",
        companyType: "Private company limited by shares",
        brNo: "00000000",
        retrievedAt: "2026-10-18T12:00:00.000Z",
        hints: [],
        icrisHomeUrl: "https://www.icris.cr.gov.hk/",
      },
    },
    signals: {
      discussionCount: 0,
      themes: [],
      retrievalEvidence: [],
      highlights: [],
      contractChecklist: ["?"],
      actionableClauses: [],
      boundHitCount: 0,
    },
    disclaimerVersion: "1.0.0",
    generatedAt: "2026-10-18T12:00:00.000Z",
    ...overrides,
  };
}

function sectionByTitle(title: string): HTMLElement {
  const found = [...document.querySelectorAll("[id$='-section']")].find((section) =>
    [...section.querySelectorAll("span")].some((span) => span.textContent === title),
  );
  if (!(found instanceof HTMLElement)) {
    throw new Error(`missing section for ${title}`);
  }
  return found;
}

describe("no-data report sections", () => {
  afterEach(() => {
    cleanup();
  });

  it("keeps empty 屋宇署、判詞 and 討論 static, and a matched identity expandable", () => {
    mockMatchMedia(false);
    render(<ReportCard report={report()} />);

    for (const title of ["屋宇署名冊", "公開判詞", "公開討論"]) {
      const section = sectionByTitle(title);
      expect(section.getAttribute("data-static-section")).toBe("true");
      expect(section.querySelector(":scope > button")).toBeNull();
      expect(section.querySelector(":scope > .lucide-chevron-down")).toBeNull();
    }

    const identity = sectionByTitle("公司身份");
    expect(identity.querySelector("button")).toBeTruthy();
    expect(identity.querySelector("svg")).toBeTruthy();
    expect(screen.queryByText(NON_LIMITED_NOTICE_HEADING_ZH)).toBeNull();

    expect(screen.queryByText("簽約前準備")).toBeNull();
    expect(screen.queryByText("報告範圍及限制")).toBeNull();
    expect(screen.getByRole("link", { name: "準備簽約？查看《簽約前核對清單》→" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "了解報告範圍及限制（8 項）" })).toBeTruthy();
  });

  it("keeps a judgment record and a discussion lead expandable", () => {
    mockMatchMedia(false);
    render(
      <ReportCard
        report={report({
          official: {
            mwcMatched: false,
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
        })}
      />,
    );

    expect(sectionByTitle("公開判詞").querySelector("button")).toBeTruthy();
    expect(sectionByTitle("公開討論").querySelector("button")).toBeTruthy();
  });
});
