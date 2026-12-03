import Image from "next/image";
import ScrollSpy from "@/components/ScrollSpy";
import type { SiteContent } from "@/lib/content";
import { t, tr, type Locale } from "@/lib/i18n";

/**
 * The generic 4-step process on the homepage, V5: the owner's
 * reference layout — a small PASSO label, the step title with an
 * inline ↗ and its text on the left; on the right a giant capsule
 * (radius 999) in a soft stone/mist tint holding a real photograph.
 * Tint and photo are assigned by step order (steps carry no image
 * field in the CMS). Steps come from the CMS (homeProcess); EN reads
 * homeProcess.{i}.title / .text from the translations map. Hides when
 * there are no steps. Service pages keep their own ledger process.
 *
 * Sticky split (desktop): the section head sits in a left column
 * that sticks, with a large step number under it that a ScrollSpy
 * updates to the step currently in view; the capsule rows scroll in
 * the right column. Mobile is the single column it always was.
 */
export const STEP_PHOTOS = [
  "/images/site/process-conversa.jpg",
  "/images/site/process-direcao.jpg",
  "/images/site/page-websites.jpg",
  "/images/site/process-lancamento.jpg",
];

export const STEP_TINTS = ["#EAE5DA", "#E2ECE9", "#D5E4E0", "#E6E1D4"];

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
    <section className="ow-process ow-process-capsules">
      <div className="ow-wrap">
        <div className="ow-process-layout">
          <div className="ow-process-side">
            <div className="ow-section-head" data-reveal>
              <p className="ow-kicker">{t(locale, "process.kicker")}</p>
              <h2>{t(locale, "process.heading")}</h2>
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
                data-spy={`process-step-${i + 1}`}
                data-spy-num={String(i + 1).padStart(2, "0")}
              >
                <div className="ow-process-text">
                  <p className="ow-process-label">
                    {t(locale, "process.step")} {i + 1}
                  </p>
                  <h3>
                    {tr(locale, step.title, content.translations, `homeProcess.${i}.title`)}
                    <span className="ow-process-arrow" aria-hidden="true">
                      ↗
                    </span>
                  </h3>
                  <p className="ow-process-desc">
                    {tr(locale, step.text, content.translations, `homeProcess.${i}.text`)}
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
  );
}
