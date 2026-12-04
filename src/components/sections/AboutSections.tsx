import Image from "next/image";
import ScrollSpy from "@/components/ScrollSpy";
import NameMeaning from "./NameMeaning";
import CtaBand from "./CtaBand";
import PageHead from "./PageHead";
import { STEP_PHOTOS, STEP_TINTS } from "./HomeProcess";
import { renderAccents } from "./accents";
import type { SiteContent } from "@/lib/content";
import { t, tr, valueEn, type Locale } from "@/lib/i18n";
import { pathFor } from "@/lib/routes";
import { breadcrumbSchema } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";
import Link from "next/link";

/**
 * /sobre body, shared by the PT page and its EN twin. Order: the
 * "Quem somos" intro, the Kathmandu photo, the founder block, the name
 * meaning, the "Brasil e Nepal" note, the "Como trabalhamos" steps
 * (homepage capsule style), the values and a closing line above the
 * CTA band. Ships with the founder block seeded with a placeholder
 * portrait/copy until Matheus's real photo and story replace them in
 * the CMS. On EN, values without a dictionary translation are omitted
 * rather than shown in Portuguese.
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

  const whoWeAre = tr(locale, about?.whoWeAre ?? "", content.translations, "whoWeAre")
    .split(/\n{2,}/)
    .map((para) => para.trim())
    .filter(Boolean);
  const bridgeText = tr(locale, about?.bridgeText ?? "", content.translations, "bridgeText");
  const closingLine = tr(locale, about?.closingLine ?? "", content.translations, "closingLine");

  const steps = (about?.steps ?? []).filter(
    (step) => step.title.trim() !== "" || step.text.trim() !== ""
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

      <section className="ow-about-photo">
        <div className="ow-wrap">
          <figure className="ow-about-figure" data-reveal="fade">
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

      <NameMeaning content={content} locale={locale} full />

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

      {steps.length > 0 && (
        <section className="ow-process ow-process-capsules ow-about-process">
          <div className="ow-wrap">
            <div className="ow-process-layout">
              <div className="ow-process-side">
                <div className="ow-section-head" data-reveal>
                  <h2>{t(locale, "sobre.processHeading")}</h2>
                </div>
                <p className="ow-process-bignum" aria-hidden="true">
                  <span data-spy-number>01</span>
                </p>
              </div>
              <ol className="ow-process-rows" data-reveal-group>
                {steps.map((step, i) => (
                  <li
                    className="ow-process-row"
                    key={`${step.title}-${i}`}
                    data-reveal="small"
                    data-spy={`about-step-${i + 1}`}
                    data-spy-num={String(i + 1).padStart(2, "0")}
                  >
                    <div className="ow-process-text">
                      <p className="ow-process-label">
                        {t(locale, "process.step")} {i + 1}
                      </p>
                      <h3>
                        {tr(locale, step.title, content.translations, `aboutSteps.${i}.title`)}
                        <span className="ow-process-arrow" aria-hidden="true">
                          ↗
                        </span>
                      </h3>
                      <p className="ow-process-desc">
                        {tr(locale, step.text, content.translations, `aboutSteps.${i}.text`)}
                      </p>
                    </div>
                    <div
                      className="ow-process-capsule"
                      style={{ background: STEP_TINTS[i % STEP_TINTS.length] }}
                    >
                      <span className="ow-process-photo">
                        <Image
                          src={STEP_PHOTOS[i % STEP_PHOTOS.length]}
                          alt=""
                          fill
                          sizes="(max-width: 900px) 100vw, 58vw"
                        />
                      </span>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
          <ScrollSpy />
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

      {closingLine.trim() && (
        <section className="ow-about-closing">
          <div className="ow-wrap" data-reveal>
            <span className="ow-about-closing-rule" aria-hidden="true" />
            <p>{closingLine}</p>
          </div>
        </section>
      )}

      <CtaBand content={content} locale={locale} routeKey="sobre" />
    </main>
  );
}
