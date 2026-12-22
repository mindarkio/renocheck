import { describe, expect, it } from "vitest";
import { isQuoteOriginatedSearch } from "./route";

function req(referer?: string): Request {
  return new Request("https://renocheck.homes/api/search", {
    method: "POST",
    headers: referer ? { referer } : {},
  });
}

describe("isQuoteOriginatedSearch", () => {
  it("treats searches from the quote flow as quote-origin", () => {
    expect(isQuoteOriginatedSearch(req("https://renocheck.homes/quote"))).toBe(true);
    expect(
      isQuoteOriginatedSearch(
        req("https://renocheck.homes/quote/analyses/1234"),
      ),
    ).toBe(true);
    expect(isQuoteOriginatedSearch(req("https://renocheck.homes/quote/upload"))).toBe(true);
  });

  it("treats searches from the home page or report page as user searches", () => {
    expect(isQuoteOriginatedSearch(req("https://renocheck.homes/"))).toBe(false);
    expect(
      isQuoteOriginatedSearch(req("https://renocheck.homes/?q=%E5%90%8D%E5%AF%8C")),
    ).toBe(false);
    expect(
      isQuoteOriginatedSearch(
        req("https://renocheck.homes/report/aabbccddeeff00112233445566778899"),
      ),
    ).toBe(false);
    expect(isQuoteOriginatedSearch(req("https://renocheck.homes/quotefoo"))).toBe(false);
  });

  it("fails closed when the Referer is missing or invalid", () => {
    expect(isQuoteOriginatedSearch(req())).toBe(true);
    expect(isQuoteOriginatedSearch(req("not a url"))).toBe(true);
  });
});
