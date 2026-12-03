import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getContentStore } from "@/lib/db";
import CtaBand from "@/components/sections/CtaBand";
import PageHead from "@/components/sections/PageHead";
import { caseImage } from "@/lib/serviceImages";
import JsonLd from "@/components/JsonLd";
import { t } from "@/lib/i18n";
import { pathFor } from "@/lib/routes";
import { pageMetadata, breadcrumbSchema, DEFAULT_DESCRIPTION } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const content = await getContentStore();
  const work = (content.works ?? []).find((w) => w.slug === slug);
  if (!work) return {};
  // Cases are PT-only: pageMetadata's alternates reference only the
  // Portuguese URL (the route table has no EN twin for cases).
  return pageMetadata({
    locale: "pt",
    routeKey: "case",
    slug,
    title: `${work.title} | One Way Nepal`,
    description:
      work.text?.trim() || work.caseProblem?.trim() || DEFAULT_DESCRIPTION.pt,
    type: "article",
    ...(work.image ? { image: work.image } : {}),
  });
}

/**
 * Case study page (PT only — cases have no EN twin). Design V3: a
 * light PageHead carries the breadcrumb, title and summary; the facts
 * run as ONE plain meta line between hairlines (client, sector — the
 * work's tags, services used, the client's live site); then the lead
 * photograph at 3:2 and the narrative (challenge, solution, results
 * only when real text exists, gallery) in a single ≤68ch column. No
 * invented figures anywhere.
 */
export default async function CasePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const content = await getContentStore();
  const work = (content.works ?? []).find((w) => w.slug === slug);
  if (!work) notFound();

  const locale = "pt" as const;
  const client = (content.clients ?? []).find((c) => c.caseSlug === slug);
  const servicesUsed = (work.serviceSlugs ?? [])
    .map((s) => (content.services ?? []).find((svc) => svc.slug === s))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));
  const gallery = (work.gallery ?? []).filter((src) => src.trim() !== "");
  const siteUrl = client?.url?.trim() ?? "";
  const siteLabel = siteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const leadPhoto = caseImage(slug, work.image);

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
                    slug: service.slug,
                  });
                  return (
                    <span key={service.id}>
                      {i > 0 && ", "}
                      {href ? (
                        <Link href={href} className="ow-case-meta-link">
                          {service.label}
                        </Link>
                      ) : (
                        service.label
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
                  {siteLabel} ↗
                </a>
              </span>
            </>
          )}
        </p>

        {leadPhoto && (
          <div className="ow-case-media">
            <Image
              src={leadPhoto}
              alt={work.title}
              width={1440}
              height={960}
              unoptimized
              className="ph"
            />
          </div>
        )}

        <div className="ow-case-body">
          {work.caseProblem?.trim() && (
            <section className="ow-case-block">
              <h2>{t(locale, "case.challenge")}</h2>
              <p>{work.caseProblem}</p>
            </section>
          )}

          {work.caseSolution?.trim() && (
            <section className="ow-case-block">
              <h2>{t(locale, "case.solution")}</h2>
              <p>{work.caseSolution}</p>
            </section>
          )}

          {work.caseResults?.trim() && (
            <section className="ow-case-block">
              <h2>{t(locale, "case.results")}</h2>
              <p>{work.caseResults}</p>
            </section>
          )}

          {gallery.length > 0 && (
            <div className="ow-case-gallery">
              {gallery.map((src, i) => (
                <Image
                  key={`${src}-${i}`}
                  src={src}
                  alt={`${work.title} — ${i + 1}`}
                  width={880}
                  height={560}
                  unoptimized
                  className="ph"
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <CtaBand content={content} locale={locale} routeKey="case" />
    </main>
  );
}
