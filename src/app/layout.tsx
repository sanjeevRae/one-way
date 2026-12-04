import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { headers } from "next/headers";
import Script from "next/script";
import RevealObserver from "@/components/RevealObserver";
import { LocaleSwitchReset } from "@/components/LocaleSwitchLink";
import { DEFAULT_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

/**
 * Site-wide defaults (Slice D): Portuguese is the default locale, so
 * the root title/description/OG are PT; every public page overrides
 * them with its own locale-aware generateMetadata (src/lib/seo.ts).
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title:
    "One Way Nepal | Websites, chatbots e presença digital para pequenas e médias empresas",
  description: DEFAULT_DESCRIPTION.pt,
  openGraph: {
    title:
      "One Way Nepal | Websites, chatbots e presença digital para pequenas e médias empresas",
    description: DEFAULT_DESCRIPTION.pt,
    url: "/",
    siteName: SITE_NAME,
    locale: "pt_BR",
    type: "website",
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Locale comes from the x-locale header the proxy stamps from the
  // /en URL prefix; absent (admin, API-adjacent renders) it stays PT,
  // the site's default. The SetLang client component on EN pages
  // remains as a belt-and-braces fallback.
  const requestHeaders = await headers();
  const lang = requestHeaders.get("x-locale") === "en" ? "en" : "pt";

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

        <Script
          src="https://test.onewaynepal.com/chat-api/widget.js?org=e73e3b3b-220a-4382-81e0-cef2ea63ded5"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
