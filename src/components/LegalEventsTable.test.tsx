// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { LegalEventsTable } from "./LegalEventsTable";
import type { OfficialLegalEvent } from "@/lib/legal-event-schema";
import {
  judgmentCategoryLabelZh,
  outcomeHintLabelZh,
  partyRoleLabelZh,
  LEGAL_EVENTS_SCOPE_ZH,
} from "@/lib/legal-event-display";
import { LEGAL_EVENT_SOURCE_LINK_LABEL_ZH } from "@/lib/report-trust-copy-zh";

afterEach(() => cleanup());

function synthEvent(
  partial: Partial<OfficialLegalEvent> & Pick<OfficialLegalEvent, "caseRef">,
): OfficialLegalEvent {
  return {
    sourceType: "court_judgment",
    court: "高等法院原訟法庭",
    eventDate: "2025-02-01",
    partyRole: "defendant",
    judgmentCategory: "employment_renovation",
    sourceUrl: "https://example.com/judgment",
    matchReasonZh: "合成匹配理由",
    hearingKeyPointsZh: ["合成要點"],
    hearingPointsSource: "ai_verified",
    ...partial,
  };
}

describe("LegalEventsTable", () => {
  const events: OfficialLegalEvent[] = [
    synthEvent({
      caseRef: "HCLA 99/2024",
      relatedCaseRefs: ["HCLA 98/2024"],
      neutralCitation: "[2025] HKCFI 9999",
      outcomeHint: "defendant_liable",
    }),
    synthEvent({
      caseRef: "HCLA 97/2024",
      neutralCitation: undefined,
      outcomeHint: undefined,
    }),
  ];

  it("card layout 保留 8 個欄位標籤與內容", () => {
    const { container } = render(<LegalEventsTable events={events} />);
    expect(screen.getAllByTestId("legal-event-card")).toHaveLength(2);
    expect(container.querySelector("table")).toBeNull();

    const card = screen.getAllByTestId("legal-event-card")[0];
    expect(card.textContent).toContain("HCLA 99/2024");
    expect(card.textContent).toContain("HCLA 98/2024");
    expect(container.textContent).toContain("[2025] HKCFI 9999");
    expect(container.textContent).toContain(
      partyRoleLabelZh("defendant"),
    );
    expect(container.textContent).toContain(
      judgmentCategoryLabelZh("employment_renovation"),
    );
    expect(container.textContent).toContain(
      outcomeHintLabelZh("defendant_liable"),
    );

    const headers = [
      "案件編號",
      "中立引用",
      "法院",
      "判決日期",
      "公司角色",
      "類別",
      "結果",
      "判詞",
    ];
    for (const h of headers) {
      expect(screen.getAllByText(h).length).toBeGreaterThanOrEqual(1);
    }

    expect(container.textContent).toContain("—");
    expect(container.textContent).toContain(LEGAL_EVENTS_SCOPE_ZH);
    expect(container.innerHTML).not.toContain("lg:sr-only");
    expect(container.innerHTML).not.toContain(">·<");
    for (const dt of container.querySelectorAll("dt")) {
      expect(dt.className).not.toContain("sr-only");
      expect(dt.nextElementSibling?.tagName).toBe("DD");
    }
    expect(container.textContent).toContain("合成匹配理由");
    expect(
      screen.getAllByText(LEGAL_EVENT_SOURCE_LINK_LABEL_ZH).length,
    ).toBeGreaterThanOrEqual(1);
  });

  it("does not make a non-http source URL clickable", () => {
    const { container } = render(
      <LegalEventsTable
        events={[
          synthEvent({
            caseRef: "HCLA 1/2024",
            sourceUrl: "javascript:alert(1)",
            hearingKeyPointQuotesZh: ["合成引文"],
          }),
        ]}
      />,
    );
    expect(container.textContent).toContain(LEGAL_EVENT_SOURCE_LINK_LABEL_ZH);
    expect(container.textContent).toContain("判詞原文（Legal Ref）");
    expect(container.textContent).toContain("合成引文");
    expect(container.innerHTML).not.toContain("javascript:");
    for (const anchor of container.querySelectorAll("a")) {
      expect(anchor.getAttribute("href") ?? "").toMatch(/^https?:\/\//i);
    }
    const label = screen.getByText(LEGAL_EVENT_SOURCE_LINK_LABEL_ZH);
    expect(label.closest("a")).toBeNull();
    expect(label.className).not.toMatch(/text-primary|hover:underline/);
    expect(label.className).toContain("text-foreground");
  });

  it("does not make a userinfo source URL clickable", () => {
    const { container } = render(
      <LegalEventsTable
        events={[
          synthEvent({
            caseRef: "HCLA 2/2024",
            sourceUrl: "https://legalref.judiciary.hk@evil.example/x",
          }),
        ]}
      />,
    );
    expect(container.textContent).toContain(LEGAL_EVENT_SOURCE_LINK_LABEL_ZH);
    expect(container.innerHTML).not.toContain("evil.example");
  });

  it("類別 CJK 標點斷行 span", () => {
    const { container } = render(<LegalEventsTable events={events} />);
    const card = screen.getAllByTestId("legal-event-card")[0];
    const categoryDd = [...card.querySelectorAll("dt")]
      .find((dt) => dt.textContent === "類別")?.nextElementSibling;
    expect(categoryDd?.querySelectorAll("span.whitespace-nowrap")).toHaveLength(2);
    expect(container.textContent).toContain("勞資糾紛");
    expect(container.textContent).toContain("（裝修工程相關）");
  });
});
