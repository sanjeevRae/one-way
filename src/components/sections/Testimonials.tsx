import Image from "next/image";
import type { SiteContent } from "@/lib/content";
import { t, type Locale } from "@/lib/i18n";
import { focalStyle } from "@/lib/imageFocal";

/**
 * Real testimonials only — the section exists solely when the CMS
 * carries at least one (photo optional; name, role and company shown).
 * Sits below NameMeaning, in the client's chosen homepage order.
 */
export default function Testimonials({
  content,
  locale,
}: {
  content: SiteContent;
  locale: Locale;
}) {
  const testimonials = (content.testimonials ?? []).filter(
    (item) => item.quote.trim() !== ""
  );
  if (testimonials.length === 0) return null;

  const [lead, ...rest] = testimonials;

  const renderItem = (item: (typeof testimonials)[number], reveal = false) => (
    <figure
      className="ow-testimonial"
      key={item.id}
      {...(reveal ? { "data-reveal": "small" } : {})}
    >
      <span className="ow-testimonial-mark" aria-hidden="true">
        &ldquo;
      </span>
      <blockquote>{item.quote}</blockquote>
      <figcaption>
        {item.image && (
          <Image
            src={item.image}
            style={focalStyle(item.image)}
            alt={item.name}
            width={52}
            height={52}
            unoptimized
            className="ow-testimonial-photo"
          />
        )}
        <span>
          <strong>{item.name}</strong>
          <small>
            {[item.role, item.company]
              .filter((part) => part && part.trim() !== "")
              .join(" · ")}
          </small>
        </span>
      </figcaption>
    </figure>
  );

  return (
    <section className="ow-testimonials">
      <div className="ow-wrap">
        <div className="ow-section-head" data-reveal>
          <p className="ow-kicker">{t(locale, "testimonials.kicker")}</p>
          <h2>{t(locale, "testimonials.heading")}</h2>
        </div>
        <div className="ow-testimonial-layout">
          <div className="ow-testimonial-lead" data-reveal>{renderItem(lead)}</div>
          {rest.length > 0 && (
            <div className="ow-testimonial-side" data-reveal-group>
              {rest.map((item) => renderItem(item, true))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
