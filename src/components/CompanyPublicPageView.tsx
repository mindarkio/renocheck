import Link from "next/link";
import type { CompanyPublicPageRow } from "@/lib/company-public-pages";
import {
  COMPANY_PAGE_CORRECTION_HEADING_ZH,
  COMPANY_PAGE_CR_LABEL_ZH,
  COMPANY_PAGE_CR_MATCHED_ZH,
  COMPANY_PAGE_GUIDES_HEADING_ZH,
  COMPANY_PAGE_LAST_VERIFIED_LABEL_ZH,
  COMPANY_PAGE_LEGAL_LABEL_ZH,
  COMPANY_PAGE_LEGAL_NONE_ZH,
  COMPANY_PAGE_MWC_LABEL_ZH,
  COMPANY_PAGE_MWC_MATCHED_ZH,
  COMPANY_PAGE_NO_RECORD_DISCLAIMER_ZH,
  COMPANY_PAGE_OFFICIAL_HEADING_ZH,
  COMPANY_PAGE_QUOTE_CTA_ZH,
  COMPANY_PAGE_RECHECK_CTA_ZH,
  COMPANY_PAGE_SOURCE_CR_ZH,
  COMPANY_PAGE_SOURCE_LEGAL_ZH,
  COMPANY_PAGE_SOURCE_MWC_ZH,
  COMPANY_PAGE_SOURCES_HEADING_ZH,
  COMPANY_PAGE_SOURCES_INTRO_ZH,
  companyPageCorrectionBodyZh,
} from "@/lib/company-public-pages/copy-zh";
import { formatReportGeneratedAtHkt } from "@/lib/format-report-generated-at";
import {
  BD_MWC_REGISTER_SEARCH_URL,
  CR_ESERVICES_URL,
} from "@/lib/report-trust-copy-zh";
import { SITE_CONTACT_EMAIL } from "@/lib/site-metadata";
import { surfaceCardClass } from "@/lib/ui-surfaces";
import { safeHttpUrl } from "@/lib/safe-http-url";

const RELATED_GUIDES = [
  {
    href: "/guides/renovation-quotation-checklist",
    label: "裝修報價單核對清單",
  },
  { href: "/guides/how-to-read-renovation-quotation", label: "點樣睇裝修報價單" },
  { href: "/how-it-works", label: "點樣運作" },
  { href: "/limitations", label: "查核限制" },
] as const;

