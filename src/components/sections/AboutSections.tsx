import Image from "next/image";
import NameMeaning from "./NameMeaning";
import CtaBand from "./CtaBand";
import PageHead from "./PageHead";
import { renderAccents } from "./accents";
import type { SiteContent } from "@/lib/content";
import { t, valueEn, type Locale } from "@/lib/i18n";
import { pathFor } from "@/lib/routes";
import { breadcrumbSchema } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";
import Link from "next/link";

/**
 * /sobre body, shared by the PT page and its EN twin. Ships today with
 * the name meaning and the values; the full founder block joins when
 * Matheus's photo and story exist in the CMS. On EN, values without a
 * dictionary translation are omitted rather than shown in Portuguese.
 */
export default function AboutSections({
  content,
  locale,
}: {
  content: SiteContent;
  locale: Locale;
}) {
  const about = content.about;
  const hasFounder = Boolean(
    about?.founderPhoto.trim() && about?.founderGreeting.trim()
  );

  const values = (about?.values ?? [])
    .map((value) => {
      if (locale === "en") {
        const en = valueEn(value.title);
        return en ? { title: en.title, text: en.text } : null;
      }
      return value.title.trim() || value.text.trim() ? value : null;
    })
    .filter((v): v is { title: string; text: string } => v !== null);

  return (
    <main className="ow-page ow-page--banner">
      <JsonLd
        data={breadcrumbSchema([
          { name: t(locale, "crumb.home"), path: pathFor("home", locale) ?? "/" },
          {
            name: t(locale, "nav.about"),
            path: pathFor("sobre", locale) ?? "/sobre",
          },
        ])}
      />
      <PageHead
        eyebrow={t(locale, "sobre.kicker")}
        title={t(locale, "sobre.heading")}
      />

      <section className="ow-about-photo">
        <div className="ow-wrap">
          <figure className="ow-about-figure">
            <Image
              src="/images/site/about-kathmandu.jpg"
              alt={t(locale, "sobre.photoAlt")}
              width={1440}
              height={960}
              unoptimized
              className="ph"
            />
            <figcaption>{t(locale, "sobre.photoCaption")}</figcaption>
          </figure>
        </div>
      </section>

      {hasFounder && (
        <section className="ow-founder ow-founder-full">
          <div className="ow-wrap ow-founder-grid">
            <div className="ow-founder-photo">
              <Image
                src={about.founderPhoto}
                alt={about.founderGreeting}
                width={480}
                height={560}
                unoptimized
              />
            </div>
            <div className="ow-founder-copy">
              <h2>{renderAccents(about.founderGreeting)}</h2>
              {about.founderRole.trim() && (
                <p className="ow-founder-role">{about.founderRole}</p>
              )}
              {about.founderStory.trim() ? (
                about.founderStory
                  .split(/\n{2,}/)
                  .map((para) => para.trim())
                  .filter(Boolean)
                  .map((para, i) => <p key={i}>{para}</p>)
              ) : (
                <>
                  {about.founderHelp.trim() && <p>{about.founderHelp}</p>}
                  {about.founderBridge.trim() && <p>{about.founderBridge}</p>}
                </>
              )}
            </div>
          </div>
        </section>
      )}

      <NameMeaning content={content} locale={locale} full />

      {values.length > 0 && (
        <section className="ow-values">
          <div className="ow-wrap">
            <div className="ow-section-head">
              <h2>{t(locale, "sobre.valuesHeading")}</h2>
            </div>
            <div className="ow-values-rows">
              {values.map((value, i) => (
                <article className="ow-value-row" key={value.title}>
                  <span className="ow-value-index" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3>{value.title}</h3>
                  <p>{value.text}</p>
                </article>
              ))}
            </div>
            <p className="ow-values-more">
              <Link
                href={pathFor("trabalhos", locale) ?? "/trabalhos"}
                className="ow-quiet-link"
              >
                {t(locale, "hero.seeWork")}
              </Link>
            </p>
          </div>
        </section>
      )}

      <CtaBand content={content} locale={locale} routeKey="sobre" />
    </main>
  );
}
