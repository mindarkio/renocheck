// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  QUOTE_COPY_BUTTON_ZH,
  QUOTE_COPY_FAILED_STATUS_ZH,
  QUOTE_COPIED_STATUS_ZH,
  QUOTE_REPLY_GREETING_ZH,
} from "@/lib/quote-selfcheck";
import { sendUsageEvent } from "@/lib/usage-events-client";
import { QuoteAnalysisReplyCopy } from "./QuoteAnalysisReplyCopy";

vi.mock("@/lib/usage-events-client", () => ({
  sendUsageEvent: vi.fn(),
}));

describe("quote analysis reply copy", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it("copies the Cantonese questions and reports the copied state", async () => {
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(
      <QuoteAnalysisReplyCopy
        items={[
          { id: "electrical", status: "vague" },
          { id: "demolition", status: "clear" },
          { id: "plumbing", status: "missing" },
        ]}
      />,
    );
    const field = screen.getByRole("textbox", { name: "可複製的提問" }) as HTMLTextAreaElement;
    expect(field.value).toContain(QUOTE_REPLY_GREETING_ZH);
    expect(field.value).toContain("水喉");
    expect(field.value.indexOf("水喉")).toBeLessThan(field.value.indexOf("電力工程"));
    expect(field.value).not.toContain("拆舊包邊");
    fireEvent.click(screen.getByRole("button", { name: QUOTE_COPY_BUTTON_ZH }));
    expect(await screen.findByText(QUOTE_COPIED_STATUS_ZH)).toBeTruthy();
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining(QUOTE_REPLY_GREETING_ZH));
    expect(sendUsageEvent).toHaveBeenCalledWith("quote_copy_reply");
  });

  it("selects the message when the clipboard is unavailable", () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: undefined,
    });
    render(<QuoteAnalysisReplyCopy items={[{ id: "electrical", status: "missing" }]} />);
    const field = screen.getByRole("textbox", { name: "可複製的提問" }) as HTMLTextAreaElement;
    const select = vi.spyOn(field, "select");
    fireEvent.click(screen.getByRole("button", { name: QUOTE_COPY_BUTTON_ZH }));
    expect(screen.getByText(QUOTE_COPY_FAILED_STATUS_ZH)).toBeTruthy();
    expect(select).toHaveBeenCalled();
    expect(sendUsageEvent).not.toHaveBeenCalled();
  });
});
