import Image from "next/image";
import CtaBand from "./CtaBand";
import PageHead from "./PageHead";
import { renderAccents } from "./accents";
import type { SiteContent } from "@/lib/content";
import { t, tr, valueEn, type Locale } from "@/lib/i18n";
import { primeContent } from "@/lib/prime";
import { pathFor } from "@/lib/routes";
import { breadcrumbSchema } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";
import Link from "next/link";
import { focalStyle } from "@/lib/imageFocal";

/**
 * /sobre body, shared by the PT page and its EN twin. Order: the
 * "Quem somos" intro, the Boudhanath photo, the founder block, the
 * "Brasil e Nepal" note and the values, then the closing stage.
 * The name meaning and the step-by-step process live
 * ONLY on the homepage (premium polish de-duplication) — About used
 * to repeat both verbatim. Ships with the founder block seeded with
 * a placeholder portrait/copy until Matheus's real photo and story
 * replace them in the CMS. On EN, values without a dictionary
 * translation are omitted rather than shown in Portuguese.
 */
export default function AboutSections({
  content,
  locale,
}: {
  content: SiteContent;
  locale: Locale;
}) {
  primeContent(content);
  const about = content.about;
  const hasFounder = Boolean(
    about?.founderPhoto.trim() && about?.founderGreeting.trim()
  );
  /* The Boudhanath photograph is the img_about_main settings slot
   * (seeded with today's path) — the only source; unset renders none. */
  const aboutPhoto = content.siteSettings?.img_about_main?.trim() || "";

  const whoWeAre = tr(locale, about?.whoWeAre ?? "", content.translations, "whoWeAre")
    .split(/\n{2,}/)
    .map((para) => para.trim())
    .filter(Boolean);
  const bridgeText = tr(locale, about?.bridgeText ?? "", content.translations, "bridgeText");

  const values = (about?.values ?? [])
    .map((value, valueIndex) => {
      if (locale === "en") {
        const en = valueEn(value.title, valueIndex);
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

      {whoWeAre.length > 0 && (
        <section className="ow-about-text ow-about-text--first">
          <div className="ow-wrap">
            <div className="ow-section-head" data-reveal>
              <h2>{t(locale, "sobre.whoHeading")}</h2>
            </div>
            <div className="ow-about-prose" data-reveal>
              {whoWeAre.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </div>
        </section>
      )}

      {aboutPhoto && (
        <section className="ow-about-photo">
          <div className="ow-wrap">
            <figure className="ow-about-figure" data-reveal="fade">
              <Image
                src={aboutPhoto}
                style={focalStyle(aboutPhoto)}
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
      )}

      {hasFounder && (() => {
        const fGreeting = tr(locale, about.founderGreeting, content.translations, "founderGreeting");
        const fRole = tr(locale, about.founderRole, content.translations, "founderRole");
        const fStory = tr(locale, about.founderStory, content.translations, "founderStory");
        const fHelp = tr(locale, about.founderHelp, content.translations, "founderHelp");
        const fBridge = tr(locale, about.founderBridge, content.translations, "founderBridge");
        return (
        <section className="ow-founder ow-founder-full">
          <div className="ow-wrap ow-founder-grid">
            <div className="ow-founder-photo" data-reveal="fade">
              <Image
                src={about.founderPhoto}
                style={focalStyle(about.founderPhoto)}
                alt={fGreeting}
                width={480}
                height={560}
                unoptimized
              />
            </div>
            <div className="ow-founder-copy" data-reveal>
              <h2>{renderAccents(fGreeting)}</h2>
              {fRole.trim() && (
                <p className="ow-founder-role">{fRole}</p>
              )}
              {fStory.trim() ? (
                fStory
                  .split(/\n{2,}/)
                  .map((para) => para.trim())
                  .filter(Boolean)
                  .map((para, i) => <p key={i}>{para}</p>)
              ) : (
                <>
                  {fHelp.trim() && <p>{fHelp}</p>}
                  {fBridge.trim() && <p>{fBridge}</p>}
                </>
              )}
            </div>
          </div>
        </section>
        );
      })()}

      {bridgeText.trim() && (
        <section className="ow-about-text">
          <div className="ow-wrap">
            <div className="ow-section-head" data-reveal>
              <h2>{t(locale, "sobre.bridgeHeading")}</h2>
            </div>
            <div className="ow-about-prose" data-reveal>
              <p>{bridgeText}</p>
            </div>
          </div>
        </section>
      )}

      {values.length > 0 && (
        <section className="ow-values">
          <div className="ow-wrap">
            <div className="ow-section-head" data-reveal>
              <h2>{t(locale, "sobre.valuesHeading")}</h2>
            </div>
            <div className="ow-values-rows" data-reveal-group>
              {values.map((value, i) => (
                <article className="ow-value-row" key={value.title} data-reveal="small">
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
