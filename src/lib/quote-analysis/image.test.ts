import { readFileSync, existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { inspectQuoteImage } from "./image";
import { inspectQuoteUpload } from "./document";

import { fileURLToPath } from "node:url";
const dir = fileURLToPath(new URL("./fixtures", import.meta.url));
const have = existsSync(`${dir}/quote-ok.png`);
const load = (name: string) => new Uint8Array(readFileSync(`${dir}/quote-${name}`));

describe.skipIf(!have)("quotation image checks", () => {
  it("accepts JPEG, PNG, and WebP by file header", () => {
    expect(inspectQuoteImage(load("ok.jpg"))).toMatchObject({ ok: true, mediaType: "image/jpeg" });
    expect(inspectQuoteImage(load("ok.png"))).toMatchObject({ ok: true, mediaType: "image/png" });
    expect(inspectQuoteImage(load("ok.webp"))).toMatchObject({ ok: true, mediaType: "image/webp" });
    expect(inspectQuoteImage(load("lossless.webp"))).toMatchObject({ ok: true, mediaType: "image/webp" });
  });

  it("rejects damaged images and images whose shortest side is under 600 px", () => {
    expect(inspectQuoteImage(load("trunc.jpg"))).toEqual({ ok: false, reason: "damaged" });
    expect(inspectQuoteImage(load("badcrc.png"))).toEqual({ ok: false, reason: "damaged" });
    expect(inspectQuoteImage(load("small.jpg"))).toEqual({ ok: false, reason: "too_small" });
    expect(inspectQuoteImage(load("small.png"))).toEqual({ ok: false, reason: "too_small" });
  });

  it("rejects HEIC with a convert-to-JPEG reason", () => {
    const heic = new Uint8Array(16);
    heic.set([0, 0, 0, 16], 0);
    heic.set(new TextEncoder().encode("ftypheic"), 4);
    expect(inspectQuoteImage(heic)).toEqual({ ok: false, reason: "heic" });
  });

  it("treats several images as pages and refuses a PDF mixed with images", () => {
    const img = { bytes: load("ok.jpg"), mediaType: "image/jpeg" };
    const two = inspectQuoteUpload([img, img]);
    expect(two).toMatchObject({ ok: true, pageCount: 2 });
    const many = inspectQuoteUpload([img, img, img, img, img, img, img]);
    expect(many.ok).toBe(false);
    const pdf = { bytes: new TextEncoder().encode("%PDF-1.4\n/Type /Page\n"), mediaType: "application/pdf" };
    expect(inspectQuoteUpload([pdf, img]).ok).toBe(false);
  });
});
