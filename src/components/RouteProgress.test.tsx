// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RouteProgress } from "./RouteProgress";

let path = "/";

vi.mock("next/navigation", () => ({
  usePathname: () => path,
}));

beforeEach(() => {
  path = "/";
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function renderBar() {
  return render(
    <>
      <RouteProgress />
      <a href="/faq" onClick={(event) => event.preventDefault()}>
        常見問題
      </a>
      <a href="https://example.com/outside" onClick={(event) => event.preventDefault()}>
        外站
      </a>
      <a href="#report-hero" onClick={(event) => event.preventDefault()}>
        本頁
      </a>
    </>,
  );
}

describe("RouteProgress", () => {
  it("shows a navy bar after a short delay and hides it when the path changes", () => {
    const view = renderBar();
    fireEvent.click(screen.getByRole("link", { name: "常見問題" }));
    expect(screen.queryByRole("progressbar", { name: "頁面載入中" })).toBeNull();
    act(() => {
      vi.advanceTimersByTime(120);
    });
    const bar = screen.getByRole("progressbar", { name: "頁面載入中" });
    expect(bar.className).toContain("h-0.5");
    expect(bar.className).toContain("bg-primary");
    expect(bar.className).toContain("motion-reduce:transition-none");

    path = "/faq";
    view.rerender(
      <>
        <RouteProgress />
        <a href="/about">關於我們</a>
      </>,
    );
    expect(screen.queryByRole("progressbar", { name: "頁面載入中" })).toBeNull();
  });

  it("ignores external links and same-page hashes", () => {
    renderBar();
    fireEvent.click(screen.getByRole("link", { name: "外站" }));
    fireEvent.click(screen.getByRole("link", { name: "本頁" }));
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.queryByRole("progressbar")).toBeNull();
  });
});
