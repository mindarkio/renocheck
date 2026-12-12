import { Building2, ExternalLink } from "lucide-react";
import type { ReactNode } from "react";
import { CompaniesRegistryRetry } from "@/components/CompaniesRegistryRetry";
import { ReportMobileAccordion } from "@/components/ReportMobileAccordion";
import { CopyCompanyNameButton } from "@/components/CopyCompanyNameButton";
import { ReportInfoTip } from "@/components/ReportInfoTip";
import { buildBdMwcRegistrySearchUrl } from "@/lib/bd-mwc-registry-url";
import {
  buildOfficialVerifyLinks,
  officialVerifyCopyName,
} from "@/lib/official-verify-links";
import { formatReportGeneratedAtHkt } from "@/lib/format-report-generated-at";
import {
  formatMwcExpiryDateZh,
  isMwcExpiryBeforeReport,
} from "@/lib/mwc-registry-display";
import type {
  CompaniesRegistryCandidate,
  RiskReport,
} from "@/lib/report-schema";
import {
  CR_CANDIDATE_LIST_EXPLAINER_ZH,
  CR_CANDIDATE_LIST_HEADING_ZH,
} from "@/lib/cr-register/candidate-copy";
import {
  mobileIdentityStatus,
  mobileMwcStatus,
} from "@/lib/report-mobile-status";
import {
  CR_DATA_ATTRIBUTION_ZH,
  CR_IDENTITY_AMBIGUOUS_ZH,
  CR_IDENTITY_CARD_HEADING_ZH,
  CR_IDENTITY_FIELD_LABELS_ZH,
  CR_IDENTITY_INCONCLUSIVE_ZH,
  CR_IDENTITY_NOT_FOUND_ZH,
  CR_IDENTITY_SOURCE_LABEL_ZH,
  CR_LOOKUP_DEGRADED_ZH,
  CR_LOOKUP_UNAVAILABLE_HEADING_ZH,
  crBrNoCompareNoteZh,
  crHintIncorporationUnderOneYearZh,
  formatCrCompanyTypeZh,
} from "@/lib/report-trust-copy-zh";
import { nonLinkFallbackClasses, safeHttpUrl } from "@/lib/safe-http-url";
import { surfaceCardClass } from "@/lib/ui-surfaces";
import {
  reportBodyTextClass,
  reportExternalLinkTouchClass,
  reportH2SectionClass,
  reportMetaTextClass,
} from "@/lib/report-tokens";

const ownCardClass = `${surfaceCardClass} max-lg:rounded-none max-lg:border-0 max-lg:bg-transparent max-lg:p-0 max-lg:shadow-none lg:px-8 lg:py-8`;
const reportBodyClass = reportBodyTextClass;
const reportMetaClass = reportMetaTextClass;

