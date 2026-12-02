import Image from "next/image";
import Link from "next/link";
import CtaBand from "./CtaBand";
import { workHasCase } from "./LogoStrip";
import type { SiteContent } from "@/lib/content";
import { t, type Locale } from "@/lib/i18n";
import { pathFor } from "@/lib/routes";

/**
 * /trabalhos index, shared by PT and the EN twin. Sparse layout rules:
 * 1 work = full-width feature, 2 = two-up, 3+ = grid. A card links to
 * its case only when the work carries case content; otherwise it is a
 * plain card. Case pages are PT-only, so on EN the cards link to the
 * Portuguese case and a note says so.
 */
export default function WorkIndex({
  content,
  locale,
}: {
  content: SiteContent;
  locale: Locale;
}) {
  const works = content.works ?? [];
  const layout =
    works.length <= 1 ? "is-single" : works.length === 2 ? "is-pair" : "is-grid";

  return (
    <main className="ow-page">
      <div className="ow-wrap">
        <header className="ow-page-head">
          <p className="ow-kicker">{t(locale, "work.kicker")}</p>
          <h1>{t(locale, "work.heading")}</h1>
          <p className="ow-lede">{t(locale, "work.intro")}</p>
          {locale === "en" && <p className="ow-en-note">{t(locale, "work.enNote")}</p>}
        </header>

        {works.length > 0 && (
          <div className={`ow-work-grid ${layout}`}>
            {works.map((work) => {
              const href = workHasCase(work)
                ? pathFor("case", "pt", { slug: work.slug })
                : null;
              const card = (
                <>
                  {work.image && (
                    <div className="ow-work-media">
                      <Image
                        src={work.image}
                        alt={work.title}
                        width={880}
                        height={520}
                        unoptimized
                      />
                    </div>
                  )}
                  <div className="ow-work-body">
                    {work.tags.length > 0 && (
                      <p className="ow-work-tags">
                        {work.tags.map((tag) => (
                          <span key={tag}>{tag}</span>
                        ))}
                      </p>
                    )}
                    <h2>{work.title}</h2>
                    {work.text.trim() && <p>{work.text}</p>}
                    {href && (
                      <span className="ow-quiet-link">
                        {t(locale, "work.readCase")}
                      </span>
                    )}
                  </div>
                </>
              );
              return href ? (
                <Link key={work.id} href={href} className="ow-work-card is-linked">
                  {card}
                </Link>
              ) : (
                <article key={work.id} className="ow-work-card">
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
