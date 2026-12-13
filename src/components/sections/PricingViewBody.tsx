import Image from "next/image";
import PageHead from "@/components/sections/PageHead";
import type { SiteContent } from "@/lib/content";
import {
  pricingPackageDescription,
  pricingPackageItems,
  pricingPackageName,
  pricingPlanName,
} from "@/lib/pricing";
import { t, type Locale } from "@/lib/i18n";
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
 *
 * Model (2026-12-13 redesign): each pricing package is one simple
 * card. The package name is the card title (English base row,
 * Portuguese from pricing_package_translations) and the package's
 * single plan name is the price line (same translation pairing via
 * pricing_plan_translations), e.g. "from US$ 300" / "a partir de
 * US$ 300". Tiers and feature checklists are gone; the USD note and
 * the closing CTA sentence are ui_strings (precos.usdNote /
 * precos.ctaText) and the CTA number is the pricing_cta_whatsapp
 * site setting, so all of it stays editable in the admin.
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

  const cards = (store.pricingPackages ?? []).map((pkg) => {
    const plan = pkg.plans?.[0];
    return {
      id: pkg.id,
      title: pricingPackageName(pkg, locale),
      description: pricingPackageDescription(pkg, locale),
      items: pricingPackageItems(pkg, locale),
      priceLine: plan ? pricingPlanName(plan, locale) : "",
    };
  });

  /* Missing ui_strings rows render as the key itself (see i18n t());
   * before the pricing SQL runs those keys do not exist yet, so the
   * note and CTA band simply stay hidden instead of showing raw keys. */
  const usdNote = t(locale, "precos.usdNote");
  const ctaText = t(locale, "precos.ctaText");
  const ctaDigits = (
    store.siteSettings?.pricing_cta_whatsapp ||
    store.contactPhone ||
    ""
  ).replace(/\D/g, "");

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
      {pricingSchema(cards, locale) && (
        <JsonLd data={pricingSchema(cards, locale)!} />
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

        <div className="pricing-cards">
          {cards.map((card) => (
            <article className="pricing-card" key={card.id}>
              <h2 className="pricing-card-title">{card.title}</h2>
              {card.description && (
                <p className="pricing-card-desc">{card.description}</p>
              )}
              {card.items.length > 0 && (
                <ul className="pricing-card-items">
                  {card.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
              {card.priceLine && (
                <p className="pricing-card-price">{card.priceLine}</p>
              )}
            </article>
          ))}
        </div>

        {usdNote !== "precos.usdNote" && (
          <p className="pricing-usd-note">{usdNote}</p>
        )}

        {ctaText !== "precos.ctaText" && ctaDigits && (
          <section className="pricing-cta-band" data-reveal>
            <p className="pricing-cta-text">{ctaText}</p>
            <a
              className="pricing-cta-btn"
              href={`https://wa.me/${ctaDigits}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t(locale, "cta.contact")}
            </a>
          </section>
        )}
      </div>
    </main>
  );
}
