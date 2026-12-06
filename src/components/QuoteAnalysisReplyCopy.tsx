"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  QUOTE_REPLY_RESULT_NOTE_ZH,
  QUOTE_REPLY_SECTION_HEADING_ZH,
} from "@/lib/quote-analysis/copy";
import {
  QUOTE_COPY_BUTTON_ZH,
  QUOTE_COPY_FAILED_STATUS_ZH,
  QUOTE_COPIED_STATUS_ZH,
  buildQuoteReplyMessage,
  selectionsFromQuoteItems,
} from "@/lib/quote-selfcheck";
import { sendUsageEvent } from "@/lib/usage-events-client";
import { brandSectionTitleClass } from "@/lib/ui-surfaces";

export function QuoteAnalysisReplyCopy({
  items,
  headingLevel = "h2",
}: {
  items: readonly { id: string; status: string }[];
  headingLevel?: "h2" | "h3";
}) {
  const headingId = useId();
  const Heading = headingLevel;
  const message = buildQuoteReplyMessage(selectionsFromQuoteItems(items));
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
    };
  }, []);

  if (!message) return null;

  function markCopied() {
    setStatus(QUOTE_COPIED_STATUS_ZH);
    if (resetTimer.current) clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setStatus(null), 2000);
  }

  return (
    <section aria-labelledby={headingId}>
      <Heading id={headingId} className={brandSectionTitleClass}>
        {QUOTE_REPLY_SECTION_HEADING_ZH}
      </Heading>
      <textarea
        ref={fieldRef}
        readOnly
        value={message}
        rows={8}
        aria-label={QUOTE_REPLY_SECTION_HEADING_ZH}
        className="mt-3 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm leading-relaxed text-foreground"
      />
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{QUOTE_REPLY_RESULT_NOTE_ZH}</p>
      <button
        type="button"
        className="mt-3 inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
        onClick={async () => {
          const field = fieldRef.current;
          try {
            if (!navigator.clipboard?.writeText) throw new Error("clipboard_unavailable");
            await navigator.clipboard.writeText(message);
            sendUsageEvent("quote_copy_reply");
            markCopied();
          } catch {
            field?.focus();
            field?.select();
            setStatus(QUOTE_COPY_FAILED_STATUS_ZH);
          }
        }}
      >
        {QUOTE_COPY_BUTTON_ZH}
      </button>
      <p role="status" className="mt-2 text-sm text-foreground">
        {status ?? ""}
      </p>
    </section>
  );
}
