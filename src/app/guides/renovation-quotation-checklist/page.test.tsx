// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  QUOTE_CHECK_ITEMS,
  QUOTE_GUIDE_CTA_ZH,
  QUOTE_GUIDE_FAQS,
  QUOTE_PAGE_TITLE_ZH,
} from "@/lib/quote-selfcheck";
import QuoteChecklistGuidePage, { metadata } from "./page";

afterEach(() => cleanup());

describe("/guides/renovation-quotation-checklist", () => {
  it("keeps the former /quote checklist, FAQ, and an upload link to /quote", () => {
    render(<QuoteChecklistGuidePage />);
    expect(screen.getByRole("heading", { level: 1, name: QUOTE_PAGE_TITLE_ZH })).toBeTruthy();
    for (const item of QUOTE_CHECK_ITEMS) {
      expect(document.body.textContent).toContain(item.label);
    }
    for (const faq of QUOTE_GUIDE_FAQS) {
      expect(document.body.textContent).toContain(faq.question);
    }
    const ctas = screen.getAllByRole("link", { name: QUOTE_GUIDE_CTA_ZH });
    expect(ctas.length).toBeGreaterThan(0);
    for (const link of ctas) expect(link.getAttribute("href")).toBe("/quote");
  });

  it("is indexable with its own canonical", () => {
    expect(metadata.robots).toEqual({ index: true, follow: true });
    expect(metadata.alternates).toEqual({ canonical: "/guides/renovation-quotation-checklist" });
  });
});
