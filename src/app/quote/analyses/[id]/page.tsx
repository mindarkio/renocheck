import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import {
  ContentCard,
  ContentPage,
  ContentPageLead,
  ContentPageTitle,
} from "@/components/ContentPage";
import { QuoteAnalysisResults } from "@/components/QuoteAnalysisResults";
import { QuoteCompanyConfirm } from "@/components/QuoteCompanyConfirm";
import { QuoteResultHeading } from "@/components/QuoteResultHeading";
import { isQuoteAnalysisFlagOn } from "@/lib/quote-analysis/config";
import {
  QUOTE_GUIDE_LINK_ZH,
  QUOTE_RESULT_LEAD_ZH,
  QUOTE_RESULT_MISSING_ZH,
  QUOTE_RESULT_ROBOTS,
  QUOTE_RESULT_TITLE_ZH,
  QUOTE_UNAVAILABLE_ZH,
} from "@/lib/quote-analysis/copy";
import {
  normalizeQuoteEvidence,
  type StoredQuoteItem,
} from "@/lib/quote-analysis/schema";
import { contentLinkClass } from "@/lib/ui-surfaces";
import {
  createSupabaseServerClient,
  getAuthUser,
} from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: QUOTE_RESULT_TITLE_ZH,
  robots: QUOTE_RESULT_ROBOTS,
};

export const instant = false;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STATUSES = new Set(["clear", "vague", "missing", "na"]);

function readItems(value: unknown): StoredQuoteItem[] | null {
  if (!Array.isArray(value)) return null;
  const items: StoredQuoteItem[] = [];
  for (const row of value) {
    if (!row || typeof row !== "object") return null;
    const record = row as { id?: unknown; status?: unknown; evidence?: unknown };
    if (typeof record.id !== "string" || typeof record.status !== "string") return null;
    if (!STATUSES.has(record.status)) return null;
    const item: StoredQuoteItem = {
      id: record.id,
      status: record.status as StoredQuoteItem["status"],
    };
    const evidence = normalizeQuoteEvidence(record.evidence);
    if (evidence) item.evidence = evidence;
    items.push(item);
  }
  return items;
}

function readStoredCompanyName(record: object, key: string): string | null | undefined {
  if (!Object.prototype.hasOwnProperty.call(record, key)) return undefined;
  const value = (record as Record<string, unknown>)[key];
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function QuoteAnalysisResultPage({ params }: PageProps) {
  await connection();
  if (!isQuoteAnalysisFlagOn()) {
    return (
      <ContentPage>
        <ContentCard>
          <ContentPageTitle>{QUOTE_RESULT_TITLE_ZH}</ContentPageTitle>
          <ContentPageLead>{QUOTE_UNAVAILABLE_ZH}</ContentPageLead>
          <p className="mt-6 text-sm">
            <Link href="/quote" className={`inline-flex min-h-11 items-center ${contentLinkClass}`}>
              {QUOTE_GUIDE_LINK_ZH}
            </Link>
          </p>
        </ContentCard>
      </ContentPage>
    );
  }
  const { id: rawId } = await params;
  const id = rawId.toLowerCase();
  const user = UUID_RE.test(id) ? await getAuthUser() : null;
  const supabase = user ? await createSupabaseServerClient() : null;
  let items: StoredQuoteItem[] | null = null;
  let extractedFromServer: string | null | undefined;
  let confirmedFromServer: string | null | undefined;
  if (supabase) {
    const withName = await supabase
      .from("quote_analyses")
      .select("items, extracted_company_name, confirmed_company_name")
      .eq("id", id)
      .maybeSingle();
    if (!withName.error && withName.data) {
      items = readItems(withName.data.items);
      const record = withName.data as {
        extracted_company_name?: unknown;
        confirmed_company_name?: unknown;
      };
      extractedFromServer = readStoredCompanyName(record, "extracted_company_name");
      confirmedFromServer = readStoredCompanyName(record, "confirmed_company_name");
    } else {
      const itemsOnly = await supabase
        .from("quote_analyses")
        .select("items")
        .eq("id", id)
        .maybeSingle();
      items = itemsOnly.data ? readItems(itemsOnly.data.items) : null;
      extractedFromServer = undefined;
      confirmedFromServer = undefined;
    }
  }
  const companyNameKnown = Boolean(extractedFromServer || confirmedFromServer);

  return (
    <ContentPage>
      <ContentCard>
        {items ? (
          <>
            <QuoteResultHeading>{QUOTE_RESULT_TITLE_ZH}</QuoteResultHeading>
            <QuoteCompanyConfirm
              analysisId={id}
              extractedFromServer={extractedFromServer}
              confirmedFromServer={confirmedFromServer}
            />
            <div className="mt-10">
              <ContentPageLead>{QUOTE_RESULT_LEAD_ZH}</ContentPageLead>
            </div>
            <QuoteAnalysisResults items={items} companyNameKnown={companyNameKnown} />
          </>
        ) : (
          <>
            <ContentPageTitle>{QUOTE_RESULT_TITLE_ZH}</ContentPageTitle>
            <ContentPageLead>{QUOTE_RESULT_MISSING_ZH}</ContentPageLead>
          </>
        )}
        <p className="mt-6 text-sm">
          <Link href="/quote" className={`inline-flex min-h-11 items-center ${contentLinkClass}`}>
            {QUOTE_GUIDE_LINK_ZH}
          </Link>
        </p>
      </ContentCard>
    </ContentPage>
  );
}
