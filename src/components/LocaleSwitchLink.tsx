"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  type ComponentProps,
  type MouseEvent,
} from "react";

type LinkProps = ComponentProps<typeof Link>;

const FLAG = "data-locale-switching";

/**
 * Arms the locale-switch bypass: while `data-locale-switching` sits on
 * <html>, CSS pins every [data-reveal] element and chat-sequence
 * message in its final visible state (no transition), and
 * RevealObserver reveals in-viewport elements instantly — so the
 * incoming locale's page arrives fully formed instead of replaying
 * the page-load animations. The stamp guards the failsafe: if the
 * navigation never commits (same-URL link), the flag clears itself
 * after 4s; LocaleSwitchReset clears it once the new pathname lands.
 */
function armLocaleSwitch() {
  const stamp = String(Date.now());
  document.documentElement.setAttribute(FLAG, stamp);
  window.setTimeout(() => {
    if (document.documentElement.getAttribute(FLAG) === stamp) {
      document.documentElement.removeAttribute(FLAG);
    }
  }, 4000);
}

/**
 * A next/link for PT<->EN switches only: always prefetches (the pages
 * are dynamic, so the default prefetch would not fetch the full twin
 * payload before the click) and arms the reveal bypass on click.
 */
export default function LocaleSwitchLink({ onClick, ...props }: LinkProps) {
  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    armLocaleSwitch();
    onClick?.(e);
  };
  return <Link {...props} prefetch={true} onClick={handleClick} />;
}

/** The locale a pathname belongs to: EN lives under /en, all else PT. */
function localeOfPath(pathname: string | null): string {
  return pathname === "/en" || (pathname?.startsWith("/en/") ?? false)
    ? "en"
    : "pt";
}

/**
 * Clears the locale-switch flag shortly after a navigation commits,
 * so later navigations animate normally again. Mounted once in the
 * root layout; the first pathname (initial page load) is skipped.
 *
 * It also repairs the shared chrome after a cross-locale SOFT
 * navigation: the (public) layout — Header, Footer, skip link — is
 * the same route segment for the PT and EN trees, so Next.js partial
 * rendering preserves it and it keeps the language of the first full
 * page load while only the page content switches. When the pathname's
 * locale changes, one router.refresh() re-renders the server
 * components for the new URL, chrome included, in the new language.
 */
export function LocaleSwitchReset() {
  const pathname = usePathname();
  const router = useRouter();
  const firstRun = useRef(true);
  const localeRef = useRef<string | null>(null);

  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      localeRef.current = localeOfPath(pathname);
      return;
    }
    const locale = localeOfPath(pathname);
    if (localeRef.current !== locale) {
      localeRef.current = locale;
      router.refresh();
    }
    if (!document.documentElement.hasAttribute(FLAG)) return;
    let raf = 0;
    let timer = 0;
    raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => {
        timer = window.setTimeout(() => {
          document.documentElement.removeAttribute(FLAG);
        }, 250);
      });
    });
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [pathname, router]);

  return null;
}
