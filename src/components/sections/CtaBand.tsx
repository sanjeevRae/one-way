import WhatsAppButton from "@/components/WhatsAppButton";
import EmailLink from "./EmailLink";
import type { SiteContent } from "@/lib/content";
import { t, whatsAppMessage, type Locale } from "@/lib/i18n";
import { DEFAULT_CONTACT_PHONE } from "@/lib/site";

/**
 * The closing stage (premium polish): a solid deep-teal band with NO
 * photo background — the same Kathmandu photograph used to close 9+
 * pages and read as repetition. The band keeps each page's own CMS
 * headline + supporting line and the Fale conosco pill, and its field
 * is the footer's own deep teal, so the two run together as one
 * closing stage. `routeKey` names the page in the prefilled message;
 * `message` overrides it for pages that name themselves (e.g. a
 * single service).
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
