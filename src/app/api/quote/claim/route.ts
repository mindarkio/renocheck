import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/request-guards";
import { isQuoteAnalysisAvailable } from "@/lib/quote-analysis/config";
import {
  QUOTE_AUTH_REQUIRED_ZH,
  QUOTE_FAILED_ZH,
  QUOTE_PENDING_EXPIRED_ZH,
  QUOTE_UNAVAILABLE_API_ZH,
} from "@/lib/quote-analysis/copy";
import {
  claimPendingQuoteAnalysis,
  hashQuotePendingToken,
  isQuotePendingToken,
  QUOTE_PENDING_COOKIE,
  readPendingQuoteAnalysis,
} from "@/lib/quote-analysis/pending-store";
import {
  quoteFindingText,
  quoteItemLabel,
} from "@/lib/quote-analysis/schema";
import { getAuthUser } from "@/lib/supabase/server";

export const instant = false;

/**
 * After email verification: attach the stored logged-out result to the account
 * and return the full checklist. Reads the stored result only. No file is accepted
 * and no model is called.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  if (!isQuoteAnalysisAvailable()) {
    return NextResponse.json(
      { error: "quote_unavailable", message: QUOTE_UNAVAILABLE_API_ZH },
      { status: 503 },
    );
  }
  const user = await getAuthUser();
  if (!user) {
    return NextResponse.json(
      { error: "auth_required", message: QUOTE_AUTH_REQUIRED_ZH },
      { status: 401 },
    );
  }
  const token = (await cookies()).get(QUOTE_PENDING_COOKIE)?.value;
  if (!isQuotePendingToken(token)) {
    return NextResponse.json(
      { error: "pending_missing", message: QUOTE_PENDING_EXPIRED_ZH },
      { status: 404 },
    );
  }
  const tokenHash = hashQuotePendingToken(token);
  // Read first so the response can include the checklist. The claim deletes the pending row.
  const stored = await readPendingQuoteAnalysis(tokenHash);
  if (!stored) {
    const response = NextResponse.json(
      { error: "pending_missing", message: QUOTE_PENDING_EXPIRED_ZH },
      { status: 404 },
    );
    response.cookies.delete(QUOTE_PENDING_COOKIE);
    return response;
  }
  const analysisId = await claimPendingQuoteAnalysis(tokenHash, user.id);
  if (!analysisId) {
    return NextResponse.json(
      { error: "quote_unavailable", message: QUOTE_FAILED_ZH },
      { status: 503 },
    );
  }
  const response = NextResponse.json({
    id: analysisId,
    companyName: stored.companyName,
    items: stored.items.map((item) => ({
      id: item.id,
      label: quoteItemLabel(item.id),
      status: item.status,
      finding: quoteFindingText(item),
    })),
  });
  response.cookies.delete(QUOTE_PENDING_COOKIE);
  return response;
}
