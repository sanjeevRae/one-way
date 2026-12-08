import Image from "next/image";
import ProcessProgress from "@/components/ProcessProgress";
import ScrollSpy from "@/components/ScrollSpy";
import type { SiteContent } from "@/lib/content";
import { t, tr, type Locale } from "@/lib/i18n";
import { primeContent } from "@/lib/prime";

/**
 * The generic 4-step process on the homepage, V5: the owner's
 * reference layout — a small PASSO label, the step title with an
 * inline ↗ and its text on the left; on the right a giant capsule
 * (radius 999) in a soft stone/mist tint holding a real photograph.
 * Tint and photo come from each step's own image/tint fields (the
 * Phase 1 columns, seeded with the by-order assignments below, which
 * remain the interim net). Steps come from the CMS (homeProcess); EN reads
 * homeProcess.{i}.title / .text from the translations map. Hides when
 * there are no steps. Service pages keep their own ledger process.
 *
 * Sticky split (desktop): the section head sits in a left column
 * that sticks, with a large step number under it that a ScrollSpy
 * updates to the step currently in view; the capsule rows scroll in
 * the right column.
 *
 * Mobile (≤900px, AI-panel spec 2026-12-08): each step opens with a
 * hairline whose teal fill grows once the step reaches the upper
 * viewport (ProcessProgress adds .is-reached; a gold dot closes the
 * last line), a slim 48px step number beside the label + title, and
 * the photo as a 3:2 rectangle with a per-step focal point instead
 * of the thin capsule, whose centre crop cut faces. Desktop markup
 * is unchanged: the extra elements are display:none above 900px and
 * the head wrappers are plain blocks there.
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
  primeContent(content);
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
            {steps.map((step, i) => {
              const title = tr(
                locale,
                step.title,
                content.translations,
                `homeProcess.${i}.title`
              );
              /* The last word travels with the ↗ (see .ow-process-tail)
               * so the arrow can never orphan onto its own line. */
              const words = title.trim().split(/\s+/).filter(Boolean);
              const tail = words.length > 1 ? words[words.length - 1] : null;
              const lead = tail ? words.slice(0, -1).join(" ") : title;
              return (
              <li
                className="ow-process-row"
                key={`${step.title}-${i}`}
                data-reveal="small"
                data-spy={`process-step-${i + 1}`}
                data-spy-num={String(i + 1).padStart(2, "0")}
              >
                <span className="ow-process-line" aria-hidden="true">
                  <span className="ow-process-line-fill" />
                </span>
                <div className="ow-process-text">
                  <div className="ow-process-head">
                    <span className="ow-process-stepnum" aria-hidden="true">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div className="ow-process-headmain">
                      <p className="ow-process-label">
                        {t(locale, "process.step")} {i + 1}
                      </p>
                      <h3>
                        {tail ? (
                          <>
                            {lead}{" "}
                            <span className="ow-process-tail">
                              {tail}
                              <span className="ow-process-arrow" aria-hidden="true">
                                ↗
                              </span>
                            </span>
                          </>
                        ) : (
                          <>
                            {title}
                            <span className="ow-process-arrow" aria-hidden="true">
                              ↗
                            </span>
                          </>
                        )}
                      </h3>
                    </div>
                  </div>
                  <p className="ow-process-desc">
                    {tr(locale, step.text, content.translations, `homeProcess.${i}.text`)}
                  </p>
                </div>
                <div
                  className="ow-process-capsule"
                  style={{
                    background:
                      step.tint?.trim() || STEP_TINTS[i % STEP_TINTS.length],
                  }}
                >
                  <span className="ow-process-photo">
                    <Image
                      src={
                        step.image?.trim() || STEP_PHOTOS[i % STEP_PHOTOS.length]
                      }
                      alt=""
                      fill
                      sizes="(max-width: 900px) 100vw, 58vw"
                    />
                  </span>
                </div>
              </li>
              );
            })}
          </ol>
        </div>
      </div>
      <ProcessProgress />
      <ScrollSpy />
    </section>
  );
}
