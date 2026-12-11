// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  QUOTE_ACK_LABEL_ZH,
  QUOTE_PDF_TYPE_ZH,
  QUOTE_PICK_FIRST_ZH,
} from "@/lib/quote-analysis/copy";
import { QUOTE_FILE_PENDING_KEY, QuoteAnalysisForm } from "./QuoteAnalysisForm";

vi.mock("@/lib/usage-events-client", () => ({
  sendUsageEvent: vi.fn(),
}));

import { sendUsageEvent } from "@/lib/usage-events-client";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

describe("quote acknowledgement", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("starts unticked and does not upload until it is ticked", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    render(<QuoteAnalysisForm signedIn />);
    const checkbox = screen.getByRole("checkbox", { name: QUOTE_ACK_LABEL_ZH });
    expect((checkbox as HTMLInputElement).checked).toBe(false);
    expect(checkbox.hasAttribute("required")).toBe(true);
    const form = screen.getByRole("button", { name: "開始分析" }).closest("form");
    expect(form).toBeTruthy();
    fireEvent.submit(form!);
    expect(
      fetchSpy.mock.calls.some((call) => String(call[0]).includes("/api/quote/analyze")),
    ).toBe(false);
    expect((await screen.findByRole("alert")).textContent).toContain("請先剔選");
  });

  it("uses a Chinese dropzone, file details, and a Chinese required message", () => {
    render(<QuoteAnalysisForm signedIn />);
    const input = screen.getByLabelText("PDF 報價單") as HTMLInputElement;
    expect(input.className).toContain("sr-only");
    expect(input.className).not.toContain("hidden");
    expect(input.validationMessage).toBe(QUOTE_PICK_FIRST_ZH);
    expect(screen.queryByText(QUOTE_PICK_FIRST_ZH)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "開始分析" }));
    expect(screen.getByText(QUOTE_PICK_FIRST_ZH)).toBeTruthy();
    expect(screen.getByRole("button", { name: /輕觸選擇 PDF 報價單/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /點擊選擇 PDF 檔案或拖放到此處/ })).toBeTruthy();
    const submit = screen.getByRole("button", { name: "開始分析" });
    expect(submit.className).toContain("w-full");
    expect(submit.className).toContain("min-h-12");
    const ack = screen.getByRole("checkbox", { name: QUOTE_ACK_LABEL_ZH });
    expect(ack.closest("label")?.className).toContain("py-2");

    const pdf = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46])], "quote.pdf", {
      type: "application/pdf",
    });
    fireEvent.change(input, { target: { files: [pdf] } });
    expect(screen.getByText("quote.pdf")).toBeTruthy();
    expect(screen.getByText(`${pdf.size} B`)).toBeTruthy();
    expect(sendUsageEvent).toHaveBeenCalledWith("quote_file_pick");
    expect(sessionStorage.getItem(QUOTE_FILE_PENDING_KEY)).toBe("1");

    fireEvent.click(screen.getByRole("button", { name: "移除" }));
    expect(screen.queryByText("quote.pdf")).toBeNull();
    expect(sessionStorage.getItem(QUOTE_FILE_PENDING_KEY)).toBeNull();
    expect(screen.getByRole("button", { name: /輕觸選擇 PDF 報價單/ })).toBeTruthy();

    const zone = screen.getByRole("button", { name: /輕觸選擇 PDF 報價單/ });
    const text = new File(["hello"], "notes.txt", { type: "text/plain" });
    fireEvent.drop(zone, { dataTransfer: { files: [text] } });
    expect(screen.getByRole("alert").textContent).toContain(QUOTE_PDF_TYPE_ZH);
    expect(sendUsageEvent).toHaveBeenCalledTimes(1);
  });
});
