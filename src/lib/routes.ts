/**
 * Single route table for the public site (Slice A foundation).
 *
 * Every public href, hreflang alternate and (later) sitemap entry is
 * generated from this table — never hand-written per page. Portuguese is
 * the default locale and stays UNPREFIXED; English lives under /en.
 *
 * A locale entry of `null` means "no page in that locale": blog posts
 * are PT-only, so they have no EN twin (twinPath → null). Case studies
 * have an EN twin under the EN work index (/en/work/{slug}), rendered
 * from the EN translations stored with the case.
 * Careers and the legal pages are single shared documents served at one
 * URL in both locales (the EN entry repeats the PT path).
 */

import { serviceEnSlug, servicePtSlug, type Locale } from "./i18n";

export type RouteKey =
  | "home"
  | "servicos"
  | "service"
  | "trabalhos"
  | "case"
  | "sobre"
  | "precos"
  | "blogs"
  | "blogPost"
  | "careers"
  | "privacy"
  | "terms";

export interface RouteEntry {
  pt: string;
  en: string | null;
}

/** Path templates; `{slug}` is filled by pathFor(). */
export const ROUTES: Record<RouteKey, RouteEntry> = {
  home: { pt: "/", en: "/en" },
  servicos: { pt: "/servicos", en: "/en/services" },
  service: { pt: "/servicos/{slug}", en: "/en/services/{slug}" },
  trabalhos: { pt: "/trabalhos", en: "/en/work" },
  case: { pt: "/trabalhos/{slug}", en: "/en/work/{slug}" },
  sobre: { pt: "/sobre", en: "/en/about" },
  precos: { pt: "/precos", en: "/en/pricing" },
  blogs: { pt: "/blogs", en: "/en/blogs" },
  blogPost: { pt: "/blogs/{slug}", en: null },
  careers: { pt: "/careers", en: "/careers" },
  privacy: { pt: "/privacy-policy", en: "/privacy-policy" },
  terms: { pt: "/terms-and-conditions", en: "/terms-and-conditions" },
};

/** Builds the URL for a route in a locale. Returns null when the route
 *  has no page in that locale (PT-only content requested in EN). */
export function pathFor(
  key: RouteKey,
  locale: Locale,
  params?: { slug?: string }
): string | null {
  const template = ROUTES[key][locale];
  if (template === null) return null;
  if (template.includes("{slug}")) {
    if (!params?.slug) return null;
    return template.replace("{slug}", encodeURIComponent(params.slug));
  }
  return template;
}

function templateToRegex(template: string): RegExp {
  const escaped = template
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace("\\{slug\\}", "([^/]+)");
  return new RegExp(`^${escaped}$`);
}

/** Matches a concrete pathname against a route template, returning the
 *  captured slug ("" when the template has none) or null on no match. */
function matchTemplate(template: string, pathname: string): { slug: string } | null {
  const match = templateToRegex(template).exec(pathname);
  if (!match) return null;
  return { slug: match[1] ? decodeURIComponent(match[1]) : "" };
}

/** Most-specific-first order so /blogs/{slug} wins over /blogs, etc. */
const MATCH_ORDER: RouteKey[] = [
  "service",
  "case",
  "blogPost",
  "servicos",
  "trabalhos",
  "sobre",
  "precos",
  "blogs",
  "careers",
  "privacy",
  "terms",
  "home",
];

/**
 * Given a pathname in one locale, returns the same page's URL in the
 * OTHER locale — or null when that page has no twin (PT-only blog
 * posts, unknown paths). Shared pages (careers, legal) return
 * their own path, since both locales are served by the same URL.
 */
export function twinPath(pathname: string): string | null {
  const clean = pathname.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  const current: Locale =
    clean === "/en" || clean.startsWith("/en/") ? "en" : "pt";
  const other: Locale = current === "pt" ? "en" : "pt";

  for (const key of MATCH_ORDER) {
    const template = ROUTES[key][current];
    if (template === null) continue;
    const match = matchTemplate(template, clean);
    if (!match) continue;
    // Service pages are the one route whose slug itself is localised
    // (design-grafico <-> design): translate it, and treat a service
    // without an EN slug mapping as having no twin at all.
    if (key === "service" && match.slug) {
      const twinSlug =
        current === "pt" ? serviceEnSlug(match.slug) : servicePtSlug(match.slug);
      if (!twinSlug) return null;
      return pathFor(key, other, { slug: twinSlug });
    }
    return pathFor(key, other, match.slug ? { slug: match.slug } : undefined);
  }
  return null;
}
