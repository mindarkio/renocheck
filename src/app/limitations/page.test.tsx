// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const back = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ back }),
}));

import LimitationsPage from "./page";
import {
  REPORT_SCOPE_LIMITS_BULLETS_ZH,
  REPORT_SCOPE_LIMITS_CLOSING_ZH,
  REPORT_SCOPE_LIMITS_HEADING_ZH,
  THIRD_PARTY_REDACTION_NOTICE_ZH,
} from "@/lib/report-trust-copy-zh";

afterEach(() => {
  cleanup();
  back.mockClear();
});

describe("/limitations", () => {
  it("lists all 8 limits and returns with router.back()", () => {
    render(<LimitationsPage />);
    expect(
      screen.getByRole("heading", { level: 1, name: REPORT_SCOPE_LIMITS_HEADING_ZH }),
    ).toBeTruthy();
    expect(screen.getByText("8 項")).toBeTruthy();
    const notice = screen.getByText(THIRD_PARTY_REDACTION_NOTICE_ZH);
    expect(notice.getAttribute("role")).toBe("note");
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(REPORT_SCOPE_LIMITS_BULLETS_ZH.length);
    for (const bullet of REPORT_SCOPE_LIMITS_BULLETS_ZH) {
      expect(screen.getByText(bullet)).toBeTruthy();
    }
    expect(
      items.some((item) => item.textContent?.includes(THIRD_PARTY_REDACTION_NOTICE_ZH)),
    ).toBe(false);
    expect(screen.getByText(REPORT_SCOPE_LIMITS_CLOSING_ZH)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "← 返回" }));
    expect(back).toHaveBeenCalledOnce();
  });
});
