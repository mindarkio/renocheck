import { cookies } from "next/headers";
import { connection, NextResponse } from "next/server";
import { isQuoteAnalysisAvailable } from "@/lib/quote-analysis/config";
import { countUnclearQuoteItems } from "@/lib/quote-analysis/anonymous-run";
import {
  hashQuotePendingToken,
  isQuotePendingToken,
  QUOTE_PENDING_COOKIE,
  readPendingQuoteAnalysis,
} from "@/lib/quote-analysis/pending-store";
import { getAuthUser } from "@/lib/supabase/server";

export const instant = false;

const NO_STORE = { "Cache-Control": "private, no-store" };

/**
 * Restores the count summary after a reload, for the same browser only.
 * Returns the count and nothing else: no items, statuses, labels, or company name.
 */
export async function GET() {
  // Without this, cacheComponents prerenders the route as a fixed {"pending":false}.
  await connection();
  if (!isQuoteAnalysisAvailable()) {
    return NextResponse.json({ pending: false }, { headers: NO_STORE });
  }
  const token = (await cookies()).get(QUOTE_PENDING_COOKIE)?.value;
  if (!isQuotePendingToken(token)) {
    return NextResponse.json({ pending: false }, { headers: NO_STORE });
  }
  const result = await readPendingQuoteAnalysis(hashQuotePendingToken(token));
  if (!result) {
    return NextResponse.json({ pending: false }, { headers: NO_STORE });
  }
  const user = await getAuthUser();
  return NextResponse.json(
    {
      pending: true,
      unclearCount: countUnclearQuoteItems(result.items),
      signedIn: Boolean(user),
    },
    { headers: NO_STORE },
  );
}
