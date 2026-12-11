// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));
import { CompanyIdentityCard } from "./CompanyIdentityCard";
import { REPORT_VERSION } from "@/lib/constants";
import { buildEvaluationStub } from "@/lib/evaluation-stub";
import type { CompaniesRegistryOfficial, RiskReport } from "@/lib/report-schema";
import {
  CR_CANDIDATE_LIST_EXPLAINER_ZH,
  CR_CANDIDATE_LIST_HEADING_ZH,
} from "@/lib/cr-register/candidate-copy";
import { reportH2SectionClass, reportH3CardClass } from "@/lib/report-tokens";
import {
  COPY_COMPANY_NAME_BUTTON_ZH,
  CR_DATA_ATTRIBUTION_ZH,
  CR_ESERVICES_URL,
  CR_IDENTITY_AMBIGUOUS_ZH,
  CR_IDENTITY_FIELD_LABELS_ZH,
  CR_IDENTITY_INCONCLUSIVE_ZH,
  CR_IDENTITY_NOT_FOUND_ZH,
  CR_IDENTITY_SOURCE_LABEL_ZH,
  CR_LOOKUP_DEGRADED_ZH,
  CR_LOOKUP_UNAVAILABLE_HEADING_ZH,
  REPORT_TRUST_FORBIDDEN_ZH,
  REPORT_TRUST_NEGATED_ALLOWLIST_ZH,
  crBrNoCompareNoteZh,
} from "@/lib/report-trust-copy-zh";

const REPORT_TRUST_BANNED_SUBSTRINGS_ZH = [
  "刊憲",
  "數日",
  "小型申索",
  "觸犯",
  "LRS",
  "傢俬",
  "授權前",
  "匿名條數",
] as const;

