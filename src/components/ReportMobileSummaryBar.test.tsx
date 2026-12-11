// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReportMobileSummaryBar } from "./ReportMobileSummaryBar";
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

  it("opens 快速跳轉 as a side panel and marks the current section", () => {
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
      </>,
    );

    const toggle = screen.getByRole("button", { name: /快速跳轉/ });
    expect(toggle.textContent).toContain("公司身份");
    expect(screen.queryByRole("dialog", { name: "快速跳轉" })).toBeNull();

    fireEvent.click(toggle);
    const dialog = screen.getByRole("dialog", { name: "快速跳轉" });
    expect(dialog.getAttribute("data-testid")).toBe("report-jump-panel");
    expect(dialog.className).toContain("right-0");
    expect(dialog.closest("[data-testid='report-mobile-summary']")).toBeNull();
    const current = dialog.querySelector("[aria-current='location']");
    expect(current?.textContent).toContain("公司身份");
    expect(current?.textContent).toContain("目前");

    fireEvent.click(screen.getByRole("button", { name: "關閉" }));
    expect(screen.queryByRole("dialog", { name: "快速跳轉" })).toBeNull();
  });

  it("marks the current section in the desktop table of contents", () => {
    const signing = document.createElement("h2");
    signing.id = "signing-prep-heading";
    layout(signing, 20);
    document.body.append(signing);

    render(<ReportSidebarToc report={report()} />);
    const current = document
      .querySelector("[data-testid='report-sidebar-toc']")
      ?.querySelector("[aria-current='location']");
    expect(current?.textContent).toContain("簽約前準備");
    expect(current?.textContent).toContain("目前");
  });
});
