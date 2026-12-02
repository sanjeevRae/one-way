import WhatsAppButton from "@/components/WhatsAppButton";
import CompassRose from "@/components/visual/CompassRose";
import EmailLink from "./EmailLink";
import type { SiteContent } from "@/lib/content";
import { t, whatsAppMessage, type Locale } from "@/lib/i18n";
import { DEFAULT_CONTACT_PHONE } from "@/lib/site";

/**
 * The final CTA band on abyssal teal, a cropped compass rose behind
 * the white headline: the white-pill WhatsApp button plus the quiet
 * mint email link that opens the slide-over. `routeKey` names the page
 * in the prefilled message; `message` overrides it for pages that name
 * themselves (e.g. a single service).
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
      <CompassRose size={520} className="ow-cta-rose" />
      <div className="ow-wrap ow-cta-inner">
        <h2>{t(locale, "cta.bandHeading")}</h2>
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
