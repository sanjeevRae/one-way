import Image from "next/image";
import CompassRose from "@/components/visual/CompassRose";
import WhatsAppButton from "@/components/WhatsAppButton";
import { renderAccents } from "./accents";
import type { SiteContent } from "@/lib/content";
import { t, tr, whatsAppMessage, type Locale } from "@/lib/i18n";
import { DEFAULT_CONTACT_PHONE } from "@/lib/site";

/**
 * Homepage hero, V5: a full-bleed studio photograph in its NATURAL
 * colours — no teal tint or wash anywhere. The type is one compact
 * block at the bottom-left (gold eyebrow, the H1 in Poppins Light at
 * most 48px, a short subline, the stone pill with the teal WhatsApp
 * chip, and a quiet microline) so the photograph stays dominant and
 * the whole block fits the first viewport even at 125% zoom.
 * Bottom-right carries the gold compass cue over the office
 * coordinates (Lalitpur). Copy comes from the CMS hero fields; EN
 * reads the translations map.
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

  return (
    <section className="ow-hero">
      <div className="ow-hero-bg" aria-hidden="true">
        <Image
          src="/images/site/hero-wide.jpg"
          alt=""
          fill
          priority
          unoptimized
          className="ow-hero-img"
        />
        <span className="ow-hero-wash" />
      </div>
      <div className="ow-wrap ow-hero-inner">
        <div className="ow-hero-copy" data-reveal>
          {kicker.trim() && <p className="ow-kicker ow-hero-eyebrow">{kicker}</p>}
          {heading.trim() && <h1 className="ow-hero-title">{renderAccents(heading)}</h1>}
          {outcome.trim() && <p className="ow-hero-outcome">{outcome}</p>}
          <div className="ow-hero-actions">
            <WhatsAppButton
              phone={phone}
              message={whatsAppMessage(locale, "home")}
              placement="hero"
              variant="dark"
              className="ow-hero-cta"
            >
              {t(locale, "cta.contact")}
            </WhatsAppButton>
          </div>
          <p className="ow-hero-micro">{t(locale, "hero.micro")}</p>
        </div>
        <div className="ow-hero-cue" aria-hidden="true">
          <CompassRose size={44} needle="#D9A93B" className="ow-hero-compass" />
          <span className="ow-hero-coords">
            {locale === "pt"
              ? "27.655282° N, 85.316853° L · LALITPUR, NEPAL"
              : "27.655282° N, 85.316853° E · LALITPUR, NEPAL"}
          </span>
        </div>
      </div>
    </section>
  );
}
