import Link from "next/link";
import type { ReactNode } from "react";

export interface HeadCrumb {
  label: string;
  /** Omit for the current page (rendered as plain text, aria-current). */
  href?: string;
}

/**
 * The shared subpage header (Design V3): a plain white head — a small
 * grey breadcrumb or label, the ink Poppins title and an optional
 * muted intro, closed by a single hairline. An optional `media` node
 * (the service pages' 4:5 photograph) sits in a right-hand column.
 * Replaces the R2 deep-teal PageBanner everywhere.
 */
export default function PageHead({
  eyebrow,
  title,
  intro,
  crumbs,
  media,
}: {
  /** Small grey label, e.g. the section kicker. */
  eyebrow?: string;
  title: ReactNode;
  intro?: string;
  crumbs?: HeadCrumb[];
  /** Optional right-column media (service-page photograph). */
  media?: ReactNode;
}) {
  return (
    <header className="ow-head">
      <div className={`ow-wrap ow-head-inner${media ? " has-media" : ""}`} data-reveal>
        <div className="ow-head-copy">
          {crumbs && crumbs.length > 0 && (
            <nav className="ow-head-crumb" aria-label="Breadcrumb">
              {crumbs.map((crumb, i) => (
                <span className="ow-head-crumb-item" key={`${crumb.label}-${i}`}>
                  {i > 0 && (
                    <span className="ow-head-crumb-sep" aria-hidden="true">
                      /
                    </span>
                  )}
                  {crumb.href ? (
                    <Link href={crumb.href}>{crumb.label}</Link>
                  ) : (
                    <span aria-current="page">{crumb.label}</span>
                  )}
                </span>
              ))}
            </nav>
          )}
          {eyebrow && <p className="ow-head-eyebrow">{eyebrow}</p>}
          <span className="ow-head-rule" aria-hidden="true" />
          <h1 className="ow-head-title">{title}</h1>
          {intro && <p className="ow-head-intro">{intro}</p>}
        </div>
        {media && <div className="ow-head-media">{media}</div>}
      </div>
    </header>
  );
}