function CrCandidateList({ names }: { names: CompaniesRegistryCandidate[] }) {
  return (
    <div
      className="rounded-lg border border-border bg-background px-3 py-3"
      role="region"
      aria-labelledby="cr-candidate-list-heading"
    >
      <h3
        id="cr-candidate-list-heading"
        className="text-sm font-semibold text-foreground"
      >
        {CR_CANDIDATE_LIST_HEADING_ZH}
      </h3>
      <p className={`${reportBodyClass} mt-1`}>
        {CR_CANDIDATE_LIST_EXPLAINER_ZH}
      </p>
      <ul className={`${reportBodyClass} mt-2 list-disc space-y-1 pl-5`}>
        {names.map((candidate, index) => {
          const title = [candidate.nameZh, candidate.nameEn]
            .map((part) => part?.trim())
            .filter(Boolean)
            .join(" ");
          const br = candidate.brNo?.trim();
          return (
            <li key={`${br ?? "row"}-${index}`}>
              {title}
              {br
                ? `${title ? " " : ""}（${CR_IDENTITY_FIELD_LABELS_ZH.brNo} ${br}）`
                : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function CrSourceAttribution({ retrievedAt }: { retrievedAt: string }) {
  return (
    <span>
      {CR_IDENTITY_SOURCE_LABEL_ZH} · 擷取於{" "}
      <time dateTime={retrievedAt}>
        {formatReportGeneratedAtHkt(retrievedAt)}
      </time>
    </span>
  );
}

const identityDtClass =
  "w-[4.5rem] shrink-0 text-xs leading-5 text-muted-foreground";
const identityDdClass =
  "min-w-0 flex-1 break-words text-[15px] leading-[18px] text-foreground/90";
const identityEnClass =
  "min-w-0 flex-1 break-words text-[13px] leading-[18px] text-foreground/90";

/** Break only before a parenthesis or 或, so compounds such as 網站 and 登記署 stay intact. */
function readableLinkLabel(label: string): ReactNode {
  const parts = label.split(/(?=[（或])/u).filter((part) => part.length > 0);
  return parts.map((part) => (
    <span key={part} className="shrink-0 whitespace-nowrap">
      {part}
    </span>
  ));
}

function IdentityLink({
  href,
  children,
  onClick,
}: {
  href: string;
  children: ReactNode;
  onClick?: () => void;
}) {
  const safe = safeHttpUrl(href);
  const label = typeof children === "string" ? readableLinkLabel(children) : children;
  const classes = `inline-flex min-h-11 min-w-0 max-w-[calc(100%-4rem)] items-center font-medium text-primary underline-offset-2 hover:underline ${reportExternalLinkTouchClass}`;
  if (!safe) {
    return (
      <span
        className={`inline-flex min-h-11 items-center ${reportExternalLinkTouchClass} ${nonLinkFallbackClasses(classes)} text-foreground`}
      >
        <span className="min-w-0">{label}</span>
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
      <span className="min-w-0">{label}</span>
      <ExternalLink className="ms-1 inline size-3.5 shrink-0 opacity-80" aria-hidden />
      <span className="sr-only">（新分頁開啟）</span>
    </a>
  );
}

function MwcRegisterDetails({ report }: { report: RiskReport }) {
  const officialRegister = report.official.details;
  if (!officialRegister) return null;
  const mwcHref =
    report.evaluation.complianceTrack.licenseStatus === "active"
      ? safeHttpUrl(
          buildBdMwcRegistrySearchUrl({
            companyName:
              officialRegister.companyName ?? report.entity.searchLabelUsed,
            registrationNo: officialRegister.registrationNo,
          }) ?? "",
        )
      : null;
  const name = (
    <>
      {officialRegister.companyName}
      {officialRegister.registrationNo
        ? `（${officialRegister.registrationNo}）`
        : ""}
    </>
  );

  return (
    <div>
      <h2
        id="mwc-register-heading"
        className={`flex items-center gap-2 max-lg:hidden ${reportH2SectionClass}`}
      >
        <Building2 className="size-5 shrink-0 text-primary" aria-hidden />
        屋宇署小型工程承建商名冊
      </h2>
      {mwcHref ? (
        <a
          href={mwcHref}
          target="_blank"
          rel="noopener noreferrer"
          className={`mt-2 inline-flex min-h-12 min-w-0 items-center gap-1 break-words text-[15px] leading-relaxed text-primary underline-offset-2 hover:underline ${reportExternalLinkTouchClass}`}
        >
          {name}
          <ExternalLink className="size-3 shrink-0 opacity-80" aria-hidden />
          <span className="sr-only">於屋宇署公開名冊查閱</span>
        </a>
      ) : (
        <p className="mt-2 text-[15px] leading-relaxed text-foreground/90">{name}</p>
      )}
      {officialRegister.expiryDate ? (
        <p className={`mt-1.5 ${reportMetaTextClass}`}>
          名冊記錄屆滿日：
          {formatMwcExpiryDateZh(officialRegister.expiryDate)}
          {isMwcExpiryBeforeReport(
            officialRegister.expiryDate,
            report.generatedAt,
          ) ? (
            <span className="mt-1 block">
              匯入資料顯示屆滿日已過，請以屋宇署即時名冊核實是否仍有效。
            </span>
          ) : null}
        </p>
      ) : null}
      {officialRegister.authorizedSignatory ? (
        <p className={`mt-1 ${reportMetaTextClass}`}>
          獲授權簽署人：{officialRegister.authorizedSignatory}
        </p>
      ) : null}
      {officialRegister.registryDataAsOf ? (
        <p className={`mt-2 ${reportMetaTextClass}`}>
          名冊摘錄截至{" "}
          <time dateTime={officialRegister.registryDataAsOf}>
            {formatReportGeneratedAtHkt(officialRegister.registryDataAsOf)}
          </time>
          ；請以屋宇署連結核對。
        </p>
      ) : null}
    </div>
  );
}

export function CompanyIdentityCard({
  report,
  emphasize = false,
  onOfficialLinkClick,
}: {
  report: RiskReport;
  emphasize?: boolean;
  onOfficialLinkClick?: () => void;
}) {
  const cr = report.official.companiesRegistry;
  const crBody = cr && cr.lookupStatus !== "skipped" ? cr : null;
  const identityLinks = buildOfficialVerifyLinks(report).filter(
    (link) => link.group === "identity",
  );

  const copyName = officialVerifyCopyName(report);
  const isMatched = Boolean(
    crBody &&
      crBody.lookupStatus === "ok" &&
      crBody.matched === true &&
      !crBody.matchAmbiguous,
  );
  const showIncorporationHint = Boolean(
    isMatched &&
      crBody?.incorporationDate &&
      crBody.hints.includes("incorporation_under_one_year"),
  );

  const identity = mobileIdentityStatus(report);
  const mwc = mobileMwcStatus(report);

  return (
    <>
    <section
      className={`${ownCardClass}${emphasize ? " lg:bg-muted/30" : ""}`}
      aria-labelledby="cr-identity-heading"
    >
      <ReportMobileAccordion
        title="公司身份"
        status={identity.label}
        defaultOpen={identity.open}
        listenIds={[
          "cr-identity-heading",
          "cr-lookup-unavailable-heading",
          "cr-candidate-list-heading",
        ]}
      >
      <h2
        id="cr-identity-heading"
        className={`flex items-center gap-2 max-lg:hidden ${reportH2SectionClass}`}
      >
        <Building2 className="size-5 shrink-0 text-primary" aria-hidden />
        {CR_IDENTITY_CARD_HEADING_ZH}
      </h2>

      <div className="mt-2 space-y-2 max-lg:mt-3 max-lg:text-[15px] max-lg:leading-relaxed">
        {crBody && isMatched ? (
          <>
            <dl className="space-y-1">
              {crBody.brNo?.trim() ? (
                <div className="flex flex-row items-center gap-x-2">
                  <dt className={identityDtClass}>
                    {CR_IDENTITY_FIELD_LABELS_ZH.brNo}
                  </dt>
                  <dd className={`${identityDdClass} font-mono tabular-nums`}>
                    {crBody.brNo}
                  </dd>
                </div>
              ) : null}
              {crBody.nameZh?.trim() ? (
                <div className="flex flex-row items-center gap-x-2">
                  <dt className={identityDtClass}>
                    {CR_IDENTITY_FIELD_LABELS_ZH.nameZh}
                  </dt>
                  <dd className={`${identityDdClass} flex flex-wrap items-center gap-1`}>
                    <span>{crBody.nameZh}</span>
                    {copyName ? (
                      <CopyCompanyNameButton text={copyName} />
                    ) : null}
                  </dd>
                </div>
              ) : null}
              {crBody.nameEn?.trim() ? (
                <div className="flex flex-row items-center gap-x-2">
                  <dt className={identityDtClass}>
                    {CR_IDENTITY_FIELD_LABELS_ZH.nameEn}
                  </dt>
                  <dd className={identityEnClass}>{crBody.nameEn}</dd>
                </div>
              ) : null}
              {crBody.companyType?.trim() ? (
                <div className="flex flex-row items-center gap-x-2">
                  <dt className={identityDtClass}>
                    {CR_IDENTITY_FIELD_LABELS_ZH.companyType}
                  </dt>
                  <dd className={identityDdClass}>
                    {formatCrCompanyTypeZh(crBody.companyType)}
                  </dd>
                </div>
              ) : null}
              {crBody.incorporationDate ? (
                <div className="flex flex-row items-center gap-x-2">
                  <dt className={identityDtClass}>
                    {CR_IDENTITY_FIELD_LABELS_ZH.incorporationDate}
                  </dt>
                  <dd className={identityDdClass}>
                    <time dateTime={crBody.incorporationDate}>
                      {crBody.incorporationDate}
                    </time>
                  </dd>
                </div>
              ) : null}
            </dl>
            <p className="text-xs leading-[18px] text-muted-foreground">
              <CrSourceAttribution retrievedAt={crBody.retrievedAt} />
              <span>
                {" "}
                {CR_DATA_ATTRIBUTION_ZH}
                {crBody.brNo?.trim() ? "，" : ""}
              </span>
              {crBody.brNo?.trim() ? (
                <span>{crBrNoCompareNoteZh(crBody.brNo)}</span>
              ) : null}
            </p>
            {showIncorporationHint && crBody.incorporationDate ? (
              <p className={`${reportBodyClass} text-muted-foreground`}>
                {crHintIncorporationUnderOneYearZh(crBody.incorporationDate)}
              </p>
            ) : null}
          </>
        ) : null}

        {crBody?.matchAmbiguous ? (
          <>
            <p className={reportBodyClass}>{CR_IDENTITY_AMBIGUOUS_ZH}</p>
            <p className={reportMetaClass}>
              <CrSourceAttribution retrievedAt={crBody.retrievedAt} />
              <span> {CR_DATA_ATTRIBUTION_ZH}</span>
            </p>
          </>
        ) : null}

        {crBody &&
        crBody.lookupStatus === "ok" &&
        crBody.matched !== true &&
        !crBody.matchAmbiguous ? (
          <>
            {crBody.candidateNames && crBody.candidateNames.length > 0 ? (
              <CrCandidateList names={crBody.candidateNames} />
            ) : (
              <p className={reportBodyClass}>
                {crBody.hints.includes("not_found_in_active_list")
                  ? CR_IDENTITY_NOT_FOUND_ZH
                  : CR_IDENTITY_INCONCLUSIVE_ZH}
              </p>
            )}
            <p className={reportMetaClass}>
              <CrSourceAttribution retrievedAt={crBody.retrievedAt} />
              <span> {CR_DATA_ATTRIBUTION_ZH}</span>
            </p>
          </>
        ) : null}

        {crBody &&
        (crBody.lookupStatus === "error" || crBody.lookupStatus === "timeout") ? (
          <div role="status">
            <h3
              id="cr-lookup-unavailable-heading"
              className="text-sm font-semibold text-foreground"
            >
              {CR_LOOKUP_UNAVAILABLE_HEADING_ZH}
            </h3>
            <p className={`${reportBodyClass} mt-1`}>
              {CR_LOOKUP_DEGRADED_ZH}
            </p>
            <CompaniesRegistryRetry report={report} />
          </div>
        ) : null}

        <ul
          data-testid="company-identity-links"
          className="list-none space-y-1 p-0"
        >
          {identityLinks.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-1.5">
              <IdentityLink href={item.url} onClick={onOfficialLinkClick}>
                {item.labelZh}
              </IdentityLink>
              {item.noteZh ? (
                <ReportInfoTip label={`${item.labelZh}備註`}>
                  <p>{item.noteZh}</p>
                </ReportInfoTip>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
      </ReportMobileAccordion>
    </section>
    {report.official.details ? (
      <section className={ownCardClass} aria-labelledby="mwc-register-heading">
        <ReportMobileAccordion
          title="屋宇署名冊"
          status={mwc.label}
          defaultOpen={mwc.open}
          listenIds={["mwc-register-heading"]}
        >
          <MwcRegisterDetails report={report} />
        </ReportMobileAccordion>
      </section>
    ) : null}
    </>
  );
}
