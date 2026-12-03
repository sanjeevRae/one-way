import Image from "next/image";
import Link from "next/link";
import type { SiteContent, WorkItem } from "@/lib/content";
import { t, tr, type Locale } from "@/lib/i18n";
import { pathFor } from "@/lib/routes";

/** A work counts as a published case only when it carries case copy. */
export function workHasCase(work: WorkItem | undefined): work is WorkItem {
  return Boolean(
    work && (work.caseProblem?.trim() || work.caseSolution?.trim())
  );
}

/**
 * Client proof as a quiet strip between hairlines (V3): a small grey
 * "CLIENTES" label, each client ONCE — its name in ink (or its logo
 * image when the CMS carries one) — with the linked case's own short
 * text beside it in muted ink and a teal "read the case" link. The
 * logo/name itself also links to the case page whenever the client has
 * a published case. With 3+ clients the names become a divided row,
 * each with its case link underneath where one exists. A client whose
 * caseSlug matches no published case is shown plain, with no hover
 * affordance.
 */
export default function LogoStrip({
  content,
  locale,
}: {
  content: SiteContent;
  locale: Locale;
}) {
  const clients = (content.clients ?? []).filter((c) => c.name.trim() !== "");
  if (clients.length === 0) return null;

  const caseFor = (caseSlug?: string): WorkItem | undefined => {
    if (!caseSlug) return undefined;
    const work = (content.works ?? []).find((w) => w.slug === caseSlug);
    return workHasCase(work) ? work : undefined;
  };
  const caseHref = (work: WorkItem): string | null =>
    pathFor("case", locale, { slug: work.slug }) ??
    pathFor("case", "pt", { slug: work.slug });

  const logoMark = (name: string, logo: string) =>
    logo.trim() ? (
      <Image
        src={logo}
        alt={name}
        width={180}
        height={56}
        unoptimized
        className="ow-client-logo"
      />
    ) : (
      <span className="ow-client-name">{name}</span>
    );

  /** The mark itself links to the client's case page when one exists. */
  const linkedMark = (client: (typeof clients)[number]) => {
    const work = caseFor(client.caseSlug);
    const href = work ? caseHref(work) : null;
    const mark = logoMark(client.name, client.logo);
    return href ? (
      <Link href={href} className="ow-mark-link" aria-label={client.name}>
        {mark}
      </Link>
    ) : (
      mark
    );
  };

  if (clients.length >= 3) {
    return (
      <section className="ow-clients">
        <div className="ow-wrap" data-reveal>
          <p className="ow-kicker ow-clients-label">{t(locale, "clients.label")}</p>
          <div className="ow-logo-strip">
            {clients.map((client) => {
              const work = caseFor(client.caseSlug);
              const href = work ? caseHref(work) : null;
              return (
                <div className="ow-logo-cell" key={client.id}>
                  {linkedMark(client)}
                  {href && (
                    <Link href={href} className="ow-quiet-link ow-logo-case-link">
                      {t(locale, "work.readCase")}
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="ow-clients">
      <div className="ow-wrap" data-reveal>
        <p className="ow-kicker ow-clients-label">{t(locale, "clients.label")}</p>
        <div className="ow-featured-cases">
          {clients.map((client) => {
            const work = caseFor(client.caseSlug);
            const href = work ? caseHref(work) : null;
            const workText = work
              ? tr(
                  locale,
                  work.text,
                  content.translations,
                  `works.${(content.works ?? []).findIndex((w) => w.id === work.id)}.text`
                )
              : "";
            return (
              <article className="ow-featured-case" key={client.id}>
                <div className="ow-featured-mark">
                  {linkedMark(client)}
                </div>
                {work && (
                  <div className="ow-featured-body">
                    {workText.trim() && <p>{workText}</p>}
                    {href && (
                      <Link href={href} className="ow-quiet-link">
                        {t(locale, "work.readCase")}
                      </Link>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
