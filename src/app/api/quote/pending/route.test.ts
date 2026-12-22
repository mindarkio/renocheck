import { afterEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  cookie: undefined as string | undefined,
  stored: null as null | { items: { status: string }[] },
  user: null as null | { id: string },
}));

const connectionMock = vi.hoisted(() => vi.fn(async () => {}));

vi.mock("next/server", async () => {
  const actual = await vi.importActual<typeof import("next/server")>("next/server");
  return { ...actual, connection: connectionMock };
});

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === "rc_quote_pending" && state.cookie ? { name, value: state.cookie } : undefined,
  }),
}));

vi.mock("@/lib/quote-analysis/pending-store", async () => {
  const actual = await vi.importActual<typeof import("@/lib/quote-analysis/pending-store")>(
    "@/lib/quote-analysis/pending-store",
  );
  return { ...actual, readPendingQuoteAnalysis: vi.fn(async () => state.stored) };
});

vi.mock("@/lib/supabase/server", () => ({
  getAuthUser: async () => state.user,
}));

import { connection } from "next/server";
import { GET } from "./route";

const TOKEN = "a".repeat(43);

function enableAzure() {
  vi.stubEnv("QUOTE_ANALYSIS_ENABLED", "1");
  vi.stubEnv("AZURE_OPENAI_ENDPOINT", "https://quote.example.invalid");
  vi.stubEnv("AZURE_OPENAI_API_KEY", "test-not-a-key");
  vi.stubEnv("AZURE_OPENAI_DEPLOYMENT", "quote-dep");
}

describe("GET /api/quote/pending", () => {
  afterEach(() => {
    state.cookie = undefined;
    state.stored = null;
    state.user = null;
    connectionMock.mockClear();
    vi.unstubAllEnvs();
  });

  it("waits for the request so the route is not prerendered as a fixed pending:false", async () => {
    enableAzure();
    await GET();
    expect(connection).toHaveBeenCalledTimes(1);
  });

  it("returns pending false without a pending cookie", async () => {
    enableAzure();
    const res = await GET();
    expect(await res.json()).toEqual({ pending: false });
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("restores the count summary for the browser that holds the pending cookie", async () => {
    enableAzure();
    state.cookie = TOKEN;
    state.stored = { items: [{ status: "missing" }, { status: "clear" }, { status: "vague" }] };
    const res = await GET();
    const body = await res.json();
    expect(body.pending).toBe(true);
    expect(body.signedIn).toBe(false);
    expect(body.unclearCount).toBe(2);
  });
});
