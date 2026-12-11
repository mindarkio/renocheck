"use client";

import { requestReportSection } from "@/components/report-section-events";
import {
  mobileForumStatus,
  mobileIdentityStatus,
  mobileLegalStatus,
  mobileMwcStatus,
} from "@/lib/report-mobile-status";
import type { RiskReport } from "@/lib/report-schema";

export function ReportMobileStatusGrid({ report }: { report: RiskReport }) {
  const tiles = [
    { name: "屋宇署名冊", ...mobileMwcStatus(report) },
    { name: "公司身份", ...mobileIdentityStatus(report) },
    { name: "公開判詞", ...mobileLegalStatus(report) },
    { name: "公開討論", ...mobileForumStatus(report) },
  ];

  return (
    <div className="grid grid-cols-2 gap-2.5 lg:hidden">
      {tiles.map((tile) => (
        <button
          key={tile.name}
          type="button"
          onClick={() => requestReportSection(tile.anchorId)}
          className="flex min-h-[4.5rem] flex-col items-start justify-center rounded-xl border border-border bg-card px-3 py-2.5 text-left"
        >
          <span className="text-[13px] leading-relaxed text-muted-foreground">
            {tile.name}
          </span>
          <span className="mt-1 text-[15px] font-medium leading-snug text-foreground">
            {tile.label}
          </span>
        </button>
      ))}
    </div>
  );
}
