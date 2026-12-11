// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const back = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ back }),
}));

import ChecklistPage from "./page";
import {
  DEFAULT_CONTRACT_CHECKLIST_ZH,
  NEXT_STEPS_HEADING_ZH,
  NEXT_STEPS_ITEMS,
  SIGNING_PREP_HEADING_ZH,
} from "@/lib/report-trust-copy-zh";

afterEach(() => {
  cleanup();
  back.mockClear();
});

describe("/checklist", () => {
  it("shows the signing-prep questions and returns with router.back()", () => {
    render(<ChecklistPage />);
    expect(screen.getByRole("heading", { level: 1, name: SIGNING_PREP_HEADING_ZH })).toBeTruthy();
    for (const item of DEFAULT_CONTRACT_CHECKLIST_ZH) {
      expect(screen.getByText(item)).toBeTruthy();
    }
    expect(screen.getByRole("heading", { name: NEXT_STEPS_HEADING_ZH })).toBeTruthy();
    for (const item of NEXT_STEPS_ITEMS) {
      expect(screen.getByText(item.text, { exact: false })).toBeTruthy();
    }
    const external = screen.getByRole("link", { name: "屋宇署「誰可進行小型工程？」" });
    expect(external.getAttribute("target")).toBe("_blank");
    fireEvent.click(screen.getByRole("button", { name: "← 返回" }));
    expect(back).toHaveBeenCalledOnce();
  });
});
