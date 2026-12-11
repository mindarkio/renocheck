// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ReportMobileAccordion } from "./ReportMobileAccordion";

function mockMatchMedia(matches: boolean) {
  window.matchMedia = ((query: string) => ({
    matches,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

function renderSection(defaultOpen: boolean) {
  return render(
    <ReportMobileAccordion
      title="屋宇署名冊"
      status="未有對應紀錄"
      defaultOpen={defaultOpen}
      listenIds={["off-register-heading"]}
    >
      <p>名冊內文</p>
    </ReportMobileAccordion>,
  );
}

describe("ReportMobileAccordion", () => {
  afterEach(() => {
    cleanup();
  });

  it("stays closed below md and still toggles", () => {
    mockMatchMedia(false);
    renderSection(false);
    const button = screen.getByRole("button", { name: /屋宇署名冊/ });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(button.querySelector("svg")?.getAttribute("class")).not.toContain(
      "rotate-180",
    );
    expect(document.getElementById(button.getAttribute("aria-controls")!)?.className).toContain(
      "max-lg:hidden",
    );

    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(button.querySelector("svg")?.getAttribute("class")).toContain("rotate-180");
    expect(screen.getByText("名冊內文")).toBeTruthy();

    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("false");
  });

  it("starts open at md and above even when defaultOpen is false", () => {
    mockMatchMedia(true);
    renderSection(false);
    const button = screen.getByRole("button", { name: /屋宇署名冊/ });
    expect(button.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("false");
  });

  it("keeps a substantive section open on a narrow screen", () => {
    mockMatchMedia(false);
    renderSection(true);
    expect(
      screen.getByRole("button", { name: /屋宇署名冊/ }).getAttribute("aria-expanded"),
    ).toBe("true");
  });

  it("renders a no-data section as a static title and status", () => {
    mockMatchMedia(false);
    render(
      <ReportMobileAccordion
        title="公開判詞"
        status="未有對應紀錄"
        defaultOpen={false}
        collapsible={false}
        listenIds={["legal-events-heading"]}
      >
        <p>自行再查</p>
      </ReportMobileAccordion>,
    );
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("公開判詞")).toBeTruthy();
    expect(screen.getByText("未有對應紀錄")).toBeTruthy();
    expect(document.querySelector("svg")).toBeNull();
    const panel = screen.getByText("自行再查").parentElement;
    expect(panel?.className).toContain("max-lg:hidden");
  });
});
