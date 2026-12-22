/** Public company page snapshot types (server-side only). */

export type CompanyPublicLegalEvent = {
  caseRef: string;
  court: string;
  eventDate: string;
  sourceUrl?: string;
  summaryZh?: string;
};

export type CompanyPublicPageRow = {
  slug: string;
  company_key: string;
  display_name: string;
  br_no: string | null;
  mwc_registration_no: string | null;
  mwc_matched: boolean;
  mwc_company_name: string | null;
  mwc_expiry_date: string | null;
  cr_matched: boolean;
  cr_match_tier: "A" | "B" | "C" | null;
  cr_name_zh: string | null;
  cr_name_en: string | null;
  cr_company_type: string | null;
  cr_incorporation_date: string | null;
  cr_icris_home_url: string | null;
  legal_events: CompanyPublicLegalEvent[];
  last_verified_at: string;
  published: boolean;
  source_fingerprint: string | null;
};

export type CompanyPublicPageUpsert = Omit<
  CompanyPublicPageRow,
  "published"
> & {
  published?: boolean;
  aliasSlugs?: string[];
};
