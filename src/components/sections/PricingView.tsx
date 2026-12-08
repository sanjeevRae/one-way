import Image from "next/image";
import PricingSelector from "@/components/PricingSelector";
import PageHead from "@/components/sections/PageHead";
import { getContentStore } from "@/lib/db";
import {
  DEFAULT_PRICING_PACKAGES,
  pricingFeatureLabel,
  pricingFeatureValue,
  pricingPackageName,
  pricingPlanName,
} from "@/lib/pricing";
import {
  DEFAULT_PRICING_NOTE_CONTACT,
  DEFAULT_PRICING_NOTE_HEADING,
  DEFAULT_PRICING_NOTE_TEXT,
} from "@/lib/content";
import { t, whatsAppMessage, type Locale } from "@/lib/i18n";
import { primeContent } from "@/lib/prime";
import { pathFor } from "@/lib/routes";
import { DEFAULT_CONTACT_PHONE } from "@/lib/site";
import { breadcrumbSchema } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";

/**
 * The pricing page body, shared by /precos (PT chrome) and /en/pricing
 * (EN chrome). Design V3: a light PageHead opens the page and the
 * packages sit on white as hairline-separated blocks. Package data
 * and the CMS note strings render as stored, except the package
 * names, plan tier names and feature strings: those are stored in
 * English and localised code-side for PT (see the helpers in
 * lib/pricing). The pricing model carries no
 * "recommended" flag, so no column is highlighted.
 */
export default async function PricingView({ locale }: { locale: Locale }) {
  let pricingPackages = DEFAULT_PRICING_PACKAGES;
  // The default banner is a text-free stock photo (Pexels 845451,
  // wide crop) — the old artwork had English words baked in. A
  // CMS-set pricingHero (admin panel) still overrides it when present.
  let pricingHero = "/images/site/pricing-banner.jpg";
  let pricingNoteHeading = DEFAULT_PRICING_NOTE_HEADING;
  let pricingNoteText = DEFAULT_PRICING_NOTE_TEXT;
  let pricingNoteContact = DEFAULT_PRICING_NOTE_CONTACT;
  let phone = DEFAULT_CONTACT_PHONE;

  try {
    const store = await getContentStore();
    primeContent(store);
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

  /* Stored package names, plan tier names and feature strings are
   * English (defaults and CMS rows alike); the PT page shows them
   * localised from the stored translation rows / feature texts
   * (pricing_*_translations, pricing_feature_texts), with the code
   * dictionaries in lib/pricing as the interim net. */
  pricingPackages = pricingPackages.map((pkg) => ({
    ...pkg,
    name: pricingPackageName(pkg, locale),
    plans: pkg.plans.map((plan) => ({
      ...plan,
      name: pricingPlanName(plan, locale),
      features: plan.features.map((feature) => ({
        label: pricingFeatureLabel(feature.label, locale),
        value: pricingFeatureValue(feature.value, locale),
      })),
    })),
  }));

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
              height={860}
              priority
              unoptimized
              sizes="100vw"
              style={{ width: "100%", height: "auto" }}
            />
          </div>
        )}

        <PricingSelector
          packages={pricingPackages}
          phone={phone}
          message={whatsAppMessage(locale, "precos")}
          ctaLabel={t(locale, "cta.contact")}
          showAllLabel={t(locale, "precos.showAllFeatures")}
          showLessLabel={t(locale, "precos.showLessFeatures")}
        />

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
