import Image from "next/image";
import Link from "next/link";
import WhatsAppButton from "@/components/WhatsAppButton";
import { renderAccents } from "./accents";
import type { SiteContent } from "@/lib/content";
import { t, tr, whatsAppMessage, type Locale } from "@/lib/i18n";
import { pathFor } from "@/lib/routes";
import { DEFAULT_CONTACT_PHONE } from "@/lib/site";

/**
 * Homepage hero, V3 (Selah direction): white canvas, a grey small-caps
 * kicker, the H1 in ink with italic accent words in the SAME ink
 * colour, one outcome line, the teal-pill WhatsApp CTA and a quiet ink
 * link — then a full-width photograph (16:8) with a small grey caption.
 * Copy comes from the CMS hero fields; EN reads the translations map.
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
      <div className="ow-wrap">
        <div className="ow-hero-copy">
          {kicker.trim() && <p className="ow-kicker">{kicker}</p>}
          {heading.trim() && <h1 className="ow-hero-title">{renderAccents(heading)}</h1>}
          {outcome.trim() && <p className="ow-hero-outcome">{outcome}</p>}
          <div className="ow-hero-actions">
            <WhatsAppButton
              phone={phone}
              message={whatsAppMessage(locale, "home")}
              placement="hero"
              variant="primary"
            >
              {t(locale, "cta.contact")}
            </WhatsAppButton>
            {workHref && (
              <Link href={workHref} className="ow-quiet-link">
                {t(locale, "hero.seeWork")}
              </Link>
            )}
          </div>
        </div>
        <figure className="ow-hero-media">
          <Image
            src="/images/site/hero.jpg"
            alt=""
            width={1600}
            height={800}
            priority
            unoptimized
            className="ph"
          />
          <figcaption>{t(locale, "hero.caption")}</figcaption>
        </figure>
      </div>
    </section>
  );
}
