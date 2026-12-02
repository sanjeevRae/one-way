import Link from "next/link";
import WhatsAppButton from "@/components/WhatsAppButton";
import { ServiceIcon } from "./icons";
import type { SiteContent } from "@/lib/content";
import {
  serviceEn,
  serviceOneLiner,
  t,
  whatsAppMessage,
  type Locale,
} from "@/lib/i18n";
import { pathFor } from "@/lib/routes";
import { DEFAULT_CONTACT_PHONE } from "@/lib/site";

/**
 * The three services as quiet cards — icon, label, one-line summary and
 * an underlined "saiba mais" link to the service's own page — closing
 * with the mid-page quiet CTA (text link, never a filled button).
 * Used on the homepage and again at /servicos.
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
    // EN service pages exist only for slugs with full EN copy; any
    // other service links to its Portuguese page instead of a 404.
    if (locale === "en" && !serviceEn(slug)) {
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
        {withHeading && (
          <div className="ow-section-head">
            <p className="ow-kicker">{t(locale, "nav.services")}</p>
            <h2>{t(locale, "services.heading")}</h2>
          </div>
        )}
        <div className="ow-service-grid">
          {services.map((service) => {
            const href = hrefFor(service.slug ?? "");
            const summary = summaryFor(service);
            return (
              <article className="ow-service-card" key={service.id}>
                <span className="ow-service-glyph" aria-hidden="true">
                  <ServiceIcon name={service.icon} />
                </span>
                <h3>{service.label}</h3>
                {summary && <p>{summary}</p>}
                {href && (
                  <Link href={href} className="ow-quiet-link">
                    {t(locale, "services.learnMore")}
                  </Link>
                )}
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
