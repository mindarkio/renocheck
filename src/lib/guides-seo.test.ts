import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { GUIDES, getGuide, guideFaqJsonLd, relatedGuides, type Guide } from "@/lib/guides";
import { safeHttpUrl } from "@/lib/safe-http-url";
import { LLMS_TXT } from "@/lib/llms-txt";
import { getSiteUrl } from "@/lib/site-url";

const NEW_GUIDES = [
  {
    slug: "renovation-contract-clauses-hong-kong",
    title: "裝修合約範本同條款注意事項（香港）",
  },
  {
    slug: "renovation-quote-timing-compare-three",
    title: "裝修報價要幾耐？點樣比較 3 份報價",
  },
  {
    slug: "renovation-warning-signs-without-blacklist",
    title: "點樣分辨裝修黑店（唔靠黑名單）",
  },
] as const;

const OFFICIAL_HOSTS = new Set([
  "www.bd.gov.hk",
  "www.consumer.org.hk",
  "www.judiciary.hk",
  "www.info.gov.hk",
  "btp.etax.ird.gov.hk",
  "www.cr.gov.hk",
  "www.ird.gov.hk",
  "www.labour.gov.hk",
]);

function guideCorpus(guide: Guide): string {
  return [
    guide.title,
    guide.description,
    guide.answer,
    ...guide.sections.flatMap((section) => [
      section.heading,
      ...(section.paragraphs ?? []),
      ...(section.bullets ?? []),
    ]),
    ...(guide.faqs ?? []).flatMap((item) => [item.question, item.answer]),
  ].join("\n");
}

