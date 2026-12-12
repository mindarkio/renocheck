import type { Metadata } from "next";
import { ReportReturnButton } from "@/components/ReportReturnButton";
import { ContentPageNav } from "@/components/ContentPage";
import {
  REPORT_SCOPE_LIMITS_BULLETS_ZH,
  REPORT_SCOPE_LIMITS_CLOSING_ZH,
  REPORT_SCOPE_LIMITS_HEADING_ZH,
  SIGNING_PREP_PATH,
  THIRD_PARTY_REDACTION_NOTICE_ZH,
} from "@/lib/report-trust-copy-zh";
import { pageMetadata } from "@/lib/site-metadata";
import { brandPageTitleClass, surfaceCardClass } from "@/lib/ui-surfaces";

export const metadata: Metadata = pageMetadata({
  path: "/limitations",
  title: "報告範圍及限制",
  description:
    "Renocheck 風險參考報告涵蓋同涵蓋唔到嘅公開資料，共 8 項限制。",
});

const NAV_LINKS = [
  { href: SIGNING_PREP_PATH, label: "簽約前準備" },
  { href: "/how-it-works", label: "點樣運作" },
  { href: "/legal/disclaimer", label: "免責聲明" },
] as const;

export default function LimitationsPage() {
  return (
    <main className="flex min-h-0 flex-1 flex-col bg-muted px-4 pb-12 pt-5 sm:px-6 sm:pb-16 sm:pt-7">
      <div className="mx-auto w-full max-w-[584px]">
        <ReportReturnButton />
        <h1 className={`mt-2 ${brandPageTitleClass}`}>
          {REPORT_SCOPE_LIMITS_HEADING_ZH}
        </h1>
        <p className="mt-2 text-sm font-medium text-primary">
          {REPORT_SCOPE_LIMITS_BULLETS_ZH.length} 項
        </p>
        <p
          className={`${surfaceCardClass} mt-4 px-4 py-3.5 text-[15px] leading-7 text-foreground`}
          role="note"
        >
          {THIRD_PARTY_REDACTION_NOTICE_ZH}
        </p>
        <ol className="mt-3 space-y-3">
          {REPORT_SCOPE_LIMITS_BULLETS_ZH.map((item, index) => (
            <li key={item} className={`${surfaceCardClass} px-4 py-3.5`}>
              <p className="text-xs font-semibold text-primary">第 {index + 1} 項</p>
              <p className="mt-1 text-[15px] leading-7 text-foreground">{item}</p>
            </li>
          ))}
        </ol>
        <p className={`${surfaceCardClass} mt-3 px-4 py-3.5 text-sm leading-relaxed text-muted-foreground`}>
          {REPORT_SCOPE_LIMITS_CLOSING_ZH}
        </p>
        <ContentPageNav links={NAV_LINKS} />
      </div>
    </main>
  );
}
