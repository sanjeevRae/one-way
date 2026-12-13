import Image from "next/image";
import Link from "next/link";
import CtaBand from "./CtaBand";
import PageHead from "./PageHead";
import JsonLd from "@/components/JsonLd";
import { caseImage } from "@/lib/serviceImages";
import type { SiteContent, WorkItem } from "@/lib/content";
import { serviceEnSlug, serviceLabel, t, tr, type Locale } from "@/lib/i18n";
import { primeContent } from "@/lib/prime";
import { pathFor } from "@/lib/routes";
import { breadcrumbSchema } from "@/lib/seo";
import { focalStyle } from "@/lib/imageFocal";

/**
 * Returns the work with every case field read in the requested locale.
 * EN copy lives in the site translations map under flat keys
 * (`works.{i}.text`, `works.{i}.caseClient.{j}`, …) and tr() falls back
 * to the PT base value when a translation is missing, so PT is a no-op.
 */
export function localizeWork(
  content: SiteContent,
  work: WorkItem,
  locale: Locale
): WorkItem {
  if (locale === "pt") return work;
  const idx = (content.works ?? []).findIndex((w) => w.id === work.id);
  if (idx < 0) return work;
  const translations = content.translations;
  const field = (base: string, key: string) =>
    tr(locale, base, translations, `works.${idx}.${key}`);
  return {
    ...work,
    text: field(work.text, "text"),
    tags: (work.tags ?? []).map((tag, j) => field(tag, `tags.${j}`)),
    caseProblem: field(work.caseProblem ?? "", "caseProblem"),
    caseSolution: field(work.caseSolution ?? "", "caseSolution"),
    caseClient: (work.caseClient ?? []).map((para, j) =>
      field(para, `caseClient.${j}`)
    ),
    caseStats: (work.caseStats ?? []).map((stat, j) => ({
      value: field(stat.value, `caseStats.${j}.value`),
      label: field(stat.label, `caseStats.${j}.label`),
    })),
    caseStatsCaption: field(work.caseStatsCaption ?? "", "caseStatsCaption"),
    caseDeliverables: (work.caseDeliverables ?? []).map((item, j) =>
      field(item, `caseDeliverables.${j}`)
    ),
    caseResults: field(work.caseResults ?? "", "caseResults"),
  };
}

/**
 * The live-site label with its ↗ bound to the last segment (the
 * final dot-part of the domain, or the last word) inside a nowrap
 * span, so the arrow can never orphan onto its own line — the same
 * pattern as the process titles' .ow-process-tail.
 */
function SiteLabel({ label }: { label: string }) {
  const cut = Math.max(label.lastIndexOf("."), label.lastIndexOf(" "));
  if (cut <= 0 || cut === label.length - 1) {
    return <span className="ow-case-tail">{label} ↗</span>;
  }
  return (
    <>
      {label.slice(0, cut)}
      <span className="ow-case-tail">{label.slice(cut)} ↗</span>
    </>
  );
}

/**
 * Case study page body, shared by the PT page (/trabalhos/{slug}) and
 * its EN twin (/en/work/{slug}). Design V3: a light PageHead carries
 * the breadcrumb, title and summary. Below it, a sticky-split layout
 * (desktop): the facts card (client, sector — the work's tags,
 * services used, the client's live site) sits in a left rail that
 * sticks while the story scrolls in the right column — the lead
 * photograph at 3:2, then the narrative in a ≤68ch column. Expanded
 * cases may add, after the challenge and solution: a client profile,
 * a full-width photo break, a band with the client's OWN published
 * operation figures (captioned as such, never presented as results
 * of our work) spanning the full layout width below the split, then
 * a deliverables list and a qualitative result back in the story
 * column. Every
 * extra section renders only when its fields are filled. On mobile
 * the rail stacks above the story as the plain meta line it was.
 */
