"use client";

import { useState } from "react";
import {
  reportCardHeaderBandLabel,
} from "@/lib/report-card-legal-degraded-ui";
import { buildReportTocEntries } from "@/lib/report-section-toc";
import type { RiskReport } from "@/lib/report-schema";

/** Collapsed risk line under the navbar. Desktop keeps the right sidebar. */
export function ReportMobileSummaryBar({ report }: { report: RiskReport }) {
  const [open, setOpen] = useState(false);
  const bandLabel = reportCardHeaderBandLabel(report);
  const entries = buildReportTocEntries(report);
  const line = `風險參考分檔：${bandLabel}`;

  return (
    <div
      className="sticky top-0 z-40 -mx-0 mb-3 border-b border-border bg-background/95 backdrop-blur lg:hidden"
      data-testid="report-mobile-summary"
    >
      <div className="flex min-h-12 items-center gap-2 py-1">
        <p className="min-w-0 flex-1 truncate text-sm font-medium text-foreground" title={line}>
          {line}
        </p>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="inline-flex min-h-12 shrink-0 items-center px-2 text-sm font-medium text-primary"
        >
          {open ? "目錄 ▴" : "目錄 ▾"}
        </button>
      </div>
      {open ? (
        <nav aria-label="報告章節" className="pb-2">
          <ul className="list-none space-y-1 p-0">
            {entries.map((entry) => (
              <li key={entry.id}>
                <a
                  href={`#${entry.id}`}
                  onClick={() => setOpen(false)}
                  className="flex min-h-12 items-center break-words text-sm text-primary underline-offset-2 hover:underline"
                >
                  {entry.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
