import Image from "next/image";
import PricingSelector from "@/components/PricingSelector";
import { getContentStore } from "@/lib/db";
import { DEFAULT_PRICING_PACKAGES } from "@/lib/pricing";
import {
  DEFAULT_PRICING_NOTE_CONTACT,
  DEFAULT_PRICING_NOTE_HEADING,
  DEFAULT_PRICING_NOTE_TEXT,
} from "@/lib/content";
import { t, type Locale } from "@/lib/i18n";
import { pathFor } from "@/lib/routes";
import { breadcrumbSchema } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";

/**
 * The pricing page body, shared by /precos (PT chrome) and /en/pricing
 * (EN chrome). Package data and the CMS note strings render exactly as
 * stored — only the page chrome is localised.
 */
export default async function PricingView({ locale }: { locale: Locale }) {
  let pricingPackages = DEFAULT_PRICING_PACKAGES;
  let pricingHero = "";
  let pricingNoteHeading = DEFAULT_PRICING_NOTE_HEADING;
  let pricingNoteText = DEFAULT_PRICING_NOTE_TEXT;
  let pricingNoteContact = DEFAULT_PRICING_NOTE_CONTACT;

  try {
    const store = await getContentStore();
    if (store.pricingPackages.length > 0) {
      pricingPackages = store.pricingPackages;
    }
    if (store.pricingHero) pricingHero = store.pricingHero;
    if (store.pricingNoteHeading) pricingNoteHeading = store.pricingNoteHeading;
    if (store.pricingNoteText) pricingNoteText = store.pricingNoteText;
    if (store.pricingNoteContact) pricingNoteContact = store.pricingNoteContact;
  } catch (error) {
    console.warn("[pricing] content store unavailable, using defaults:", error);
  }

  return (
    <main className="content-main">
      <JsonLd
        data={breadcrumbSchema([
          { name: t(locale, "crumb.home"), path: pathFor("home", locale) ?? "/" },
          {
            name: t(locale, "nav.pricing"),
            path: pathFor("precos", locale) ?? "/precos",
          },
        ])}
      />
      <section className="page-hero">
        <span className="page-kicker">{t(locale, "precos.kicker")}</span>
        <h1>{t(locale, "precos.heading")}</h1>
        <p>{t(locale, "precos.intro")}</p>
      </section>
      {pricingHero && (
        <div className="pricing-hero">
          <Image
            src={pricingHero}
            alt="Pricing banner"
            width={1920}
            height={720}
            priority
            unoptimized
            sizes="100vw"
            style={{ width: "100%", height: "auto" }}
          />
        </div>
      )}

      <PricingSelector packages={pricingPackages} />

      <section className="pricing-note">
        <h2>{pricingNoteHeading}</h2>
        <p>{pricingNoteText}</p>
        <p>
          {t(locale, "precos.different")}{" "}
          <a href={`mailto:${pricingNoteContact}`}>{pricingNoteContact}</a>
        </p>
      </section>
    </main>
  );
}
