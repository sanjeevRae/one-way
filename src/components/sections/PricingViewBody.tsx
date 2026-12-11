import Image from "next/image";
import PricingSelector from "@/components/PricingSelector";
import PageHead from "@/components/sections/PageHead";
import type { SiteContent } from "@/lib/content";
import {
  pricingFeatureLabel,
  pricingFeatureValue,
  pricingPackageName,
  pricingPlanName,
} from "@/lib/pricing";
import { t, whatsAppMessage, type Locale } from "@/lib/i18n";
import { primeContent } from "@/lib/prime";
import { pathFor } from "@/lib/routes";
import { breadcrumbSchema, pricingSchema } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";

/**
 * The pricing page body, rendered synchronously from a content store.
 * Kept in its own module (no server-only imports) so the admin live
 * preview can render the very same markup from the admin's unsaved
 * draft store; the public page goes through PricingView, which
 * self-fetches the store and delegates here.
 */
export function PricingViewBody({
  locale,
  store,
}: {
  locale: Locale;
  store: SiteContent;
}) {
  primeContent(store);
  const pricingHero = store.pricingHero;
  const pricingNoteHeading = store.pricingNoteHeading;
  const pricingNoteText = store.pricingNoteText;
  const pricingNoteContact = store.pricingNoteContact;
  const phone = store.contactPhone?.trim() || "";

  /* Stored package names, plan tier names and feature strings are
   * English (CMS rows); the PT page shows them localised from the
   * stored translation rows / feature texts
   * (pricing_*_translations, pricing_feature_texts). */
  let pricingPackages = store.pricingPackages.map((pkg) => ({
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
      {pricingSchema(pricingPackages, locale) && (
        <JsonLd data={pricingSchema(pricingPackages, locale)!} />
      )}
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
