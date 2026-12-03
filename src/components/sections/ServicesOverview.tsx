import Image from "next/image";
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
import { serviceImage } from "@/lib/serviceImages";
import { DEFAULT_CONTACT_PHONE } from "@/lib/site";

/**
 * The services as ONE continuous full-bleed photo strip (V4): four
 * equal panels edge to edge, each a graded photograph under a bottom
 * deep-teal wash with the service name in Poppins Light and a one-line
 * descriptor. The strip's one gold element is a 1px hairline that sits
 * IN FLOW at the top of each panel's bottom text block — because the
 * blocks are bottom-anchored with equal min-heights, the four rules
 * align into one continuous line across the strip and can never strike
 * through a title. On mobile the strip becomes a horizontal scroll-snap
 * row with an ink progress line underneath. Used on the homepage and
 * again at /servicos (where the page head carries the heading, so only
 * the closing line shows there). The closing line carries the mid-page
 * "Fale conosco" pill (the client's one CTA, repeated mid-page).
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

  const summaryFor = (service: (typeof services)[number]): string => {
    if (locale === "en") {
      const en = serviceEn(service.slug ?? "");
      if (en) return en.summary;
    }
    return service.summary?.trim() || serviceOneLiner(locale, service);
  };

  return (
    <section className="ow-services" id="servicos">
      <div className="ow-wrap">
        <div className="ow-services-head" data-reveal>
          <div className="ow-services-head-main">
            <p className="ow-kicker">{t(locale, "nav.services")}</p>
            {withHeading && <h2>{t(locale, "services.heading")}</h2>}
          </div>
          {withHeading && (
            <p className="ow-services-intro">{t(locale, "servicos.intro")}</p>
          )}
        </div>
      </div>
      <div className="ow-services-strip">
        {services.map((service, i) => {
          const href = hrefFor(service.slug ?? "");
          const summary = summaryFor(service);
          const image = serviceImage(service.slug);
          const panel = (
            <>
              {image && (
                <Image
                  src={image}
                  alt=""
                  fill
                  unoptimized
                  className="ow-service-panel-img"
                />
              )}
              <span className="ow-service-panel-wash" aria-hidden="true" />
              <span className="ow-service-panel-body">
                <span className="ow-service-panel-rule" aria-hidden="true" />
                <span className="ow-service-panel-title">{service.label}</span>
                {summary && (
                  <span className="ow-service-panel-desc">{summary}</span>
                )}
                <span className="ow-service-more">
                  {t(locale, "services.learnMore")}
                  <span className="ow-arrow" aria-hidden="true">
                    →
                  </span>
                </span>
              </span>
            </>
          );
          const revealProps = {
            "data-reveal": true,
            style: { transitionDelay: `${i * 90}ms` },
          } as const;
          return href ? (
            <Link className="ow-service-panel" key={service.id} href={href} {...revealProps}>
              {panel}
            </Link>
          ) : (
            <article className="ow-service-panel" key={service.id} {...revealProps}>
              {panel}
            </article>
          );
        })}
      </div>
      <div className="ow-wrap">
        <p className="ow-services-closing">
          {t(locale, "services.notSure")}{" "}
          <WhatsAppButton
            phone={phone}
            message={whatsAppMessage(locale, "servicos")}
            placement="services"
            variant="primary"
          >
            {t(locale, "cta.contact")}
          </WhatsAppButton>
        </p>
      </div>
    </section>
  );
}
