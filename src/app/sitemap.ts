import type { MetadataRoute } from "next";
import { GUIDES } from "@/lib/guides";
import { getSiteUrl } from "@/lib/site-url";
import { listPublishedCompanyPagesForSitemap } from "@/lib/company-public-pages";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

/** Bump the date when a page's content materially changes. */
const STATIC_PAGES: ReadonlyArray<{ path: string; lastModified: string }> = [
  { path: "/", lastModified: "2026-10-22" },
  { path: "/about", lastModified: "2026-10-22" },
  { path: "/faq", lastModified: "2026-10-22" },
  { path: "/quote", lastModified: "2026-12-21" },
  { path: "/guides/renovation-quotation-checklist", lastModified: "2026-12-21" },
  { path: "/how-it-works", lastModified: "2026-10-16" },
  { path: "/checklist", lastModified: "2026-12-11" },
  { path: "/limitations", lastModified: "2026-12-11" },
  { path: "/legal/disclaimer", lastModified: "2026-10-24" },
  { path: "/guides", lastModified: "2026-11-06" },
  ...GUIDES.map((g) => ({
    path: `/guides/${g.slug}`,
    lastModified: g.dateModified,
  })),
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const staticEntries: MetadataRoute.Sitemap = STATIC_PAGES.map(
    ({ path, lastModified }) => ({
      url: path === "/" ? `${base}/` : `${base}${path}`,
      lastModified,
      changeFrequency: path === "/" ? "weekly" : "monthly",
      priority: path === "/" ? 1 : 0.7,
    }),
  );

  let companyEntries: MetadataRoute.Sitemap = [];
  const admin = getSupabaseAdmin();
  if (admin) {
    try {
      const pages = await listPublishedCompanyPagesForSitemap(admin);
      companyEntries = pages.map((p) => ({
        url: `${base}/company/${p.slug}`,
        lastModified: p.lastVerifiedAt,
        changeFrequency: "monthly" as const,
        priority: 0.6,
      }));
    } catch {
      companyEntries = [];
    }
  }

  return [...staticEntries, ...companyEntries];
}
