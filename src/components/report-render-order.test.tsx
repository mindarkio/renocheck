// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));
import { cleanup, render } from "@testing-library/react";
import { buildReportTocEntries } from "@/lib/report-section-toc";
import { riskReportSchema, type RiskReport } from "@/lib/report-schema";
import { LEGAL_LOOKUP_DEGRADED_SECTION_ZH } from "@/lib/legal-event-display";
import {
  LEGAL_EVENTS_NOT_COMPARED_ZH,
  REPORT_SCOPE_LIMITS_BULLETS_ZH,
  REPORT_SCOPE_LIMITS_HEADING_ZH,
  SELF_VERIFY_HEADING_ZH,
  SIGNING_PREP_HEADING_ZH,
  THIRD_PARTY_REDACTION_NOTICE_ZH,
  legalEventsNoneFoundZh,
} from "@/lib/report-trust-copy-zh";
import { formatReportGeneratedAtHkt } from "@/lib/format-report-generated-at";
import { ReportCard } from "./ReportCard";

afterEach(() => cleanup());

function headingIds(container: HTMLElement): string[] {
  return [...container.querySelectorAll("[id$='-heading']")].map(
    (el) => el.id,
  );
}

function loadFixtureReport(fp: string): RiskReport {
  const raw = JSON.parse(
    readFileSync(
      path.join(process.cwd(), "src/test-fixtures/reports", `${fp}.json`),
      "utf8",
    ),
  ) as { report: RiskReport };
  return raw.report;
}

/** 名富 fixture — 2026-11-29 report IA. */
const MINGFU_HEADING_ORDER = [
  "cr-identity-heading",
  "mwc-register-heading",
  "legal-events-heading",
  "self-verify-heading",
  "signing-prep-heading",
  "next-steps-heading",
  "report-limits-heading",
];

const FIXTURE_IDS = [
  "04272ad765a4dd910cf151aee5f04c23",
  "780b6902c105337959d12ec5464576d6",
  "HEAVY",
  "DEGRADED",
  "MWC_MISS",
] as const;

