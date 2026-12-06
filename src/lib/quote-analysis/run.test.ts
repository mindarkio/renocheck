import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetMemoryRateLimitForTests } from "@/lib/memory-rate-limit";
import {
  QUOTE_PDF_ENCRYPTED_ZH,
  QUOTE_PDF_MAGIC_ZH,
  QUOTE_PDF_PAGES_ZH,
  QUOTE_PDF_SIZE_ZH,
  QUOTE_PDF_TYPE_ZH,
  QUOTE_PDF_UNREADABLE_ZH,
} from "@/lib/quote-analysis/copy";
import { QUOTE_PDF_MAX_BYTES } from "@/lib/quote-analysis/config";
import { runQuoteAnalysis } from "@/lib/quote-analysis/run";
import type { QuoteStore } from "@/lib/quote-analysis/store";

const USER = "11111111-1111-4111-8111-111111111111";
const CLAIM = "33333333-3333-4333-8333-333333333333";
const env = {
  QUOTE_ANALYSIS_ENABLED: "1",
  AZURE_OPENAI_ENDPOINT: "https://quote.example.invalid",
  AZURE_OPENAI_API_KEY: "test-not-a-key",
  AZURE_OPENAI_DEPLOYMENT: "quote-dep",
};
const PDF = new TextEncoder().encode("%PDF-1.4\n/Type /Page\n");

function harness(model?: () => Promise<unknown>) {
  const begin = vi.fn<QuoteStore["begin"]>(async () => ({ ok: true, claimId: CLAIM }));
  const finish = vi.fn<QuoteStore["finish"]>(async () => ({ analysisId: CLAIM }));
  const modelFn = vi.fn(
    model ??
      (async () => ({
        object: {
          isQuotation: true,
          companyName: null,
          items: [{ id: "demolition", status: "clear" }],
        },
        inputTokens: 1000,
        outputTokens: 100,
      })),
  );
  const run = (over: Partial<Parameters<typeof runQuoteAnalysis>[0]> = {}) =>
    runQuoteAnalysis({
      userId: USER,
      acknowledged: true,
      mediaType: "application/pdf",
      bytes: PDF,
      ip: "203.0.113.70",
      env,
      now: 1_000,
      model: modelFn as never,
      store: { begin, finish },
      ...over,
    });
  return { begin, finish, modelFn, run };
}

