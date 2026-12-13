import Image from "next/image";
import Link from "next/link";
import CtaBand from "./CtaBand";
import PageHead from "./PageHead";
import { workHasCase } from "./LogoStrip";
import { caseImage } from "@/lib/serviceImages";
import type { SiteContent } from "@/lib/content";
import { t, tr, type Locale } from "@/lib/i18n";
import { primeContent } from "@/lib/prime";
import { pathFor } from "@/lib/routes";
import { focalStyle } from "@/lib/imageFocal";

/**
 * /trabalhos index, shared by PT and the EN twin. Sparse layout rules:
 * 1 work = full-width feature, 2 = two-up, 3+ = grid. A card links to
 * its case only when the work carries case content; otherwise it is a
 * plain card. Cards link to the case in the page's own locale and the
 * card text is read through the translations map on EN.
 */
export default function WorkIndex({
  content,
  locale,
}: {
  content: SiteContent;
  locale: Locale;
}) {
  primeContent(content);
  const works = content.works ?? [];
  const layout =
    works.length <= 1 ? "is-single" : works.length === 2 ? "is-pair" : "is-grid";

  return (
    <main className="ow-page ow-page--banner">
      <PageHead
        eyebrow={t(locale, "work.kicker")}
        title={t(locale, "work.heading")}
        intro={t(locale, "work.intro")}
      />
      <div className="ow-wrap">
        {works.length > 0 && (
          <div className={`ow-work-grid ${layout}`} data-reveal-group>
            {works.map((work, i) => {
              const href = workHasCase(work)
                ? pathFor("case", locale, { slug: work.slug })
                : null;
              const text = tr(
                locale,
                work.text,
                content.translations,
                `works.${i}.text`
              );
              const media = caseImage(work.slug, work.image);
              const card = (
                <>
                  {media && (
                    <div className="ow-work-media">
                      <Image
                        src={media}
                        style={focalStyle(media)}
                        alt={work.title}
                        width={880}
                        height={587}
                        unoptimized
                        className={
                          work.slug === "onewaychat" ? "ph ph-true" : "ph"
                        }
                      />
                    </div>
                  )}
                  <div className="ow-work-body">
                    {work.tags.length > 0 && (
                      <p className="ow-work-tags">
                        {work.tags.map((tag, j) => (
                          <span key={tag}>
                            {tr(
                              locale,
                              tag,
                              content.translations,
                              `works.${i}.tags.${j}`
                            )}
                          </span>
                        ))}
                      </p>
                    )}
                    <h2>{work.title}</h2>
                    {text.trim() && <p>{text}</p>}
                    {href && (
                      <span className="ow-quiet-link">
                        {t(locale, "work.readCase")}
                      </span>
                    )}
                  </div>
                </>
              );
              return href ? (
                <Link key={work.id} href={href} className="ow-work-card is-linked" data-reveal>
                  {card}
                </Link>
              ) : (
                <article key={work.id} className="ow-work-card" data-reveal>
                  {card}
                </article>
              );
            })}
          </div>
        )}
      </div>

      <CtaBand content={content} locale={locale} routeKey="trabalhos" />
    </main>
  );
}
