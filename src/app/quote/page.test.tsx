// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getAuthUser } from "@/lib/supabase/server";
import {
  QUOTE_FILE_HINT_ZH,
  QUOTE_FILE_LABEL_ZH,
  QUOTE_PICK_FIRST_ZH,
  QUOTE_SIGN_IN_LINK_ZH,
  QUOTE_SUBMIT_ZH,
  QUOTE_UNAVAILABLE_ZH,
} from "@/lib/quote-analysis/copy";
import { QUOTE_PAGE_TITLE_ZH } from "@/lib/quote-selfcheck";

vi.mock("next/server", () => ({
  connection: vi.fn(async () => {}),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("@/lib/supabase/server", () => ({
  getAuthUser: vi.fn(async () => null),
}));

vi.mock("@/lib/usage-events-client", () => ({
  sendUsageEvent: vi.fn(),
}));

import { sendUsageEvent } from "@/lib/usage-events-client";
import QuotePage from "./page";

function enableAnalysis() {
  vi.stubEnv("QUOTE_ANALYSIS_ENABLED", "1");
  vi.stubEnv("AZURE_OPENAI_ENDPOINT", "https://quote.example.invalid");
  vi.stubEnv("AZURE_OPENAI_API_KEY", "test-not-a-key");
  vi.stubEnv("AZURE_OPENAI_DEPLOYMENT", "quote-dep");
}

describe("/quote upload page", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
  });

  it("is the upload page and no longer shows the 20-item checklist", async () => {
    enableAnalysis();
    vi.mocked(sendUsageEvent).mockClear();
    render(await QuotePage());
    expect(screen.getByLabelText(QUOTE_FILE_LABEL_ZH)).toBeTruthy();
    expect(screen.queryByRole("heading", { level: 1, name: QUOTE_PAGE_TITLE_ZH })).toBeNull();
    expect(screen.queryByRole("link", { name: QUOTE_SIGN_IN_LINK_ZH })).toBeNull();
    expect(document.body.textContent).not.toContain("逐項自查");
    expect(vi.mocked(sendUsageEvent).mock.calls).toEqual([["quote_upload_open"]]);
    const guide = screen.getByRole("link", { name: "報價內容指南" });
    expect(guide.getAttribute("href")).toBe("/guides/renovation-quotation-checklist");
  });

  it("accepts PDF, photos, and screenshots, with more than one file", async () => {
    enableAnalysis();
    render(await QuotePage());
    const input = screen.getByLabelText(QUOTE_FILE_LABEL_ZH);
    const accept = input.getAttribute("accept") ?? "";
    for (const type of ["application/pdf", "image/jpeg", "image/png", "image/webp"]) {
      expect(accept).toContain(type);
    }
    expect(input.hasAttribute("multiple")).toBe(true);
  });

  it("keeps the personal-data acknowledgement on the same page, unticked", async () => {
    enableAnalysis();
    render(await QuotePage());
    const ack = document.getElementById("quote-ack") as HTMLInputElement;
    expect(ack.checked).toBe(false);
  });

  it("hides the pick-first note until 開始分析 with no file", async () => {
    enableAnalysis();
    render(await QuotePage());
    expect(screen.queryByText(QUOTE_PICK_FIRST_ZH)).toBeNull();
    const input = screen.getByLabelText(QUOTE_FILE_LABEL_ZH);
    expect(input.getAttribute("aria-describedby")).toBe("quote-pdf-hint");
    fireEvent.click(screen.getByRole("button", { name: QUOTE_SUBMIT_ZH }));
    const note = screen.getByText(QUOTE_PICK_FIRST_ZH);
    expect(note.tagName).toBe("P");
    expect(screen.getAllByText(QUOTE_PICK_FIRST_ZH)).toHaveLength(1);
    const describedBy = input.getAttribute("aria-describedby")?.split(" ") ?? [];
    expect(describedBy).toEqual(["quote-pdf-hint", note.id]);
    expect(document.getElementById("quote-pdf-hint")?.textContent?.trim()).toBe(QUOTE_FILE_HINT_ZH);
  });

  it("hides the pick-first note when signed in until 開始分析 with no file", async () => {
    enableAnalysis();
    vi.mocked(getAuthUser).mockResolvedValueOnce({ id: "u1", email: "a@example.invalid" } as never);
    render(await QuotePage());
    expect(screen.getByRole("button", { name: QUOTE_SUBMIT_ZH })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: QUOTE_SUBMIT_ZH }));
    expect(screen.getAllByText(QUOTE_PICK_FIRST_ZH)).toHaveLength(1);
  });

  it("stays closed when analysis is not configured", async () => {
    vi.stubEnv("QUOTE_ANALYSIS_ENABLED", "0");
    vi.mocked(sendUsageEvent).mockClear();
    render(await QuotePage());
    expect(vi.mocked(sendUsageEvent).mock.calls).toEqual([["quote_upload_unavailable"]]);
    expect(screen.getByText(QUOTE_UNAVAILABLE_ZH)).toBeTruthy();
    expect(screen.queryByLabelText(QUOTE_FILE_LABEL_ZH)).toBeNull();
  });
});
