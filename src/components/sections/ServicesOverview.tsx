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
 * The services as a staggered 2×2 editorial gallery (V3): each item is
 * ONE link — a 4:5 photograph, the service's short name, one summary
 * line and a "saiba mais →" text link. All four services get identical
 * structure and size; the second column is offset on desktop and the
 * grid stacks on mobile. Used on the homepage and again at /servicos
 * (where the page head carries the heading, so only the closing line
 * shows there).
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
        <div className="ow-services-head">
          <p className="ow-kicker">{t(locale, "nav.services")}</p>
          {withHeading && <h2>{t(locale, "services.heading")}</h2>}
        </div>
        <div className="ow-services-grid">
          {services.map((service) => {
            const href = hrefFor(service.slug ?? "");
            const summary = summaryFor(service);
            const image = serviceImage(service.slug);
            const card = (
              <>
                {image && (
                  <span className="ow-service-media">
                    <Image
                      src={image}
                      alt=""
                      width={800}
                      height={1000}
                      unoptimized
                      className="ph"
                    />
                  </span>
                )}
                <h3>{service.label}</h3>
                {summary && <p>{summary}</p>}
                <span className="ow-service-more">
                  {t(locale, "services.learnMore")}
                  <span className="ow-arrow" aria-hidden="true">
                    →
                  </span>
                </span>
              </>
            );
            return href ? (
              <Link className="ow-service-card" key={service.id} href={href}>
                {card}
              </Link>
            ) : (
              <article className="ow-service-card" key={service.id}>
                {card}
              </article>
            );
          })}
        </div>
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
    </section>
  );
}
