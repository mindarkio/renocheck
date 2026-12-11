"use client";

import { ExternalLink } from "lucide-react";
import { useState } from "react";
import { redactFeedbackComment } from "@/lib/feedback/redact";
import type { RetrievalEvidenceItem } from "@/lib/report-schema";
import { reportListItemGapClass, reportMetaTextClass } from "@/lib/report-tokens";
import { safeHttpUrl } from "@/lib/safe-http-url";

const MOBILE_PREVIEW = 3;
const DESKTOP_PREVIEW = 5;

const rowClass = `border-b border-border/50 py-4 first:pt-0 last:border-b-0 last:pb-0 ${reportListItemGapClass}`;

function siteHost(url: string): string {
  const safe = safeHttpUrl(url);
  if (!safe) return "";
  try {
    return new URL(safe).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function sourceBadge(url: string): string {
  const host = siteHost(url);
  if (host.includes("facebook.com") || host.includes("fb.com")) return "Facebook";
  if (host.includes("reddit.com")) return "Reddit";
  if (
    /lihkg|discuss|forum|threads\.net|instagram\.com|youtube\.com|twitter\.com|(^|\.)x\.com$/.test(
      host,
    )
  ) {
    return "討論區";
  }
  return host || "公開連結";
}

export function PublicEvidenceList({
  items,
  showSnippets,
}: {
  items: RetrievalEvidenceItem[];
  showSnippets: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const mobileHidden = Math.max(0, items.length - MOBILE_PREVIEW);
  const desktopHidden = Math.max(0, items.length - DESKTOP_PREVIEW);

  return (
    <>
      <ul className="list-none space-y-2 p-0 lg:space-y-0">
        {items.map((item, index) => {
          if (!expanded && index >= DESKTOP_PREVIEW) return null;
          const href = safeHttpUrl(item.url);
          const label = item.title
            ? redactFeedbackComment(item.title)
            : siteHost(item.url) || "公開連結";
          const snippet =
            item.snippetExcerpt && showSnippets
              ? redactFeedbackComment(item.snippetExcerpt)
              : null;
          const hiddenOnMobile = !expanded && index >= MOBILE_PREVIEW;
          const body = (
            <>
              <span className="mb-1 inline-flex rounded-full bg-muted px-2 py-0.5 text-[13px] font-medium text-muted-foreground lg:hidden">
                {sourceBadge(item.url)}
              </span>
              <span className="inline-flex min-w-0 items-start gap-2 font-medium">
                {href ? (
                  <ExternalLink
                    className="mt-1 hidden size-4 shrink-0 lg:block"
                    aria-hidden
                  />
                ) : null}
                <span className="line-clamp-2 break-words text-[15px] leading-relaxed lg:line-clamp-none lg:text-sm lg:leading-snug">
                  {label}
                </span>
              </span>
              {snippet ? (
                <p className={`mt-2 hidden lg:block ${reportMetaTextClass}`}>{snippet}</p>
              ) : null}
            </>
          );
          return (
            <li
              key={item.url}
              className={`${rowClass} max-lg:border-0 max-lg:py-0 ${
                hiddenOnMobile ? "max-lg:hidden" : ""
              }`}
            >
              {href ? (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full min-w-0 break-words text-primary underline-offset-2 hover:underline max-lg:rounded-xl max-lg:border max-lg:border-border max-lg:p-3"
                >
                  {body}
                </a>
              ) : (
                <div className="min-w-0 break-words font-medium max-lg:rounded-xl max-lg:border max-lg:border-border max-lg:p-3">
                  {body}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
        部分連結可能僅於同頁或群組內提及關鍵字，請自行核實
      </p>
      {mobileHidden > 0 ? (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((open) => !open)}
          className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-border text-[15px] font-medium text-primary lg:hidden"
        >
          {expanded ? "收起" : `顯示更多（餘下 ${mobileHidden} 條）`}
        </button>
      ) : null}
      {desktopHidden > 0 ? (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((open) => !open)}
          className="mt-3 hidden min-h-12 items-center text-sm font-medium text-primary underline-offset-2 hover:underline lg:inline-flex"
        >
          {expanded
            ? "收起相關連結"
            : `顯示更多相關連結（${desktopHidden} 條）`}
        </button>
      ) : null}
    </>
  );
}
