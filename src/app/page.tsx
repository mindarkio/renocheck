import Image from "next/image";
import Link from "next/link";
import { Upload } from "lucide-react";
import { connection } from "next/server";
import { LandingStats } from "@/components/LandingStats";
import {
  marketingPageInnerClass,
  marketingPageShellClass,
} from "@/components/ContentPage";
import { SearchForm } from "@/components/SearchForm";
import { ServiceBanner } from "@/components/ServiceBanner";
import { getLandingPublicStats } from "@/lib/landing-public-stats";
import { JsonLd } from "@/components/JsonLd";
import { getSiteUrl } from "@/lib/site-url";
import { BRAND_TAGLINE_LINES } from "@/lib/constants";
import { HOME_QUOTE_UPLOAD_LINK_ZH } from "@/lib/quote-analysis/copy";
import { isQuoteUploadOpen } from "@/lib/quote-analysis/availability";
import { contentLinkClass } from "@/lib/ui-surfaces";
import type { Metadata } from "next";
import { HOME_DESCRIPTION, pageMetadata } from "@/lib/site-metadata";
import { buildSiteJsonLd } from "@/lib/site-jsonld";
import { getServiceStatus } from "@/lib/service-status";

export const metadata: Metadata = pageMetadata({
  path: "/",
  description: HOME_DESCRIPTION,
});

/** Pause state is read per request (`connection` + in-memory breaker). */
export const instant = false;

export default async function Home() {
  await connection();
  const landingStats = await getLandingPublicStats();
  const quoteOpen = await isQuoteUploadOpen();
  const paused = getServiceStatus().paused;
  const jsonLd = buildSiteJsonLd(getSiteUrl());

  return (
    <main className={`items-center justify-start ${marketingPageShellClass}`}>
      <JsonLd data={jsonLd} />
      <div className={`flex flex-col items-center ${marketingPageInnerClass}`}>
        <h1 className="sr-only">香港裝修公司風險參考搜尋</h1>
        <Link href="/" className="mb-3 rounded-lg sm:mb-8">
          <Image
            src="/logo/lockup-stacked.svg"
            alt="Renocheck 裝修點評"
            width={216}
            height={254}
            className="h-[clamp(4rem,15vw,7.5rem)] w-auto"
            priority
          />
        </Link>
        <div className="mb-4 max-w-md text-center sm:mb-10">
          <p className="text-sm font-normal leading-snug tracking-wide text-muted-foreground sm:text-[0.9375rem]">
            {BRAND_TAGLINE_LINES[0]}
          </p>
          <p className="mt-1.5 text-lg font-semibold leading-snug text-primary sm:mt-3 sm:text-xl sm:leading-tight">
            {BRAND_TAGLINE_LINES[1]}
          </p>
        </div>
        {paused ? <ServiceBanner /> : null}
        <SearchForm variant="landing" paused={paused} />
        {quoteOpen ? (
          <p className="mt-3 text-center text-sm sm:mt-4">
            <Link
              href="/quote/upload"
              className={`${contentLinkClass} inline-flex min-h-12 items-center gap-2 px-2`}
            >
              <Upload
                className="size-4 shrink-0"
                strokeWidth={2}
                color="currentColor"
                aria-hidden
              />
              {HOME_QUOTE_UPLOAD_LINK_ZH}
            </Link>
          </p>
        ) : null}
      </div>
      {landingStats && landingStats.mwcContractorCount > 0 ? (
        <>
          <div aria-hidden="true" className="min-h-8 w-full flex-1" />
          <div className={`min-w-0 shrink-0 ${marketingPageInnerClass}`}>
            <LandingStats stats={landingStats} />
          </div>
        </>
      ) : null}
    </main>
  );
}
