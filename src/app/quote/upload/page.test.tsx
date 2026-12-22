import { describe, expect, it, vi } from "vitest";

const redirect = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  permanentRedirect: (path: string) => {
    redirect(path);
    throw new Error("NEXT_REDIRECT");
  },
}));

import QuoteUploadRedirect from "./page";

describe("/quote/upload", () => {
  it("permanently redirects to /quote", () => {
    expect(() => QuoteUploadRedirect()).toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/quote");
  });
});
