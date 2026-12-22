import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * In-memory Supabase stand-in for the public company page tables.
 * Records upserts/deletes so tests can assert publish behaviour per origin.
 */
type Row = Record<string, unknown>;

function makeDb(options?: { missingTables?: boolean }) {
  const pages = new Map<string, Row>();
  const quoteOrigins = new Set<string>();
  const missing = options?.missingTables === true;
  const missingErr = { code: "42P01", message: 'relation does not exist' };

  function from(table: string) {
    const filters: Array<[string, unknown]> = [];
    const api: Record<string, unknown> = {};
    const chain = () => api;
    api.select = chain;
    api.eq = (col: string, val: unknown) => {
      filters.push([col, val]);
      return api;
    };
    api.order = chain;
    api.limit = chain;
    api.maybeSingle = async () => {
      if (missing) return { data: null, error: missingErr };
      if (table === "company_public_pages") {
        const key = filters.find(([c]) => c === "company_key")?.[1];
        return { data: pages.get(String(key)) ?? null, error: null };
      }
      if (table === "company_public_page_quote_origins") {
        const fp = filters.find(([c]) => c === "fingerprint")?.[1];
        return {
          data: quoteOrigins.has(String(fp)) ? { fingerprint: fp } : null,
          error: null,
        };
      }
      return { data: null, error: null };
    };
    api.upsert = async (row: Row) => {
      if (missing) return { error: missingErr };
      if (table === "company_public_pages") {
        pages.set(String(row.company_key), { ...row });
      }
      if (table === "company_public_page_quote_origins") {
        quoteOrigins.add(String(row.fingerprint));
      }
      return { error: null };
    };
    api.delete = () => ({
      eq: async (_col: string, val: unknown) => {
        if (missing) return { error: missingErr };
        quoteOrigins.delete(String(val));
        return { error: null };
      },
    });
    return api;
  }
  return { client: { from } as unknown as SupabaseClient, pages, quoteOrigins };
}

const FP = "aabbccddeeff00112233445566778899";

async function eligibleReport() {
  const { REPORT_VERSION } = await import("@/lib/constants");
  const { buildEvaluationStub } = await import("@/lib/evaluation-stub");
  const { CR_ESERVICES_URL } = await import("@/lib/report-trust-copy-zh");
  return {
    reportVersion: REPORT_VERSION,
    entity: {
      displayName: "名富工程服務有限公司",
      matchType: "company_name",
      queryEcho: "名富工程服務有限公司",
      searchLabelUsed: "名富工程服務有限公司",
      nameAlignment: "mwc_authoritative",
    },
    grade: "C",
    confidence: "medium",
    evaluation: buildEvaluationStub({
      overallGrade: "C",
      confidence: "medium",
      mwcMatched: true,
      boundHitCount: 0,
      highlightCount: 0,
    }),
    summaryZh: "公開資料摘要。",
    official: {
      mwcMatched: true,
      details: {
        companyName: "名富工程服務有限公司",
        registrationNo: "MWC 4020/2011",
      },
      companiesRegistry: {
        lookupStatus: "ok",
        matched: true,
        matchTier: "B",
        brNo: "22300931",
        retrievedAt: "2026-12-22T00:00:00.000Z",
        hints: [],
        icrisHomeUrl: CR_ESERVICES_URL,
      },
    },
    signals: {
      discussionCount: 0,
      themes: [],
      retrievalEvidence: [],
      actionableClauses: [],
      contractChecklist: ["有無書面合約？"],
    },
    disclaimerVersion: "1.0.0",
    generatedAt: "2026-12-22T00:00:00.000Z",
  } as never;
}

