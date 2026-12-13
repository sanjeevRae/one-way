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
import CtaBand from "./CtaBand";
import PageHead from "./PageHead";
import ScrollSpy from "@/components/ScrollSpy";
import ChatMock from "@/components/visual/ChatMock";
import { workHasCase } from "./LogoStrip";
import { caseImage, serviceImage } from "@/lib/serviceImages";
import type { SiteContent } from "@/lib/content";
import type { ProcessStep, ServiceExtra, ServiceItem } from "@/lib/sections";
import { serviceEnSlug, serviceLabel, t, tr, whatsAppMessageFor, type Locale } from "@/lib/i18n";
import { primeContent } from "@/lib/prime";
import { pathFor } from "@/lib/routes";
import { breadcrumbSchema, serviceSchema } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";
import { focalStyle } from "@/lib/imageFocal";

/** Display copy for one service page, already resolved for the locale. */
export interface ServiceDisplay {
  pageTitle: string;
  summary: string;
  includesTitle: string;
  includes: string[];
  processSteps: ProcessStep[];
  audienceTitle: string;
  audience: string[];
  audienceNote: string;
  audienceImage: string;
  extras: ServiceExtra[];
  workStyle: ProcessStep[];
  workImage: string;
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

/**
 * The chatbots page's use-case rows (premium polish): they replace
 * the SECOND sample chat panel the page used to show, so the page
 * carries exactly one ChatMock. Plain scenarios, no invented
 * clients or numbers.
 */
const USE_CASES = [
  { title: "usecase.restaurant", line: "usecase.restaurantLine" },
  { title: "usecase.clinic", line: "usecase.clinicLine" },
  { title: "usecase.shop", line: "usecase.shopLine" },
] as const;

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
 * right-hand column; then the "who this is for" situation cards, the
 * includes as two-column hairline rows, the service's own extra
 * sections, the process as hairline ledger rows with a sticky step
 * number, the working-with-us columns, a related case as a quiet
 * photo row and the final band whose WhatsApp prefill names this
 * service. The chatbots page additionally shows the channels row and
 * the framed chat-window visual; the site's own chat bubble is called
 * out as the live demo it is.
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
  primeContent(content);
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
  const audience = display.audience.filter((line) => line.trim() !== "");
  const extras = display.extras.filter(
    (x) => x.heading.trim() !== "" || x.items.length > 0
  );
  const workCols = display.workStyle.filter(
    (c) => c.title.trim() !== "" || c.text.trim() !== ""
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
              style={focalStyle(photo)}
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
        {audience.length > 0 && (
          <section className="ow-audience">
            {display.audienceTitle.trim() && (
              <h2 data-reveal>{display.audienceTitle}</h2>
            )}
            <div className="ow-audience-layout">
              <div className="ow-audience-main">
                <ul className="ow-situation-grid" data-reveal-group>
                  {audience.map((line) => (
                    <li className="ow-situation-card" data-reveal="small" key={line}>
                      &ldquo;{line}&rdquo;
                    </li>
                  ))}
                </ul>
                {display.audienceNote.trim() && (
                  <p className="ow-audience-note" data-reveal>
                    {display.audienceNote}
                  </p>
                )}
              </div>
              {display.audienceImage.trim() && (
                <div className="ow-audience-media" data-reveal="fade">
                  <Image
                    src={display.audienceImage}
                    style={focalStyle(display.audienceImage)}
                    alt={display.audienceTitle || display.pageTitle}
                    width={880}
                    height={880}
                    unoptimized
                    className="ph"
                  />
                </div>
              )}
            </div>
          </section>
        )}

        {display.includes.length > 0 && (
          <section className="ow-includes" data-reveal>
            <h2>{display.includesTitle.trim() || t(locale, "service.includes")}</h2>
            <ul>
              {display.includes.map((item) => (
                <li key={item}>
                  <IncludeItem item={item} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {extras.map((extra) => (
          <section className="ow-extra" key={extra.heading}>
            {extra.heading.trim() && <h2 data-reveal>{extra.heading}</h2>}
            {extra.intro.trim() && (
              <p className="ow-extra-intro" data-reveal>
                {extra.intro}
              </p>
            )}
            <div
              className={
                extra.image.trim() || extra.visual === "chat"
                  ? "ow-extra-layout"
                  : undefined
              }
            >
              {extra.items.length > 0 && (
                <ul className="ow-extra-list" data-reveal-group>
                  {extra.items.map((item) => (
                    <li data-reveal="small" key={item.title}>
                      <h3>{item.title}</h3>
                      {item.text.trim() && <p>{item.text}</p>}
                    </li>
                  ))}
                </ul>
              )}
              {extra.visual === "chat" ? (
                <div className="ow-extra-visual" data-reveal="fade">
                  <ul className="ow-usecases">
                    {USE_CASES.map((uc) => (
                      <li key={uc.title} className="ow-usecase">
                        <h3>{t(locale, uc.title)}</h3>
                        <p>{t(locale, uc.line)}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : extra.image.trim() ? (
                <div className="ow-extra-media" data-reveal="fade">
                  <Image
                    src={extra.image}
                    style={focalStyle(extra.image)}
                    alt={extra.heading}
                    width={880}
                    height={880}
                    unoptimized
                    className="ph"
                  />
                </div>
              ) : null}
            </div>
            {extra.note.trim() && (
              <p className="ow-extra-note" data-reveal>
                {extra.note}
              </p>
            )}
          </section>
        ))}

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

        {workCols.length > 0 && (
          <section className="ow-workstyle">
            <h2 data-reveal>{t(locale, "service.workWithUs")}</h2>
            {display.workImage.trim() && (
              <div className="ow-workstyle-media" data-reveal="fade">
                <Image
                  src={display.workImage}
                  style={focalStyle(display.workImage)}
                  alt={t(locale, "service.workWithUs")}
                  width={1440}
                  height={620}
                  unoptimized
                  className="ph"
                />
              </div>
            )}
            <div className="ow-workstyle-cols" data-reveal-group>
              {workCols.map((col) => (
                <div className="ow-workstyle-col" data-reveal="small" key={col.title}>
                  <h3>{col.title}</h3>
                  {col.text.trim() && <p>{col.text}</p>}
                </div>
              ))}
            </div>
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
                    style={focalStyle(relatedMedia)}
                    alt={related.title}
                    width={520}
                    height={347}
                    unoptimized
                    className={
                      related.slug === "onewaychat" ? "ph ph-true" : "ph"
                    }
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
