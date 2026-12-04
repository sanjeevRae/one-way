import FaqList from "./FaqList";
import WhatsAppButton from "@/components/WhatsAppButton";
import type { SiteContent } from "@/lib/content";
import { t, tr, whatsAppMessage, type Locale } from "@/lib/i18n";
import { DEFAULT_CONTACT_PHONE } from "@/lib/site";

/**
 * FAQ section, V7 (Untitled UI pattern Meena supplied): a heading row
 * — "Perguntas frequentes" at the left, the teal WhatsApp pill at the
 * right — a grey subline folding in the old help block's meaning, then
 * every FAQ visible at once in an icon grid. No accordion, no sidebar.
 * Hides when the CMS carries no FAQs.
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
      <div className="ow-wrap">
        <div className="ow-faq-head" data-reveal>
          <h2>{t(locale, "faq.heading")}</h2>
          <WhatsAppButton
            phone={phone}
            message={whatsAppMessage(locale, "home")}
            placement="faq"
            variant="primary"
          >
            {t(locale, "cta.contact")}
          </WhatsAppButton>
        </div>
        <p className="ow-faq-subline" data-reveal>
          {t(locale, "faq.subline")}
        </p>
        <FaqList faqs={faqs.slice(0, limit)} />
      </div>
    </section>
  );
}
