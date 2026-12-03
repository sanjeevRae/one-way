import Image from "next/image";
import WhatsAppButton from "@/components/WhatsAppButton";
import EmailLink from "./EmailLink";
import type { SiteContent } from "@/lib/content";
import { t, whatsAppMessage, type Locale } from "@/lib/i18n";
import { DEFAULT_CONTACT_PHONE } from "@/lib/site";

/**
 * The final CTA band (V4): a second full-bleed photograph — the
 * Swayambhu dusk shot — under the hero's deep-teal wash recipe, fading
 * into deep teal at the bottom so it runs into the footer. A 64px gold
 * rule sits above the Poppins Light headline; the stone pill carries
 * the action, with the quiet email link beside it. `routeKey` names
 * the page in the prefilled message; `message` overrides it for pages
 * that name themselves (e.g. a single service).
 */
export default function CtaBand({
  content,
  locale,
  routeKey = "home",
  message,
  placement = "final",
}: {
  content: SiteContent;
  locale: Locale;
  routeKey?: string;
  message?: string;
  placement?: string;
}) {
  const phone = content.contactPhone?.trim() || DEFAULT_CONTACT_PHONE;
  return (
    <section className="ow-cta-band">
      <div className="ow-cta-bg" aria-hidden="true">
        <Image
          src="/images/site/about-kathmandu.jpg"
          alt=""
          fill
          unoptimized
          className="ow-cta-img"
        />
        <span className="ow-cta-wash" />
      </div>
      <div className="ow-wrap ow-cta-inner" data-reveal>
        <span className="ow-cta-rule" aria-hidden="true" />
        <h2>{t(locale, "cta.bandHeading")}</h2>
        <p className="ow-cta-line">{t(locale, "cta.bandLine")}</p>
        <div className="ow-cta-actions">
          <WhatsAppButton
            phone={phone}
            message={message ?? whatsAppMessage(locale, routeKey)}
            placement={placement}
            variant="dark"
          >
            {t(locale, "cta.contact")}
          </WhatsAppButton>
          <EmailLink label={t(locale, "cta.emailQuiet")} />
        </div>
      </div>
    </section>
  );
}