describe("2026-10-23 SEO guides", () => {
  const guides = NEW_GUIDES.map((item) => {
    const guide = getGuide(item.slug);
    expect(guide, item.slug).toBeDefined();
    return guide as Guide;
  });

  it("uses the approved titles and links to /quote and search", () => {
    for (const [index, guide] of guides.entries()) {
      expect(guide.title).toBe(NEW_GUIDES[index]?.title);
      expect(guide.datePublished).toBe("2026-10-23");
      expect(guide.dateModified).toBe("2026-10-23");
      const corpus = guideCorpus(guide);
      expect(corpus).toContain("](/guides/renovation-quotation-checklist)");
      expect(corpus).toContain("](/)");
      expect(corpus).not.toMatch(/報價審核|專家諮詢|renocheck\.co\.uk|唔提供報價|不提供報價/);
      expect(corpus).not.toMatch(/\d+\s*%|港幣|HK\$|\$\d/);
      expect(corpus).not.toMatch(/https?:\/\/(?!www\.|btp\.)/);
    }
  });

  it("cites only https official hosts and emits FAQ JSON-LD from the visible Q&A", () => {
    for (const guide of guides) {
      expect(guide.faqs?.length).toBeGreaterThanOrEqual(2);
      for (const source of guide.sources) {
        const url = new URL(source.url);
        expect(url.protocol).toBe("https:");
        expect(OFFICIAL_HOSTS.has(url.hostname)).toBe(true);
        expect(safeHttpUrl(source.url)).toBe(source.url);
      }
      expect(guideFaqJsonLd(guide)).toEqual({
        "@type": "FAQPage",
        inLanguage: "zh-HK",
        mainEntity: guide.faqs?.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      });
    }
    for (const source of GUIDES.flatMap((guide) => guide.sources)) {
      expect(safeHttpUrl(source.url), source.url).toBe(source.url);
    }
    for (const guide of GUIDES) {
      const expectsFaq =
        NEW_GUIDES.some((item) => item.slug === guide.slug) ||
        guide.slug === "how-to-read-renovation-quotation";
      if (!expectsFaq) {
        expect(guide.faqs).toBeUndefined();
        expect(guideFaqJsonLd(guide)).toBeNull();
      }
    }
  });

  it("lists the guides in the sitemap and llms.txt without a blacklist site", async () => {
    const entries = await sitemap();
    for (const item of NEW_GUIDES) {
      const entry = entries.find(
        (row) => row.url === `${getSiteUrl()}/guides/${item.slug}`,
      );
      expect(entry?.lastModified).toBe("2026-10-23");
    }
    const text = LLMS_TXT;
    for (const item of NEW_GUIDES) {
      expect(text).toContain(
        `https://renocheck.homes/guides/${item.slug} — ${item.title}`,
      );
    }
    const corpus = guides.map(guideCorpus).join("\n");
    expect(corpus).not.toMatch(/黑店網|blacklist\.|名富|陳師傅/);
    expect(text).not.toMatch(/黑店網|blacklist\./i);
  });

  it("has no duplicate sitemap or llms.txt URLs and /guides is never older than a guide", async () => {
    const entries = await sitemap();
    const urls = entries.map((row) => row.url);
    expect(new Set(urls).size).toBe(urls.length);
    const hub = entries.find((row) => row.url === `${getSiteUrl()}/guides`);
    const newest = GUIDES.map((g) => g.dateModified).sort().at(-1) ?? "";
    expect(String(hub?.lastModified) >= newest).toBe(true);
    const text = LLMS_TXT;
    const llmsUrls = text
      .split("\n")
      .filter((line) => line.startsWith("- https://"))
      .map((line) => line.split(" ")[1]);
    expect(new Set(llmsUrls).size).toBe(llmsUrls.length);
  });

  it("related guides skip the current page and lead with newer guides", () => {
    const oldest = GUIDES[0];
    const related = relatedGuides(oldest.slug);
    expect(related.map((guide) => guide.slug)).not.toContain(oldest.slug);
    expect(related).toHaveLength(3);
    const newestDate = GUIDES.map((guide) => guide.dateModified).sort().at(-1);
    expect(related[0]?.dateModified).toBe(newestDate);
    expect(related[0]?.slug).toBe("how-to-read-renovation-quotation");
    const fromNewest = relatedGuides(related[0]?.slug ?? "");
    expect(fromNewest.map((guide) => guide.slug)).not.toContain(related[0]?.slug);
    expect(fromNewest[0]?.dateModified).toBe("2026-10-23");
  });

  it("relatedGuides orders by dateModified, not array position, with later-entry tie-break", () => {
    const base = GUIDES[0] as Guide;
    const g = (slug: string, dateModified: string, datePublished = "2026-01-01"): Guide => ({
      ...base,
      slug,
      dateModified,
      datePublished,
    });
    const list = [
      g("a", "2026-10-20"),
      g("b", "2026-10-23"),
      g("c", "2026-10-01", "2026-12-31"),
      g("d", "2026-10-23"),
      g("e", "2026-10-20"),
    ];
    const slugs = (s: string, limit = 3, items = list) =>
      relatedGuides(s, limit, items).map((item) => item.slug);
    expect(slugs("x")).toEqual(["d", "b", "e"]);
    expect(slugs("d")).toEqual(["b", "e", "a"]);
    expect(slugs("b", 10)).toEqual(["d", "e", "a", "c"]);
    expect(slugs("a", 3, list.slice(0, 2))).toEqual(["b"]);
    expect(slugs("x")).toEqual(slugs("x"));
  });

  it("relatedGuides prefers the same category, then fills with newest", () => {
    const base = GUIDES[0] as Guide;
    const g = (slug: string, category: string, dateModified: string): Guide => ({
      ...base,
      slug,
      category,
      dateModified,
      datePublished: "2026-01-01",
    });
    const list = [
      g("old-same", "合約", "2026-10-16"),
      g("new-other", "報價", "2026-10-23"),
      g("newer-other", "核實", "2026-10-23"),
      g("current", "合約", "2026-10-23"),
      g("mid-other", "揀公司", "2026-10-20"),
    ];
    const picked = relatedGuides("current", 3, list).map((item) => item.slug);
    expect(picked).toEqual(["old-same", "newer-other", "new-other"]);
    expect(picked).not.toContain("current");
    expect(picked).toEqual(relatedGuides("current", 3, list).map((item) => item.slug));
    expect(relatedGuides("mid-other", 3, list).map((item) => item.slug)).toEqual([
      "current",
      "newer-other",
      "new-other",
    ]);
    const ties = [
      g("same-early", "合約", "2026-10-23"),
      g("other", "報價", "2026-10-23"),
      g("same-late", "合約", "2026-10-23"),
      g("reader", "合約", "2026-10-16"),
    ];
    expect(relatedGuides("reader", 3, ties).map((item) => item.slug)).toEqual([
      "same-late",
      "same-early",
      "other",
    ]);

    const contract = relatedGuides("renovation-contract-clauses-hong-kong");
    expect(contract.map((item) => item.slug)[0]).toBe("renovation-contract-checklist");
    expect(contract).toHaveLength(3);
    expect(contract.map((item) => item.slug)).not.toContain(
      "renovation-contract-clauses-hong-kong",
    );
    const quotes = relatedGuides("renovation-quote-timing-compare-three");
    expect(quotes[0]?.slug).toBe("how-to-read-renovation-quotation");
    expect(quotes).toHaveLength(3);
  });

  it("locks the 2026-11-06 quotation guide copy and FAQ JSON-LD", async () => {
    const guide = getGuide("how-to-read-renovation-quotation");
    expect(guide).toBeDefined();
    if (!guide) return;
    expect(guide.slug).toBe("how-to-read-renovation-quotation");
    expect(guide.title).toBe("裝修報價單點睇？要列明數量、單價同隱藏收費");
    expect(guide.description).toBe(
      "香港裝修報價單點睇指南：數量、單價、分項合計、連工包料、包生仔定實量實度、後加工程同隱藏條款；對完可用報價自查清單逐項核對。",
    );
    expect(guide.answer.startsWith("裝修報價單")).toBe(true);
    expect(guide.datePublished).toBe("2026-10-16");
    expect(guide.dateModified).toBe("2026-11-06");
    expect(guide.sections.map((section) => section.heading)).toEqual([
      "報價單要有",
      "「包生仔」定「實量實度」",
      "比較報價",
      "報價單同估價差在邊",
    ]);
    const mustHave = guide.sections[0]?.bullets ?? [];
    expect(mustHave.at(-1)).toBe("公司全名、商業登記、報價日期／有效期。");
    const compare = guide.sections[2]?.paragraphs?.join("\n") ?? "";
    expect(compare).toContain(
      "](/guides/renovation-quote-timing-compare-three)",
    );
    expect(compare).toContain("](/guides/renovation-quotation-checklist)");
    expect(guide.faqs?.map((item) => item.question)).toEqual([
      "裝修報價單一定要有咩？",
      "點樣先唔好中隱藏收費？",
      "對完報價可以點做？",
    ]);
    for (const item of guide.faqs ?? []) {
      expect(item.answer).toContain("報價自查清單");
    }
    expect(guideFaqJsonLd(guide)).toEqual({
      "@type": "FAQPage",
      inLanguage: "zh-HK",
      mainEntity: guide.faqs?.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    });
    expect(LLMS_TXT).toContain(
      `https://renocheck.homes/guides/${guide.slug} — ${guide.title}`,
    );
    const entry = (await sitemap()).find(
      (row) => row.url === `${getSiteUrl()}/guides/${guide.slug}`,
    );
    expect(entry?.lastModified).toBe("2026-11-06");
  });

  it("every guide date is ISO YYYY-MM-DD and modified on or after publish", () => {
    for (const guide of GUIDES) {
      expect(guide.datePublished, guide.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(guide.dateModified, guide.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(guide.dateModified >= guide.datePublished, guide.slug).toBe(true);
    }
  });
});
