"use client";

import { ExternalLink } from "lucide-react";
import { useState } from "react";
import { redactFeedbackComment } from "@/lib/feedback/redact";
import type { RetrievalEvidenceItem } from "@/lib/report-schema";
import { reportListItemGapClass, reportMetaTextClass } from "@/lib/report-tokens";
import { safeHttpUrl } from "@/lib/safe-http-url";

const PREVIEW_COUNT = 5;

const rowClass = `border-b border-border/50 py-4 first:pt-0 last:border-b-0 last:pb-0 ${reportListItemGapClass}`;

function siteLabel(url: string): string {
  const safe = safeHttpUrl(url);
  if (!safe) return "公開連結";
  try {
    return new URL(safe).hostname.replace(/^www\./, "") || "公開連結";
  } catch {
    return "公開連結";
  }
}

export function PublicEvidenceList({
  items,
  showSnippets,
}: {
  items: RetrievalEvidenceItem[];
  showSnippets: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const hiddenCount = Math.max(0, items.length - PREVIEW_COUNT);
  const visible = expanded || hiddenCount === 0 ? items : items.slice(0, PREVIEW_COUNT);

  return (
    <>
      <ul className="list-none space-y-0 p-0">
        {visible.map((item) => {
          const href = safeHttpUrl(item.url);
          const label = item.title
            ? redactFeedbackComment(item.title)
            : siteLabel(item.url);
          const snippet =
            item.snippetExcerpt && showSnippets
              ? redactFeedbackComment(item.snippetExcerpt)
              : null;
          const body = (
            <>
              <span className="inline-flex min-w-0 items-start gap-2 font-medium">
                {href ? (
                  <ExternalLink
                    className="mt-1 size-4 shrink-0"
                    aria-hidden
                  />
                ) : null}
                <span className="break-words text-sm leading-snug sm:text-[15px]">
                  {label}
                </span>
              </span>
              {snippet ? (
                <p className={`mt-2 ${reportMetaTextClass}`}>{snippet}</p>
              ) : null}
            </>
          );
          return (
            <li key={item.url} className={rowClass}>
              {href ? (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full min-w-0 break-words text-primary underline-offset-2 hover:underline"
                >
                  {body}
                </a>
              ) : (
                <div className="min-w-0 break-words font-medium">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
      <p className={`mt-3 ${reportMetaTextClass}`}>
        部分連結可能僅於同頁或群組內提及關鍵字，請自行核實
      </p>
      {hiddenCount > 0 ? (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((open) => !open)}
          className="mt-3 inline-flex min-h-12 items-center text-sm font-medium text-primary underline-offset-2 hover:underline"
        >
          {expanded
            ? "收起相關連結"
            : `顯示更多相關連結（${hiddenCount} 條）`}
        </button>
      ) : null}
    </>
  );
}
