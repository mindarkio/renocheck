import { describe, expect, it } from "vitest";
import { defaultContractChecklist } from "./contract-checklist";
import { buildJudiciaryDeepLinks } from "./judiciary-search-deep-links";
import {
  collectReportTrustCopyStrings,
  DAILY_CAUSE_LIST_HERO_NOTE_ZH,
  DAILY_CAUSE_LIST_NO_PUBLIC_JUDGMENT_ZH,
  DAILY_CAUSE_LIST_VISIBLE_NOTE_ZH,
  DEFAULT_CONTRACT_CHECKLIST_ZH,
  JUDICIARY_DAILY_CAUSE_LIST_URL,
  LEGAL_EVENTS_NOT_COMPARED_ZH,
  NEXT_STEPS_HEADING_ZH,
  REPORT_SCOPE_LIMITS_BULLETS_ZH,
  REPORT_SCOPE_LIMITS_HEADING_ZH,
  REPORT_TRUST_FORBIDDEN_ZH,
  REPORT_TRUST_NEGATED_ALLOWLIST_ZH,
  SELF_VERIFY_HEADING_ZH,
  SIGNING_PREP_HEADING_ZH,
  UNVERIFIED_COMPANY_REGISTRATION_SEE_NEXT_STEPS_ZH,
  legalEventsNoneFoundZh,
} from "./report-trust-copy-zh";

function assertClean(text: string): void {
  let t = text;
  for (const ok of REPORT_TRUST_NEGATED_ALLOWLIST_ZH) {
    t = t.split(ok).join("");
  }
  for (const w of REPORT_TRUST_FORBIDDEN_ZH) {
    expect(t).not.toContain(w);
  }
}

const BANNED_SUBSTRINGS = [
  "刊憲",
  "數日",
  "小型申索",
  "觸犯",
  "LRS",
  "傢俬",
  "授權前",
  "匿名條數",
] as const;

describe("report-trust-copy-zh", () => {
  it("contract checklist has at least six neutral questions", () => {
    expect(DEFAULT_CONTRACT_CHECKLIST_ZH.length).toBeGreaterThanOrEqual(6);
    expect(
      DEFAULT_CONTRACT_CHECKLIST_ZH.every((s) => s.trim().length > 0),
    ).toBe(true);
  });

  it("defaultContractChecklist stays on three LLM pipeline lines", () => {
    expect(defaultContractChecklist()).toEqual([
      "工程範圍、物料品牌與單價是否寫清？",
      "付款期數是否與工程進度掛鈎？",
      "保養期、延誤責任與終止合約條款是否明確？",
    ]);
  });

  it("user-facing copy passes forbidden-word check", () => {
    assertClean(collectReportTrustCopyStrings().join("\n"));
    assertClean(
      buildJudiciaryDeepLinks("合成測試有限公司").dailyCauseListNote,
    );
    expect(
      buildJudiciaryDeepLinks("合成測試有限公司").dailyCauseListSearch,
    ).toBe(JUDICIARY_DAILY_CAUSE_LIST_URL);
  });

  it("locks the 2026-11-29 headings, cause-list line, and pointers", () => {
    expect(REPORT_SCOPE_LIMITS_HEADING_ZH).toBe("報告範圍及限制");
    expect(NEXT_STEPS_HEADING_ZH).toBe("下一步");
    expect(SIGNING_PREP_HEADING_ZH).toBe("簽約前準備");
    expect(SELF_VERIFY_HEADING_ZH).toBe("自行再查");
    expect(REPORT_SCOPE_LIMITS_BULLETS_ZH).toHaveLength(8);
    expect(REPORT_SCOPE_LIMITS_BULLETS_ZH[1]).toBe("審訊案件表見上面『自行再查』。");
    expect(DAILY_CAUSE_LIST_VISIBLE_NOTE_ZH).toBe(
      "只查今日（香港時間）案件表；搵唔到唔代表冇案件。",
    );
    expect(DAILY_CAUSE_LIST_HERO_NOTE_ZH).toContain(
      DAILY_CAUSE_LIST_NO_PUBLIC_JUDGMENT_ZH.replace(/。$/, ""),
    );
    expect(legalEventsNoneFoundZh("2026-10-18 01:47 (HKT)")).toBe(
      "本站已匯入嘅判詞庫未有對應紀錄（截至 2026-10-18 01:47 (HKT)）。冇判詞唔代表冇糾紛，見『自行再查』。",
    );
    expect(LEGAL_EVENTS_NOT_COMPARED_ZH).toBe(
      "今次報告未有對照本站判詞庫，冇顯示判詞唔代表冇紀錄。可以用下面『自行再查』嘅官方網站自行查閱。",
    );
    expect(UNVERIFIED_COMPANY_REGISTRATION_SEE_NEXT_STEPS_ZH).toBe(
      "你可以參考下面「簽約前準備」清單。",
    );
    assertClean(
      [
        REPORT_SCOPE_LIMITS_HEADING_ZH,
        NEXT_STEPS_HEADING_ZH,
        SIGNING_PREP_HEADING_ZH,
        SELF_VERIFY_HEADING_ZH,
        REPORT_SCOPE_LIMITS_BULLETS_ZH[1],
        DAILY_CAUSE_LIST_VISIBLE_NOTE_ZH,
        DAILY_CAUSE_LIST_NO_PUBLIC_JUDGMENT_ZH,
        legalEventsNoneFoundZh("2026-10-18 01:47 (HKT)"),
        LEGAL_EVENTS_NOT_COMPARED_ZH,
        UNVERIFIED_COMPANY_REGISTRATION_SEE_NEXT_STEPS_ZH,
      ].join("\n"),
    );
  });

  it("copy avoids banned substrings", () => {
    const blob = collectReportTrustCopyStrings().join("\n");
    for (const sub of BANNED_SUBSTRINGS) {
      expect(blob).not.toContain(sub);
    }
  });
});