describe("ReportCard section render order", () => {
  it.each(FIXTURE_IDS)("fixture %s 符合 RiskReport schema", (fp) => {
    expect(riskReportSchema.safeParse(loadFixtureReport(fp)).success).toBe(
      true,
    );
  });

  it("名富 fixture：heading id DOM 次序不變", () => {
    const report = loadFixtureReport("04272ad765a4dd910cf151aee5f04c23");
    const { container } = render(<ReportCard report={report} />);
    expect(headingIds(container)).toEqual(MINGFU_HEADING_ORDER);
  });

  it.each([
    [
      "HEAVY",
      [
        "cr-identity-heading",
        "mwc-register-heading",
        "legal-events-heading",
        "self-verify-heading",
        "highlights-heading",
        "actionable-heading",
        "signing-prep-heading",
        "next-steps-heading",
        "report-limits-heading",
      ],
    ],
    [
      "DEGRADED",
      [
        "cr-identity-heading",
        "cr-lookup-unavailable-heading",
        "mwc-register-heading",
        "legal-events-heading",
        "self-verify-heading",
        "signing-prep-heading",
        "next-steps-heading",
        "report-limits-heading",
      ],
    ],
    [
      "MWC_MISS",
      [
        "off-register-heading",
        "cr-identity-heading",
        "legal-events-heading",
        "self-verify-heading",
        "signing-prep-heading",
        "next-steps-heading",
        "report-limits-heading",
      ],
    ],
  ] as const)("%s heading 次序", (fp, order) => {
    const { container } = render(
      <ReportCard report={loadFixtureReport(fp)} />,
    );
    expect(headingIds(container)).toEqual([...order]);
  });

  it("heading level 唔跳級，身份卡係 h2，自助區係 h3", () => {
    const { container } = render(
      <ReportCard
        report={loadFixtureReport("04272ad765a4dd910cf151aee5f04c23")}
      />,
    );
    const levels = [...container.querySelectorAll("h1,h2,h3,h4,h5,h6")].map(
      (el) => Number(el.tagName.slice(1)),
    );
    expect(levels[0]).toBe(1);
    for (let i = 1; i < levels.length; i++) {
      expect(levels[i]).toBeLessThanOrEqual((levels[i - 1] ?? 1) + 1);
    }
    expect(container.querySelector("h2#cr-identity-heading")).not.toBeNull();
    expect(container.querySelector("h4")).toBeNull();
    expect(container.querySelector("h3")).not.toBeNull();
  });

  it("只有一個 h1（公司名）", () => {
    const report = loadFixtureReport("04272ad765a4dd910cf151aee5f04c23");
    const { container } = render(<ReportCard report={report} />);
    expect(container.querySelectorAll("h1")).toHaveLength(1);
    expect(container.querySelector("h1")?.textContent).toContain(
      "名富工程服務有限公司",
    );
  });

  it("雅閣類：相關公開連結同公開討論摘要喺簽約防守建議前面", () => {
    const report = structuredClone(loadFixtureReport("HEAVY"));
    report.signals.retrievalEvidence = [
      {
        url: "https://example.com/public-thread",
        title: "合成公開討論",
        snippetExcerpt: "合成摘錄",
        matchedToken: "合成",
        matchReason: "entity_token",
      },
    ];
    const { container } = render(<ReportCard report={report} />);
    const ids = headingIds(container);
    const evidence = ids.indexOf("retrieval-evidence-heading");
    const discussion = ids.indexOf("highlights-heading");
    const advice = ids.indexOf("actionable-heading");
    expect(evidence).toBeGreaterThan(-1);
    expect(discussion).toBeGreaterThan(evidence);
    expect(advice).toBeGreaterThan(discussion);
    expect(
      container.querySelector("#actionable-heading")?.closest("details")?.open,
    ).toBe(true);

    const toc = buildReportTocEntries(report).map((entry) => entry.id);
    expect(toc.indexOf("highlights-heading")).toBeGreaterThan(
      toc.indexOf("retrieval-evidence-heading"),
    );
    expect(toc.indexOf("actionable-heading")).toBeGreaterThan(
      toc.indexOf("highlights-heading"),
    );
    const labels = buildReportTocEntries(report).map((entry) => entry.label);
    expect(labels).toContain(SIGNING_PREP_HEADING_ZH);
    expect(labels).toContain(REPORT_SCOPE_LIMITS_HEADING_ZH);
    expect(labels.join("\n")).not.toMatch(
      /官方來源|呢份報告查唔到乜|下一步點做|通用簽約提問/,
    );
  });

  it("名富 Hero 只留三粒 chip、摘要原文，範圍收埋而且私隱段唔計入 8 項", () => {
    const report = loadFixtureReport("04272ad765a4dd910cf151aee5f04c23");
    const { container } = render(<ReportCard report={report} />);
    const header = container.querySelector("#report-hero");
    expect(header?.textContent).toContain(report.summaryZh);
    expect(header?.textContent).toContain("政府名冊有登記");
    expect(header?.textContent).toContain("公開討論：未檢出");
    expect(header?.textContent).toContain("公開判詞");
    expect(header?.textContent).not.toContain("查證摘要");
    expect(header?.textContent).not.toContain("一鍵查證");
    expect(header?.textContent).not.toContain("名冊記錄屆滿日");
    expect(header?.textContent).not.toContain("獲授權簽署人");
    expect(header?.textContent).not.toContain("名冊摘錄截至");
    expect(header?.textContent).not.toContain("公司註冊處有紀錄");
    expect(header?.textContent).not.toContain(THIRD_PARTY_REDACTION_NOTICE_ZH);

    const limits = container
      .querySelector("#report-limits-heading")
      ?.closest("details");
    expect(limits?.open).toBe(false);
    expect(limits?.textContent).toContain(
      `${REPORT_SCOPE_LIMITS_BULLETS_ZH.length} 項`,
    );
    expect(REPORT_SCOPE_LIMITS_BULLETS_ZH).toHaveLength(8);
    expect(limits?.textContent).toContain(THIRD_PARTY_REDACTION_NOTICE_ZH);
    const bullets = [...(limits?.querySelectorAll("li") ?? [])];
    expect(bullets).toHaveLength(8);
    expect(
      bullets.some((li) =>
        li.textContent?.includes(THIRD_PARTY_REDACTION_NOTICE_ZH),
      ),
    ).toBe(false);
    expect(container.textContent).not.toContain("想睇吓有冇小額錢債審裁處");

    const prep = container
      .querySelector("#signing-prep-heading")
      ?.closest("details");
    expect(prep?.open).toBe(false);
    for (const details of [limits, prep]) {
      expect(details?.className).toContain("group");
      const chevron = [...(details?.querySelectorAll("summary svg") ?? [])].find(
        (svg) => svg.getAttribute("class")?.includes("group-open:rotate-180"),
      );
      expect(chevron?.getAttribute("aria-hidden")).toBe("true");
    }
  });

  it("判詞四態都渲染自行再查", () => {
    const dated = loadFixtureReport("780b6902c105337959d12ec5464576d6");
    const datedView = render(<ReportCard report={dated} />);
    expect(datedView.container.textContent).toContain(SELF_VERIFY_HEADING_ZH);
    expect(datedView.container.textContent).toContain(
      legalEventsNoneFoundZh(
        formatReportGeneratedAtHkt(dated.official.legalRegistryAsOf ?? ""),
      ),
    );
    datedView.unmount();

    const undated = loadFixtureReport("MWC_MISS");
    const undatedView = render(<ReportCard report={undated} />);
    expect(undatedView.container.textContent).toContain(SELF_VERIFY_HEADING_ZH);
    expect(undatedView.container.textContent).not.toContain(
      "本站已匯入嘅判詞庫未有對應紀錄",
    );
    expect(undatedView.container.textContent).not.toContain(
      LEGAL_EVENTS_NOT_COMPARED_ZH,
    );
    undatedView.unmount();

    const degraded = loadFixtureReport("DEGRADED");
    const degradedView = render(<ReportCard report={degraded} />);
    expect(degradedView.container.textContent).toContain(
      LEGAL_LOOKUP_DEGRADED_SECTION_ZH,
    );
    expect(degradedView.container.textContent).toContain(SELF_VERIFY_HEADING_ZH);
    degradedView.unmount();

    const notCompared = structuredClone(
      loadFixtureReport("04272ad765a4dd910cf151aee5f04c23"),
    );
    notCompared.official = {
      ...notCompared.official,
      legalEvents: [],
      legalLookupStatus: undefined,
      legalRegistryAsOf: undefined,
    };
    const missingView = render(<ReportCard report={notCompared} />);
    expect(missingView.container.textContent).toContain(LEGAL_EVENTS_NOT_COMPARED_ZH);
    expect(missingView.container.textContent).toContain(SELF_VERIFY_HEADING_ZH);
  });
});
