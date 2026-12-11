// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { FeedbackSlideIn } from "./FeedbackSlideIn";
import { ReportFeedback } from "./ReportFeedback";
import {
  FEEDBACK_CHANGE_ZH,
  FEEDBACK_CLOSE_LABEL_ZH,
  FEEDBACK_COMPANY_HEADING_ZH,
  FEEDBACK_DISMISS_ZH,
  FEEDBACK_DOWN_ZH,
  FEEDBACK_ERROR_ZH,
  FEEDBACK_REGION_LABEL_ZH,
  FEEDBACK_SUBMIT_ZH,
  FEEDBACK_THANKS_ZH,
  FEEDBACK_UP_ZH,
} from "@/lib/feedback-copy-zh";

const FP = "ab".repeat(16);

function inlineBox(): HTMLElement {
  const el = document.querySelector("[data-feedback-inline]");
  if (!(el instanceof HTMLElement)) throw new Error("missing inline");
  return el;
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(null, { status: 204 })),
  );
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => "visible",
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

describe("FeedbackSlideIn", () => {
  it("paints a bordered card layer above the page", () => {
    render(
      <FeedbackSlideIn
        open
        rating={null}
        comment=""
        done={false}
        onRating={() => {}}
        onComment={() => {}}
        onSubmit={() => {}}
        onChangeRating={() => {}}
        onDismiss={() => {}}
      />,
    );
    const classes = screen
      .getByRole("region", { name: FEEDBACK_REGION_LABEL_ZH })
      .className.split(/\s+/);
    expect(classes).toContain("bg-card");
    expect(classes).toContain("border");
    expect(classes).toContain("border-border");
    expect(classes).toContain("shadow-lg");
    expect(classes).toContain("mx-auto");
    expect(classes).toContain("w-full");
    expect(classes).toContain("max-w-[584px]");
    expect(classes).not.toContain("min-w-0");
  });

  it("does not steal focus, dismisses only from inside, and respects reduced motion", () => {
    const matchMedia = vi.fn().mockReturnValue({ matches: true });
    vi.stubGlobal("matchMedia", matchMedia);
    const onDismiss = vi.fn();
    const outside = document.createElement("button");
    outside.textContent = "外面";
    document.body.append(outside);
    outside.focus();

    render(
      <FeedbackSlideIn
        open
        rating={null}
        comment=""
        done={false}
        onRating={() => {}}
        onComment={() => {}}
        onSubmit={() => {}}
        onChangeRating={() => {}}
        onDismiss={onDismiss}
      />,
    );

    const region = screen.getByRole("region", { name: FEEDBACK_REGION_LABEL_ZH });
    expect(region.getAttribute("data-motion")).toBe("reduced");
    expect(document.activeElement).toBe(outside);
    expect(region.contains(document.activeElement)).toBe(false);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onDismiss).not.toHaveBeenCalled();

    screen.getByRole("button", { name: FEEDBACK_CLOSE_LABEL_ZH }).focus();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onDismiss).toHaveBeenCalledOnce();

    outside.remove();
  });

  it("dismisses from the close button and from 唔使喇", () => {
    const onDismiss = vi.fn();
    render(
      <FeedbackSlideIn
        open
        rating={null}
        comment=""
        done={false}
        onRating={() => {}}
        onComment={() => {}}
        onSubmit={() => {}}
        onChangeRating={() => {}}
        onDismiss={onDismiss}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: FEEDBACK_CLOSE_LABEL_ZH }));
    fireEvent.click(screen.getByRole("button", { name: FEEDBACK_DISMISS_ZH }));
    expect(onDismiss).toHaveBeenCalledTimes(2);
  });
});

