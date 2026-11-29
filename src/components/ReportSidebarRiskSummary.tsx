"use client";

import { Gauge, Info } from "lucide-react";
import { useEffect, useState } from "react";
import {
  reportCardHeaderBandLabel,
  reportCardHeaderRiskBandZh,
} from "@/lib/report-card-legal-degraded-ui";
import type { RiskReport } from "@/lib/report-schema";
import { riskBandMeterActiveLabelClass } from "@/lib/risk-band-display";
import {
  reportMetaTextClass,
  reportRiskBandDisplayClass,
} from "@/lib/report-tokens";
import { RiskBandMeter } from "./RiskBandMeter";

function confidenceLabelZh(confidence: RiskReport["confidence"]): string {
  if (confidence === "high") return "較高";
  if (confidence === "medium") return "中等";
  return "較低";
}

export function ReportSidebarRiskSummary({ report }: { report: RiskReport }) {
  const [visible, setVisible] = useState(false);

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

  const bandZh = reportCardHeaderRiskBandZh(report);
  const bandLabel = reportCardHeaderBandLabel(report);

  return (
    <div
      data-testid="report-sidebar-risk-summary"
      className="mb-5 rounded-xl border border-border bg-card px-4 py-4"
    >
      <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Gauge className="size-4 shrink-0 text-primary" aria-hidden />
        風險參考分檔
      </p>
      <p
        className={`mt-2 ${reportRiskBandDisplayClass} ${riskBandMeterActiveLabelClass(bandZh, false)}`}
      >
        {bandLabel}
      </p>
      <RiskBandMeter bandZh={bandZh} onPrimary={false} />
      <p className={`mt-3 flex items-start gap-2 ${reportMetaTextClass}`}>
        <Info className="mt-0.5 size-3.5 shrink-0 text-primary/70" aria-hidden />
        <span>
          置信度{confidenceLabelZh(report.evaluation.confidence)} ·
          公開資料摘要，非信貸報告或聘用建議
        </span>
      </p>
    </div>
  );
}
