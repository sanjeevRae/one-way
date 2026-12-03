import FaqList from "./FaqList";
import WhatsAppButton from "@/components/WhatsAppButton";
import type { SiteContent } from "@/lib/content";
import { t, whatsAppMessage, type Locale } from "@/lib/i18n";
import { DEFAULT_CONTACT_PHONE } from "@/lib/site";

/**
 * First few FAQs as an accordion teaser: a sticky heading column with
 * a quiet WhatsApp prompt beside the accordion itself. Hides when the
 * CMS carries no FAQs.
 */
export default function FaqTeaser({
  content,
  locale,
  limit = 5,
}: {
  content: SiteContent;
  locale: Locale;
  limit?: number;
}) {
  const faqs = (content.faqs ?? []).filter((f) => f.question.trim() !== "");
  if (faqs.length === 0) return null;

  const phone = content.contactPhone?.trim() || DEFAULT_CONTACT_PHONE;

  return (
    <section className="ow-faq">
      <div className="ow-wrap ow-faq-layout" data-reveal>
        <div className="ow-faq-intro">
          <div className="ow-section-head">
            <p className="ow-kicker">{t(locale, "faq.kicker")}</p>
            <h2>{t(locale, "faq.heading")}</h2>
          </div>
          <p className="ow-faq-prompt">
            {t(locale, "faq.prompt")}{" "}
            <WhatsAppButton
              phone={phone}
              message={whatsAppMessage(locale, "home")}
              placement="faq"
              variant="quiet"
            >
              {t(locale, "cta.contact")}
            </WhatsAppButton>
          </p>
        </div>
        <FaqList faqs={faqs.slice(0, limit)} />
      </div>
    </section>
  );
}