export function CompanyPublicPageView({
  page,
}: {
  page: CompanyPublicPageRow;
}) {
  const verifiedLabel = formatReportGeneratedAtHkt(page.last_verified_at);
  const searchHref = `/?q=${encodeURIComponent(page.display_name)}`;

  return (
    <article className="mx-auto w-full max-w-2xl space-y-6 px-4 py-8 sm:px-6">
      <header className="space-y-3">
        <p className="text-xs font-medium tracking-wide text-muted-foreground">
          官方紀錄查核
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {page.display_name}
        </h1>
        <p className="text-sm text-muted-foreground">
          {COMPANY_PAGE_LAST_VERIFIED_LABEL_ZH}：{verifiedLabel}
        </p>
        <p className="rounded-lg border border-border/70 bg-muted/30 px-3 py-2 text-sm leading-relaxed text-muted-foreground">
          {COMPANY_PAGE_NO_RECORD_DISCLAIMER_ZH}
        </p>
      </header>

      <section className={`${surfaceCardClass} space-y-4 p-4 sm:p-5`}>
        <h2 className="text-base font-semibold text-foreground">
          {COMPANY_PAGE_OFFICIAL_HEADING_ZH}
        </h2>

        <div className="space-y-3 text-sm leading-relaxed">
          <div>
            <h3 className="font-medium text-foreground">
              {COMPANY_PAGE_MWC_LABEL_ZH}
            </h3>
            {page.mwc_matched ? (
              <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">
                <li>{COMPANY_PAGE_MWC_MATCHED_ZH}</li>
                {page.mwc_registration_no ? (
                  <li>登記號碼：{page.mwc_registration_no}</li>
                ) : null}
                {page.mwc_company_name ? (
                  <li>名冊名稱：{page.mwc_company_name}</li>
                ) : null}
                {page.mwc_expiry_date ? (
                  <li>名冊到期日：{page.mwc_expiry_date}</li>
                ) : null}
              </ul>
            ) : (
              <p className="mt-1 text-muted-foreground">今次未對中名冊登記</p>
            )}
            <p className="mt-2">
              <a
                href={BD_MWC_REGISTER_SEARCH_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline-offset-2 hover:underline"
              >
                屋宇署名冊搜尋
              </a>
            </p>
          </div>

          <div>
            <h3 className="font-medium text-foreground">
              {COMPANY_PAGE_CR_LABEL_ZH}
            </h3>
            {page.cr_matched ? (
              <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">
                <li>{COMPANY_PAGE_CR_MATCHED_ZH}</li>
                {page.br_no ? <li>商業登記號碼：{page.br_no}</li> : null}
                {page.cr_name_zh ? <li>中文名稱：{page.cr_name_zh}</li> : null}
                {page.cr_name_en ? <li>英文名稱：{page.cr_name_en}</li> : null}
                {page.cr_company_type ? (
                  <li>公司類型：{page.cr_company_type}</li>
                ) : null}
                {page.cr_incorporation_date ? (
                  <li>註冊日期：{page.cr_incorporation_date}</li>
                ) : null}
              </ul>
            ) : (
              <p className="mt-1 text-muted-foreground">
                今次未對中公司註冊處公開資料
              </p>
            )}
            <p className="mt-2">
              <a
                href={safeHttpUrl(page.cr_icris_home_url) ?? CR_ESERVICES_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline-offset-2 hover:underline"
              >
                公司註冊處電子服務
              </a>
            </p>
          </div>

          <div>
            <h3 className="font-medium text-foreground">
              {COMPANY_PAGE_LEGAL_LABEL_ZH}
            </h3>
            {page.legal_events.length > 0 ? (
              <ul className="mt-1 space-y-2 text-muted-foreground">
                {page.legal_events.map((ev) => {
                  const href = safeHttpUrl(ev.sourceUrl);
                  return (
                    <li key={`${ev.caseRef}-${ev.eventDate}`}>
                      <span>
                        {ev.caseRef} · {ev.court} · {ev.eventDate}
                      </span>
                      {href ? (
                        <>
                          {" "}
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary underline-offset-2 hover:underline"
                          >
                            來源
                          </a>
                        </>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-1 text-muted-foreground">
                {COMPANY_PAGE_LEGAL_NONE_ZH}
              </p>
            )}
          </div>
        </div>
      </section>

      <section className={`${surfaceCardClass} space-y-3 p-4 sm:p-5`}>
        <h2 className="text-base font-semibold text-foreground">
          {COMPANY_PAGE_SOURCES_HEADING_ZH}
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {COMPANY_PAGE_SOURCES_INTRO_ZH}
        </p>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
          <li>{COMPANY_PAGE_SOURCE_MWC_ZH}</li>
          <li>{COMPANY_PAGE_SOURCE_CR_ZH}</li>
          <li>{COMPANY_PAGE_SOURCE_LEGAL_ZH}</li>
        </ul>
      </section>

      <section className="flex flex-wrap gap-3 text-sm">
        <Link
          href={searchHref}
          className="inline-flex items-center rounded-full bg-primary px-4 py-2 font-medium text-primary-foreground"
        >
          {COMPANY_PAGE_RECHECK_CTA_ZH}
        </Link>
        <Link
          href="/quote"
          className="inline-flex items-center rounded-full border border-border px-4 py-2 font-medium text-foreground"
        >
          {COMPANY_PAGE_QUOTE_CTA_ZH}
        </Link>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-foreground">
          {COMPANY_PAGE_GUIDES_HEADING_ZH}
        </h2>
        <ul className="space-y-1 text-sm">
          {RELATED_GUIDES.map((g) => (
            <li key={g.href}>
              <Link
                href={g.href}
                className="text-primary underline-offset-2 hover:underline"
              >
                {g.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2 border-t border-border/60 pt-6">
        <h2 className="text-base font-semibold text-foreground">
          {COMPANY_PAGE_CORRECTION_HEADING_ZH}
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {companyPageCorrectionBodyZh(SITE_CONTACT_EMAIL)}
        </p>
        <p className="text-sm">
          <a
            href={`mailto:${SITE_CONTACT_EMAIL}`}
            className="text-primary underline-offset-2 hover:underline"
          >
            {SITE_CONTACT_EMAIL}
          </a>
        </p>
        <p className="text-sm">
          <Link
            href="/legal/disclaimer"
            className="text-primary underline-offset-2 hover:underline"
          >
            免責聲明與資料來源
          </Link>
        </p>
      </section>
    </article>
  );
}
