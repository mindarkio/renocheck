// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ReportCard } from "./ReportCard";
import { DISCLAIMER_VERSION, REPORT_VERSION } from "@/lib/constants";
import { buildEvaluationStub } from "@/lib/evaluation-stub";
import type { RiskReport } from "@/lib/report-schema";
import { THIRD_PARTY_REDACTION_NOTICE_ZH } from "@/lib/report-trust-copy-zh";

afterEach(() => {
  cleanup();
});

// Approved S5 copy, pinned as a literal so a constant edit cannot pass silently.
const APPROVED_NOTICE_ZH =
  "為保障私隱，報告引述嘅網上內容入面第三者嘅姓名、電話、地址等，已用 [姓名]、[電話]、[地址] 等代替。公司名稱同官方登記資料照原樣顯示。";

function report(withHighlight: boolean): RiskReport {
  const evaluation = buildEvaluationStub({
    overallGrade: "C",
    confidence: "medium",
    mwcMatched: false,
    boundHitCount: withHighlight ? 1 : 0,
    highlightCount: withHighlight ? 1 : 0,
  });
  return {
    reportVersion: REPORT_VERSION,
    entity: {
      displayName: "合成測試有限公司",
      matchType: "company_name",
      queryEcho: "合成測試有限公司",
      searchLabelUsed: "合成測試有限公司",
      nameAlignment: "user_only",
    },
    grade: "C",
    confidence: "medium",
    evaluation,
    summaryZh: "公開資料摘要。",
    official: { mwcMatched: false, legalLookupStatus: "ok" },
    signals: {
      discussionCount: withHighlight ? 1 : 0,
      themes: withHighlight ? ["溝通"] : [],
      highlights: withHighlight
        ? [
            {
              summaryZh: "公開討論提及工期。",
              url: "https://example.com/thread/1",
              sourceName: "示例討論區",
            },
          ]
        : [],
      retrievalEvidence: [],
      contractChecklist: ["佔位"],
      actionableClauses: [],
    },
    disclaimerVersion: DISCLAIMER_VERSION,
    generatedAt: "2026-10-18T12:00:00.000Z",
  };
}

describe("ReportCard third-party redaction notice", () => {
  it("keeps the approved notice off the report hero and the report body", () => {
    expect(THIRD_PARTY_REDACTION_NOTICE_ZH).toBe(APPROVED_NOTICE_ZH);
    const { container } = render(<ReportCard report={report(false)} />);
    const header = container.querySelector("#report-hero");
    expect(header?.textContent).toContain("公開資料摘要。");
    expect(header?.textContent).not.toContain("查證摘要");
    expect(header?.textContent).not.toContain(THIRD_PARTY_REDACTION_NOTICE_ZH);
    expect(container.textContent).not.toContain(THIRD_PARTY_REDACTION_NOTICE_ZH);
    expect(container.querySelector("#report-limits-heading")).toBeNull();
  });

  it("does not repeat the notice beside cited discussion cards", () => {
    render(<ReportCard report={report(true)} />);
    expect(document.getElementById("highlights-heading")).toBeTruthy();
    expect(document.body.textContent ?? "").not.toContain(APPROVED_NOTICE_ZH);
  });
});
