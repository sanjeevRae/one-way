/**
 * SEO plumbing for the public site (Slice D).
 *
 * One place builds every page's metadata — canonical, hreflang
 * alternates and OpenGraph — from the route table, so a page and its
 * EN twin can never disagree about their URLs. Descriptions always
 * come from real page copy (CMS fields or the UI dictionary) with the
 * factual studio defaults below as the only fallback.
 */

import type { Metadata } from "next";
import type { SiteContent } from "./content";
import { pathFor, type RouteKey } from "./routes";
import type { Locale } from "./i18n";
import {
  DEFAULT_CONTACT_ADDRESS,
  DEFAULT_CONTACT_EMAIL,
  DEFAULT_CONTACT_PHONE,
  safeSocialUrl,
} from "./site";

export const SITE_URL = "https://onewaynepal.com";
export const SITE_NAME = "One Way Nepal";

/** Factual studio defaults — used only when a page has no copy of its own. */
export const DEFAULT_DESCRIPTION: Record<Locale, string> = {
  pt: "A One Way é um estúdio digital que cria websites, chatbots e presença digital para pequenas e médias empresas.",
  en: "One Way is a digital studio building websites, chatbots and digital presence for small and medium businesses.",
};

export const OG_LOCALE: Record<Locale, string> = {
  pt: "pt_BR",
  en: "en_US",
};

/** Strips the *accent* markup out of a CMS string for use in metadata. */
export function plainText(text: string): string {
  return text.replace(/\*/g, "").replace(/\s+/g, " ").trim();
}

/** Absolute URL for a site path (already-absolute URLs pass through). */
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export interface PageMetaOptions {
  locale: Locale;
  routeKey: RouteKey;
  slug?: string;
  /** Full <title>, brand suffix included (house style: "X | One Way Nepal"). */
  title: string;
  description: string;
  type?: "website" | "article";
  /** OG image — site path or absolute URL. */
  image?: string;
  /** Article publish date (ISO), for blog posts. */
  publishedTime?: string;
  /**
   * True when the route table promises an EN twin but this specific
   * page has none (non-core service slugs — their EN route 404s), so
   * hreflang must not advertise it.
   */
  excludeEnTwin?: boolean;
  /**
   * The other locale's slug when it differs from this page's own —
   * service pages localise their slug (design-grafico <-> design), so
   * the hreflang alternate must be built with the twin's slug, not
   * this page's.
   */
  twinSlug?: string;
}

/**
 * Builds the Metadata for one public page: self-referencing canonical,
 * hreflang alternates for every locale the route table gives the page
 * (PT-only pages — cases, blog posts — reference only themselves), and
 * a complete OpenGraph block in the page's locale.
 */
export function pageMetadata(options: PageMetaOptions): Metadata {
  const { locale, routeKey, slug, title, description } = options;
  const params = slug ? { slug } : undefined;
  // Fall back to the PT path for the canonical: single-language
  // documents (blog posts) live at the PT-template URL whatever their
  // content language is.
  const canonicalPath =
    pathFor(routeKey, locale, params) ?? pathFor(routeKey, "pt", params);

  const languages: Record<string, string> = {};
  for (const loc of ["pt", "en"] as Locale[]) {
    if (loc === "en" && options.excludeEnTwin) continue;
    const locSlug = loc === locale ? slug : options.twinSlug ?? slug;
    const path = pathFor(routeKey, loc, locSlug ? { slug: locSlug } : undefined);
    if (path) languages[loc === "pt" ? "pt-BR" : "en"] = absoluteUrl(path);
  }
  const ptPath = pathFor(routeKey, "pt", params);
  if (ptPath) languages["x-default"] = absoluteUrl(ptPath);

  return {
    title,
    description,
    alternates: {
      ...(canonicalPath ? { canonical: absoluteUrl(canonicalPath) } : {}),
      languages,
    },
    openGraph: {
      title,
      description,
      ...(canonicalPath ? { url: absoluteUrl(canonicalPath) } : {}),
      siteName: SITE_NAME,
      locale: OG_LOCALE[locale],
      type: options.type ?? "website",
      ...(options.image
        ? { images: [{ url: absoluteUrl(options.image) }] }
        : {}),
      ...(options.type === "article" && options.publishedTime
        ? { publishedTime: options.publishedTime }
        : {}),
    },
  };
}

/* ------------------------------------------------------------------ */
/* JSON-LD                                                             */
/* ------------------------------------------------------------------ */

/**
 * The Organization record: contact details follow the same Branding
 * fields + built-in defaults the footer uses, and sameAs lists only
 * social profiles that are set, valid and switched on.
 */
export function organizationSchema(content: SiteContent) {
  const phone = content.contactPhone?.trim() || DEFAULT_CONTACT_PHONE;
  const email = content.contactEmail?.trim() || DEFAULT_CONTACT_EMAIL;
  const address = content.contactAddress?.trim() || DEFAULT_CONTACT_ADDRESS;

  const socials: Array<[string, boolean]> = [
    [content.socialFacebook, content.socialVisibility.facebook],
    [content.socialInstagram, content.socialVisibility.instagram],
    [content.socialTiktok, content.socialVisibility.tiktok],
  ];
  const sameAs = socials
    .filter(([, visible]) => visible)
    .map(([url]) => safeSocialUrl(url))
    .filter((url) => url !== "#");

  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    logo: absoluteUrl("/icon.png"),
    email,
    telephone: phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: address,
    },
    contactPoint: {
      "@type": "ContactPoint",
      telephone: phone,
      email,
    },
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}

/** Service record for a service page, provided by the Organization. */
export function serviceSchema(input: {
  name: string;
  description: string;
  serviceType: string;
  url: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: input.name,
    ...(input.description ? { description: input.description } : {}),
    serviceType: input.serviceType,
    url: absoluteUrl(input.url),
    provider: {
      "@type": "Organization",
      name: SITE_NAME,
      url: `${SITE_URL}/`,
    },
  };
}

/** BreadcrumbList from ordered { name, path } crumbs (paths are site-relative). */
export function breadcrumbSchema(items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}
