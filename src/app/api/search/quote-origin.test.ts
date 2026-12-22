import { describe, expect, it } from "vitest";
import { readSearchOrigin } from "@/lib/company-public-pages/search-origin";

describe("readSearchOrigin (explicit marker only)", () => {
  it("treats a body without a marker as a normal user search, Referer or not", () => {
    expect(readSearchOrigin({ companyName: "名富工程服務有限公司" })).toBe("user");
    expect(readSearchOrigin({})).toBe("user");
    expect(readSearchOrigin(null)).toBe("user");
  });

  it("recognises the explicit quote and registry retry markers", () => {
    expect(readSearchOrigin({ companyName: "x", searchOrigin: "quote" })).toBe("quote");
    expect(readSearchOrigin({ companyName: "x", searchOrigin: "registry_retry" })).toBe(
      "registry_retry",
    );
  });

  it("ignores unknown marker values", () => {
    expect(readSearchOrigin({ searchOrigin: "QUOTE" })).toBe("user");
    expect(readSearchOrigin({ searchOrigin: 1 })).toBe("user");
  });
});
