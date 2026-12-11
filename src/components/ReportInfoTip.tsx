"use client";

import { useId, useState, type ReactNode } from "react";
import { reportMetaTextClass } from "@/lib/report-tokens";

/**
 * ⓘ beside a link. The button stays in the parent flex row (`display: contents`);
 * the note is a separate full-width block so opening it does not wrap the button.
 */
export function ReportInfoTip({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <span className="contents">
      <button
        type="button"
        className="inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-sm leading-none text-primary"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={label}
        onClick={() => setOpen((value) => !value)}
      >
        <span aria-hidden>ⓘ</span>
      </button>
      <span
        id={panelId}
        hidden={!open}
        className={`basis-full space-y-1 ${reportMetaTextClass}`}
      >
        {children}
      </span>
    </span>
  );
}
