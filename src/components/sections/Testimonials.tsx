import Image from "next/image";
import type { SiteContent } from "@/lib/content";
import { t, type Locale } from "@/lib/i18n";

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

  return (
    <section className="ow-testimonials">
      <div className="ow-wrap">
        <div className="ow-section-head">
          <p className="ow-kicker">{t(locale, "testimonials.kicker")}</p>
          <h2>{t(locale, "testimonials.heading")}</h2>
        </div>
        <div className="ow-testimonial-grid">
          {testimonials.map((item) => (
            <figure className="ow-testimonial" key={item.id}>
              <svg
                className="ow-testimonial-mark"
                width="36"
                height="26"
                viewBox="0 0 36 26"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  d="M1 25V13.2C1 6.8 4.4 2.3 11.4 0.8l1.1 3.9C8.9 5.9 7.2 8.2 7 11h5.4v14H1Zm19.6 0V13.2c0-6.4 3.4-10.9 10.4-12.4l1.1 3.9c-3.6 1.2-5.3 3.5-5.5 6.3h5.4v14H20.6Z"
                  fill="#007967"
                />
              </svg>
              <blockquote>{item.quote}</blockquote>
              <figcaption>
                {item.image && (
                  <Image
                    src={item.image}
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
          ))}
        </div>
      </div>
    </section>
  );
}
