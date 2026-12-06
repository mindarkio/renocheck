// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  QUOTE_COMPANY_CONFIRM_ZH,
  QUOTE_COMPANY_REPORT_CTA_ZH,
  QUOTE_RESULT_ASK_HEADING_ZH,
  QUOTE_RESULT_MISSING_ZH,
  QUOTE_RESULT_SETTLED_HEADING_ZH,
  QUOTE_RESULT_TITLE_ZH,
  QUOTE_UNAVAILABLE_ZH,
} from "@/lib/quote-analysis/copy";
import { QUOTE_COPY_BUTTON_ZH } from "@/lib/quote-selfcheck";

const auth = vi.hoisted(() => ({
  getAuthUser: vi.fn(async (): Promise<{ id: string; email: string | null } | null> => null),
  createSupabaseServerClient: vi.fn(async (): Promise<unknown> => null),
}));

vi.mock("next/server", () => ({
  connection: vi.fn(async () => {}),
}));

vi.mock("@/lib/supabase/server", () => ({
  getAuthUser: () => auth.getAuthUser(),
  createSupabaseServerClient: () => auth.createSupabaseServerClient(),
}));

import QuoteAnalysisResultPage from "./page";

const ID = "22222222-2222-4222-8222-222222222222";

describe("quote result page flag", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    auth.getAuthUser.mockClear();
    auth.createSupabaseServerClient.mockClear();
  });

  it("shows the closed state and does not read the row when the flag is off", async () => {
    vi.stubEnv("QUOTE_ANALYSIS_ENABLED", "0");
    render(await QuoteAnalysisResultPage({ params: Promise.resolve({ id: ID }) }));
    expect(screen.getByText(QUOTE_UNAVAILABLE_ZH)).toBeTruthy();
    expect(document.body.textContent).not.toContain(QUOTE_RESULT_MISSING_ZH);
    expect(auth.getAuthUser).not.toHaveBeenCalled();
    expect(auth.createSupabaseServerClient).not.toHaveBeenCalled();
  });

  it("keeps the owner lookup when the flag is on", async () => {
    vi.stubEnv("QUOTE_ANALYSIS_ENABLED", "1");
    render(await QuoteAnalysisResultPage({ params: Promise.resolve({ id: ID }) }));
    expect(screen.getByText(QUOTE_RESULT_MISSING_ZH)).toBeTruthy();
    expect(document.body.textContent).not.toContain(QUOTE_UNAVAILABLE_ZH);
    expect(auth.getAuthUser).toHaveBeenCalledOnce();
  });

  it("shows the company confirm step and does not search before confirmation", async () => {
    vi.stubEnv("QUOTE_ANALYSIS_ENABLED", "1");
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    auth.getAuthUser.mockResolvedValue({
      id: "11111111-1111-4111-8111-111111111111",
      email: "person@example.com",
    });
    auth.createSupabaseServerClient.mockResolvedValue({
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: { items: [{ id: "demolition", status: "clear" }] },
            }),
          }),
        }),
      }),
    });
    render(await QuoteAnalysisResultPage({ params: Promise.resolve({ id: ID }) }));
    const heading = screen.getByRole("heading", { name: QUOTE_RESULT_TITLE_ZH, level: 1 });
    expect(heading.tabIndex).toBe(-1);
    expect(document.activeElement).toBe(heading);
    expect(heading.className).toContain("focus-visible:outline-hidden");
    expect(screen.getByRole("button", { name: QUOTE_COMPANY_CONFIRM_ZH })).toBeTruthy();
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("lists vague items before clear items and does not invent a canned example", async () => {
    vi.stubEnv("QUOTE_ANALYSIS_ENABLED", "1");
    auth.getAuthUser.mockResolvedValue({
      id: "11111111-1111-4111-8111-111111111111",
      email: "person@example.com",
    });
    auth.createSupabaseServerClient.mockResolvedValue({
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: {
                items: [
                  { id: "electrical", status: "clear" },
                  { id: "plumbing", status: "vague" },
                  { id: "demolition", status: "missing" },
                ],
                extracted_company_name: "合成測試工程有限公司",
                confirmed_company_name: "合成確認工程有限公司",
              },
            }),
          }),
        }),
      }),
    });
    render(await QuoteAnalysisResultPage({ params: Promise.resolve({ id: ID }) }));
    expect(screen.getByRole("heading", { name: QUOTE_RESULT_ASK_HEADING_ZH })).toBeTruthy();
    const vague = screen.getByText("水喉／去水");
    const missing = screen.getByText("拆舊範圍");
    const summary = screen.getByText(/已寫清楚或不適用/);
    expect(vague.compareDocumentPosition(missing) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(missing.compareDocumentPosition(summary) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.body.textContent).not.toContain("全屋電線翻新");
    expect(document.body.textContent).not.toContain("水喉工程一式");
    expect(screen.getByRole("button", { name: QUOTE_COPY_BUTTON_ZH })).toBeTruthy();
    expect(screen.getByRole("button", { name: QUOTE_COMPANY_REPORT_CTA_ZH })).toBeTruthy();
    expect(screen.getByDisplayValue("合成確認工程有限公司")).toBeTruthy();
    expect(summary.textContent).toContain(QUOTE_RESULT_SETTLED_HEADING_ZH);
  });
});
