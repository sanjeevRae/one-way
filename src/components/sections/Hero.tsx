import Image from "next/image";
import CompassRose from "@/components/visual/CompassRose";
import WhatsAppButton from "@/components/WhatsAppButton";
import { renderAccents } from "./accents";
import type { SiteContent } from "@/lib/content";
import { t, tr, whatsAppMessage, type Locale } from "@/lib/i18n";
import { primeContent } from "@/lib/prime";
import { focalStyle } from "@/lib/imageFocal";

/**
 * Homepage hero, V5: a full-bleed studio photograph in its NATURAL
 * colours — no teal tint or wash anywhere. The type is one compact
 * block at the bottom-left (gold eyebrow, the H1 in Poppins Light at
 * most 48px, a short subline, and the stone pill with the teal
 * WhatsApp chip as the block's last element) so the photograph stays dominant and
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
  primeContent(content);
  const kicker = tr(locale, content.heroKicker, content.translations, "heroKicker");
  const heading = tr(locale, content.heroHeading, content.translations, "heroHeading");
  const outcome = tr(locale, content.heroOutcome, content.translations, "heroOutcome");
  if (!heading.trim() && !outcome.trim()) return null;

  const phone = content.contactPhone?.trim() || "";

  /* The hero photographs are data only: the img_hero_desktop /
   * img_hero_mobile settings slots first, then the Branding
   * hero-image upload (heroImage). An unset slot renders no
   * photograph — there is no code-side path. */
  const settings = content.siteSettings ?? {};
  const heroDesktop =
    settings.img_hero_desktop?.trim() || content.heroImage?.trim() || "";
  const heroMobile = settings.img_hero_mobile?.trim() || "";

  return (
    <section className="ow-hero">
      <div className="ow-hero-bg" aria-hidden="true">
        {heroDesktop && (
          <Image
            src={heroDesktop}
            style={focalStyle(heroDesktop)}
            alt=""
            fill
            priority
            unoptimized
            className="ow-hero-img ow-hero-img-desktop"
          />
        )}
        {/* Portrait photograph for phones (AI-panel spec 2026-12-08):
            the wide desktop frame centre-crops its people out of a
            tall viewport, so below 768px this dedicated portrait
            frame (faces in the upper half) takes over; CSS swaps
            which of the two renders. */}
        {heroMobile && (
          <Image
            src={heroMobile}
            style={focalStyle(heroMobile)}
            alt=""
            fill
            priority
            unoptimized
            className="ow-hero-img ow-hero-img-mobile"
          />
        )}
        <span className="ow-hero-wash" />
      </div>
      <div className="ow-wrap ow-hero-inner">
        <div className="ow-hero-copy">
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
        </div>
        <div className="ow-hero-cue" aria-hidden="true">
          <CompassRose size={44} needle="#D9A93B" className="ow-hero-compass" />
          <span className="ow-hero-coords">{t(locale, "hero.coords")}</span>
        </div>
      </div>
    </section>
  );
}
