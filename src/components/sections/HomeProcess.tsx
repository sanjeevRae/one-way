import type { SiteContent } from "@/lib/content";
import { t, tr, type Locale } from "@/lib/i18n";

/**
 * The generic 4-step process on the homepage, drawn as a "Bearing
 * Track" on near-black: a hairline spine with diamond compass nodes
 * (the first solid teal, the rest stroked) and hollow outlined
 * numerals. Steps come from the CMS (homeProcess); EN reads
 * homeProcess.{i}.title / .text from the translations map. Hides when
 * there are no steps.
 */
export default function HomeProcess({
  content,
  locale,
}: {
  content: SiteContent;
  locale: Locale;
}) {
  const steps = (content.homeProcess ?? []).filter(
    (step) => step.title.trim() !== "" || step.text.trim() !== ""
  );
  if (steps.length === 0) return null;

  return (
    <section className="ow-process">
      <div className="ow-wrap">
        <div className="ow-section-head">
          <p className="ow-kicker">{t(locale, "process.kicker")}</p>
          <h2>{t(locale, "process.heading")}</h2>
        </div>
        <ol className="ow-process-list">
          {steps.map((step, i) => (
            <li className="ow-process-step" key={`${step.title}-${i}`}>
              <span className="ow-process-node" aria-hidden="true" />
              <span className="ow-process-num" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3>
                {tr(locale, step.title, content.translations, `homeProcess.${i}.title`)}
              </h3>
              <p>
                {tr(locale, step.text, content.translations, `homeProcess.${i}.text`)}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
