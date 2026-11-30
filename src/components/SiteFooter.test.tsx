// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ABOUT_NAV_LABEL_ZH,
  APP_VERSION,
  FOOTER_DISCLAIMER,
  SITE_DISAMBIGUATION_LINE,
} from "@/lib/constants";
import { QUOTE_PAGE_NAV_LABEL_ZH } from "@/lib/quote-selfcheck";
import { SiteFooter } from "./SiteFooter";

let mockPath = "/";
vi.mock("next/navigation", () => ({
  usePathname: () => mockPath,
}));

afterEach(() => {
  cleanup();
  mockPath = "/";
});

describe("SiteFooter quote link", () => {
  it("uses the about label with a 44px target and no quote checklist", () => {
    mockPath = "/faq";
    render(<SiteFooter />);
    const link = screen.getByRole("link", { name: ABOUT_NAV_LABEL_ZH });
    expect(link.getAttribute("href")).toBe("/about");
    expect(link.textContent).toBe(ABOUT_NAV_LABEL_ZH);
    expect(link.className).toContain("min-h-11");
    expect(link.className).toContain("focus-visible:ring-2");
    expect(link.className).toContain("focus-visible:ring-white");
    expect(link.className).not.toContain("ring-white/40");
    expect(document.querySelector("footer")?.className).toContain("focus-on-primary");
    expect(link.getAttribute("aria-current")).toBeNull();
    expect(screen.queryByRole("link", { name: QUOTE_PAGE_NAV_LABEL_ZH })).toBeNull();
    expect(document.querySelector("a[href='/quote']")).toBeNull();
  });

  it("sets aria-current on /about and leaves the disclaimer link in place", () => {
    mockPath = "/about";
    render(<SiteFooter />);
    expect(screen.getByRole("link", { name: ABOUT_NAV_LABEL_ZH }).getAttribute("aria-current")).toBe(
      "page",
    );
    expect(screen.queryByRole("link", { name: QUOTE_PAGE_NAV_LABEL_ZH })).toBeNull();
    const disclaimers = screen.getAllByRole("link", { name: "免責聲明" });
    expect(disclaimers).toHaveLength(2);
    for (const disclaimer of disclaimers) {
      expect(disclaimer.getAttribute("href")).toBe("/legal/disclaimer");
      expect(disclaimer.getAttribute("aria-current")).toBeNull();
    }
  });

  it("shows the HK/UK disambiguation line as plain text", () => {
    const { container } = render(<SiteFooter />);
    const line = screen.getByText(SITE_DISAMBIGUATION_LINE);
    expect(line.tagName).toBe("P");
    expect(line.closest("a")).toBeNull();
    for (const anchor of container.querySelectorAll("a")) {
      expect(anchor.getAttribute("href") ?? "").not.toMatch(/renocheck\.co\.uk/i);
      expect(anchor.textContent ?? "").not.toContain("renocheck.co.uk");
    }
  });

  it("sets the legal lines as quiet keep-all text without the translucent box", () => {
    const { container } = render(<SiteFooter />);
    for (const text of [FOOTER_DISCLAIMER, SITE_DISAMBIGUATION_LINE]) {
      const line = screen.getByText(text);
      expect(line.tagName).toBe("P");
      expect(line.className).toContain("break-keep");
      expect(line.className).toContain("text-left");
      expect(line.className).not.toContain("text-center");
      expect(line.className).toContain("leading-snug");
      expect(line.className).toContain("text-[10px]");
      expect(line.className).toContain("sm:text-[11px]");
      expect(line.className).not.toContain("sm:text-xs");
      expect(line.className).toContain("text-primary-foreground/80");
      expect(line.className).not.toContain("text-primary-foreground/70");
      expect(line.className).not.toContain("/70");
    }
    expect(container.querySelector("[class*='bg-white/10']")).toBeNull();
    expect(container.querySelector("[class*='ring-white/10']")).toBeNull();
    const disambiguation = screen.getByText(SITE_DISAMBIGUATION_LINE);
    expect(disambiguation.className).toContain("mt-1");
    expect(disambiguation.className).toContain("sm:mt-1.5");
    expect(disambiguation.className).not.toContain("mt-4");
    const inner = container.querySelector("footer > div");
    expect(inner?.className).toContain("max-w-[584px]");
    expect(inner?.className).toContain("px-4");
    expect(inner?.className).toContain("sm:px-6");
    expect(inner?.className).toContain("py-2.5");
    expect(inner?.className).toContain("sm:py-3");
  });

  it("keeps the five guide links on the phone row and the disclaimer line on desktop", () => {
    const { container } = render(<SiteFooter />);
    const mobile = screen.getByTestId("footer-nav-mobile");
    expect(mobile.className).toContain("mt-4");
    expect(mobile.className).toContain("sm:hidden");
    expect(mobile.getAttribute("aria-label")).toBe("頁尾連結");
    const mobileList = mobile.querySelector("ul");
    expect(mobileList?.className).toContain("flex");
    expect(mobileList?.className).toContain("w-fit");
    expect(mobileList?.className).toContain("flex-nowrap");
    expect(mobileList?.className).toContain("items-center");
    expect(mobileList?.className).toContain("justify-start");
    expect(mobileList?.className).toContain("gap-x-2");
    expect(mobileList?.className).not.toContain("flex-wrap");
    expect(mobileList?.className).not.toContain("grid-cols-3");
    expect(mobileList?.className).not.toContain(
      "grid-cols-[max-content_max-content_max-content]",
    );
    expect(mobileList?.className).not.toContain("gap-x-3");
    expect(mobileList?.className).not.toContain("gap-y-0");
    expect(mobileList?.className).not.toContain("gap-y-2");
    expect(mobileList?.className).not.toContain("justify-items-center");
    const mobileLinks = [...mobile.querySelectorAll("a")];
    expect(mobileLinks.map((anchor) => anchor.textContent)).toEqual([
      "裝修指南",
      "點樣運作",
      "常見問題",
      ABOUT_NAV_LABEL_ZH,
      "免責聲明",
    ]);
    for (const anchor of mobileLinks) {
      expect(anchor.className).toContain("min-h-11");
      expect(anchor.className).toContain("text-left");
      expect(anchor.className).toContain("justify-start");
      expect(anchor.className).not.toContain("leading-none");
      expect(anchor.className).not.toContain("text-center");
      expect(anchor.className).not.toContain("justify-center");
    }

    const desktop = screen.getByTestId("footer-meta-desktop");
    expect(desktop.className).toContain("mt-4");
    expect(desktop.className).toContain("justify-start");
    expect(desktop.className).toContain("gap-x-2");
    expect(desktop.className).not.toContain("justify-center");
    expect(desktop.className).toContain("hidden");
    expect(desktop.className).toContain("sm:flex");
    expect(desktop.className).not.toContain("lg:");
    expect(desktop.className).toContain("text-primary-foreground/80");
    expect(desktop.className).not.toContain("/70");
    const desktopDisclaimer = desktop.querySelector("a");
    expect(desktopDisclaimer?.textContent).toBe("免責聲明");
    expect(desktopDisclaimer?.className).toContain("text-primary-foreground/80");
    expect(desktopDisclaimer?.className).not.toContain("/70");
    expect(desktop.textContent).toContain("免責聲明");
    expect(desktop.textContent).toContain(`v${APP_VERSION}`);
    for (const label of ["裝修指南", QUOTE_PAGE_NAV_LABEL_ZH, "點樣運作", "常見問題", ABOUT_NAV_LABEL_ZH]) {
      expect(desktop.textContent).not.toContain(label);
    }
    expect(container.querySelector("a[href='/quote']")).toBeNull();

    const phoneMeta = screen.getByTestId("footer-meta-mobile");
    expect(phoneMeta.className).toContain("mt-1");
    expect(phoneMeta.className).toContain("justify-start");
    expect(phoneMeta.className).toContain("gap-x-2");
    expect(phoneMeta.className).not.toContain("justify-center");
    expect(phoneMeta.className).toContain("sm:hidden");
    expect(phoneMeta.className).toContain("text-primary-foreground/80");
    expect(phoneMeta.className).not.toContain("/70");
    expect(phoneMeta.textContent).toContain("hello@renocheck.homes");
    expect(phoneMeta.textContent).toContain(`v${APP_VERSION}`);
    expect(phoneMeta.textContent).not.toContain("免責聲明");

    expect(container.querySelector("a[href='/quote/upload']")).toBeNull();
  });
});
