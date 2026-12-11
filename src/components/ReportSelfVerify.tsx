import { ExternalLink } from "lucide-react";
import type { ReactNode } from "react";
import { DailyCauseListSearchForm } from "@/components/DailyCauseListSearchForm";
import { ReportInfoTip } from "@/components/ReportInfoTip";
import { buildJudiciaryDeepLinks } from "@/lib/judiciary-search-deep-links";
import { buildOfficialVerifyLinks } from "@/lib/official-verify-links";
import type { RiskReport } from "@/lib/report-schema";
import {
  DAILY_CAUSE_LIST_FORM_NOTE_ZH,
  DAILY_CAUSE_LIST_NO_PUBLIC_JUDGMENT_ZH,
  DAILY_CAUSE_LIST_VISIBLE_NOTE_ZH,
  SELF_VERIFY_HEADING_ZH,
} from "@/lib/report-trust-copy-zh";
import { nonLinkFallbackClasses, safeHttpUrl } from "@/lib/safe-http-url";
import {
  reportExternalLinkTouchClass,
  reportH3CardClass,
  reportMetaTextClass,
} from "@/lib/report-tokens";

function VerifyLink({
  href,
  children,
  onClick,
  className = "",
}: {
  href: string;
  children: ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  const safe = safeHttpUrl(href);
  const classes = `inline-flex min-h-11 min-w-0 items-center font-medium text-primary underline-offset-2 hover:underline ${reportExternalLinkTouchClass} ${className}`;
  if (!safe) {
    return (
      <span
        className={`inline-flex min-h-11 items-center ${reportExternalLinkTouchClass} ${nonLinkFallbackClasses(classes)} text-foreground`}
      >
        {children}
      </span>
    );
  }
  return (
    <a
      href={safe}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      className={classes}
    >
      {children}
      <ExternalLink className="ms-1 inline size-3.5 shrink-0 opacity-80" aria-hidden />
      <span className="sr-only">（新分頁開啟）</span>
    </a>
  );
}

export function ReportSelfVerify({
  report,
  onOfficialLinkClick,
}: {
  report: RiskReport;
  onOfficialLinkClick?: () => void;
}) {
  const judiciary = buildJudiciaryDeepLinks(report.entity.searchLabelUsed);
  const oro = buildOfficialVerifyLinks(report).find(
    (link) => link.group === "self-verify",
  );

  return (
    <div data-testid="self-verify" className="mt-4 border-t border-border/60 pt-4">
      <h3 id="self-verify-heading" className={reportH3CardClass}>
        {SELF_VERIFY_HEADING_ZH}
      </h3>
      <ul className="mt-2 list-none space-y-1 p-0">
        <li className="flex flex-wrap items-center gap-1.5">
          <VerifyLink href={judiciary.lrsPartiesSearch}>
            司法機構法律參考（訴訟方搜尋）
          </VerifyLink>
        </li>
        <li className="flex flex-wrap items-center gap-1.5">
          <VerifyLink href={judiciary.hkliiSearch}>HKLII 站內搜尋</VerifyLink>
        </li>
        <li>
          <DailyCauseListSearchForm
            partyName={report.entity.searchLabelUsed}
            className="inline-flex min-h-11 cursor-pointer items-center font-medium text-primary underline-offset-2 hover:underline"
          />
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`min-w-0 max-w-[calc(100%-4rem)] ${reportMetaTextClass}`}>
              {DAILY_CAUSE_LIST_VISIBLE_NOTE_ZH}
            </span>
            <ReportInfoTip label="審訊案件表說明">
              <p>{DAILY_CAUSE_LIST_FORM_NOTE_ZH}</p>
              <p>{DAILY_CAUSE_LIST_NO_PUBLIC_JUDGMENT_ZH}</p>
            </ReportInfoTip>
          </div>
        </li>
        {oro ? (
          <li className="flex flex-wrap items-center gap-1.5">
            <VerifyLink
              href={oro.url}
              onClick={onOfficialLinkClick}
              className="max-w-[calc(100%-4rem)]"
            >
              {oro.labelZh}
            </VerifyLink>
            {oro.noteZh ? (
              <ReportInfoTip label={`${oro.labelZh}備註`}>
                <p>{oro.noteZh}</p>
              </ReportInfoTip>
            ) : null}
          </li>
        ) : null}
      </ul>
    </div>
  );
}
