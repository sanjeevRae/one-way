import Link from "next/link";
import type { ReactNode } from "react";

export interface BannerCrumb {
  label: string;
  /** Omit for the current page (rendered as plain text, aria-current). */
  href?: string;
}

/**
 * The shared subpage header (Redesign R2): a deep-teal field with the
 * blueprint grid, a mint breadcrumb or index eyebrow, a white Poppins
 * title and an optional mint-tinted intro line, closed by a 1px brand
 * teal rule. Every inner page opens with this instead of a plain
 * white head, so the whole site keeps the hero's dark-to-light entry.
 */
export default function PageBanner({
  eyebrow,
  title,
  intro,
  crumbs,
}: {
  /** Index eyebrow, e.g. "02 // SERVIÇOS" — mint, uppercase. */
  eyebrow?: string;
  title: ReactNode;
  intro?: string;
  crumbs?: BannerCrumb[];
}) {
  return (
    <header className="ow-banner">
      <div className="ow-wrap ow-banner-inner">
        {crumbs && crumbs.length > 0 && (
          <nav className="ow-banner-crumb" aria-label="Breadcrumb">
            {crumbs.map((crumb, i) => (
              <span className="ow-banner-crumb-item" key={`${crumb.label}-${i}`}>
                {i > 0 && (
                  <span className="ow-banner-crumb-sep" aria-hidden="true">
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
        {eyebrow && <p className="ow-banner-eyebrow">{eyebrow}</p>}
        <h1 className="ow-banner-title">{title}</h1>
        {intro && <p className="ow-banner-intro">{intro}</p>}
      </div>
    </header>
  );
}
