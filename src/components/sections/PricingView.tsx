import Image from "next/image";
import PricingSelector from "@/components/PricingSelector";
import WhatsAppButton from "@/components/WhatsAppButton";
import PageHead from "@/components/sections/PageHead";
import { getContentStore } from "@/lib/db";
import { DEFAULT_PRICING_PACKAGES } from "@/lib/pricing";
import {
  DEFAULT_PRICING_NOTE_CONTACT,
  DEFAULT_PRICING_NOTE_HEADING,
  DEFAULT_PRICING_NOTE_TEXT,
} from "@/lib/content";
import { t, whatsAppMessage, type Locale } from "@/lib/i18n";
import { pathFor } from "@/lib/routes";
import { DEFAULT_CONTACT_PHONE } from "@/lib/site";
import { breadcrumbSchema } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";

/**
 * The pricing page body, shared by /precos (PT chrome) and /en/pricing
 * (EN chrome). Design V3: a light PageHead opens the page and the
 * packages sit on white as hairline-separated blocks. Package data
 * and the CMS note strings render exactly as stored — only the page
 * chrome is localised. The pricing model carries no "recommended"
 * flag, so no column is highlighted.
 */
export default async function PricingView({ locale }: { locale: Locale }) {
  let pricingPackages = DEFAULT_PRICING_PACKAGES;
  // The owner's supplied banner ships as the default; a CMS-set
  // pricingHero (admin panel) still overrides it when present.
  let pricingHero = "/images/site/pricing-banner.jpg";
  let pricingNoteHeading = DEFAULT_PRICING_NOTE_HEADING;
  let pricingNoteText = DEFAULT_PRICING_NOTE_TEXT;
  let pricingNoteContact = DEFAULT_PRICING_NOTE_CONTACT;
  let phone = DEFAULT_CONTACT_PHONE;

  try {
    const store = await getContentStore();
    if (store.pricingPackages.length > 0) {
      pricingPackages = store.pricingPackages;
    }
    if (store.pricingHero) pricingHero = store.pricingHero;
    if (store.pricingNoteHeading) pricingNoteHeading = store.pricingNoteHeading;
    if (store.pricingNoteText) pricingNoteText = store.pricingNoteText;
    if (store.pricingNoteContact) pricingNoteContact = store.pricingNoteContact;
    if (store.contactPhone?.trim()) phone = store.contactPhone.trim();
  } catch (error) {
    console.warn("[pricing] content store unavailable, using defaults:", error);
  }

  return (
    <main className="ow-pricing-main">
      <JsonLd
        data={breadcrumbSchema([
          { name: t(locale, "crumb.home"), path: pathFor("home", locale) ?? "/" },
          {
            name: t(locale, "nav.pricing"),
            path: pathFor("precos", locale) ?? "/precos",
          },
        ])}
      />
      <PageHead
        eyebrow={t(locale, "precos.kicker")}
        title={t(locale, "precos.heading")}
        intro={t(locale, "precos.intro")}
      />
      <div className="ow-pricing-inner">
        {pricingHero && (
          <div className="pricing-hero">
            <Image
              src={pricingHero}
              alt="Pricing banner"
              width={1920}
              height={640}
              priority
              unoptimized
              sizes="100vw"
              style={{ width: "100%", height: "auto" }}
            />
          </div>
        )}

        <div className="ow-pricing-layout">
          <aside className="ow-pricing-help" data-reveal>
            <h2>{t(locale, "services.notSure")}</h2>
            <p>{t(locale, "faq.helpLine")}</p>
            <WhatsAppButton
              phone={phone}
              message={whatsAppMessage(locale, "precos")}
              placement="pricing-help"
              variant="primary"
            >
              {t(locale, "nav.talkToUs")}
            </WhatsAppButton>
          </aside>
          <div className="ow-pricing-plans">
            <PricingSelector
              packages={pricingPackages}
              phone={phone}
              message={whatsAppMessage(locale, "precos")}
              ctaLabel={t(locale, "cta.contact")}
            />
          </div>
        </div>

        <section className="pricing-note" data-reveal>
          <h2>{pricingNoteHeading}</h2>
          <p>{pricingNoteText}</p>
          <p>
            {t(locale, "precos.different")}{" "}
            <a href={`mailto:${pricingNoteContact}`}>{pricingNoteContact}</a>
          </p>
        </section>
      </div>
    </main>
  );
}
