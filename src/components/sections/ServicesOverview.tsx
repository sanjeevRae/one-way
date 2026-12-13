import Image from "next/image";
import Link from "next/link";
import ScrollSpy from "@/components/ScrollSpy";
import ServicesMobileTabs from "./ServicesMobileTabs";
import WhatsAppButton from "@/components/WhatsAppButton";
import type { SiteContent } from "@/lib/content";
import {
  serviceEn,
  serviceEnSlug,
  serviceLabel,
  serviceOneLiner,
  servicePairings,
  t,
  whatsAppMessage,
  type Locale,
} from "@/lib/i18n";
import { primeContent } from "@/lib/prime";
import { pathFor } from "@/lib/routes";
import { serviceAudienceImage, serviceImage } from "@/lib/serviceImages";
import { focalPosition, focalStyle } from "@/lib/imageFocal";

/**
 * The services in two layouts over the same graded photo panels.
 *
 * "strip" (homepage): ONE continuous full-bleed photo strip — four
 * equal panels edge to edge, each a graded photograph under a bottom
 * deep-teal wash with the service name in Poppins Light and a
 * one-line descriptor. The strip's one gold element is a 1px hairline
 * that sits IN FLOW at the top of each panel's bottom text block —
 * because the blocks are bottom-anchored with equal min-heights, the
 * four rules align into one continuous line across the strip and can
 * never strike through a title. On phones (below 768px) the strip is
 * replaced by ServicesMobileTabs — a one-row tab bar over a single
 * full-width card — because the scroll-snap row's peeked panel read
 * as clipped; the strip itself serves ≥768px unchanged.
 *
 * "index" (/servicos): the same panels stacked as full sections in a
 * sticky-split layout — a left index (01–04 + names, anchor links)
 * sticks on desktop while the sections scroll, and a ScrollSpy marks
 * the in-view service active (teal + gold underline). On mobile the
 * index becomes a horizontal chip row above the sections.
 *
 * Both layouts close with the line that carries the mid-page "Fale
 * conosco" pill (the client's one CTA, repeated mid-page).
 */
export default function ServicesOverview({
  content,
  locale,
  withHeading = true,
  variant = "strip",
}: {
  content: SiteContent;
  locale: Locale;
  withHeading?: boolean;
  variant?: "strip" | "index";
}) {
  primeContent(content);
  const services = content.services ?? [];
  if (services.length === 0) return null;

  const phone = content.contactPhone?.trim() || "";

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

  const panelInner = (service: (typeof services)[number]) => {
    const summary = summaryFor(service);
    /* Homepage strip keeps the service photographs; the overview
     * page's panels use the audience photographs instead, so the
     * service-*.jpg set is not repeated a third time (premium
     * polish). */
    const image =
      variant === "index"
        ? serviceAudienceImage(service.slug) ?? serviceImage(service.slug)
        : serviceImage(service.slug);
    return (
      <>
        {image && (
          <Image
            src={image}
            style={focalStyle(image)}
            alt=""
            fill
            unoptimized
            className="ow-service-panel-img"
          />
        )}
        <span className="ow-service-panel-wash" aria-hidden="true" />
        <span className="ow-service-panel-body">
          <span className="ow-service-panel-rule" aria-hidden="true" />
          <span className="ow-service-panel-title">{serviceLabel(locale, service)}</span>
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
  };

  const closing = (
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
  );

  const head = (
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
  );

  const fitLineFor = (service: (typeof services)[number]): string => {
    if (locale === "en") {
      const en = serviceEn(service.slug ?? "");
      if (en) return en.fitLine;
    }
    return service.fitLine?.trim() ?? "";
  };

  const fitRows = services
    .map((service) => ({ service, line: fitLineFor(service), href: hrefFor(service.slug ?? "") }))
    .filter((row) => row.line !== "" && row.href);

  const fitSection = fitRows.length > 0 && (
    <div className="ow-wrap">
      <section className="ow-fit">
        <h2 data-reveal>{t(locale, "servicos.fitHeading")}</h2>
        <ul className="ow-fit-list" data-reveal-group>
          {fitRows.map(({ service, line, href }) => (
            <li key={service.id} data-reveal="small">
              <Link className="ow-fit-row" href={href ?? "#"}>
                <span className="ow-fit-line">&ldquo;{line}&rdquo;</span>
                <span className="ow-fit-target">
                  {serviceLabel(locale, service)}
                  <span className="ow-arrow" aria-hidden="true">
                    →
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="ow-pairings">
        <h2 data-reveal>{t(locale, "servicos.pairHeading")}</h2>
        <ul className="ow-pairings-list" data-reveal-group>
          {servicePairings(locale).map((line) => (
            <li data-reveal="small" key={line}>
              {line}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );

  if (variant === "index") {
    return (
      <section className="ow-services ow-services--index" id="servicos">
        {head}
        <div className="ow-wrap">
          <div className="ow-services-layout">
            <aside className="ow-services-index" aria-label={t(locale, "nav.services")}>
              <ol className="ow-services-index-list">
                {services.map((service, i) => {
                  const id = `service-${service.slug ?? service.id}`;
                  return (
                    <li key={service.id}>
                      <a href={`#${id}`} data-spy-target={id}>
                        <span className="ow-services-index-num" aria-hidden="true">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        {serviceLabel(locale, service)}
                      </a>
                    </li>
                  );
                })}
              </ol>
            </aside>
            <div className="ow-services-sections">
              {services.map((service) => {
                const href = hrefFor(service.slug ?? "");
                const id = `service-${service.slug ?? service.id}`;
                return (
                  <div
                    className="ow-service-section"
                    id={id}
                    key={service.id}
                    data-spy={id}
                  >
                    {href ? (
                      <Link
                        className="ow-service-panel ow-service-panel--block"
                        href={href}
                        data-reveal="fade"
                      >
                        {panelInner(service)}
                      </Link>
                    ) : (
                      <article
                        className="ow-service-panel ow-service-panel--block"
                        data-reveal="fade"
                      >
                        {panelInner(service)}
                      </article>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        {fitSection}
        {closing}
        <ScrollSpy />
      </section>
    );
  }

  /* Phones get a tab switcher over a single full-width card instead of
   * the strip (CSS below 768px shows it and hides the strip; the strip
   * markup and its ≥768px rendering are unchanged). */
  const mobileItems = services.map((service) => ({
    id: service.id,
    label: serviceLabel(locale, service),
    summary: summaryFor(service),
    href: hrefFor(service.slug ?? ""),
    image: serviceImage(service.slug),
    objectPosition: focalPosition(serviceImage(service.slug)),
    learnMore: t(locale, "services.learnMore"),
  }));

  return (
    <section className="ow-services" id="servicos">
      {head}
      <ServicesMobileTabs
        items={mobileItems}
        ariaLabel={t(locale, "nav.services")}
      />
      <div className="ow-services-strip" data-reveal-group>
        {services.map((service) => {
          const href = hrefFor(service.slug ?? "");
          const revealProps = {
            "data-reveal": "fade",
          } as const;
          return href ? (
            <Link className="ow-service-panel" key={service.id} href={href} {...revealProps}>
              {panelInner(service)}
            </Link>
          ) : (
            <article className="ow-service-panel" key={service.id} {...revealProps}>
              {panelInner(service)}
            </article>
          );
        })}
      </div>
      {closing}
    </section>
  );
}
