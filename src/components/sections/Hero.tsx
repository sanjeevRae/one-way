import Link from "next/link";
import WhatsAppButton from "@/components/WhatsAppButton";
import HeroComposition from "@/components/visual/HeroComposition";
import { renderAccents } from "./accents";
import type { SiteContent } from "@/lib/content";
import { t, tr, whatsAppMessage, type Locale } from "@/lib/i18n";
import { pathFor } from "@/lib/routes";
import { DEFAULT_CONTACT_PHONE } from "@/lib/site";

/**
 * Homepage hero on a full deep-teal field: kicker, accent-rendered H1
 * (accent words in mint italic), one outcome line, the white-pill
 * WhatsApp CTA and a quiet mint link to the work — with the layered
 * CSS/SVG product composition filling the right column. Copy comes
 * from the CMS hero fields; EN reads the translations map.
 */
export default function Hero({
  content,
  locale,
}: {
  content: SiteContent;
  locale: Locale;
}) {
  const kicker = tr(locale, content.heroKicker, content.translations, "heroKicker");
  const heading = tr(locale, content.heroHeading, content.translations, "heroHeading");
  const outcome = tr(locale, content.heroOutcome, content.translations, "heroOutcome");
  if (!heading.trim() && !outcome.trim()) return null;

  const phone = content.contactPhone?.trim() || DEFAULT_CONTACT_PHONE;
  const workHref = pathFor("trabalhos", locale);

  return (
    <section className="ow-hero">
      <div className="ow-wrap ow-hero-grid">
        <div className="ow-hero-copy">
          {kicker.trim() && <p className="ow-kicker">{kicker}</p>}
          {heading.trim() && <h1 className="ow-hero-title">{renderAccents(heading)}</h1>}
          {outcome.trim() && <p className="ow-hero-outcome">{outcome}</p>}
          <div className="ow-hero-actions">
            <WhatsAppButton
              phone={phone}
              message={whatsAppMessage(locale, "home")}
              placement="hero"
              variant="dark"
            >
              {t(locale, "cta.contact")}
            </WhatsAppButton>
            {workHref && (
              <Link href={workHref} className="ow-quiet-link-dark">
                {t(locale, "hero.seeWork")}
              </Link>
            )}
          </div>
        </div>
        <HeroComposition locale={locale} />
      </div>
    </section>
  );
}
