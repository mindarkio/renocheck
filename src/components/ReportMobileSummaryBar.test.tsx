// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { riskBandMeterActiveLabelClass } from "@/lib/risk-band-display";
import { buildReportTocEntries } from "@/lib/report-section-toc";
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
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("hides the side jump until scroll, then slides the list in and back", () => {
    vi.useFakeTimers();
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

    const list = screen.getByTestId("report-side-jump-list");
    expect(list.className).toContain("right-2");
    expect(list.getAttribute("data-state")).toBe("closed");
    const indicator = screen.getByTestId("report-jump-indicator");
    expect(indicator.textContent).toContain("公司身份");
    expect(indicator.getAttribute("aria-label")).toContain("目前");
    expect(indicator.querySelector(".sr-only")?.textContent).toBe("目前");
    expect(indicator.textContent?.replace(/目前/g, "")).toContain("公司身份");

    fireEvent.scroll(window);
    expect(list.getAttribute("data-state")).toBe("open");
    const nav = screen.getByRole("navigation", { name: "快速跳轉" });
    expect(nav.className).toContain("bg-white");
    expect(screen.queryByTestId("report-jump-judgment-count")).toBeNull();
    expect(screen.queryByTestId("report-jump-register-dot")).toBeNull();
    expect(nav.textContent).not.toContain("簽約前準備");
    expect(nav.textContent).not.toContain("報告範圍");
    const current = nav.querySelector("[aria-current='location']");
    expect(current?.className).toContain("min-h-[44px]");
    expect(current?.className).toContain("bg-blue-50");
    expect(current?.className).toContain("whitespace-nowrap");
    expect(current?.textContent).toContain("公司身份");
    expect(current?.getAttribute("aria-label")).toContain("目前");
    expect(current?.querySelector("[data-testid='report-jump-current'] .rounded-full")).toBeTruthy();
    expect(current?.querySelector(".sr-only")?.textContent).toBe("目前");

    fireEvent.click(screen.getByRole("link", { name: /公開判詞紀錄/ }));
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.scroll(window);
    fireEvent.click(screen.getByTestId("report-side-jump-backdrop"));
    expect(list.getAttribute("data-state")).toBe("closed");
    fireEvent.scroll(window);

    act(() => {
      vi.advanceTimersByTime(700);
    });
    expect(list.getAttribute("data-state")).toBe("closed");
    expect(screen.getByTestId("report-jump-indicator").className).not.toContain("hidden");
  });

  it("lists 屋宇署名冊 in page order and only badges real records", () => {
    vi.stubGlobal("IntersectionObserver", ImmediateObserver);
    const withRegister = report();
    withRegister.official = {
      ...withRegister.official,
      mwcMatched: true,
      details: { companyName: "合成設計", registrationNo: "MWC1" },
      legalEvents: Array.from({ length: 5 }, () => ({
        sourceType: "court_judgment" as const,
      })) as NonNullable<RiskReport["official"]["legalEvents"]>,
    };
    withRegister.evaluation = {
      ...withRegister.evaluation,
      complianceTrack: {
        ...withRegister.evaluation.complianceTrack,
        isMwcRegistered: true,
        licenseStatus: "active",
      },
    };
    const ids = buildReportTocEntries(withRegister).map((entry) => entry.id);
    expect(ids.indexOf("mwc-register-heading")).toBeGreaterThan(
      ids.indexOf("cr-identity-heading"),
    );
    expect(ids.indexOf("legal-events-heading")).toBeGreaterThan(
      ids.indexOf("mwc-register-heading"),
    );
    expect(buildReportTocEntries(report()).map((entry) => entry.id)).not.toContain(
      "mwc-register-heading",
    );

    render(
      <>
        <div id="report-hero" />
        <ReportMobileSideJump report={withRegister} />
      </>,
    );
    fireEvent.scroll(window);
    const nav = screen.getByRole("navigation", { name: "快速跳轉" });
    const names = [...nav.querySelectorAll("a")].map(
      (anchor) => anchor.getAttribute("aria-label") ?? "",
    );
    const identity = names.findIndex((name) => name.includes("公司身份"));
    const register = names.findIndex((name) => name.includes("屋宇署名冊"));
    const judgments = names.findIndex((name) => name.includes("公開判詞"));
    expect(register).toBeGreaterThan(identity);
    expect(judgments).toBeGreaterThan(register);
    expect(nav.querySelector("[data-testid='report-jump-judgment-count']")?.textContent).toBe(
      "5",
    );
    expect(nav.querySelector("[data-testid='report-jump-register-dot']")).toBeTruthy();
  });

  it("colors the sticky risk level with the light-surface meter class", () => {
    vi.stubGlobal("IntersectionObserver", ImmediateObserver);
    render(
      <>
        <div id="report-hero" />
        <ReportMobileSummaryBar report={report()} />
      </>,
    );
    const prefix = screen.getByText("風險：");
    expect(prefix.className).toContain("text-foreground");
    const level = screen.getByText("中性");
    expect(level.className).toContain("text-primary");
    expect(level.className).toBe(riskBandMeterActiveLabelClass("中性", false));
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
