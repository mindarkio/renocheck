"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useId, useState, type ReactNode } from "react";
import {
  REPORT_SECTION_EVENT,
  scrollToReportSection,
} from "@/components/report-section-events";

const chevronClass =
  "size-4 shrink-0 text-primary transition-transform duration-200 motion-reduce:transition-none";

/**
 * Chevron on a disclosure title row. Pass `open` for a button accordion.
 * Omit it inside `<details class="group">` so `group-open` rotates it.
 */
export function ReportDisclosureChevron({
  open,
  className = "",
}: {
  open?: boolean;
  className?: string;
}) {
  const turned =
    open === undefined ? "group-open:rotate-180" : open ? "rotate-180" : "";
  return (
    <ChevronDown
      className={`${chevronClass} ${turned} ${className}`.trim()}
      aria-hidden
    />
  );
}

/**
 * Collapsible card below lg. At lg the header is hidden and the body stays
 * open, so the desktop report does not become an accordion.
 *
 * `defaultOpen={false}` stays closed below md (768px). At md and wider the
 * section starts open; a tap below lg can still collapse it.
 *
 * `collapsible={false}` is a static title and status on small screens: no
 * chevron, and the body stays closed. No-data sections use this.
 */
export function ReportMobileAccordion({
  title,
  status,
  defaultOpen,
  listenIds,
  collapsible = true,
  children,
}: {
  title: string;
  status: string;
  defaultOpen: boolean;
  listenIds: readonly string[];
  collapsible?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(() => {
    if (!collapsible) return false;
    if (defaultOpen) return true;
    // Report content mounts on the client, after the report fetch, so the
    // first render can read the viewport without a hydration mismatch.
    if (typeof window.matchMedia !== "function") return false;
    return window.matchMedia("(min-width: 768px)").matches;
  });
  const panelId = useId();
  const rootId = listenIds[0] ? `${listenIds[0]}-section` : panelId;
  const expanded = collapsible && open;

  useEffect(() => {
    function onOpen(event: Event) {
      const id = (event as CustomEvent<string>).detail;
      if (!listenIds.includes(id)) return;
      if (collapsible) setOpen(true);
      window.requestAnimationFrame(() => scrollToReportSection(rootId));
    }
    window.addEventListener(REPORT_SECTION_EVENT, onOpen);
    return () => window.removeEventListener(REPORT_SECTION_EVENT, onOpen);
  }, [collapsible, listenIds, rootId]);

  return (
    <div
      id={rootId}
      data-static-section={collapsible ? undefined : "true"}
      className="scroll-mt-14 max-lg:rounded-2xl max-lg:border max-lg:border-border max-lg:bg-card max-lg:p-4 lg:contents"
    >
      {collapsible ? (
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
          <ReportDisclosureChevron open={open} />
        </button>
      ) : (
        <div className="min-h-12 w-full text-left lg:hidden">
          <span className="block text-[15px] font-semibold leading-snug text-foreground">
            {title}
          </span>
          <span className="mt-0.5 block text-[13px] leading-relaxed text-muted-foreground">
            {status}
          </span>
        </div>
      )}
      <div id={panelId} className={expanded ? undefined : "max-lg:hidden"}>
        {children}
      </div>
    </div>
  );
}
