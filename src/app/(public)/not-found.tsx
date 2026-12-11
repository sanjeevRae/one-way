import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { getContentStore } from "@/lib/db";
import WhatsAppButton from "@/components/WhatsAppButton";
import CompassRose from "@/components/visual/CompassRose";
import { t, whatsAppMessage, type Locale } from "@/lib/i18n";
import { primeContent } from "@/lib/prime";
import { pathFor } from "@/lib/routes";

/**
 * The 404 speaks ONE language: the one the missing URL was in. The
 * proxy stamps x-locale from the path (/en/… → English, everything
 * else Portuguese, the site default), the same signal the header,
 * footer and <html lang> already follow — so chrome, toggle and page
 * copy always agree.
 */
async function requestLocale(): Promise<Locale> {
  const requestHeaders = await headers();
  return requestHeaders.get("x-locale") === "en" ? "en" : "pt";
}

/** Error pages stay out of the index; the title follows the locale. */
export async function generateMetadata(): Promise<Metadata> {
  const locale = await requestLocale();
  let title = "404";
  try {
    primeContent(await getContentStore());
    title = t(locale, "notfound.title");
  } catch {
    /* Store unavailable: the page render below faces the same wall
     * the rest of the site does; metadata keeps its plain fallback. */
  }
  return {
    title,
    robots: { index: false, follow: false },
  };
}

/**
 * Localized 404 for the public site, in the name band's language:
 * deep-teal stage, gold compass cropped at the right edge, oversized
 * numerals, one heading, one sentence, and clear ways out — the gold
 * WhatsApp pill (the footer's CTA pattern) plus home, services and
 * pricing. Every line of copy comes from ui_strings (notfound.* and
 * nav.* keys, both locales already seeded).
 */
export default async function NotFound() {
  const locale = await requestLocale();
  const content = await getContentStore();
  primeContent(content);
  const phone = content.contactPhone?.trim() || "";

  return (
    <main className="ow-404">
      <CompassRose size={640} needle="#D9A93B" className="ow-404-compass" />
      <div className="ow-wrap ow-404-inner">
        <p className="ow-404-code" aria-hidden="true">
          4<span>0</span>4
        </p>
        <span className="ow-404-rule" aria-hidden="true" />
        <h1 className="ow-404-title">{t(locale, "notfound.title")}</h1>
        <p className="ow-404-lede">{t(locale, "notfound.lede")}</p>
        <div className="ow-404-actions">
          <WhatsAppButton
            phone={phone}
            message={whatsAppMessage(locale, "home")}
            placement="not-found"
            variant="dark"
            className="ow-404-cta"
          >
            {t(locale, "notfound.whatsapp")}
          </WhatsAppButton>
          <nav className="ow-404-links" aria-label={t(locale, "nav.home")}>
            <Link href={pathFor("home", locale) ?? "/"}>
              {t(locale, "notfound.backHome")}
            </Link>
            <Link href={pathFor("servicos", locale) ?? "/servicos"}>
              {t(locale, "nav.services")}
            </Link>
            <Link href={pathFor("precos", locale) ?? "/precos"}>
              {t(locale, "nav.pricing")}
            </Link>
          </nav>
        </div>
      </div>
    </main>
  );
}
