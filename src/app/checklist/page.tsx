import type { Metadata } from "next";
import { ReportReturnButton } from "@/components/ReportReturnButton";
import { ContentPageNav } from "@/components/ContentPage";
import {
  DEFAULT_CONTRACT_CHECKLIST_ZH,
  NEXT_STEPS_HEADING_ZH,
  NEXT_STEPS_INTRO_ZH,
  NEXT_STEPS_ITEMS,
  REPORT_LIMITS_PATH,
  SIGNING_PREP_HEADING_ZH,
} from "@/lib/report-trust-copy-zh";
import { safeHttpUrl } from "@/lib/safe-http-url";
import { pageMetadata } from "@/lib/site-metadata";
import { brandPageTitleClass, brandSectionTitleClass, surfaceCardClass } from "@/lib/ui-surfaces";

export const metadata: Metadata = pageMetadata({
  path: "/checklist",
  title: "簽約前準備",
  description:
    "簽約前可以逐項核對嘅提問，同埋常見核實步驟。呢頁唔係某一次查證結果。",
});

const NAV_LINKS = [
  { href: REPORT_LIMITS_PATH, label: "報告範圍及限制（8 項）" },
  { href: "/how-it-works", label: "點樣運作" },
] as const;

export default function ChecklistPage() {
  return (
    <main className="flex min-h-0 flex-1 flex-col bg-muted px-4 pb-12 pt-5 sm:px-6 sm:pb-16 sm:pt-7">
      <div className="mx-auto w-full max-w-[584px]">
        <ReportReturnButton />
        <h1 className={`mt-2 ${brandPageTitleClass}`}>{SIGNING_PREP_HEADING_ZH}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          以下係簽約前可以核對嘅提問同常見步驟，唔係今次查證結果。
        </p>
        <ol className="mt-4 space-y-3">
          {DEFAULT_CONTRACT_CHECKLIST_ZH.map((item, index) => (
            <li key={item} className={`${surfaceCardClass} px-4 py-3.5`}>
              <p className="text-xs font-semibold text-primary">第 {index + 1} 項</p>
              <p className="mt-1 text-[15px] leading-7 text-foreground">{item}</p>
            </li>
          ))}
        </ol>
        <section className="mt-4" aria-labelledby="next-steps-heading">
          <h2 id="next-steps-heading" className={brandSectionTitleClass}>
            {NEXT_STEPS_HEADING_ZH}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {NEXT_STEPS_INTRO_ZH}
          </p>
          <ol className="mt-3 space-y-3">
            {NEXT_STEPS_ITEMS.map((item, index) => {
              const href = item.link ? safeHttpUrl(item.link.href) : null;
              return (
                <li key={item.text} className={`${surfaceCardClass} px-4 py-3.5`}>
                  <p className="text-xs font-semibold text-primary">第 {index + 1} 步</p>
                  <p className="mt-1 text-[15px] leading-7 text-foreground">
                    {item.text}
                    {item.link && href ? (
                      <>
                        （
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-primary underline-offset-2 hover:underline"
                        >
                          {item.link.label}
                        </a>
                        ）
                      </>
                    ) : null}
                  </p>
                </li>
              );
            })}
          </ol>
        </section>
        <ContentPageNav links={NAV_LINKS} />
      </div>
    </main>
  );
}