export default function CaseStudy({
  content,
  work: rawWork,
  locale,
}: {
  content: SiteContent;
  work: WorkItem;
  locale: Locale;
}) {
  primeContent(content);
  const work = localizeWork(content, rawWork, locale);
  const slug = work.slug ?? "";
  const client = (content.clients ?? []).find((c) => c.caseSlug === slug);
  const servicesUsed = (work.serviceSlugs ?? [])
    .map((s) => (content.services ?? []).find((svc) => svc.slug === s))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));
  const gallery = (work.gallery ?? []).filter((src) => src.trim() !== "");
  const siteUrl = client?.url?.trim() ?? "";
  const siteLabel = siteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const leadPhoto = caseImage(slug, work.image);
  const clientParas = (work.caseClient ?? []).filter((p) => p.trim() !== "");
  const stats = (work.caseStats ?? []).filter(
    (s) => s.value.trim() !== "" && s.label.trim() !== ""
  );
  const deliverables = (work.caseDeliverables ?? []).filter(
    (d) => d.trim() !== ""
  );
  const breakImage = work.caseBreakImage?.trim() ?? "";
  /* The OneWayChat case shows product-UI screenshots, not
   * photographs: they skip the shared photo grade (.ph-true sets
   * filter: none) so the interface stays pixel-true. */
  const photoClass = slug === "onewaychat" ? "ph ph-true" : "ph";

  return (
    <main className="ow-page ow-page--banner">
      <JsonLd
        data={breadcrumbSchema([
          { name: t(locale, "crumb.home"), path: pathFor("home", locale) ?? "/" },
          {
            name: t(locale, "nav.work"),
            path: pathFor("trabalhos", locale) ?? "/trabalhos",
          },
          {
            name: work.title,
            path: pathFor("case", locale, { slug }) ?? `/trabalhos/${slug}`,
          },
        ])}
      />
      <PageHead
        crumbs={[
          { label: t(locale, "crumb.home"), href: pathFor("home", locale) ?? "/" },
          {
            label: t(locale, "nav.work"),
            href: pathFor("trabalhos", locale) ?? "/trabalhos",
          },
          { label: work.title },
        ]}
        title={work.title}
        intro={work.text.trim() || undefined}
      />

      <div className="ow-wrap ow-case">
        <div className="ow-case-layout">
          <aside className="ow-case-rail">
            <p className="ow-case-meta">
              <span className="ow-case-meta-item">
                <span className="ow-case-meta-label">{t(locale, "case.client")}</span>{" "}
                {client?.name?.trim() || work.title}
              </span>
              {work.tags.length > 0 && (
                <>
                  <span className="ow-case-meta-sep" aria-hidden="true">
                    ·
                  </span>
                  <span className="ow-case-meta-item">
                    <span className="ow-case-meta-label">{t(locale, "case.sector")}</span>{" "}
                    {work.tags.join(" · ")}
                  </span>
                </>
              )}
              {servicesUsed.length > 0 && (
                <>
                  <span className="ow-case-meta-sep" aria-hidden="true">
                    ·
                  </span>
                  <span className="ow-case-meta-item">
                    <span className="ow-case-meta-label">
                      {t(locale, "case.servicesUsed")}
                    </span>{" "}
                    {servicesUsed.map((service, i) => {
                      const href = pathFor("service", locale, {
                        slug:
                          locale === "en"
                            ? serviceEnSlug(service.slug ?? "") ?? service.slug
                            : service.slug,
                      });
                      return (
                        <span key={service.id}>
                          {i > 0 && ", "}
                          {href ? (
                            <Link href={href} className="ow-case-meta-link">
                              {serviceLabel(locale, service)}
                            </Link>
                          ) : (
                            serviceLabel(locale, service)
                          )}
                        </span>
                      );
                    })}
                  </span>
                </>
              )}
              {siteUrl && (
                <>
                  <span className="ow-case-meta-sep" aria-hidden="true">
                    ·
                  </span>
                  <span className="ow-case-meta-item">
                    <span className="ow-case-meta-label">{t(locale, "case.site")}</span>{" "}
                    <a
                      href={siteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ow-case-meta-link"
                    >
                      <SiteLabel label={siteLabel} />
                    </a>
                  </span>
                </>
              )}
            </p>
          </aside>

          <div className="ow-case-main">
            {leadPhoto && (
              <div className="ow-case-media" data-reveal="fade">
                <Image
                  src={leadPhoto}
                  style={focalStyle(leadPhoto)}
                  alt={work.title}
                  width={1440}
                  height={960}
                  unoptimized
                  className={photoClass}
                />
              </div>
            )}

            <div className="ow-case-body">
              {work.caseProblem?.trim() && (
                <section className="ow-case-block" data-reveal>
                  <h2>{t(locale, "case.challenge")}</h2>
                  <p>{work.caseProblem}</p>
                </section>
              )}

              {work.caseSolution?.trim() && (
                <section className="ow-case-block" data-reveal>
                  <h2>{t(locale, "case.solution")}</h2>
                  <p>{work.caseSolution}</p>
                </section>
              )}

              {clientParas.length > 0 && (
                <section className="ow-case-block" data-reveal>
                  <h2>{t(locale, "case.clientSection")}</h2>
                  {clientParas.map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </section>
              )}
            </div>

            {breakImage && (
              <figure className="ow-case-break" data-reveal="fade">
                <Image
                  src={breakImage}
                  style={focalStyle(breakImage)}
                  alt={work.title}
                  width={1600}
                  height={686}
                  unoptimized
                  className={photoClass}
                />
              </figure>
            )}
          </div>

          {/* The figures band spans the full layout width (CSS grid
              row below the rail/story split): inside the narrower
              story column the four figures cannot sit four-across at
              a readable size without breaking mid-phrase. */}
          {stats.length > 0 && (
            <section className="ow-case-stats" data-reveal="fade">
              <h2>{t(locale, "case.numbers")}</h2>
              <div className="ow-case-stats-grid">
                {stats.map((stat, i) => (
                  <div className="ow-case-stat" key={i}>
                    <p className="ow-case-stat-value">{stat.value}</p>
                    <p className="ow-case-stat-label">{stat.label}</p>
                  </div>
                ))}
              </div>
              {work.caseStatsCaption?.trim() && (
                <p className="ow-case-stats-caption">{work.caseStatsCaption}</p>
              )}
            </section>
          )}

          <div className="ow-case-main ow-case-main--tail">
            <div className="ow-case-body">
              {deliverables.length > 0 && (
                <section className="ow-case-block" data-reveal>
                  <h2>{t(locale, "case.deliverables")}</h2>
                  <ul className="ow-case-deliverables">
                    {deliverables.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </section>
              )}

              {work.caseResults?.trim() && (
                <section className="ow-case-block" data-reveal>
                  <h2>{t(locale, "case.results")}</h2>
                  <p>{work.caseResults}</p>
                  {siteUrl && (
                    <p className="ow-case-visit">
                      {t(locale, "case.visitSite")}:{" "}
                      <a
                        href={siteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ow-case-meta-link"
                      >
                        <SiteLabel label={siteLabel} />
                      </a>
                    </p>
                  )}
                </section>
              )}

              {gallery.length > 0 && (
                <div className="ow-case-gallery" data-reveal="fade">
                  {gallery.map((src, i) => (
                    <Image
                      key={`${src}-${i}`}
                      src={src}
                      style={focalStyle(src)}
                      alt={`${work.title} — ${i + 1}`}
                      width={880}
                      height={560}
                      unoptimized
                      className={photoClass}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <CtaBand content={content} locale={locale} routeKey="case" />
    </main>
  );
}
