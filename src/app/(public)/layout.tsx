import localFont from "next/font/local";
import { headers } from "next/headers";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { t, type Locale } from "@/lib/i18n";
import { getContentStore } from "@/lib/db";
import { primeContent } from "@/lib/prime";

/**
 * Poppins, self-hosted (public/fonts) — the google/fonts repo ships
 * Poppins as static weights, so the plan's 400/500/600/700 + italics are
 * wired as individual files. Applied ONLY to public pages via this
 * route group's wrapper; /admin keeps Inter from the root layout.
 */
const poppins = localFont({
  src: [
    { path: "../../../public/fonts/Poppins-Light.ttf", weight: "300", style: "normal" },
    { path: "../../../public/fonts/Poppins-LightItalic.ttf", weight: "300", style: "italic" },
    { path: "../../../public/fonts/Poppins-Regular.ttf", weight: "400", style: "normal" },
    { path: "../../../public/fonts/Poppins-Medium.ttf", weight: "500", style: "normal" },
    { path: "../../../public/fonts/Poppins-SemiBold.ttf", weight: "600", style: "normal" },
    { path: "../../../public/fonts/Poppins-Bold.ttf", weight: "700", style: "normal" },
    { path: "../../../public/fonts/Poppins-Italic.ttf", weight: "400", style: "italic" },
    { path: "../../../public/fonts/Poppins-SemiBoldItalic.ttf", weight: "600", style: "italic" },
  ],
  variable: "--font-poppins",
  display: "swap",
});

/**
 * Chrome for every public page: shared Header + Footer. /admin and /api
 * live outside this group and are untouched. URLs are unchanged by the
 * group — it only adds this layout. A skip link jumps past the header
 * to the page content; its language follows the x-locale header the
 * proxy stamps from the URL (PT when absent).
 */
export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const requestHeaders = await headers();
  const locale: Locale = requestHeaders.get("x-locale") === "en" ? "en" : "pt";
  /* Prime the database lookups (ui strings, service translations,
   * pricing texts, image slots) from the store before any chrome or
   * page component renders — the store load itself is request-cached,
   * so Header, page and Footer below share it. A store failure is
   * NOT swallowed: with a cold cache the server gate has already
   * answered 503, and with a warm cache getContentStore serves the
   * cached store instead of throwing. */
  primeContent(await getContentStore());
  return (
    <div className={`${poppins.variable} public-shell`}>
      <a href="#main-content" className="ow-skip-link">
        {t(locale, "skip.toContent")}
      </a>
      <Header />
      <div id="main-content" tabIndex={-1} className="ow-main-anchor">
        {children}
      </div>
      <Footer />
    </div>
  );
}
