import Image from "next/image";
import Link from "next/link";
import type { SiteContent, WorkItem } from "@/lib/content";
import { t, type Locale } from "@/lib/i18n";
import { pathFor } from "@/lib/routes";

/** A work counts as a published case only when it carries case copy. */
export function workHasCase(work: WorkItem | undefined): work is WorkItem {
  return Boolean(
    work && (work.caseProblem?.trim() || work.caseSolution?.trim())
  );
}

/**
 * Client proof. Sparse-state rules from the plan:
 * - 3+ clients → a logo strip.
 * - 1–2 clients → featured-case block(s): name + linked case.
 * A client with no logo image renders its NAME as styled text (never a
 * broken image). A client links to its case only when caseSlug matches
 * a work that actually has case content; otherwise it is shown plain,
 * with no hover affordance.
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

  if (clients.length >= 3) {
    return (
      <section className="ow-clients">
        <div className="ow-wrap">
          <p className="ow-kicker ow-clients-label">{t(locale, "clients.label")}</p>
          <div className="ow-logo-strip">
            {clients.map((client) => {
              const work = caseFor(client.caseSlug);
              const href = work ? caseHref(work) : null;
              const mark = logoMark(client.name, client.logo);
              return href ? (
                <Link key={client.id} href={href} className="ow-logo-cell is-linked">
                  {mark}
                </Link>
              ) : (
                <span key={client.id} className="ow-logo-cell">
                  {mark}
                </span>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="ow-clients">
      <div className="ow-wrap">
        <p className="ow-kicker ow-clients-label">{t(locale, "clients.label")}</p>
        <div className="ow-featured-cases">
          {clients.map((client) => {
            const work = caseFor(client.caseSlug);
            const href = work ? caseHref(work) : null;
            return (
              <article className="ow-featured-case" key={client.id}>
                <div className="ow-featured-mark">
                  {logoMark(client.name, client.logo)}
                </div>
                {work && (
                  <div className="ow-featured-body">
                    <h3>{work.title}</h3>
                    {work.text.trim() && <p>{work.text}</p>}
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
