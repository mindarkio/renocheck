// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  QUOTE_ACK_ERROR_ZH,
  QUOTE_ACK_LABEL_ZH,
  QUOTE_ANALYSIS_VERIFY_CTA_ZH,
  QUOTE_FILE_LABEL_ZH,
  QUOTE_FILE_RESELECT_ZH,
  QUOTE_SUBMIT_ZH,
  quoteUnclearSummaryZh,
} from "@/lib/quote-analysis/copy";
import { QUOTE_FILE_PENDING_KEY, QuoteAnalysisForm } from "./QuoteAnalysisForm";

const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh: vi.fn() }),
}));

vi.mock("@/lib/usage-events-client", () => ({
  sendUsageEvent: vi.fn(),
}));

const NAME = "合成測試工程有限公司";
const ANALYSIS = "22222222-2222-4222-8222-222222222222";

function pdfFile(): File {
  return new File([new Uint8Array([0x25, 0x50, 0x44, 0x46])], "quote.pdf", {
    type: "application/pdf",
  });
}

async function chooseAndWait() {
  fireEvent.change(screen.getByLabelText(QUOTE_FILE_LABEL_ZH), {
    target: { files: [pdfFile()] },
  });
  await screen.findByText("quote.pdf");
}

function submit() {
  fireEvent.submit(screen.getByRole("button", { name: QUOTE_SUBMIT_ZH }).closest("form")!);
}

type Call = { url: string; method: string; hasFile: boolean };

function stubFetch(handler: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  const calls: Call[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const body = init?.body;
      calls.push({
        url: String(url),
        method: init?.method ?? "GET",
        hasFile: body instanceof FormData && body.getAll("file").length > 0,
      });
      return handler(String(url), init);
    }),
  );
  return calls;
}

const items = [
  { id: "scope", label: "工程範圍", status: "vague", finding: "寫得含糊" },
  { id: "payment", label: "付款", status: "missing", finding: "冇提及。" },
];

