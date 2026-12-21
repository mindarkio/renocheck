import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetMemoryRateLimitForTests } from "@/lib/memory-rate-limit";
import { reserveMicroUsd } from "@/lib/quote-analysis/config";
import { QUOTE_CHECK_ITEMS } from "@/lib/quote-selfcheck";

vi.mock("@/lib/quote-analysis/anon-budget", () => ({
  takeAnonymousQuoteSlot: vi.fn(async () => "ok"),
  reserveAnonymousQuoteSpend: vi.fn(async () => ({ day: "2026-10-28", reserve: 5_000 })),
  settleAnonymousQuoteSpend: vi.fn(async () => {}),
}));

vi.mock("@/lib/quote-analysis/pending-store", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/quote-analysis/pending-store")>();
  return { ...actual, savePendingQuoteAnalysis: vi.fn(async () => true) };
});

import {
  reserveAnonymousQuoteSpend,
  settleAnonymousQuoteSpend,
  takeAnonymousQuoteSlot,
} from "@/lib/quote-analysis/anon-budget";
import { savePendingQuoteAnalysis } from "@/lib/quote-analysis/pending-store";
import { countUnclearQuoteItems, runAnonymousQuoteAnalysis } from "./anonymous-run";

const NAME = "合成測試工程有限公司";
const env = {
  QUOTE_ANALYSIS_ENABLED: "1",
  AZURE_OPENAI_ENDPOINT: "https://quote.example.invalid",
  AZURE_OPENAI_API_KEY: "test-not-a-key",
  AZURE_OPENAI_DEPLOYMENT: "quote-dep",
};
const PDF = new TextEncoder().encode("%PDF-1.4\n/Type /Page\n");
const files = [{ bytes: PDF, mediaType: "application/pdf" }];

const ids = QUOTE_CHECK_ITEMS.map((item) => item.id);
function modelObject(statuses: Record<string, string>) {
  return {
    isQuotation: true,
    companyName: NAME,
    items: ids.map((id) => ({ id, status: statuses[id] ?? "clear" })),
  };
}

describe("runAnonymousQuoteAnalysis (full analysis before verification)", () => {
  beforeEach(() => {
    resetMemoryRateLimitForTests();
    vi.mocked(takeAnonymousQuoteSlot).mockReset().mockResolvedValue("ok");
    vi.mocked(reserveAnonymousQuoteSpend).mockReset().mockResolvedValue({ day: "2026-10-28", reserve: 5_000 });
    vi.mocked(settleAnonymousQuoteSpend).mockClear();
    vi.mocked(savePendingQuoteAnalysis).mockReset().mockResolvedValue(true);
  });

  it("runs the full checklist once, stores it, and returns only the unclear count", async () => {
    const model = vi.fn(async () => ({
      object: modelObject({ [ids[0]!]: "vague", [ids[1]!]: "missing", [ids[2]!]: "na" }),
      inputTokens: 1_000,
      outputTokens: 8,
    }));
    const result = await runAnonymousQuoteAnalysis({
      acknowledged: true,
      files,
      ip: "203.0.113.10",
      env,
      now: 1_000,
      model,
    });
    expect(result.status).toBe(200);
    expect(model).toHaveBeenCalledTimes(1);
    expect(result.body).toEqual({ pending: true, unclearCount: 2 });
    expect(JSON.stringify(result.body)).not.toContain(NAME);
    expect(result.body).not.toHaveProperty("items");
    expect(result.pendingToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const saved = vi.mocked(savePendingQuoteAnalysis).mock.calls[0]![0];
    expect(saved.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(saved.tokenHash).not.toBe(result.pendingToken);
    expect(saved.companyName).toBe(NAME);
    expect(reserveAnonymousQuoteSpend).toHaveBeenCalledWith(reserveMicroUsd(1), env);
    expect(settleAnonymousQuoteSpend).toHaveBeenCalledTimes(1);
  });

  it("counts vague plus missing only", () => {
    expect(
      countUnclearQuoteItems([
        { status: "clear" },
        { status: "vague" },
        { status: "missing" },
        { status: "na" },
      ]),
    ).toBe(2);
  });

  it("rejects an invalid file before the network slot, the budget, and the model", async () => {
    const model = vi.fn();
    const result = await runAnonymousQuoteAnalysis({
      acknowledged: true,
      files: [{ bytes: new TextEncoder().encode("not a pdf"), mediaType: "application/pdf" }],
      ip: "203.0.113.11",
      env,
      model,
    });
    expect(result.status).toBe(400);
    expect(takeAnonymousQuoteSlot).not.toHaveBeenCalled();
    expect(reserveAnonymousQuoteSpend).not.toHaveBeenCalled();
    expect(model).not.toHaveBeenCalled();
  });

  it("stops when the anonymous network allowance or the budget is closed", async () => {
    vi.mocked(takeAnonymousQuoteSlot).mockResolvedValue("limited");
    const limited = await runAnonymousQuoteAnalysis({
      acknowledged: true,
      files,
      ip: "203.0.113.12",
      env,
      model: async () => {
        throw new Error("should not run");
      },
    });
    expect(limited.status).toBe(429);

    resetMemoryRateLimitForTests();
    vi.mocked(takeAnonymousQuoteSlot).mockResolvedValue("ok");
    vi.mocked(reserveAnonymousQuoteSpend).mockResolvedValue("budget");
    const paused = await runAnonymousQuoteAnalysis({
      acknowledged: true,
      files,
      ip: "203.0.113.13",
      env,
      model: async () => {
        throw new Error("should not run");
      },
    });
    expect(paused.status).toBe(503);
    expect(paused.body.error).toBe("quote_paused");
  });

  it("fails closed when the hold cannot be taken", async () => {
    vi.mocked(reserveAnonymousQuoteSpend).mockResolvedValue("unavailable");
    const result = await runAnonymousQuoteAnalysis({
      acknowledged: true,
      files,
      ip: "203.0.113.14",
      env,
      model: async () => {
        throw new Error("should not run");
      },
    });
    expect(result.status).toBe(503);
    expect(result.body.error).toBe("quote_unavailable");
  });

  it("does not store a result when the file is not a quotation, and keeps the slot used", async () => {
    const result = await runAnonymousQuoteAnalysis({
      acknowledged: true,
      files,
      ip: "203.0.113.15",
      env,
      model: async () => ({
        object: { isQuotation: false, companyName: null, items: [] },
        inputTokens: 10,
        outputTokens: 2,
      }),
    });
    expect(result.body.error).toBe("not_quotation");
    expect(savePendingQuoteAnalysis).not.toHaveBeenCalled();
    expect(takeAnonymousQuoteSlot).toHaveBeenCalledTimes(1);
  });

  it("fails when the result cannot be stored, for example before the migration is applied", async () => {
    vi.mocked(savePendingQuoteAnalysis).mockResolvedValue(false);
    const result = await runAnonymousQuoteAnalysis({
      acknowledged: true,
      files,
      ip: "203.0.113.16",
      env,
      model: async () => ({ object: modelObject({}), inputTokens: 10, outputTokens: 2 }),
    });
    expect(result.status).toBe(503);
    expect(result.pendingToken).toBeUndefined();
  });

  it("settles the hold once when the provider throws", async () => {
    const result = await runAnonymousQuoteAnalysis({
      acknowledged: true,
      files,
      ip: "203.0.113.17",
      env,
      model: async () => {
        throw new Error("down");
      },
    });
    expect(result.status).toBe(503);
    expect(settleAnonymousQuoteSpend).toHaveBeenCalledTimes(1);
  });
});
