// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ReportInfoTip } from "./ReportInfoTip";

describe("ReportInfoTip", () => {
  afterEach(() => {
    cleanup();
  });

  it("keeps the button in the link row and puts the note on its own line", () => {
    render(
      <div className="flex flex-wrap items-center gap-1.5">
        <a href="https://example.com">公司註冊處電子服務網站</a>
        <ReportInfoTip label="公司註冊處電子服務網站備註">
          <p>要先填查冊人姓名。</p>
        </ReportInfoTip>
      </div>,
    );

    const button = screen.getByRole("button", { name: "公司註冊處電子服務網站備註" });
    expect(button.className).toContain("shrink-0");
    const note = screen.getByText("要先填查冊人姓名。");
    expect(note.parentElement?.hasAttribute("hidden")).toBe(true);

    fireEvent.click(button);
    expect(note.parentElement?.hasAttribute("hidden")).toBe(false);
    expect(note.parentElement?.className).toContain("basis-full");
    expect(note.parentElement?.parentElement).toBe(button.parentElement);
    expect(button.parentElement?.className).toContain("contents");
  });
});