describe("runQuoteAnalysis", () => {
  beforeEach(() => resetMemoryRateLimitForTests());

  it("rejects an invalid PDF before reserving quota", async () => {
    const h = harness();
    const res = await h.run({ bytes: new TextEncoder().encode("not a pdf") });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("pdf_magic");
    expect(res.body.message).toBe(QUOTE_PDF_MAGIC_ZH);
    expect(h.begin).not.toHaveBeenCalled();
    expect(h.modelFn).not.toHaveBeenCalled();
  });

  it("returns a separate error code for each PDF rejection", async () => {
    const page = new TextEncoder().encode("%PDF-1.4\n/Type /Page\n");
    const oversized = new Uint8Array(QUOTE_PDF_MAX_BYTES + 1);
    oversized.set(new TextEncoder().encode("%PDF-"));
    const tooMany = new TextEncoder().encode(
      `%PDF-1.4\n${Array.from({ length: 7 }, () => "/Type /Page").join("\n")}\n`,
    );
    const cases = [
      { mediaType: "image/jpeg", bytes: page, error: "pdf_type", message: QUOTE_PDF_TYPE_ZH },
      { mediaType: "application/pdf", bytes: null, error: "pdf_type", message: QUOTE_PDF_TYPE_ZH },
      {
        mediaType: "application/pdf",
        bytes: new TextEncoder().encode("%PDF-1.4\n/Encrypt /Type /Page\n"),
        error: "pdf_encrypted",
        message: QUOTE_PDF_ENCRYPTED_ZH,
      },
      { mediaType: "application/pdf", bytes: oversized, error: "pdf_size", message: QUOTE_PDF_SIZE_ZH },
      { mediaType: "application/pdf", bytes: tooMany, error: "pdf_pages", message: QUOTE_PDF_PAGES_ZH },
      {
        mediaType: "application/pdf",
        bytes: new TextEncoder().encode("%PDF-1.4\n/Type /Pages\n"),
        error: "pdf_unreadable",
        message: QUOTE_PDF_UNREADABLE_ZH,
      },
    ];
    for (const [index, item] of cases.entries()) {
      const h = harness();
      const res = await h.run({
        mediaType: item.mediaType,
        bytes: item.bytes,
        ip: `203.0.113.${index + 1}`,
        userId: `user-pdf-${index}`,
      });
      expect(res.body.error).toBe(item.error);
      expect(res.body.message).toBe(item.message);
      expect(h.begin).not.toHaveBeenCalled();
    }
  });

  it("releases the reserve as failed with no actual cost when Azure throws", async () => {
    const h = harness(async () => {
      throw new Error("down");
    });
    const res = await h.run();
    expect(res.status).toBe(503);
    expect(h.finish).toHaveBeenCalledWith(
      expect.objectContaining({ claimId: CLAIM, outcome: "failed", actualMicroUsd: null, items: null }),
    );
  });

  it("books actual cost on an invalid model shape and stores nothing", async () => {
    const h = harness(async () => ({ object: { nope: 1 }, inputTokens: 1000, outputTokens: 0 }));
    const res = await h.run();
    expect(res.status).toBe(503);
    expect(h.finish).toHaveBeenCalledWith(
      expect.objectContaining({ outcome: "failed", actualMicroUsd: 100, items: null }),
    );
  });

  it("books the reservation when either token count is missing", async () => {
    const one = harness(async () => ({
      object: { isQuotation: true, companyName: null, items: [] },
      inputTokens: null,
      outputTokens: 10,
    }));
    await one.run();
    expect(one.finish.mock.calls[0]?.[0].actualMicroUsd).toBeNull();
    resetMemoryRateLimitForTests();
    const none = harness(async () => ({
      object: { isQuotation: true, companyName: null, items: [] },
      inputTokens: null,
      outputTokens: null,
    }));
    await none.run();
    expect(none.finish.mock.calls[0]?.[0].actualMicroUsd).toBeNull();
  });

  it("fails closed when the result row was not written", async () => {
    const h = harness();
    h.finish.mockResolvedValue({ analysisId: null });
    const res = await h.run();
    expect(res.status).toBe(503);
    expect(res.body.id).toBeUndefined();
  });

  it("returns the company name for this response and does not store or log it", async () => {
    const name = "合成測試工程有限公司";
    const logs: unknown[] = [];
    const methods = ["log", "info", "warn", "error", "debug"] as const;
    for (const method of methods) {
      vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
        logs.push(args);
      });
    }
    const h = harness(async () => ({
      object: {
        isQuotation: true,
        companyName: name,
        items: [{ id: "demolition", status: "clear" }],
      },
      inputTokens: 1000,
      outputTokens: 100,
    }));
    const res = await h.run();
    expect(res.status).toBe(200);
    expect(res.body.companyName).toBe(name);
    const stored = h.finish.mock.calls[0]?.[0];
    expect(JSON.stringify(stored)).not.toContain(name);
    expect(JSON.stringify(stored?.items)).not.toContain("companyName");
    expect(JSON.stringify(logs)).not.toContain(name);
  });

  it("rate limits per address and per account", async () => {
    const h = harness();
    for (let i = 0; i < 5; i += 1) {
      expect((await h.run({ userId: `user-${i}` })).status).toBe(200);
    }
    expect((await h.run({ userId: "user-9" })).status).toBe(429);
    resetMemoryRateLimitForTests();
    for (let i = 0; i < 5; i += 1) {
      expect((await h.run({ ip: `198.51.100.${i}` })).status).toBe(200);
    }
    expect((await h.run({ ip: "198.51.100.99" })).status).toBe(429);
  });
});
