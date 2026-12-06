"use client";

import { useId } from "react";
import { QuoteAnalysisReplyCopy } from "@/components/QuoteAnalysisReplyCopy";
import {
  QUOTE_COMPANY_REPORT_CTA_ZH,
  QUOTE_COMPANY_REPORT_NOTE_ZH,
  QUOTE_RESULT_ASK_HEADING_ZH,
  QUOTE_RESULT_EMPTY_ASK_ZH,
  QUOTE_RESULT_SETTLED_HEADING_ZH,
} from "@/lib/quote-analysis/copy";
import {
  groupQuoteAnalysisItems,
  quoteFindingText,
  quoteItemLabel,
  type StoredQuoteItem,
} from "@/lib/quote-analysis/schema";
import { QUOTE_STATUS_OPTIONS, type QuoteCheckStatus } from "@/lib/quote-selfcheck";
import { brandSectionTitleClass } from "@/lib/ui-surfaces";

const STATUSES = new Set<string>(["clear", "vague", "missing", "na"]);

function openCompanyReport() {
  const form = document.getElementById("quote-company-confirm");
  if (!(form instanceof HTMLFormElement)) return;
  if (typeof form.scrollIntoView === "function") {
    form.scrollIntoView({ block: "nearest" });
  }
  form.requestSubmit();
}

export function QuoteAnalysisResults({
  items,
  companyNameKnown = false,
  headingLevel = "h2",
}: {
  items: readonly { id: string; status: string; evidence?: string | null; label?: string }[];
  companyNameKnown?: boolean;
  headingLevel?: "h2" | "h3";
}) {
  const askHeadingId = useId();
  const rows: Array<StoredQuoteItem & { label: string }> = [];
  for (const item of items) {
    if (!STATUSES.has(item.status)) continue;
    const row: StoredQuoteItem & { label: string } = {
      id: item.id,
      status: item.status as QuoteCheckStatus,
      label: item.label?.trim() || quoteItemLabel(item.id),
    };
    if (item.evidence) row.evidence = item.evidence;
    rows.push(row);
  }
  const groups = groupQuoteAnalysisItems(rows);
  const mark = new Map(QUOTE_STATUS_OPTIONS.map((option) => [option.id, option.mark]));
  const Heading = headingLevel;

  function renderItem(item: StoredQuoteItem & { label: string }, muted: boolean) {
    return (
      <li key={item.id} className={`text-sm leading-relaxed ${muted ? "text-muted-foreground" : ""}`}>
        <p className={muted ? "font-medium" : "font-medium text-foreground"}>
          <span aria-hidden="true">{mark.get(item.status) ?? "—"} </span>
          {item.label}
        </p>
        <p className="mt-1 text-muted-foreground">
          {quoteFindingText(item, { companyNameKnown })}
        </p>
      </li>
    );
  }

  return (
    <div className="mt-6 space-y-8">
      <section aria-labelledby={askHeadingId}>
        <Heading id={askHeadingId} className={brandSectionTitleClass}>
          {QUOTE_RESULT_ASK_HEADING_ZH}
        </Heading>
        {groups.ask.length === 0 ? (
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{QUOTE_RESULT_EMPTY_ASK_ZH}</p>
        ) : (
          <ol className="mt-4 space-y-4">{groups.ask.map((item) => renderItem(item, false))}</ol>
        )}
        <div className="mt-6 rounded-lg border border-border px-3 py-3">
          <p className="text-sm leading-relaxed text-foreground">{QUOTE_COMPANY_REPORT_NOTE_ZH}</p>
          <button
            type="button"
            onClick={openCompanyReport}
            className="mt-3 inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
          >
            {QUOTE_COMPANY_REPORT_CTA_ZH}
          </button>
        </div>
      </section>
      {groups.settled.length > 0 ? (
        <details>
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center text-sm font-medium text-primary underline-offset-2 hover:underline [&::-webkit-details-marker]:hidden">
            {QUOTE_RESULT_SETTLED_HEADING_ZH}（{groups.settled.length}）
          </summary>
          <ol className="mt-4 space-y-4">{groups.settled.map((item) => renderItem(item, true))}</ol>
        </details>
      ) : null}
      <QuoteAnalysisReplyCopy items={rows} headingLevel={headingLevel} />
    </div>
  );
}
