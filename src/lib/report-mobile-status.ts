import { offRegisterCrKind } from "@/lib/off-register-report";
import { forumDisputeChip, legalRecordsChip } from "@/lib/report-hero-summary";
import type { RiskReport } from "@/lib/report-schema";
import { isReportLegalLookupDegraded } from "@/lib/search-cache";
import {
  CR_STATUS_CHIP_CANDIDATES_ZH,
  CR_STATUS_CHIP_MATCHED_ZH,
  CR_STATUS_CHIP_NOT_FOUND_ZH,
  CR_STATUS_CHIP_UNAVAILABLE_ZH,
  CR_STATUS_CHIP_UNCONFIRMED_ZH,
  OFF_REGISTER_CHIP_ZH,
} from "@/lib/report-trust-copy-zh";

export const MOBILE_EMPTY_STATUS_ZH = "未有對應紀錄";

export type MobileSectionStatus = {
  label: string;
  /**
   * Starts open on a narrow screen when there is a record or a lead worth
   * reading. 「未有對應紀錄」 and incomplete lookups（今次未齊） start closed.
   * At md and above the accordion still starts open; see ReportMobileAccordion.
   */
  open: boolean;
  anchorId: string;
};

function licenseLabel(report: RiskReport): string {
  const status = report.evaluation.complianceTrack.licenseStatus;
  if (status === "active") return "政府名冊有登記";
  if (status === "ambiguous") return "政府名冊需再核實";
  if (
    report.entity.matchType === "company_name" &&
    !report.official.mwcMatched
  ) {
    return OFF_REGISTER_CHIP_ZH;
  }
  return "政府名冊未匹配";
}

export function mobileMwcStatus(report: RiskReport): MobileSectionStatus {
  const hasRow = Boolean(report.official.details);
  const concerning =
    report.evaluation.complianceTrack.licenseStatus === "ambiguous" ||
    report.official.mwcMatched;
  return {
    label: hasRow || concerning ? licenseLabel(report) : MOBILE_EMPTY_STATUS_ZH,
    open: hasRow || concerning,
    anchorId: hasRow ? "mwc-register-heading" : "off-register-heading",
  };
}

export function mobileIdentityStatus(report: RiskReport): MobileSectionStatus {
  switch (offRegisterCrKind(report)) {
    case "matched":
      return { label: CR_STATUS_CHIP_MATCHED_ZH, open: true, anchorId: "cr-identity-heading" };
    case "candidates":
      return {
        label: CR_STATUS_CHIP_CANDIDATES_ZH,
        open: true,
        anchorId: "cr-identity-heading",
      };
    case "ambiguous":
    case "inconclusive":
      return {
        label: CR_STATUS_CHIP_UNCONFIRMED_ZH,
        open: true,
        anchorId: "cr-identity-heading",
      };
    case "unavailable":
      return {
        label: CR_STATUS_CHIP_UNAVAILABLE_ZH,
        open: false,
        anchorId: "cr-lookup-unavailable-heading",
      };
    case "not_found":
      return {
        label: CR_STATUS_CHIP_NOT_FOUND_ZH,
        open: false,
        anchorId: "cr-identity-heading",
      };
    default:
      return {
        label: MOBILE_EMPTY_STATUS_ZH,
        open: false,
        anchorId: "cr-identity-heading",
      };
  }
}

export function mobileLegalStatus(report: RiskReport): MobileSectionStatus {
  const events = report.official.legalEvents ?? [];
  if (events.length > 0) {
    return {
      label: legalRecordsChip(report)?.label ?? "有對應紀錄",
      open: true,
      anchorId: "legal-events-heading",
    };
  }
  if (isReportLegalLookupDegraded(report)) {
    return { label: "今次未齊", open: false, anchorId: "legal-events-heading" };
  }
  return {
    label: MOBILE_EMPTY_STATUS_ZH,
    open: false,
    anchorId: "legal-events-heading",
  };
}

export function mobileForumStatus(report: RiskReport): MobileSectionStatus {
  const highlights = report.signals.highlights ?? [];
  const links = report.signals.retrievalEvidence?.length ?? 0;
  const anchorId =
    highlights.length > 0
      ? "highlights-heading"
      : links > 0
        ? "retrieval-evidence-heading"
        : "discussion-section";
  return {
    label: forumDisputeChip(report).label,
    open: highlights.length > 0 || links > 0,
    anchorId,
  };
}
