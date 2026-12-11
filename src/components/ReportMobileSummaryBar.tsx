"use client";

import { useEffect, useState } from "react";
import { requestReportSection } from "@/components/report-section-events";
import { useActiveReportSection } from "@/components/use-active-report-section";
import { reportCardHeaderBandLabel } from "@/lib/report-card-legal-degraded-ui";
import {
  buildReportTocEntries,
  reportSectionShortLabel,
  type ReportTocEntry,
} from "@/lib/report-section-toc";
import type { RiskReport } from "@/lib/report-schema";

/**
 * 44px edge rail in space reserved beside the cards. One tap jumps.
 * Short names wrap onto horizontal lines of two characters so the hit
 * target stays 44px without taking a wide column out of the report.
 */
export function ReportMobileSideJump({ report }: { report: RiskReport }) {
  const entries = buildReportTocEntries(report);
  const activeId = useActiveReportSection(entries.map((entry) => entry.id));
  if (entries.length === 0) return null;

  return (
    <nav
      aria-label="快速跳轉"
      data-testid="report-side-jump"
      className="fixed bottom-3 right-4 top-[4.5rem] z-30 w-11 overflow-x-hidden overflow-y-auto lg:hidden"
    >
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {entries.map((entry) => (
          <li key={entry.id}>
            <SideJumpLink entry={entry} current={entry.id === activeId} />
          </li>
        ))}
      </ul>
    </nav>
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
      className={`flex min-h-11 w-11 flex-col items-center justify-center gap-0.5 rounded-md border px-1 py-1.5 text-center text-[14px] leading-5 ${
        current
          ? "border-primary bg-muted font-semibold text-primary"
          : "border-border bg-card text-primary"
      }`}
    >
      <span className="w-[2em]">{short}</span>
      {current ? (
        <span data-testid="report-jump-current" className="font-medium">
          目前
        </span>
      ) : null}
    </a>
  );
}

/**
 * Risk line after the summary card scrolls away. Section jumps live on the
 * side rail, so this bar does not open another menu.
 */
export function ReportMobileSummaryBar({ report }: { report: RiskReport }) {
  const [visible, setVisible] = useState(false);
  const bandLabel = reportCardHeaderBandLabel(report);
  const entries = buildReportTocEntries(report);
  const activeId = useActiveReportSection(entries.map((entry) => entry.id));
  const activeShort = activeId
    ? reportSectionShortLabel(
        activeId,
        entries.find((entry) => entry.id === activeId)?.label ?? "",
      )
    : "";
  const line = `風險：${bandLabel}`;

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
      <div className="flex min-h-12 items-center gap-2">
        <p className="min-w-0 flex-1 truncate text-sm font-medium text-foreground" title={line}>
          {line}
        </p>
        {activeShort ? (
          <p className="max-w-[6.5rem] truncate text-sm text-foreground">
            <span className="sr-only">目前：</span>
            {activeShort}
          </p>
        ) : null}
      </div>
    </div>
  );
}
