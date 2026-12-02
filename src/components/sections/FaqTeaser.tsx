import FaqList from "./FaqList";
import type { SiteContent } from "@/lib/content";
import { t, type Locale } from "@/lib/i18n";

/** First few FAQs as a quiet accordion teaser. Hides when empty. */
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

  return (
    <section className="ow-faq">
      <div className="ow-wrap">
        <div className="ow-section-head">
          <p className="ow-kicker">{t(locale, "faq.kicker")}</p>
          <h2>{t(locale, "faq.heading")}</h2>
        </div>
        <FaqList faqs={faqs.slice(0, limit)} />
      </div>
    </section>
  );
}
