"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import {
  REPORT_SECTION_EVENT,
  scrollToReportSection,
} from "@/components/report-section-events";

/**
 * Collapsible card below lg. At lg the header is hidden and the body stays
 * open, so the desktop report does not become an accordion.
 */
export function ReportMobileAccordion({
  title,
  status,
  defaultOpen,
  listenIds,
  children,
}: {
  title: string;
  status: string;
  defaultOpen: boolean;
  listenIds: readonly string[];
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();
  const rootId = listenIds[0] ? `${listenIds[0]}-section` : panelId;

  useEffect(() => {
    function onOpen(event: Event) {
      const id = (event as CustomEvent<string>).detail;
      if (!listenIds.includes(id)) return;
      setOpen(true);
      window.requestAnimationFrame(() => scrollToReportSection(rootId));
    }
    window.addEventListener(REPORT_SECTION_EVENT, onOpen);
    return () => window.removeEventListener(REPORT_SECTION_EVENT, onOpen);
  }, [listenIds, rootId]);

  return (
    <div
      id={rootId}
      className="max-lg:rounded-2xl max-lg:border max-lg:border-border max-lg:bg-card max-lg:p-4 lg:contents"
    >
      <button
        type="button"
        className="flex min-h-12 w-full items-center justify-between gap-3 text-left lg:hidden"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="min-w-0">
          <span className="block text-[15px] font-semibold leading-snug text-foreground">
            {title}
          </span>
          <span className="mt-0.5 block text-[13px] leading-relaxed text-muted-foreground">
            {status}
          </span>
        </span>
        <span className="shrink-0 text-sm text-primary" aria-hidden>
          {open ? "▴" : "▾"}
        </span>
      </button>
      <div id={panelId} className={open ? undefined : "max-lg:hidden"}>
        {children}
      </div>
    </div>
  );
}
