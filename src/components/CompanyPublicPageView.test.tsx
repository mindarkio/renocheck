// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CompanyPublicPageView } from "./CompanyPublicPageView";
import type { CompanyPublicPageRow } from "@/lib/company-public-pages";
import {
  COMPANY_PAGE_FORBIDDEN_PHRASES_ZH,
  COMPANY_PAGE_NO_RECORD_DISCLAIMER_ZH,
} from "@/lib/company-public-pages/copy-zh";

afterEach(() => cleanup());

const fixturePage: CompanyPublicPageRow = {
  slug: "22300931-名富工程服務有限公司",
  company_key: "br:22300931",
  display_name: "名富工程服務有限公司",
  br_no: "22300931",
  mwc_registration_no: "MWC 4020/2011",
  mwc_matched: true,
  mwc_company_name: "名富工程服務有限公司",
  mwc_expiry_date: "2027-12-31",
  cr_matched: true,
  cr_match_tier: "B",
  cr_name_zh: "名富工程服務有限公司",
  cr_name_en: "MING FU ENGINEERING SERVICES LIMITED",
  cr_company_type: "私人股份有限公司",
  cr_incorporation_date: "2011-05-01",
  cr_icris_home_url: "https://www.e-services.cr.gov.hk/",
  legal_events: [
    {
      caseRef: "DCCJ 1/2020",
      court: "區域法院",
      eventDate: "2020-01-15",
      sourceUrl: "https://legalref.judiciary.hk/example",
    },
  ],
  last_verified_at: "2026-12-22T04:00:00.000Z",
  published: true,
  source_fingerprint: "aabbccddeeff00112233445566778899",
};

describe("CompanyPublicPageView", () => {
  it("renders title content, disclaimer, sources, and omits private fields", () => {
    const { container } = render(<CompanyPublicPageView page={fixturePage} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "名富工程服務有限公司" }),
    ).toBeTruthy();
    expect(container.textContent).toContain(COMPANY_PAGE_NO_RECORD_DISCLAIMER_ZH);
    expect(container.textContent).toContain("MWC 4020/2011");
    expect(container.textContent).toContain("22300931");
    expect(container.textContent).toContain("DCCJ 1/2020");
    expect(container.textContent).toContain("hello@renocheck.homes");
    expect(container.textContent).not.toContain("SHOULD_NOT_PUBLISH");
    expect(container.textContent).not.toContain("authorizedSignatory");
    for (const phrase of COMPANY_PAGE_FORBIDDEN_PHRASES_ZH) {
      expect(container.textContent).not.toContain(phrase);
    }
    const quote = screen.getByRole("link", { name: /上載報價單/ });
    expect(quote.getAttribute("href")).toBe("/quote");
  });
});
