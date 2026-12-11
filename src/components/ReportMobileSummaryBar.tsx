"use client";

import { useEffect, useState } from "react";
import { requestReportSection } from "@/components/report-section-events";
import { reportCardHeaderBandLabel } from "@/lib/report-card-legal-degraded-ui";
import { buildReportTocEntries } from "@/lib/report-section-toc";
import type { RiskReport } from "@/lib/report-schema";

/**
 * Appears only after the summary card has scrolled away. Desktop keeps the
 * right-hand sidebar.
 */
export function ReportMobileSummaryBar({ report }: { report: RiskReport }) {
  const [visible, setVisible] = useState(false);
  const [open, setOpen] = useState(false);
  const bandLabel = reportCardHeaderBandLabel(report);
  const entries = buildReportTocEntries(report);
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
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="inline-flex min-h-12 shrink-0 items-center px-2 text-sm font-medium text-primary"
        >
          {open ? "快速跳轉 ▴" : "快速跳轉 ▾"}
        </button>
      </div>
      {open ? (
        <nav aria-label="快速跳轉" className="border-t border-border pb-2">
          <ul className="list-none space-y-1 p-0">
            {entries.map((entry) => (
              <li key={entry.id}>
                <a
                  href={`#${entry.id}`}
                  onClick={(event) => {
                    event.preventDefault();
                    setOpen(false);
                    requestReportSection(entry.id);
                  }}
                  className="flex min-h-12 items-center break-words text-[15px] leading-relaxed text-primary"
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
