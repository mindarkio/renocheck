"use client";

import { useEffect, useState } from "react";
import { requestReportSection } from "@/components/report-section-events";
import { useActiveReportSection } from "@/components/use-active-report-section";
import {
  reportCardHeaderBandLabel,
  reportCardHeaderRiskBandZh,
} from "@/lib/report-card-legal-degraded-ui";
import { riskBandMeterActiveLabelClass } from "@/lib/risk-band-display";
import {
  buildReportTocEntries,
  reportSectionShortLabel,
  type ReportTocEntry,
} from "@/lib/report-section-toc";
import type { RiskReport } from "@/lib/report-schema";

const SLIDE_IDLE_MS = 700;

/** Quiet “you are here” mark. The word 目前 stays available to screen readers. */
function CurrentHereMark() {
  return (
    <span
      data-testid="report-jump-current"
      className="inline-flex size-2.5 shrink-0 items-center justify-center"
    >
      <span className="size-2 rounded-full bg-primary" aria-hidden />
      <span className="sr-only">目前</span>
    </span>
  );
}

/**
 * Hidden at the top of the report. After the summary scrolls away, scrolling
 * slides a one-line label list in from the right. When scrolling stops, the
 * list slides back and only the current-section chip stays.
 */
export function ReportMobileSideJump({ report }: { report: RiskReport }) {
  const entries = buildReportTocEntries(report);
  const activeId = useActiveReportSection(entries.map((entry) => entry.id));
  const [pastSummary, setPastSummary] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const hero = document.getElementById("report-hero");
    if (!hero || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      setPastSummary(entry ? !entry.isIntersecting : false);
    });
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!pastSummary) {
      setOpen(false);
      return;
    }
    let timer = 0;
    function onScroll() {
      setOpen(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setOpen(false), SLIDE_IDLE_MS);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(timer);
    };
  }, [pastSummary]);

  if (!pastSummary || entries.length === 0) return null;

  const active = entries.find((entry) => entry.id === activeId) ?? entries[0];
  const activeShort = active
    ? reportSectionShortLabel(active.id, active.label)
    : "";

  return (
    <div className="lg:hidden" data-testid="report-side-jump">
      <div
        data-testid="report-side-jump-list"
        data-state={open ? "open" : "closed"}
        className={`fixed right-2 top-16 z-30 max-h-[calc(100dvh-6rem)] w-max max-w-[calc(100vw-1rem)] overflow-x-hidden overflow-y-auto transition-transform duration-300 motion-reduce:transition-none ${
          open ? "translate-x-0" : "pointer-events-none translate-x-[calc(100%+0.5rem)]"
        }`}
      >
        <nav
          aria-label="快速跳轉"
          aria-hidden={open ? undefined : true}
          className="rounded-l-xl border border-border bg-card/95 pr-1 shadow-lg"
        >
          <ul className="m-0 list-none p-0">
            {entries.map((entry) => (
              <li key={entry.id}>
                <SideJumpLink entry={entry} current={entry.id === activeId} />
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <p
        data-testid="report-jump-indicator"
        aria-label={`目前：${activeShort}`}
        className={`fixed right-2 top-1 z-50 flex min-h-11 max-w-[11rem] items-center gap-1.5 rounded-full border border-border bg-card px-3 text-sm font-medium text-primary shadow-sm ${
          open ? "hidden" : ""
        }`}
      >
        <CurrentHereMark />
        <span>{activeShort}</span>
      </p>
    </div>
  );
}

function SideJumpLink({
  entry,
  current,
}: {
  entry: ReportTocEntry;
  current: boolean;
}) {
  const short = reportSectionShortLabel(entry.id, entry.label);
  return (
    <a
      href={`#${entry.id}`}
      aria-current={current ? "location" : undefined}
      aria-label={current ? `${entry.label}，目前` : entry.label}
      onClick={(event) => {
        event.preventDefault();
        requestReportSection(entry.id);
      }}
      className={`flex min-h-11 items-center justify-between gap-3 whitespace-nowrap px-3 text-[15px] leading-5 ${
        current ? "bg-muted font-semibold text-foreground" : "text-primary"
      }`}
    >
      <span>{short}</span>
      {current ? <CurrentHereMark /> : null}
    </a>
  );
}

/**
 * Risk line after the summary card scrolls away. Section jumps live on the
 * side rail, so this bar does not open another menu.
 */
export function ReportMobileSummaryBar({ report }: { report: RiskReport }) {
  const [visible, setVisible] = useState(false);
  const bandZh = reportCardHeaderRiskBandZh(report);
  const bandLabel = reportCardHeaderBandLabel(report);

  useEffect(() => {
    const hero = document.getElementById("report-hero");
    if (!hero || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry ? !entry.isIntersecting : false);
    });
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  if (!visible) return null;

  return (
    <div
      className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur lg:hidden"
      data-testid="report-mobile-summary"
    >
      <div className="flex min-h-12 items-center gap-2 pr-32">
        <p className="min-w-0 flex-1 truncate text-sm font-medium">
          <span className="text-foreground">風險：</span>
          <span className={riskBandMeterActiveLabelClass(bandZh, false)}>
            {bandLabel}
          </span>
        </p>
      </div>
    </div>
  );
}
