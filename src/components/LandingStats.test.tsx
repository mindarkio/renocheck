// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { formatMwcRegistryUpdatedAt } from "@/lib/landing-public-stats";
import { LandingStats } from "./LandingStats";

afterEach(() => {
  cleanup();
});

describe("LandingStats", () => {
  it("renders one centred line with the count and the registry date", () => {
    const updatedAt = "2026-01-15T00:00:00.000Z";
    render(
      <LandingStats stats={{ mwcContractorCount: 8123, mwcSourceUpdatedAt: updatedAt }} />,
    );
    const stats = screen.getByRole("complementary", { name: "公開資料規模" });
    expect(stats.textContent).toBe(
      `8,123 條屋宇署名冊 · 截至 ${formatMwcRegistryUpdatedAt(updatedAt)}`,
    );
    expect(stats.className).toContain("text-center");
    expect(stats.className).toContain("text-muted-foreground");
    expect(stats.querySelector(".tabular-nums")?.className).toContain("font-medium");
    expect(stats.querySelector("svg")).toBeNull();
  });

  it("omits the date when the registry has no updated-at", () => {
    render(
      <LandingStats stats={{ mwcContractorCount: 8123, mwcSourceUpdatedAt: null }} />,
    );
    expect(screen.getByRole("complementary", { name: "公開資料規模" }).textContent).toBe(
      "8,123 條屋宇署名冊",
    );
  });

  it("renders nothing when the count is zero or negative", () => {
    const { rerender } = render(
      <LandingStats
        stats={{ mwcContractorCount: 0, mwcSourceUpdatedAt: "2026-01-15T00:00:00.000Z" }}
      />,
    );
    expect(screen.queryByRole("complementary")).toBeNull();
    rerender(
      <LandingStats
        stats={{ mwcContractorCount: -1, mwcSourceUpdatedAt: "2026-01-15T00:00:00.000Z" }}
      />,
    );
    expect(screen.queryByRole("complementary")).toBeNull();
  });
});
