// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { QUOTE_COMPANY_REPORT_CTA_ZH } from "@/lib/quote-analysis/copy";
import { QuoteAnalysisResults } from "./QuoteAnalysisResults";

describe("quote analysis results", () => {
  it("submits the existing company form from the report button", () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(
      <>
        <form id="quote-company-confirm" onSubmit={onSubmit} />
        <QuoteAnalysisResults
          items={[{ id: "electrical", status: "vague" }]}
          companyNameKnown
        />
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: QUOTE_COMPANY_REPORT_CTA_ZH }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});