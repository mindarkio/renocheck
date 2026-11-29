import {
  formatMwcRegistryUpdatedAt,
  type LandingPublicStats,
} from "@/lib/landing-public-stats";

type LandingStatsProps = {
  stats: LandingPublicStats;
};

export function LandingStats({ stats }: LandingStatsProps) {
  if (stats.mwcContractorCount <= 0) return null;

  const countLabel = stats.mwcContractorCount.toLocaleString("zh-HK");
  const updatedLabel = stats.mwcSourceUpdatedAt
    ? formatMwcRegistryUpdatedAt(stats.mwcSourceUpdatedAt)
    : null;

  return (
    <aside
      className="w-full text-center text-[11px] text-muted-foreground sm:text-xs"
      aria-label="公開資料規模"
    >
      <p>
        <span className="font-medium tabular-nums">{countLabel}</span>
        {" "}
        條屋宇署名冊
        {updatedLabel ? ` · 截至 ${updatedLabel}` : null}
      </p>
    </aside>
  );
}