function assertClean(text: string): void {
  let t = text;
  for (const ok of REPORT_TRUST_NEGATED_ALLOWLIST_ZH) {
    t = t.split(ok).join("");
  }
  for (const w of REPORT_TRUST_FORBIDDEN_ZH) {
    expect(t).not.toContain(w);
  }
  for (const s of REPORT_TRUST_BANNED_SUBSTRINGS_ZH) {
    expect(t).not.toContain(s);
  }
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function crRegistry(
  overrides: Partial<CompaniesRegistryOfficial> = {},
): CompaniesRegistryOfficial {
  return {
    lookupStatus: "ok",
    retrievedAt: "2026-10-18T12:00:00.000Z",
    hints: [],
    icrisHomeUrl: CR_ESERVICES_URL,
    ...overrides,
  };
}

function minimalReport(
  companiesRegistry?: CompaniesRegistryOfficial,
): RiskReport {
  const evaluation = buildEvaluationStub({
    overallGrade: "C",
    confidence: "medium",
    mwcMatched: false,
    boundHitCount: 0,
    highlightCount: 0,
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
    summaryZh: "摘要",
    official: {
      mwcMatched: false,
      ...(companiesRegistry ? { companiesRegistry } : {}),
    },
    signals: {
      discussionCount: 0,
      themes: [],
      highlights: [],
      retrievalEvidence: [],
      contractChecklist: ["佔位"],
      actionableClauses: [],
    },
    disclaimerVersion: "1.0.0",
    generatedAt: "2026-10-18T12:00:00.000Z",
  };
}

describe("CompanyIdentityCard", () => {
  it("locks written-Chinese status sentences", () => {
    expect(CR_IDENTITY_NOT_FOUND_ZH).toBe(
      "公司註冊處開放數據（存續本地公司）找不到與此名稱完全對應的紀錄。",
    );
    expect(CR_IDENTITY_INCONCLUSIVE_ZH).toBe(
      "公司註冊處開放數據有結果，但未能確定與此名稱屬同一公司，故不顯示公司資料。",
    );
    expect(CR_IDENTITY_AMBIGUOUS_ZH).toBe(
      "公司註冊處開放數據有多於一間名稱相近的公司，本報告未能確定是哪一間，故不顯示公司資料。請以商業登記號碼再次查詢。",
    );
    expect(crBrNoCompareNoteZh("C1111111")).toBe(
      "公司註冊處開放數據顯示商業登記號碼為 C1111111，可與對方商業登記證核對。",
    );
  });

  it("matched：顯示欄位、複製掣、來源與 brNo 核對", () => {
    const { container } = render(
      <CompanyIdentityCard
        report={minimalReport(
          crRegistry({
            matched: true,
            brNo: "C1111111",
            nameZh: "合成測試有限公司",
            nameEn: "SYNTHETIC TEST LIMITED",
            companyType: "Private company limited by shares",
            incorporationDate: "2010-01-02",
          }),
        )}
      />,
    );
    assertClean(container.textContent ?? "");
    expect(container.textContent).toContain(CR_IDENTITY_FIELD_LABELS_ZH.brNo);
    expect(container.textContent).toContain("C1111111");
    expect(container.textContent).toContain("合成測試有限公司");
    expect(container.textContent).toContain("SYNTHETIC TEST LIMITED");
    expect(container.textContent).toContain(
      "私人股份有限公司（Private company limited by shares）",
    );
    expect(container.textContent).toContain(`${CR_DATA_ATTRIBUTION_ZH}，`);
    expect(container.textContent).toContain("2010-01-02");
    expect(screen.getByText(COPY_COMPANY_NAME_BUTTON_ZH)).toBeTruthy();
    expect(container.textContent).toContain(CR_IDENTITY_SOURCE_LABEL_ZH);
    expect(container.textContent).toContain(CR_DATA_ATTRIBUTION_ZH);
    expect(container.textContent).toContain(crBrNoCompareNoteZh("C1111111"));
  });

  it("matched 無 brNo：唔顯示商業登記號碼 label", () => {
    const { container } = render(
      <CompanyIdentityCard
        report={minimalReport(crRegistry({ matched: true, nameZh: "合成測試有限公司" }))}
      />,
    );
    expect(
      [...container.querySelectorAll("dt")].map((dt) => dt.textContent),
    ).not.toContain(CR_IDENTITY_FIELD_LABELS_ZH.brNo);
  });

  it("ambiguous：唔顯示 brNo／名稱", () => {
    const { container } = render(
      <CompanyIdentityCard
        report={minimalReport(
          crRegistry({
            matched: false,
            matchAmbiguous: true,
            brNo: "C1111111",
            nameZh: "合成測試有限公司",
          }),
        )}
      />,
    );
    assertClean(container.textContent ?? "");
    expect(container.textContent).toContain(CR_IDENTITY_AMBIGUOUS_ZH);
    expect(container.textContent).not.toContain("C1111111");
    expect(container.textContent).not.toContain("合成測試有限公司");
  });

  it("not_found hint", () => {
    const { container } = render(
      <CompanyIdentityCard
        report={minimalReport(
          crRegistry({
            matched: false,
            hints: ["not_found_in_active_list"],
          }),
        )}
      />,
    );
    assertClean(container.textContent ?? "");
    expect(container.textContent).toContain(CR_IDENTITY_NOT_FOUND_ZH);
  });

  it("shows grade D candidates without calling them a match", () => {
    const { container } = render(
      <CompanyIdentityCard
        report={minimalReport(
          crRegistry({
            matched: false,
            candidateNames: [
              {
                brNo: "C9000001",
                nameZh: "其他工程有限公司",
                nameEn: "OTHER WORKS LIMITED",
              },
            ],
          }),
        )}
      />,
    );
    assertClean(container.textContent ?? "");
    expect(CR_CANDIDATE_LIST_HEADING_ZH).toBe("可能相關的公司");
    expect(CR_CANDIDATE_LIST_EXPLAINER_ZH).toBe(
      "以下公司僅名稱相近，或為同一公司，惟未經核實。請向對方核對完整公司名稱及商業登記號碼。",
    );
    expect(container.textContent).toContain(CR_CANDIDATE_LIST_HEADING_ZH);
    expect(container.textContent).toContain(CR_CANDIDATE_LIST_EXPLAINER_ZH);
    expect(container.querySelector("#cr-candidate-list-heading")).not.toBeNull();
    expect(screen.getByRole("region", { name: CR_CANDIDATE_LIST_HEADING_ZH })).toBeTruthy();
    expect(container.textContent).toContain("其他工程有限公司");
    expect(container.textContent).toContain("OTHER WORKS LIMITED");
    expect(container.textContent).toContain("C9000001");
    expect(container.textContent).not.toContain(CR_IDENTITY_INCONCLUSIVE_ZH);
    expect(container.textContent).not.toContain(CR_IDENTITY_NOT_FOUND_ZH);
    expect(screen.queryByText(COPY_COMPANY_NAME_BUTTON_ZH)).toBeNull();
  });

  it("inconclusive", () => {
    const { container } = render(
      <CompanyIdentityCard
        report={minimalReport(crRegistry({ matched: false, hints: [] }))}
      />,
    );
    assertClean(container.textContent ?? "");
    expect(container.textContent).toContain(CR_IDENTITY_INCONCLUSIVE_ZH);
  });

  it("timeout：degraded 文案，身份卡仍有公司註冊處自助連結", () => {
    const { container } = render(
      <CompanyIdentityCard
        report={minimalReport(crRegistry({ lookupStatus: "timeout" }))}
      />,
    );
    assertClean(container.textContent ?? "");
    expect(container.textContent).toContain(CR_LOOKUP_DEGRADED_ZH);
    expect(container.querySelector(`a[href="${CR_ESERVICES_URL}"]`)).not.toBeNull();
  });

  it("error：degraded 文案", () => {
    const { container } = render(
      <CompanyIdentityCard
        report={minimalReport(crRegistry({ lookupStatus: "error" }))}
      />,
    );
    expect(container.textContent).toContain(CR_LOOKUP_DEGRADED_ZH);
    expect(screen.getByRole("heading", { name: CR_LOOKUP_UNAVAILABLE_HEADING_ZH })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toContain(CR_LOOKUP_DEGRADED_ZH);
    expect(screen.getByRole("button", { name: "重新查詢" })).toBeTruthy();
  });

  it("重新查詢 reruns POST /api/search with the query echo", async () => {
    push.mockClear();
    const fetchMock = vi.fn<
      (
        input: RequestInfo | URL,
        init?: RequestInit,
      ) => Promise<{
        ok: boolean;
        status: number;
        json: () => Promise<{ fingerprint: string }>;
      }>
    >(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        fingerprint: "ab".repeat(16),
      }),
    }));
    vi.stubGlobal("fetch", fetchMock);
    render(
      <CompanyIdentityCard
        report={minimalReport(crRegistry({ lookupStatus: "timeout" }))}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "重新查詢" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const payload = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body ?? "{}")) as {
      companyName?: string;
      preview?: string;
      mwcRegistrationNo?: string;
    };
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe("/api/search");
    expect(payload.companyName).toBe("合成測試有限公司");
    expect(payload.preview).toBeUndefined();
    expect(payload.mwcRegistrationNo).toBeUndefined();
    await waitFor(() => expect(push).toHaveBeenCalledWith(`/report/${"ab".repeat(16)}`));
  });

  it("skipped／undefined：仍然顯示身份外殼同官方核對連結", () => {
    const { container: c1 } = render(
      <CompanyIdentityCard report={minimalReport()} />,
    );
    expect(c1.querySelector("#cr-identity-heading")).not.toBeNull();
    expect(c1.querySelector("[data-testid=company-identity-links] a")).not.toBeNull();
    const { container: c2 } = render(
      <CompanyIdentityCard
        report={minimalReport(crRegistry({ lookupStatus: "skipped" }))}
      />,
    );
    expect(c2.querySelector("#cr-identity-heading")).not.toBeNull();
    expect(c2.querySelector(`a[href="${CR_ESERVICES_URL}"]`)).not.toBeNull();
    expect(c2.textContent).not.toContain(CR_IDENTITY_NOT_FOUND_ZH);
  });
});

describe("CompanyIdentityCard layout/a11y (PR24 L1/L2)", () => {
  it("heading is h2 like other report sections; dl rows use flex for dt/dd alignment", () => {
    const { container } = render(
      <CompanyIdentityCard
        report={minimalReport(
          crRegistry({ matched: true, brNo: "C1111111", nameZh: "合成測試有限公司" }),
        )}
      />,
    );
    const heading = container.querySelector("h2#cr-identity-heading");
    expect(heading).not.toBeNull();
    expect(heading?.className).toContain(reportH2SectionClass);
    expect(heading?.className).not.toContain(reportH3CardClass);
    expect(container.querySelector("h3")).toBeNull();
    const row = container.querySelector("dl > div.flex");
    expect(row).not.toBeNull();
    expect(row?.className).toMatch(/items-center/);
  });
});
