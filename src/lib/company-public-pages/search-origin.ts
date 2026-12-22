/**
 * Explicit search origin for public company pages.
 *
 * Only the quote flow's own client code sets `searchOrigin`. The server trusts
 * nothing else (no Referer): a request without the field is a normal user search.
 *
 * - "quote": the quote analysis confirm step full search.
 *   The company name may have been extracted from an uploaded quotation, so the
 *   request must not create or publish a public company page.
 * - "registry_retry": the Companies Registry「重新查詢」button. It repeats an
 *   earlier search and may have been reached from a quote-derived report, so it
 *   may refresh a page that is already published but never creates or publishes one.
 * - absent / anything else: normal user search (homepage, report page links).
 */
export const SEARCH_ORIGIN_FIELD = "searchOrigin";

export type SearchOrigin = "user" | "quote" | "registry_retry";

export function readSearchOrigin(body: unknown): SearchOrigin {
  if (typeof body !== "object" || body === null) return "user";
  const value = (body as Record<string, unknown>)[SEARCH_ORIGIN_FIELD];
  if (value === "quote") return "quote";
  if (value === "registry_retry") return "registry_retry";
  return "user";
}
