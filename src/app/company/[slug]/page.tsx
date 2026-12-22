export const instant = false;

import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { CompanyPublicPageView } from "@/components/CompanyPublicPageView";
import { getPublishedCompanyPageBySlug } from "@/lib/company-public-pages";
import {
  getSupabaseAdmin,
  isSupabaseAdminConfigured,
} from "@/lib/supabase/admin";
import { pageMetadata } from "@/lib/site-metadata";

const SLUG_RE =
  /^[A-Za-z0-9㐀-䶿一-鿿豈-﫿][A-Za-z0-9㐀-䶿一-鿿豈-﫿._-]{0,119}$/;

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  if (!SLUG_RE.test(slug) || !isSupabaseAdminConfigured()) {
    return {
      ...pageMetadata({
        path: `/company/${slug}`,
        title: "公司官方紀錄查核",
        description: "RenoCheck 公開公司官方紀錄查核頁。",
      }),
      robots: { index: false, follow: false },
    };
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return {
      ...pageMetadata({
        path: `/company/${slug}`,
        title: "公司官方紀錄查核",
        description: "RenoCheck 公開公司官方紀錄查核頁。",
      }),
      robots: { index: false, follow: false },
    };
  }

  try {
    const result = await getPublishedCompanyPageBySlug(admin, slug);
    if (result.kind === "page") {
      const name = result.page.display_name;
      return {
        ...pageMetadata({
          path: `/company/${result.page.slug}`,
          title: `${name} 官方紀錄查核`,
          description: `${name} 喺 RenoCheck 嘅官方紀錄查核摘要：屋宇署小型工程承建商名冊、公司註冊處同公開判詞。冇紀錄唔代表一定可靠。`,
        }),
        robots: { index: true, follow: true },
      };
    }
  } catch {
    // Table missing or read failure → generic metadata; page will 404.
  }

  return {
    ...pageMetadata({
      path: `/company/${slug}`,
      title: "公司官方紀錄查核",
      description: "RenoCheck 公開公司官方紀錄查核頁。",
    }),
    robots: { index: false, follow: false },
  };
}

export default async function CompanyPublicPage({ params }: PageProps) {
  const { slug } = await params;
  if (!SLUG_RE.test(slug)) notFound();

  const admin = getSupabaseAdmin();
  if (!admin) notFound();

  let result;
  try {
    result = await getPublishedCompanyPageBySlug(admin, slug);
  } catch {
    notFound();
  }

  if (result.kind === "redirect") {
    permanentRedirect(`/company/${result.canonicalSlug}`);
  }
  if (result.kind !== "page") notFound();

  return <CompanyPublicPageView page={result.page} />;
}
