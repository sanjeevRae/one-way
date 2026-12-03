import Image from "next/image";
import Link from "next/link";
import {
  AtSign,
  Globe,
  MessageCircle,
  MessagesSquare,
  Phone,
  Send,
  type LucideIcon,
} from "lucide-react";
import FaqTeaser from "./FaqTeaser";
import CtaBand from "./CtaBand";
import PageHead from "./PageHead";
import ScrollSpy from "@/components/ScrollSpy";
import ChatMock from "@/components/visual/ChatMock";
import { workHasCase } from "./LogoStrip";
import { caseImage, serviceImage } from "@/lib/serviceImages";
import type { SiteContent } from "@/lib/content";
import type { ProcessStep, ServiceItem } from "@/lib/sections";
import { serviceEnSlug, serviceLabel, t, tr, whatsAppMessageFor, type Locale } from "@/lib/i18n";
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

/** The channels the One Way chatbot answers on (chatbots page). */
const CHAT_CHANNELS: Array<{ label: string; Icon: LucideIcon }> = [
  { label: "WhatsApp", Icon: MessageCircle },
  { label: "Site", Icon: Globe },
  { label: "Instagram", Icon: AtSign },
  { label: "Messenger", Icon: MessagesSquare },
  { label: "Telegram", Icon: Send },
  { label: "Viber", Icon: Phone },
];

/** One includes item: a "Lead: rest" string splits into a bold lead-in. */
function IncludeItem({ item }: { item: string }) {
  const colon = item.indexOf(":");
  if (colon > 0 && colon < 40) {
    return (
      <>
        <strong>{item.slice(0, colon + 1)}</strong>
        {item.slice(colon + 1)}
      </>
    );
  }
  return <>{item}</>;
}

/**
 * The one service-page template (Design V3): a light PageHead carries
 * the breadcrumb and title with the service's photograph (4:5) in a
 * right-hand column; then the includes as two-column hairline rows,
 * the service's own process as hairline ledger rows, a related case
 * as a quiet photo row, the FAQ teaser and the final band whose
 * WhatsApp prefill names this service. The chatbots page additionally
 * shows the channels row and the framed chat-window visual; the site's
 * own chat bubble is called out as the live demo it is.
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
  // URLs and hreflang use the locale's own slug (design <-> design-grafico).
  const urlSlug =
    locale === "en" ? serviceEnSlug(slug) ?? slug : slug;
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
  const servicePath =
    pathFor("service", locale, { slug: urlSlug }) ?? `/servicos/${slug}`;
  const photo = serviceImage(slug);
  const relatedMedia = related ? caseImage(related.slug, related.image) : undefined;
  const relatedText = related
    ? tr(
        locale,
        related.text,
        content.translations,
        `works.${(content.works ?? []).findIndex((w) => w.id === related.id)}.text`
      )
    : "";

  return (
    <main className="ow-page ow-page--banner">
      <JsonLd
        data={serviceSchema({
          name: display.pageTitle || service.label,
          description: display.summary,
          serviceType: serviceLabel(locale, service),
          url: servicePath,
        })}
      />
      <JsonLd
        data={breadcrumbSchema([
          { name: t(locale, "crumb.home"), path: pathFor("home", locale) ?? "/" },
          {
            name: t(locale, "crumb.services"),
            path: pathFor("servicos", locale) ?? "/servicos",
          },
          { name: serviceLabel(locale, service), path: servicePath },
        ])}
      />
      <PageHead
        crumbs={[
          { label: t(locale, "crumb.home"), href: pathFor("home", locale) ?? "/" },
          {
            label: t(locale, "crumb.services"),
            href: pathFor("servicos", locale) ?? "/servicos",
          },
          { label: serviceLabel(locale, service) },
        ]}
        title={display.pageTitle || service.label}
        intro={display.summary || undefined}
        media={
          photo ? (
            <Image
              src={photo}
              alt={display.pageTitle || service.label}
              width={880}
              height={1100}
              unoptimized
              className="ph"
            />
          ) : undefined
        }
      />

      {slug === "chatbots" && (
        <section className="ow-chatbots-visual">
          <div className="ow-wrap ow-chatbots-grid" data-reveal>
            <ChatMock locale={locale} />
            <div className="ow-chatbots-side">
              <h2>{t(locale, "service.channels")}</h2>
              <ul className="ow-channel-chips">
                {CHAT_CHANNELS.map(({ label, Icon }) => (
                  <li key={label} className="ow-channel-chip">
                    <Icon size={15} strokeWidth={2.2} aria-hidden="true" />
                    {label}
                  </li>
                ))}
              </ul>
              <p className="ow-demo-note">{t(locale, "service.chatbotsDemo")}</p>
            </div>
          </div>
        </section>
      )}

      <div className="ow-wrap">
        {display.includes.length > 0 && (
          <section className="ow-includes" data-reveal>
            <h2>{t(locale, "service.includes")}</h2>
            <ul>
              {display.includes.map((item) => (
                <li key={item}>
                  <IncludeItem item={item} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {steps.length > 0 && (
          <section className="ow-service-process">
            <div className="ow-process-layout">
              <div className="ow-process-side">
                <h2 data-reveal>{t(locale, "service.process")}</h2>
                <p className="ow-process-bignum" aria-hidden="true">
                  <span data-spy-number>01</span>
                </p>
              </div>
              <ol className="ow-process-list" data-reveal-group>
                {steps.map((step, i) => (
                  <li
                    className="ow-process-step"
                    key={`${step.title}-${i}`}
                    data-reveal="small"
                    data-spy={`service-step-${i + 1}`}
                    data-spy-num={String(i + 1).padStart(2, "0")}
                  >
                    <span className="ow-process-num" aria-hidden="true">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <h3>{step.title}</h3>
                    {step.text.trim() && <p>{step.text}</p>}
                  </li>
                ))}
              </ol>
            </div>
            <ScrollSpy />
          </section>
        )}

        {related && relatedHref && (
          <section className="ow-related-case">
            <p className="ow-kicker">{t(locale, "service.relatedCase")}</p>
            <article className="ow-related-row" data-reveal>
              {relatedMedia && (
                <div className="ow-related-media">
                  <Image
                    src={relatedMedia}
                    alt={related.title}
                    width={520}
                    height={347}
                    unoptimized
                    className="ph"
                  />
                </div>
              )}
              <div className="ow-related-body">
                <h3>{related.title}</h3>
                {relatedText.trim() && <p>{relatedText}</p>}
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
