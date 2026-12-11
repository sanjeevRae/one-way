import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { headers } from "next/headers";
import Script from "next/script";
import RevealObserver from "@/components/RevealObserver";
import { LocaleSwitchReset } from "@/components/LocaleSwitchLink";
import { SITE_NAME, SITE_URL } from "@/lib/seo";
import { getContentStore } from "@/lib/db";
import { primeContent } from "@/lib/prime";
import type { SiteContent } from "@/lib/content";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

/** The store, tolerated absent here only: the root layout also wraps
 *  the admin, whose login screen must still render when the database
 *  is unreachable. Public pages never reach this fallback — the
 *  server availability gate answers 503 before rendering when the
 *  database is down with a cold cache, and the public layout lets
 *  store failures throw. When the store is absent the metadata is
 *  simply empty and no widget script is emitted. */
async function loadStore(): Promise<SiteContent | null> {
  try {
    const content = await getContentStore();
    primeContent(content);
    return content;
  } catch {
    return null;
  }
}

/**
 * Site-wide defaults (Slice D): Portuguese is the default locale, so
 * the root title/description/OG are PT; every public page overrides
 * them with its own locale-aware generateMetadata (src/lib/seo.ts).
 * The defaults themselves come from the page_seo table ('default'
 * route, PT row) — the database is the only source; no row means an
 * empty default.
 */
export async function generateMetadata(): Promise<Metadata> {
  const content = await loadStore();
  const seo = content?.pageSeo?.default?.pt;
  const title = seo?.title?.trim() || "";
  const description = seo?.description?.trim() || "";
  const siteName = content?.siteSettings?.site_name?.trim() || SITE_NAME;
  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    openGraph: {
      title,
      description,
      url: "/",
      siteName,
      locale: "pt_BR",
      type: "website",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
    icons: {
      icon: "/icon.png",
      apple: "/icon.png",
    },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Locale comes from the x-locale header the proxy stamps from the
  // /en URL prefix; absent (admin, API-adjacent renders) it stays PT,
  // the site's default. The SetLang client component on EN pages
  // remains as a belt-and-braces fallback.
  const requestHeaders = await headers();
  const lang = requestHeaders.get("x-locale") === "en" ? "en" : "pt";

  /* The chat widget's script URL + org id are site_settings
   * (chat_widget_src / chat_widget_org, seeded with the live values)
   * — the only source; no stored src means no widget script at all.
   * Priming the content here also seeds the database lookups for the
   * whole render pass below. */
  const content = await loadStore();
  const widgetSrc = content?.siteSettings?.chat_widget_src?.trim();
  const widgetOrg = content?.siteSettings?.chat_widget_org?.trim();
  const widgetUrl = widgetSrc
    ? widgetOrg
      ? `${widgetSrc}?org=${widgetOrg}`
      : widgetSrc
    : null;

  return (
    <html
      lang={lang}
      data-scroll-behavior="smooth"
      className={`${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}

        {/* Marks the document as JS-capable before first paint so the
            scroll-reveal CSS may hide [data-reveal] blocks; without JS
            the class never lands and everything stays visible. */}
        <Script id="reveal-ready" strategy="beforeInteractive">
          {`document.documentElement.classList.add('reveal-ready')`}
        </Script>
        <RevealObserver />
        <LocaleSwitchReset />

        {widgetUrl && <Script src={widgetUrl} strategy="afterInteractive" />}
      </body>
    </html>
  );
}
