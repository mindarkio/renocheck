"use client";

import { useActiveReportSection } from "@/components/use-active-report-section";
import { buildReportTocEntries } from "@/lib/report-section-toc";
import type { RiskReport } from "@/lib/report-schema";

export function ReportSidebarToc({ report }: { report: RiskReport }) {
  const entries = buildReportTocEntries(report);
  const activeId = useActiveReportSection(entries.map((entry) => entry.id));

  return (
    <nav
      aria-label="報告章節"
      data-testid="report-sidebar-toc"
    >
      <ul className="list-none space-y-1 p-0 text-sm leading-[22px]">
        {entries.map((entry) => {
          const current = entry.id === activeId;
          return (
            <li key={entry.id}>
              <a
                href={`#${entry.id}`}
                aria-current={current ? "location" : undefined}
                className={`flex items-start gap-2 rounded-md border-l-2 py-1 pl-2 text-primary underline-offset-2 hover:underline focus-visible:-outline-offset-2 ${
                  current
                    ? "border-primary bg-muted font-semibold"
                    : "border-transparent"
                }`}
              >
                <span className="min-w-0 flex-1 break-words">{entry.label}</span>
                {current ? (
                  <span className="shrink-0 text-xs font-medium text-primary">目前</span>
                ) : null}
              </a>
            </li>
          );
        })}
      </ul>
      <div className="mt-6 min-h-[4rem]" aria-hidden data-testid="report-sidebar-reserved" />
    </nav>
  );
}