describe("quote upload-first flow", () => {
  afterEach(() => {
    cleanup();
    sessionStorage.clear();
    localStorage.clear();
    push.mockClear();
    vi.unstubAllGlobals();
  });

  it("does not submit until the personal-data acknowledgement is ticked", async () => {
    const calls = stubFetch(() => new Response("{}", { status: 200 }));
    render(<QuoteAnalysisForm signedIn={false} />);
    await chooseAndWait();
    submit();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(calls.filter((call) => call.url.includes("/api/quote/analyze"))).toHaveLength(0);
  });

  it("shows only the count summary to a logged-out visitor, with no company step", async () => {
    const calls = stubFetch((url) => {
      if (url.includes("/api/quote/analyze")) {
        return new Response(JSON.stringify({ pending: true, unclearCount: 9 }), { status: 200 });
      }
      return new Response(JSON.stringify({ pending: false }), { status: 200 });
    });
    render(<QuoteAnalysisForm signedIn={false} />);
    await chooseAndWait();
    fireEvent.click(screen.getByRole("checkbox", { name: QUOTE_ACK_LABEL_ZH }));
    submit();
    expect(await screen.findByText(quoteUnclearSummaryZh(9))).toBeTruthy();
    expect(quoteUnclearSummaryZh(9)).toBe(
      "你的報價有 9 項冇寫明或寫得含糊。請驗證電郵解鎖完整詳細報告。",
    );
    expect(document.body.textContent).not.toContain(NAME);
    expect(document.body.textContent).not.toContain("嚴重");
    expect(document.body.textContent).not.toContain("問題");
    expect(screen.queryByRole("button", { name: "確認並查冊" })).toBeNull();
    expect(screen.getByRole("button", { name: QUOTE_ANALYSIS_VERIFY_CTA_ZH })).toBeTruthy();
    expect(calls.filter((call) => call.url.includes("/api/quote/analyze"))).toHaveLength(1);
    expect(push).not.toHaveBeenCalled();
  });

  it("uses neutral wording when nothing is unclear", () => {
    expect(quoteUnclearSummaryZh(0)).toBe("已完成檢視這份報價。請驗證電郵查看逐項結果。");
  });

  it("restores the stored summary after a reload without asking for the file", async () => {
    sessionStorage.setItem(QUOTE_FILE_PENDING_KEY, "1");
    stubFetch((url) => {
      if (url.includes("/api/quote/pending")) {
        return new Response(JSON.stringify({ pending: true, unclearCount: 3, signedIn: false }), {
          status: 200,
        });
      }
      return new Response("{}", { status: 200 });
    });
    render(<QuoteAnalysisForm signedIn={false} />);
    expect(await screen.findByText(quoteUnclearSummaryZh(3))).toBeTruthy();
    expect(screen.queryByText(QUOTE_FILE_RESELECT_ZH)).toBeNull();
  });

  it("asks for the file again after a reload when no stored result exists", async () => {
    sessionStorage.setItem(QUOTE_FILE_PENDING_KEY, "1");
    stubFetch(() => new Response(JSON.stringify({ pending: false }), { status: 200 }));
    render(<QuoteAnalysisForm signedIn={false} />);
    expect(await screen.findByText(QUOTE_FILE_RESELECT_ZH)).toBeTruthy();
  });

  it("opens the stored full report after verification without sending the file again", async () => {
    const calls = stubFetch((url) => {
      if (url.includes("/api/quote/pending")) {
        return new Response(JSON.stringify({ pending: true, unclearCount: 2, signedIn: true }), {
          status: 200,
        });
      }
      if (url.includes("/api/quote/claim")) {
        return new Response(JSON.stringify({ id: ANALYSIS, companyName: NAME, items }), { status: 200 });
      }
      return new Response("{}", { status: 500 });
    });
    render(<QuoteAnalysisForm signedIn={false} />);
    const button = await screen.findByRole("button", { name: "查看完整詳細報告" });
    fireEvent.click(button);
    await waitFor(() => expect(push).toHaveBeenCalledWith(`/quote/analyses/${ANALYSIS}`));
    const claim = calls.filter((call) => call.url.includes("/api/quote/claim"));
    expect(claim).toHaveLength(1);
    expect(claim[0]!.hasFile).toBe(false);
    expect(calls.filter((call) => call.url.includes("/api/quote/analyze"))).toHaveLength(0);
  });

  it("sends a signed-in upload straight to the full result", async () => {
    const calls = stubFetch((url) => {
      if (url.includes("/api/quote/analyze")) {
        return new Response(JSON.stringify({ id: ANALYSIS, companyName: NAME, items }), { status: 200 });
      }
      return new Response(JSON.stringify({ pending: false }), { status: 200 });
    });
    render(<QuoteAnalysisForm signedIn />);
    await chooseAndWait();
    fireEvent.click(screen.getByRole("checkbox", { name: QUOTE_ACK_LABEL_ZH }));
    submit();
    await waitFor(() => expect(push).toHaveBeenCalledWith(`/quote/analyses/${ANALYSIS}`));
    expect(calls.filter((call) => call.url.includes("/api/quote/analyze"))).toHaveLength(1);
  });

  it("records only a pending flag, not the file", async () => {
    stubFetch(() => new Response(JSON.stringify({ pending: false }), { status: 200 }));
    const writes: string[] = [];
    const original = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (
      this: Storage,
      key: string,
      value: string,
    ) {
      writes.push(`${key}:${value}`);
      return original.call(this, key, value);
    });
    render(<QuoteAnalysisForm signedIn={false} />);
    await chooseAndWait();
    expect(writes).toEqual([`${QUOTE_FILE_PENDING_KEY}:1`]);
    vi.restoreAllMocks();
  });

  it("shows the Chinese acknowledgement message on the required checkbox", async () => {
    stubFetch(() => new Response(JSON.stringify({ pending: false }), { status: 200 }));
    render(<QuoteAnalysisForm signedIn={false} />);
    const ack = screen.getByRole("checkbox", { name: QUOTE_ACK_LABEL_ZH }) as HTMLInputElement;
    expect(ack.validationMessage).toBe(QUOTE_ACK_ERROR_ZH);
    fireEvent.click(ack);
    expect(ack.checked).toBe(true);
    expect(ack.validationMessage).toBe("");
    fireEvent.click(ack);
    expect(ack.checked).toBe(false);
    expect(ack.validationMessage).toBe(QUOTE_ACK_ERROR_ZH);
  });
});