// Import the pipeline's private sync indirectly through the exported helpers,
// then exercise the same decision rules the pipeline applies.
describe("public company page writes by explicit search origin", () => {
  beforeEach(() => vi.restoreAllMocks());

  it("normal user search publishes an eligible company", async () => {
    const db = makeDb();
    const { upsertCompanyPublicPage } = await import("./snapshot");
    const res = await upsertCompanyPublicPage(db.client, await eligibleReport(), FP, "publish");
    expect(res.upserted).toBe(true);
    expect([...db.pages.values()][0]?.published).toBe(true);
  });

  it("registry retry never creates or publishes a page", async () => {
    const db = makeDb();
    const { upsertCompanyPublicPage } = await import("./snapshot");
    const res = await upsertCompanyPublicPage(
      db.client,
      await eligibleReport(),
      FP,
      "refresh_published_only",
    );
    expect(res.upserted).toBe(false);
    expect(res.skipped).toBe("retry_not_published");
    expect(db.pages.size).toBe(0);
  });

  it("registry retry does not publish an unpublished backfilled row, but refreshes a published one", async () => {
    const db = makeDb();
    const { upsertCompanyPublicPage } = await import("./snapshot");
    db.pages.set("br:22300931", {
      slug: "22300931-名富工程服務有限公司",
      company_key: "br:22300931",
      published: false,
    });
    let res = await upsertCompanyPublicPage(
      db.client,
      await eligibleReport(),
      FP,
      "refresh_published_only",
    );
    expect(res.upserted).toBe(false);
    expect(db.pages.get("br:22300931")?.published).toBe(false);

    db.pages.set("br:22300931", {
      slug: "22300931-名富工程服務有限公司",
      company_key: "br:22300931",
      published: true,
    });
    res = await upsertCompanyPublicPage(
      db.client,
      await eligibleReport(),
      FP,
      "refresh_published_only",
    );
    expect(res.upserted).toBe(true);
    expect(db.pages.get("br:22300931")?.published).toBe(true);
  });

  it("a genuine user search publishes an unpublished backfilled row", async () => {
    const db = makeDb();
    const { upsertCompanyPublicPage } = await import("./snapshot");
    db.pages.set("br:22300931", {
      slug: "22300931-名富工程服務有限公司",
      company_key: "br:22300931",
      published: false,
    });
    await upsertCompanyPublicPage(db.client, await eligibleReport(), FP, "publish");
    expect(db.pages.get("br:22300931")?.published).toBe(true);
  });

  it("records, reads and clears quote-origin fingerprints; missing table fails closed", async () => {
    const db = makeDb();
    const { recordQuoteOrigin, isQuoteOriginFingerprint, clearQuoteOrigin } =
      await import("./snapshot");
    expect(await isQuoteOriginFingerprint(db.client, FP)).toBe(false);
    await recordQuoteOrigin(db.client, FP);
    expect(await isQuoteOriginFingerprint(db.client, FP)).toBe(true);
    await clearQuoteOrigin(db.client, FP);
    expect(await isQuoteOriginFingerprint(db.client, FP)).toBe(false);

    const missing = makeDb({ missingTables: true });
    await expect(recordQuoteOrigin(missing.client, FP)).resolves.toBeUndefined();
    expect(await isQuoteOriginFingerprint(missing.client, FP)).toBe(true);
    const res = await (
      await import("./snapshot")
    ).upsertCompanyPublicPage(missing.client, await eligibleReport(), FP, "publish");
    expect(res.missingTable).toBe(true);
  });
});

describe("pipeline origin wiring", () => {
  const src = readFileSync(
    path.join(process.cwd(), "src/lib/search-pipeline.ts"),
    "utf8",
  );
  const route = readFileSync(
    path.join(process.cwd(), "src/app/api/search/route.ts"),
    "utf8",
  );

  it("no longer uses the Referer to decide origin", () => {
    expect(route).not.toContain("isQuoteOriginatedSearch");
    expect(route).not.toMatch(/headers\.get\("referer"\)/);
    expect(route).toContain("searchOrigin: readSearchOrigin(body)");
  });

  it("handles origin on cache hits as well as fresh runs", () => {
    const calls = src.match(/await syncPublicCompanyPage\(/g) ?? [];
    expect(calls.length).toBe(2);
  });

  it("quote client sends the quote marker and registry retry sends the retry marker", () => {
    const quote = readFileSync(
      path.join(process.cwd(), "src/components/QuoteCompanyConfirm.tsx"),
      "utf8",
    );
    const retry = readFileSync(
      path.join(process.cwd(), "src/components/CompaniesRegistryRetry.tsx"),
      "utf8",
    );
    expect(quote).toContain('searchOrigin: "quote"');
    expect(retry).toContain('searchOrigin: "registry_retry"');
  });
});

describe("backfill safeguard", () => {
  const sql = readFileSync(
    path.join(process.cwd(), "scripts/backfill-company-public-pages.sql"),
    "utf8",
  );

  it("inserts backfilled rows as unpublished pending manual review", () => {
    expect(sql).toContain("false as published");
    expect(sql).not.toContain("true as published");
  });

  it("does not publish rows on conflict reruns", () => {
    const conflict = sql.slice(sql.indexOf("on conflict (company_key) do update set"));
    const end = conflict.indexOf(";");
    expect(conflict.slice(0, end)).not.toMatch(/published\s*=/);
  });

  it("documents the manual review step", () => {
    expect(sql).toContain("Manual review before publishing");
  });
});
