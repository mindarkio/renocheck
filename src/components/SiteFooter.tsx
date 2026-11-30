"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_VERSION, FOOTER_DISCLAIMER, SITE_DISAMBIGUATION_LINE } from "@/lib/constants";
import { focusOnPrimaryClass, focusRingOnPrimaryClass } from "@/lib/focus-ring";
import { QUOTE_PAGE_NAV_LABEL_ZH } from "@/lib/quote-selfcheck";
import { SITE_CONTACT_EMAIL } from "@/lib/site-metadata";

const FOOTER_PRIMARY_LINKS = [
  { href: "/guides", label: "裝修指南" },
  { href: "/quote", label: QUOTE_PAGE_NAV_LABEL_ZH },
  { href: "/how-it-works", label: "點樣運作" },
  { href: "/faq", label: "常見問題" },
  { href: "/about", label: "關於" },
] as const;

function isCurrentNav(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

const FOOTER_LEGAL_LINK = {
  href: "/legal/disclaimer",
  label: "免責聲明",
} as const;

const legalLineClass =
  "break-keep text-left text-[10px] leading-snug text-primary-foreground/80 sm:text-[11px]";

/** Phone row only. Desktop already shows these five in the header. */
const footerLinkClass = `inline-flex min-h-11 items-center justify-start whitespace-nowrap rounded-md px-0 text-left text-xs text-primary-foreground/92 transition-colors hover:text-primary-foreground hover:underline ${focusRingOnPrimaryClass}`;

const footerMetaLinkClass = `inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-md px-1 text-center text-xs text-primary-foreground/80 hover:text-primary-foreground hover:underline ${focusRingOnPrimaryClass}`;

function FooterEmail() {
  return (
    <a
      href={`mailto:${SITE_CONTACT_EMAIL}`}
      className={`rounded-sm underline decoration-white/25 underline-offset-2 hover:text-primary-foreground ${focusRingOnPrimaryClass}`}
    >
      {SITE_CONTACT_EMAIL}
    </a>
  );
}

function FooterDot() {
  return (
    <span aria-hidden="true">
      ·
    </span>
  );
}

function FooterVersion() {
  return <span className="tabular-nums">v{APP_VERSION}</span>;
}

export function SiteFooter() {
  const pathname = usePathname();
  const mobileLinks = [...FOOTER_PRIMARY_LINKS, FOOTER_LEGAL_LINK];

  return (
    <footer
      className={`mt-auto shrink-0 border-t border-white/15 bg-primary text-primary-foreground ${focusOnPrimaryClass}`}
    >
      <div className="mx-auto w-full max-w-[584px] px-4 py-2.5 sm:px-6 sm:py-3">
        <p className={legalLineClass}>{FOOTER_DISCLAIMER}</p>
        <p className={`mt-1 sm:mt-1.5 ${legalLineClass}`}>{SITE_DISAMBIGUATION_LINE}</p>

        <nav
          className="mt-4 sm:hidden"
          aria-label="頁尾連結"
          data-testid="footer-nav-mobile"
        >
          <ul className="grid w-fit grid-cols-[max-content_max-content_max-content] justify-items-start gap-x-2 gap-y-0">
            {mobileLinks.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={isCurrentNav(pathname, href) ? "page" : undefined}
                  className={footerLinkClass}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <p
          className="mt-1 flex flex-wrap items-center justify-start gap-x-2 text-xs text-primary-foreground/80 sm:hidden"
          data-testid="footer-meta-mobile"
        >
          <FooterEmail />
          <FooterDot />
          <FooterVersion />
        </p>

        <p
          className="mt-4 hidden flex-wrap items-center justify-start gap-x-2 text-xs text-primary-foreground/80 sm:flex"
          data-testid="footer-meta-desktop"
        >
          <Link
            href={FOOTER_LEGAL_LINK.href}
            aria-current={
              isCurrentNav(pathname, FOOTER_LEGAL_LINK.href) ? "page" : undefined
            }
            className={footerMetaLinkClass}
          >
            {FOOTER_LEGAL_LINK.label}
          </Link>
          <FooterDot />
          <FooterEmail />
          <FooterDot />
          <FooterVersion />
        </p>
      </div>
    </footer>
  );
}
