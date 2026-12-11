import { CR_CANDIDATE_LIST_HEADING_ZH } from "@/lib/cr-register/candidate-copy";
import {
  CR_IDENTITY_CARD_HEADING_ZH,
  CR_LOOKUP_UNAVAILABLE_HEADING_ZH,
  MWC_MISS_NOTE_HEADING_ZH,
  NON_LIMITED_NOTICE_HEADING_ZH,
  REPORT_SCOPE_LIMITS_HEADING_ZH,
  SIGNING_PREP_HEADING_ZH,
  UNVERIFIED_COMPANY_REGISTRATION_ALERT_HEADING_ZH,
} from "@/lib/report-trust-copy-zh";
import { shouldShowNonLimitedContractorNotice } from "@/lib/non-limited-contractor-notice";
import { shouldShowOffRegisterState } from "@/lib/off-register-report";
import {
  shouldShowMwcMissFallbackNote,
  shouldShowMwcMissWithCrFoundNote,
  shouldShowUnverifiedCompanyRegistrationAlert,
} from "@/lib/unverified-company-registration";
import type { RiskReport } from "@/lib/report-schema";

export type ReportTocEntry = { id: string; label: string };

/** Short name for the sticky jump control. Full labels stay in the menu. */
const REPORT_SECTION_SHORT_LABEL_ZH: Record<string, string> = {
  "unverified-registration-heading": "註冊紀錄",
  "off-register-heading": "屋宇署名冊",
  "mwc-miss-note-heading": "屋宇署名冊",
  "mwc-miss-fallback-heading": "屋宇署名冊",
  "non-limited-notice-heading": "非有限公司",
  "cr-identity-heading": "公司身份",
  "cr-lookup-unavailable-heading": "公司身份",
  "cr-candidate-list-heading": "相近名稱",
  "legal-events-heading": "公開判詞",
  "self-verify-heading": "自行再查",
  "retrieval-evidence-heading": "公開連結",
  "highlights-heading": "公開討論",
  "discussion-section": "公開討論",
  "actionable-heading": "簽約建議",
  "signing-prep-heading": "簽約前準備",
  "report-limits-heading": "報告範圍",
  "mwc-register-heading": "屋宇署名冊",
};

export function reportSectionShortLabel(id: string, fallback = ""): string {
  return REPORT_SECTION_SHORT_LABEL_ZH[id] ?? fallback;
}

export function buildReportTocEntries(report: RiskReport): ReportTocEntry[] {
  const entries: ReportTocEntry[] = [];
  const highlights = report.signals.highlights ?? [];
  const legalEvents = report.official.legalEvents ?? [];
  const actionable = report.signals.actionableClauses ?? [];
  const evidenceCount = report.signals.retrievalEvidence?.length ?? 0;

  const offRegister = shouldShowOffRegisterState(report);

  if (
    !offRegister &&
    shouldShowUnverifiedCompanyRegistrationAlert(report)
  ) {
    entries.push({
      id: "unverified-registration-heading",
      label: UNVERIFIED_COMPANY_REGISTRATION_ALERT_HEADING_ZH,
    });
  }

  if (offRegister) {
    entries.push({
      id: "off-register-heading",
      label: MWC_MISS_NOTE_HEADING_ZH,
    });
  }

  if (!offRegister && shouldShowMwcMissWithCrFoundNote(report)) {
    entries.push({
      id: "mwc-miss-note-heading",
      label: MWC_MISS_NOTE_HEADING_ZH,
    });
  }

  if (!offRegister && shouldShowMwcMissFallbackNote(report)) {
    entries.push({
      id: "mwc-miss-fallback-heading",
      label: MWC_MISS_NOTE_HEADING_ZH,
    });
  }

  if (shouldShowNonLimitedContractorNotice(report)) {
    entries.push({
      id: "non-limited-notice-heading",
      label: NON_LIMITED_NOTICE_HEADING_ZH,
    });
  }

  const cr = report.official.companiesRegistry;
  entries.push({
    id: "cr-identity-heading",
    label: CR_IDENTITY_CARD_HEADING_ZH,
  });
  if (cr && (cr.lookupStatus === "error" || cr.lookupStatus === "timeout")) {
    entries.push({
      id: "cr-lookup-unavailable-heading",
      label: CR_LOOKUP_UNAVAILABLE_HEADING_ZH,
    });
  }
  if (
    cr &&
    cr.lookupStatus === "ok" &&
    cr.matched !== true &&
    !cr.matchAmbiguous &&
    (cr.candidateNames?.length ?? 0) > 0
  ) {
    entries.push({
      id: "cr-candidate-list-heading",
      label: CR_CANDIDATE_LIST_HEADING_ZH,
    });
  }

  entries.push({
    id: "legal-events-heading",
    label:
      legalEvents.length > 0
        ? `公開判詞紀錄（${legalEvents.length} 宗）`
        : "公開判詞紀錄",
  });

  if (evidenceCount > 0) {
    entries.push({
      id: "retrieval-evidence-heading",
      label: `相關公開連結（${evidenceCount} 條）`,
    });
  }

  if (highlights.length > 0) {
    entries.push({
      id: "highlights-heading",
      label: `公開討論摘要（${report.signals.discussionCount} 則）`,
    });
  }

  if (actionable.length > 0) {
    entries.push({
      id: "actionable-heading",
      label: "簽約防守建議（依本案公開資料）",
    });
  }

  entries.push({
    id: "signing-prep-heading",
    label: SIGNING_PREP_HEADING_ZH,
  });
  entries.push({
    id: "report-limits-heading",
    label: REPORT_SCOPE_LIMITS_HEADING_ZH,
  });

  return entries;
}
