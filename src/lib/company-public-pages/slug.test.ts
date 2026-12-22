import { describe, expect, it } from "vitest";
import {
  buildCompanySlug,
  buildNameOnlyAliasSlug,
  slugifyCompanyName,
  slugifyMwcRegistrationNo,
} from "./slug";

describe("company public page slug", () => {
  it("prefers BR + company name", () => {
    expect(
      buildCompanySlug({
        displayName: "名富工程服務有限公司",
        brNo: "22300931",
        mwcRegistrationNo: "MWC 4020/2011",
      }),
    ).toBe("22300931-名富工程服務有限公司");
  });

  it("falls back to MWC registration number when BR is absent", () => {
    expect(
      buildCompanySlug({
        displayName: "示例工程有限公司",
        mwcRegistrationNo: "MWC 4020/2011",
      }),
    ).toBe("MWC-4020-2011-示例工程有限公司");
  });

  it("slugifies English names with hyphens", () => {
    expect(
      buildCompanySlug({
        displayName: "AT CREATIONS LIMITED",
        brNo: "59478713",
      }),
    ).toBe("59478713-AT-CREATIONS-LIMITED");
  });

  it("builds a name-only alias", () => {
    expect(buildNameOnlyAliasSlug("名富工程服務有限公司")).toBe(
      "名富工程服務有限公司",
    );
    expect(slugifyCompanyName("合創發展(香港)有限公司")).toBe(
      "合創發展香港有限公司",
    );
    expect(slugifyMwcRegistrationNo("MWC 796/2013")).toBe("MWC-796-2013");
  });
});
