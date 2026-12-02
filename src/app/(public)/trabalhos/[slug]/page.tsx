import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getContentStore } from "@/lib/db";
import CtaBand from "@/components/sections/CtaBand";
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
 * Case study page (PT only — cases have no EN twin). Sections render
 * only when the CMS carries them: Resultados in particular appears
 * solely when there is real results text, never invented figures.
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
  const servicesUsed = (work.serviceSlugs ?? [])
    .map((s) => (content.services ?? []).find((svc) => svc.slug === s))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));
  const gallery = (work.gallery ?? []).filter((src) => src.trim() !== "");

  return (
    <main className="ow-page">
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
      <div className="ow-wrap">
        <nav className="ow-crumb" aria-label="Breadcrumb">
          <Link href={pathFor("home", locale) ?? "/"}>{t(locale, "crumb.home")}</Link>
          <span aria-hidden="true">/</span>
          <Link href={pathFor("trabalhos", locale) ?? "/trabalhos"}>
            {t(locale, "nav.work")}
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{work.title}</span>
        </nav>

        <header className="ow-page-head">
          <h1>{work.title}</h1>
          {work.text.trim() && <p className="ow-lede">{work.text}</p>}
          {work.tags.length > 0 && (
            <p className="ow-work-tags">
              {work.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </p>
          )}
        </header>

        {work.image && (
          <div className="ow-case-hero-media">
            <Image
              src={work.image}
              alt={work.title}
              width={1200}
              height={640}
              unoptimized
            />
          </div>
        )}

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
              />
            ))}
          </div>
        )}

        {servicesUsed.length > 0 && (
          <section className="ow-case-services">
            <h2>{t(locale, "case.servicesUsed")}</h2>
            <p className="ow-chip-row">
              {servicesUsed.map((service) => {
                const href = pathFor("service", locale, { slug: service.slug });
                return href ? (
                  <Link key={service.id} href={href} className="ow-chip">
                    {service.label}
                  </Link>
                ) : null;
              })}
            </p>
          </section>
        )}
      </div>

      <CtaBand content={content} locale={locale} routeKey="case" />
    </main>
  );
}