describe("ReportFeedback stays inline", () => {
  it("does not open a floating card", () => {
    vi.useFakeTimers();
    render(<ReportFeedback fingerprint={FP} />);
    expect(screen.getByText(FEEDBACK_COMPANY_HEADING_ZH)).toBeTruthy();
    expect(screen.queryByRole("region", { name: FEEDBACK_REGION_LABEL_ZH })).toBeNull();
    expect(document.querySelector("[data-feedback-sentinel]")).toBeNull();
    expect(screen.queryByRole("button", { name: FEEDBACK_DISMISS_ZH })).toBeNull();
    act(() => {
      vi.advanceTimersByTime(40_000);
    });
    expect(screen.queryByRole("region", { name: FEEDBACK_REGION_LABEL_ZH })).toBeNull();
    expect(screen.getByRole("button", { name: FEEDBACK_UP_ZH })).toBeTruthy();
  });

  it("keeps the inline form when an older slide-in flag is stored", () => {
    for (const value of ["shown", "dismissed"] as const) {
      localStorage.setItem(`renocheck:fb:company_report:${FP}`, value);
      const view = render(<ReportFeedback fingerprint={FP} />);
      expect(screen.queryByRole("region", { name: FEEDBACK_REGION_LABEL_ZH })).toBeNull();
      expect(screen.getByRole("button", { name: FEEDBACK_UP_ZH })).toBeTruthy();
      view.unmount();
      cleanup();
      localStorage.clear();
    }
  });

  it("records an inline vote without a floating card", async () => {
    render(<ReportFeedback fingerprint={FP} />);
    const inline = inlineBox();
    fireEvent.click(within(inline).getByRole("button", { name: FEEDBACK_UP_ZH }));
    fireEvent.click(within(inline).getByRole("button", { name: FEEDBACK_SUBMIT_ZH }));
    await waitFor(() => {
      expect(within(inline).getByText(FEEDBACK_THANKS_ZH)).toBeTruthy();
    });
    expect(document.activeElement?.textContent).toBe(FEEDBACK_THANKS_ZH);
    expect(localStorage.getItem(`renocheck:fb:company_report:${FP}`)).toBe("submitted");
    expect(screen.queryByRole("region", { name: FEEDBACK_REGION_LABEL_ZH })).toBeNull();
    expect(screen.getByRole("button", { name: FEEDBACK_CHANGE_ZH })).toBeTruthy();
  });

  it("keeps the form and announces when the vote fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ error: "unavailable" }), { status: 503 })),
    );
    render(<ReportFeedback fingerprint={FP} />);
    fireEvent.click(screen.getByRole("button", { name: FEEDBACK_UP_ZH }));
    fireEvent.click(screen.getByRole("button", { name: FEEDBACK_SUBMIT_ZH }));
    const message = await screen.findByText(FEEDBACK_ERROR_ZH);
    expect(message.closest("[aria-live]")?.getAttribute("aria-live")).toBe(
      "polite",
    );
    expect(screen.getByRole("textbox")).toBeTruthy();
    expect(screen.getByRole("button", { name: FEEDBACK_SUBMIT_ZH })).toBeTruthy();
    expect(localStorage.getItem(`renocheck:fb:company_report:${FP}`)).toBeNull();
  });

  it("starts blank after a reload and a new save replaces the earlier rating", async () => {
    const fetchMock = vi.fn<
      (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>
    >(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    localStorage.setItem(`renocheck:fb:company_report:${FP}`, "submitted");

    render(<ReportFeedback fingerprint={FP} />);
    const inline = inlineBox();
    expect(within(inline).getByText(FEEDBACK_THANKS_ZH)).toBeTruthy();
    expect(within(inline).queryByRole("textbox")).toBeNull();

    fireEvent.click(within(inline).getByRole("button", { name: FEEDBACK_CHANGE_ZH }));
    expect(within(inline).queryByRole("textbox")).toBeNull();
    expect(
      within(inline).getByRole("button", { name: FEEDBACK_UP_ZH }).getAttribute("aria-pressed"),
    ).toBe("false");
    expect(
      within(inline).getByRole("button", { name: FEEDBACK_DOWN_ZH }).getAttribute("aria-pressed"),
    ).toBe("false");

    fireEvent.click(within(inline).getByRole("button", { name: FEEDBACK_DOWN_ZH }));
    expect((within(inline).getByRole("textbox") as HTMLTextAreaElement).value).toBe("");
    fireEvent.click(within(inline).getByRole("button", { name: FEEDBACK_SUBMIT_ZH }));
    await screen.findByText(FEEDBACK_THANKS_ZH);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)) as {
      rating?: string;
      comment?: string;
    };
    expect(body.rating).toBe("down");
    expect(body).not.toHaveProperty("comment");
    expect(localStorage.getItem(`renocheck:fb:company_report:${FP}`)).toBe("submitted");
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i) ?? "";
      expect(key).not.toContain("comment");
      expect(localStorage.getItem(key)).toBe("submitted");
    }
  });

  it("announces success and failure on the inline composer only", async () => {
    render(<ReportFeedback fingerprint={FP} />);
    const inline = inlineBox();
    fireEvent.click(within(inline).getByRole("button", { name: FEEDBACK_UP_ZH }));
    fireEvent.click(within(inline).getByRole("button", { name: FEEDBACK_SUBMIT_ZH }));
    await waitFor(() => {
      expect(within(inline).getByText(FEEDBACK_THANKS_ZH)).toBeTruthy();
    });
    const thanksLives = [...document.querySelectorAll("[aria-live='polite']")].filter((el) =>
      el.textContent?.includes(FEEDBACK_THANKS_ZH),
    );
    expect(thanksLives).toHaveLength(1);
    expect(inline.contains(thanksLives[0] ?? null)).toBe(true);
    expect(screen.queryByRole("region", { name: FEEDBACK_REGION_LABEL_ZH })).toBeNull();

    cleanup();
    localStorage.clear();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ error: "unavailable" }), { status: 503 })),
    );
    render(<ReportFeedback fingerprint={FP} />);
    const failed = inlineBox();
    fireEvent.click(within(failed).getByRole("button", { name: FEEDBACK_UP_ZH }));
    fireEvent.click(within(failed).getByRole("button", { name: FEEDBACK_SUBMIT_ZH }));
    await waitFor(() => {
      expect(within(failed).getByText(FEEDBACK_ERROR_ZH)).toBeTruthy();
    });
    const errorLives = [...document.querySelectorAll("[aria-live='polite']")].filter((el) =>
      el.textContent?.includes(FEEDBACK_ERROR_ZH),
    );
    expect(errorLives).toHaveLength(1);
    expect(failed.contains(errorLives[0] ?? null)).toBe(true);
  });

  it("sends a changed rating through the same feedback endpoint", async () => {
    const fetchMock = vi.fn<
      (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>
    >(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    render(<ReportFeedback fingerprint={FP} />);
    fireEvent.click(screen.getByRole("button", { name: FEEDBACK_UP_ZH }));
    fireEvent.click(screen.getByRole("button", { name: FEEDBACK_SUBMIT_ZH }));
    await screen.findByText(FEEDBACK_THANKS_ZH);
    fireEvent.click(screen.getByRole("button", { name: FEEDBACK_CHANGE_ZH }));
    fireEvent.click(screen.getByRole("button", { name: FEEDBACK_DOWN_ZH }));
    fireEvent.click(screen.getByRole("button", { name: FEEDBACK_SUBMIT_ZH }));
    await screen.findByText(FEEDBACK_THANKS_ZH);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe("/api/feedback");
    expect(String(fetchMock.mock.calls[1]?.[0])).toBe("/api/feedback");
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body)).rating).toBe(
      "down",
    );
  });

  it("falls back to sessionStorage when localStorage throws", async () => {
    const denied = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("denied");
      },
      removeItem: () => {
        throw new Error("denied");
      },
      clear: () => {},
      key: () => null,
      length: 0,
    };
    vi.stubGlobal("localStorage", denied);
    render(<ReportFeedback fingerprint={FP} />);
    fireEvent.click(screen.getByRole("button", { name: FEEDBACK_UP_ZH }));
    fireEvent.click(screen.getByRole("button", { name: FEEDBACK_SUBMIT_ZH }));
    await screen.findByText(FEEDBACK_THANKS_ZH);
    expect(sessionStorage.getItem(`renocheck:fb:company_report:${FP}`)).toBe(
      "submitted",
    );
    expect(screen.queryByRole("region", { name: FEEDBACK_REGION_LABEL_ZH })).toBeNull();
  });
});
