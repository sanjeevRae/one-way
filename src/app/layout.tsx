import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { headers } from "next/headers";
import Script from "next/script";
import RevealObserver from "@/components/RevealObserver";
import { LocaleSwitchReset } from "@/components/LocaleSwitchLink";
import { DEFAULT_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo";
import { getContentStore } from "@/lib/db";
import { primeContent } from "@/lib/prime";
import type { SiteContent } from "@/lib/content";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const ROOT_TITLE =
  "One Way Nepal | Websites, chatbots e presença digital para pequenas e médias empresas";
const WIDGET_FALLBACK_URL =
  "https://test.onewaynepal.com/chat-api/widget.js?org=e73e3b3b-220a-4382-81e0-cef2ea63ded5";

/** The store, tolerated absent: metadata and the widget fall back to
 *  the literals above (the pre-Phase-3 behaviour) when it cannot load. */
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
 * CMS conversion Phase 3: the defaults themselves come from the
 * page_seo table ('default' route, PT row — the root default was a
 * PT literal on every page) with the literals as the interim net.
 */
export async function generateMetadata(): Promise<Metadata> {
  const content = await loadStore();
  const seo = content?.pageSeo?.default?.pt;
  const title = seo?.title?.trim() || ROOT_TITLE;
  const description = seo?.description?.trim() || DEFAULT_DESCRIPTION.pt;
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
   * (chat_widget_src / chat_widget_org, seeded with the live values);
   * the literal URL remains only as the interim net. Priming the
   * content here also seeds the DB-first lookups for the whole
   * render pass below. */
  const content = await loadStore();
  const widgetSrc = content?.siteSettings?.chat_widget_src?.trim();
  const widgetOrg = content?.siteSettings?.chat_widget_org?.trim();
  const widgetUrl = widgetSrc
    ? widgetOrg
      ? `${widgetSrc}?org=${widgetOrg}`
      : widgetSrc
    : WIDGET_FALLBACK_URL;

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

        <Script src={widgetUrl} strategy="afterInteractive" />
      </body>
    </html>
  );
}
