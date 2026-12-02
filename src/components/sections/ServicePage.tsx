import Image from "next/image";
import Link from "next/link";
import FaqTeaser from "./FaqTeaser";
import CtaBand from "./CtaBand";
import { workHasCase } from "./LogoStrip";
import type { SiteContent } from "@/lib/content";
import type { ProcessStep, ServiceItem } from "@/lib/sections";
import { t, whatsAppMessageFor, type Locale } from "@/lib/i18n";
import { pathFor } from "@/lib/routes";
import { breadcrumbSchema, serviceSchema } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";

/** Display copy for one service page, already resolved for the locale. */
export interface ServiceDisplay {
  pageTitle: string;
  summary: string;
  includes: string[];
  processSteps: ProcessStep[];
}

/**
 * The one service-page template: breadcrumb, H1, summary, includes,
 * the service's own process, a related case (only when a work carries
 * this service's slug AND has case content), the FAQ teaser and the
 * final band whose WhatsApp prefill names this service. On the
 * chatbots page the site's own chat bubble is called out as the live
 * demo it is.
 */
export default function ServicePage({
  content,
  locale,
  service,
  display,
}: {
  content: SiteContent;
  locale: Locale;
  service: ServiceItem;
  display: ServiceDisplay;
}) {
  const slug = service.slug ?? "";
  const related = (content.works ?? []).find(
    (w) => workHasCase(w) && (w.serviceSlugs ?? []).includes(slug)
  );
  const relatedHref = related
    ? pathFor("case", locale, { slug: related.slug }) ??
      pathFor("case", "pt", { slug: related.slug })
    : null;
  const steps = display.processSteps.filter(
    (s) => s.title.trim() !== "" || s.text.trim() !== ""
  );

  return (
    <main className="ow-page">
      <JsonLd
        data={serviceSchema({
          name: display.pageTitle || service.label,
          description: display.summary,
          serviceType: service.label,
          url: pathFor("service", locale, { slug }) ?? `/servicos/${slug}`,
        })}
      />
      <JsonLd
        data={breadcrumbSchema([
          { name: t(locale, "crumb.home"), path: pathFor("home", locale) ?? "/" },
          {
            name: t(locale, "crumb.services"),
            path: pathFor("servicos", locale) ?? "/servicos",
          },
          {
            name: service.label,
            path: pathFor("service", locale, { slug }) ?? `/servicos/${slug}`,
          },
        ])}
      />
      <div className="ow-wrap">
        <nav className="ow-crumb" aria-label="Breadcrumb">
          <Link href={pathFor("home", locale) ?? "/"}>{t(locale, "crumb.home")}</Link>
          <span aria-hidden="true">/</span>
          <Link href={pathFor("servicos", locale) ?? "/servicos"}>
            {t(locale, "crumb.services")}
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{service.label}</span>
        </nav>

        <header className="ow-page-head">
          <h1>{display.pageTitle || service.label}</h1>
          {display.summary && <p className="ow-lede">{display.summary}</p>}
        </header>

        {slug === "chatbots" && (
          <p className="ow-demo-note">{t(locale, "service.chatbotsDemo")}</p>
        )}

        {display.includes.length > 0 && (
          <section className="ow-includes">
            <h2>{t(locale, "service.includes")}</h2>
            <ul>
              {display.includes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        )}

        {steps.length > 0 && (
          <section className="ow-service-process">
            <h2>{t(locale, "service.process")}</h2>
            <ol className="ow-process-list">
              {steps.map((step, i) => (
                <li className="ow-process-step" key={`${step.title}-${i}`}>
                  <span className="ow-process-num" aria-hidden="true">
                    {i + 1}
                  </span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {related && relatedHref && (
          <section className="ow-related-case">
            <p className="ow-kicker">{t(locale, "service.relatedCase")}</p>
            <article className="ow-featured-case">
              {related.image && (
                <div className="ow-featured-mark">
                  <Image
                    src={related.image}
                    alt={related.title}
                    width={180}
                    height={56}
                    unoptimized
                    className="ow-client-logo"
                  />
                </div>
              )}
              <div className="ow-featured-body">
                <h3>{related.title}</h3>
                {related.text.trim() && <p>{related.text}</p>}
                <Link href={relatedHref} className="ow-quiet-link">
                  {t(locale, "work.readCase")}
                </Link>
              </div>
            </article>
          </section>
        )}
      </div>

      <FaqTeaser content={content} locale={locale} />
      <CtaBand
        content={content}
        locale={locale}
        routeKey="service"
        message={whatsAppMessageFor(
          locale,
          `${t(locale, "nav.services")} — ${service.label}`
        )}
      />
    </main>
  );
}
