// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ReportMobileSideJump,
  ReportMobileSummaryBar,
} from "./ReportMobileSummaryBar";
import { ReportSidebarToc } from "./ReportSidebarToc";
import { REPORT_VERSION } from "@/lib/constants";
import { buildEvaluationStub } from "@/lib/evaluation-stub";
import type { RiskReport } from "@/lib/report-schema";

function layout(el: HTMLElement, top: number) {
  el.getClientRects = () => [{ top } as DOMRect] as unknown as DOMRectList;
  el.getBoundingClientRect = () =>
    ({
      top,
      left: 0,
      right: 100,
      bottom: top + 24,
      width: 100,
      height: 24,
      x: 0,
      y: top,
      toJSON() {
        return {};
      },
    }) as DOMRect;
}

class ImmediateObserver {
  constructor(private callback: IntersectionObserverCallback) {}
  observe() {
    this.callback(
      [{ isIntersecting: false } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    );
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

function report(): RiskReport {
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
    evaluation: { ...evaluation, riskBandZh: "中性" },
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
  };
}

describe("report jump navigation", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("lists sections on the side rail and marks the current one in one tap", () => {
    vi.stubGlobal("IntersectionObserver", ImmediateObserver);
    const identity = document.createElement("h2");
    identity.id = "cr-identity-heading";
    layout(identity, 40);
    const legal = document.createElement("h2");
    legal.id = "legal-events-heading";
    layout(legal, 800);
    document.body.append(identity, legal);

    render(
      <>
        <div id="report-hero" />
        <ReportMobileSummaryBar report={report()} />
        <ReportMobileSideJump report={report()} />
      </>,
    );

    expect(screen.queryByRole("button", { name: /快速跳轉/ })).toBeNull();
    expect(screen.queryByRole("dialog", { name: "快速跳轉" })).toBeNull();

    const nav = screen.getByRole("navigation", { name: "快速跳轉" });
    expect(nav.getAttribute("data-testid")).toBe("report-side-jump");
    expect(nav.className).toContain("lg:hidden");
    expect(nav.className).toContain("fixed");
    expect(nav.className).toContain("w-11");
    expect(nav.className).not.toContain("writing-mode");
    expect(nav.className).not.toContain("w-4");
    expect(nav.className).not.toContain("w-[4.75rem]");
    const current = nav.querySelector("[aria-current='location']");
    expect(current?.className).toContain("min-h-11");
    expect(current?.className).toContain("w-11");
    expect(current?.className).not.toContain("writing-mode");
    expect(current?.textContent).toContain("公司身份");
    expect(current?.textContent).toContain("目前");
    expect(nav.textContent).not.toContain("簽約前準備");
    expect(nav.textContent).not.toContain("報告範圍");

    fireEvent.click(screen.getByRole("link", { name: /公開判詞紀錄/ }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("marks the current section in the desktop table of contents", () => {
    const identity = document.createElement("h2");
    identity.id = "cr-identity-heading";
    layout(identity, 20);
    document.body.append(identity);

    render(<ReportSidebarToc report={report()} />);
    const toc = document.querySelector("[data-testid='report-sidebar-toc']");
    const current = toc?.querySelector("[aria-current='location']");
    expect(current?.textContent).toContain("公司身份");
    expect(current?.textContent).toContain("目前");
    expect(toc?.textContent).not.toContain("簽約前準備");
    expect(toc?.textContent).not.toContain("報告範圍及限制");
  });
});
