// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HOME_QUOTE_UPLOAD_LINK_ZH } from "@/lib/quote-analysis/copy";
import { formatMwcRegistryUpdatedAt } from "@/lib/landing-public-stats";
import { QUOTE_PAGE_NAV_LABEL_ZH, QUOTE_PAGE_TITLE_ZH } from "@/lib/quote-selfcheck";

const { open, STATS } = vi.hoisted(() => ({
  open: vi.fn(async () => false),
  STATS: {
    mwcContractorCount: 8123,
    mwcSourceUpdatedAt: "2026-01-15T00:00:00.000Z",
  },
}));

vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/",
}));
vi.mock("@/lib/landing-public-stats", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/landing-public-stats")>();
  return {
    ...actual,
    getLandingPublicStats: vi.fn(async () => STATS),
  };
});
vi.mock("@/lib/quote-analysis/availability", () => ({
  isQuoteUploadOpen: () => open(),
}));
vi.mock("@/lib/service-status", () => ({
  getServiceStatus: () => ({ paused: false }),
}));

import Home from "./page";
import { SiteFooter } from "@/components/SiteFooter";

describe("homepage quote link", () => {
  afterEach(() => {
    cleanup();
    open.mockReset();
  });

  it("shows the upload line only when analysis is available and omits the checklist link", async () => {
    open.mockResolvedValue(false);
    const closed = render(await Home());
    expect(screen.queryByRole("link", { name: HOME_QUOTE_UPLOAD_LINK_ZH })).toBeNull();
    expect(screen.queryByRole("link", { name: QUOTE_PAGE_TITLE_ZH })).toBeNull();
    closed.unmount();

    open.mockResolvedValue(true);
    render(await Home());
    const link = screen.getByRole("link", { name: HOME_QUOTE_UPLOAD_LINK_ZH });
    expect(link.getAttribute("href")).toBe("/quote/upload");
    expect(link.className).toContain("min-h-11");
    expect(link.className).toContain("gap-2");
    expect(link.className).not.toContain("gap-1.5");
    const icon = link.querySelector("svg");
    expect(icon).not.toBeNull();
    expect(icon?.getAttribute("aria-hidden")).toBe("true");
    expect(icon?.getAttribute("title")).toBeNull();
    expect(icon?.classList.contains("size-4")).toBe(true);
    expect(icon?.classList.contains("shrink-0")).toBe(true);
    expect(screen.queryByRole("link", { name: QUOTE_PAGE_TITLE_ZH })).toBeNull();
    expect(screen.queryByRole("link", { name: QUOTE_PAGE_NAV_LABEL_ZH })).toBeNull();
    expect(screen.getByText("8,123")).toBeTruthy();
    const stats = screen.getByRole("complementary", { name: "公開資料規模" });
    expect(stats.textContent).toContain("8,123");
    expect(stats.textContent).toContain("條屋宇署名冊");
    expect(stats.textContent).toContain(
      `截至 ${formatMwcRegistryUpdatedAt(STATS.mwcSourceUpdatedAt)}`,
    );
    expect(stats.textContent).not.toContain("條屋宇署 MWC 小型工程承辦商公開登記");
    expect(stats.textContent).not.toContain("名冊資料截至");
  });

  it("keeps the quote guide link in the mobile footer row beside the guides link", () => {
    render(<SiteFooter />);
    const mobile = screen.getByTestId("footer-nav-mobile");
    const guide = [...mobile.querySelectorAll("a")].find(
      (anchor) => anchor.textContent === QUOTE_PAGE_NAV_LABEL_ZH,
    );
    expect(guide?.getAttribute("href")).toBe("/quote");
    const labels = [...mobile.querySelectorAll("a")].map((link) => link.textContent);
    const guidesAt = labels.indexOf("裝修指南");
    expect(labels[guidesAt + 1]).toBe(QUOTE_PAGE_NAV_LABEL_ZH);
    expect(screen.getByTestId("footer-meta-desktop").textContent).not.toContain(
      QUOTE_PAGE_NAV_LABEL_ZH,
    );
  });
});
