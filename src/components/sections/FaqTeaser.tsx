import FaqList from "./FaqList";
import WhatsAppButton from "@/components/WhatsAppButton";
import type { SiteContent } from "@/lib/content";
import { t, tr, whatsAppMessage, type Locale } from "@/lib/i18n";
import { DEFAULT_CONTACT_PHONE } from "@/lib/site";

/**
 * First few FAQs as an accordion teaser: a sticky heading column with
 * the contact block (heading, one line, the teal WhatsApp pill) under
 * a hairline beside the accordion itself (V5). Hides when the CMS
 * carries no FAQs.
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
  // FAQ entries are PT in the CMS; EN reads faq.{i}.question / .answer
  // from the site translations map, the same pattern as homeProcess.
  const faqs = (content.faqs ?? [])
    .filter((f) => f.question.trim() !== "")
    .map((f, i) => ({
      ...f,
      question: tr(locale, f.question, content.translations, `faq.${i}.question`),
      answer: tr(locale, f.answer, content.translations, `faq.${i}.answer`),
    }));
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
          <div className="ow-faq-help">
            <h3>{t(locale, "faq.helpHeading")}</h3>
            <p>{t(locale, "faq.helpLine")}</p>
            <WhatsAppButton
              phone={phone}
              message={whatsAppMessage(locale, "home")}
              placement="faq"
              variant="primary"
            >
              {t(locale, "cta.contact")}
            </WhatsAppButton>
          </div>
        </div>
        <FaqList faqs={faqs.slice(0, limit)} />
      </div>
    </section>
  );
}
