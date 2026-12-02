import Link from "next/link";
import WhatsAppButton from "@/components/WhatsAppButton";
import type { SiteContent } from "@/lib/content";
import {
  serviceEn,
  serviceEnSlug,
  serviceOneLiner,
  t,
  whatsAppMessage,
  type Locale,
} from "@/lib/i18n";
import { pathFor } from "@/lib/routes";
import { DEFAULT_CONTACT_PHONE } from "@/lib/site";

/**
 * The services as architectural spec rows on stone: a sticky intro
 * column (index eyebrow, heading, the quiet "not sure where to start"
 * WhatsApp link) beside full-width hairline-ruled rows — index number,
 * label tag, page title, summary and a "saiba mais →" link; on hover a
 * row turns white and grows a 4px teal bar on its left edge. Renders
 * however many services the CMS returns. Used on the homepage and
 * again at /servicos (where the page head carries the heading, so the
 * intro column keeps only the eyebrow and closing link).
 */
export default function ServicesOverview({
  content,
  locale,
  withHeading = true,
}: {
  content: SiteContent;
  locale: Locale;
  withHeading?: boolean;
}) {
  const services = content.services ?? [];
  if (services.length === 0) return null;

  const phone = content.contactPhone?.trim() || DEFAULT_CONTACT_PHONE;

  const hrefFor = (slug: string): string | null => {
    // EN service pages exist only for slugs with full EN copy, under
    // their (sometimes localised) EN slug; any other service links to
    // its Portuguese page instead of a 404.
    if (locale === "en") {
      const enSlug = serviceEnSlug(slug);
      if (enSlug) return pathFor("service", "en", { slug: enSlug });
      return pathFor("service", "pt", { slug });
    }
    return pathFor("service", locale, { slug });
  };

  const titleFor = (service: (typeof services)[number]): string => {
    if (locale === "en") {
      const en = serviceEn(service.slug ?? "");
      if (en) return en.pageTitle;
    }
    return service.pageTitle?.trim() || service.label;
  };

  const summaryFor = (service: (typeof services)[number]): string => {
    if (locale === "en") {
      const en = serviceEn(service.slug ?? "");
      if (en) return en.summary;
    }
    return service.summary?.trim() || serviceOneLiner(locale, service);
  };

  return (
    <section className="ow-services" id="servicos">
      <div className="ow-wrap ow-services-layout">
        <div className="ow-services-intro">
          <p className="ow-kicker">{`01 // ${t(locale, "nav.services")}`}</p>
          {withHeading && <h2>{t(locale, "services.heading")}</h2>}
          <p className="ow-services-closing">
            {t(locale, "services.notSure")}{" "}
            <WhatsAppButton
              phone={phone}
              message={whatsAppMessage(locale, "servicos")}
              placement="services"
              variant="quiet"
            >
              {t(locale, "cta.contact")}
            </WhatsAppButton>
          </p>
        </div>
        <div className="ow-service-rows">
          {services.map((service, i) => {
            const href = hrefFor(service.slug ?? "");
            const summary = summaryFor(service);
            return (
              <article className="ow-service-row" key={service.id}>
                <div className="ow-service-row-meta">
                  <span className="ow-service-index" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="ow-service-tag">{service.label}</span>
                </div>
                <div className="ow-service-row-main">
                  <h3>{titleFor(service)}</h3>
                  <div className="ow-service-row-side">
                    {summary && <p>{summary}</p>}
                    {href && (
                      <Link href={href} className="ow-service-more">
                        {t(locale, "services.learnMore")}
                        <span className="ow-arrow" aria-hidden="true">
                          →
                        </span>
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
