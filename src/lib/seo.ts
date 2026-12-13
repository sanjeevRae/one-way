/**
 * SEO plumbing for the public site (Slice D).
 *
 * One place builds every page's metadata — canonical, hreflang
 * alternates, OpenGraph and Twitter card — from the route table, so a
 * page and its EN twin can never disagree about their URLs.
 * Descriptions always come from real page copy (CMS fields or the
 * page_seo table); there is no code-side fallback text. The JSON-LD
 * builders below follow the same rule: every value comes from the
 * content store, and a field whose source is empty is omitted, never
 * invented.
 */

import type { Metadata } from "next";
import type { BlogPost, Career, SiteContent } from "./content";
import { pathFor, type RouteKey } from "./routes";
import { tr, type Locale } from "./i18n";
import { safeSocialUrl } from "./site";

export const SITE_URL = "https://onewaynepal.com";
export const SITE_NAME = "One Way Nepal";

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

/**
 * The share image for a route, from stored values only: the route's
 * own page_seo OG image, then the site-wide default row's, then the
 * hero photo slot. "" when none of them is set.
 */
export function ogImageFor(
  content: SiteContent,
  routeKey: RouteKey,
  locale: Locale
): string {
  return (
    content.pageSeo?.[routeKey]?.[locale]?.ogImage?.trim() ||
    content.pageSeo?.default?.[locale]?.ogImage?.trim() ||
    content.siteSettings?.img_hero_desktop?.trim() ||
    ""
  );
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
  /**
   * True for the shared single-URL documents (careers, legal pages):
   * both locales are served by the same URL, so hreflang advertises
   * only x-default instead of claiming two locale URLs.
   */
  singleUrl?: boolean;
}

/**
 * Builds the Metadata for one public page: self-referencing canonical,
 * hreflang alternates for every locale the route table gives the page
 * (PT-only pages — blog posts — reference only themselves), a complete
 * OpenGraph block in the page's locale, and the matching Twitter card.
 */
export function pageMetadata(options: PageMetaOptions): Metadata {
  const { locale, routeKey, slug, title, description } = options;
  const params = slug ? { slug } : undefined;
  // Fall back to the PT path for the canonical: single-language
  // documents (blog posts) live at the PT-template URL whatever their
  // content language is.
  const canonicalPath =
    pathFor(routeKey, locale, params) ?? pathFor(routeKey, "pt", params);
  const image = options.image?.trim() || "";

  const languages: Record<string, string> = {};
  if (!options.singleUrl) {
    for (const loc of ["pt", "en"] as Locale[]) {
      if (loc === "en" && options.excludeEnTwin) continue;
      const locSlug = loc === locale ? slug : options.twinSlug ?? slug;
      const path = pathFor(routeKey, loc, locSlug ? { slug: locSlug } : undefined);
      if (path) languages[loc === "pt" ? "pt-BR" : "en"] = absoluteUrl(path);
    }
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
      ...(image ? { images: [{ url: absoluteUrl(image) }] } : {}),
      ...(options.type === "article" && options.publishedTime
        ? { publishedTime: options.publishedTime }
        : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      ...(image ? { images: [absoluteUrl(image)] } : {}),
    },
  };
}

/* ------------------------------------------------------------------ */
/* JSON-LD                                                             */
/* ------------------------------------------------------------------ */

/** Social profile URLs that are set, valid and switched on. */
export function visibleSocialUrls(content: SiteContent): string[] {
  const socials: Array<[string, boolean]> = [
    [content.socialFacebook, content.socialVisibility.facebook],
    [content.socialInstagram, content.socialVisibility.instagram],
    [content.socialTiktok, content.socialVisibility.tiktok],
  ];
  return socials
    .filter(([, visible]) => visible)
    .map(([url]) => safeSocialUrl(url))
    .filter((url) => url !== "#");
}

/**
 * The Organization record: contact details are the Branding fields
 * from the content store (the only source), sameAs lists only social
 * profiles that are set, valid and switched on, and knowsAbout names
 * the services the CMS actually lists. Empty sources omit their
 * field entirely.
 */
export function organizationSchema(content: SiteContent) {
  const phone = content.contactPhone?.trim() || "";
  const email = content.contactEmail?.trim() || "";
  const address = content.contactAddress?.trim() || "";
  const description =
    content.pageSeo?.default?.en?.description?.trim() ||
    content.pageSeo?.default?.pt?.description?.trim() ||
    "";
  const sameAs = visibleSocialUrls(content);
  const knowsAbout = (content.services ?? [])
    .map((s) => s.label?.trim())
    .filter(Boolean);

  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: content.siteSettings?.site_name?.trim() || SITE_NAME,
    url: `${SITE_URL}/`,
    logo: absoluteUrl("/icon.png"),
    ...(description ? { description } : {}),
    ...(email ? { email } : {}),
    ...(phone ? { telephone: phone } : {}),
    ...(address
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: address,
          },
        }
      : {}),
    ...(phone || email
      ? {
          contactPoint: {
            "@type": "ContactPoint",
            contactType: "customer support",
            ...(phone ? { telephone: phone } : {}),
            ...(email ? { email } : {}),
            availableLanguage: ["Portuguese", "English"],
          },
        }
      : {}),
    ...(knowsAbout.length > 0 ? { knowsAbout } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}

/** The WebSite record, published by the Organization. */
export function websiteSchema(content: SiteContent, locale: Locale) {
  const description =
    content.pageSeo?.default?.[locale]?.description?.trim() || "";
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: content.siteSettings?.site_name?.trim() || SITE_NAME,
    url: `${SITE_URL}/`,
    inLanguage: ["pt-BR", "en"],
    ...(description ? { description } : {}),
    publisher: { "@id": `${SITE_URL}/#organization` },
  };
}

/**
 * FAQPage from the questions the page actually shows (already
 * localised by the caller, same slice the FAQ section renders).
 * Returns null when there is nothing truthful to publish.
 */
export function faqSchema(
  faqs: Array<{ question: string; answer: string }>
): Record<string, unknown> | null {
  const usable = faqs.filter(
    (f) => f.question.trim() !== "" && f.answer.trim() !== ""
  );
  if (usable.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: usable.map((f) => ({
      "@type": "Question",
      name: plainText(f.question),
      acceptedAnswer: {
        "@type": "Answer",
        text: plainText(f.answer),
      },
    })),
  };
}

/**
 * FAQPage for the homepage, built from exactly the questions the
 * FAQ section renders: same visibility switch, same filter, same
 * localisation keys, same first-five slice as FaqTeaser.
 */
export function homeFaqSchema(
  content: SiteContent,
  locale: Locale
): Record<string, unknown> | null {
  if (!content.sectionVisibility.faqs) return null;
  const faqs = (content.faqs ?? [])
    .filter((f) => f.question.trim() !== "")
    .map((f, i) => ({
      question: tr(locale, f.question, content.translations, `faq.${i}.question`),
      answer: tr(locale, f.answer, content.translations, `faq.${i}.answer`),
    }))
    .slice(0, 5);
  return faqSchema(faqs);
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
      "@id": `${SITE_URL}/#organization`,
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

/** ItemList of named pages (services overview, work index, blog index). */
export function itemListSchema(
  items: Array<{ name: string; path: string }>
): Record<string, unknown> | null {
  const usable = items.filter((i) => i.name.trim() !== "" && i.path);
  if (usable.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: usable.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      url: absoluteUrl(item.path),
    })),
  };
}

/** BlogPosting for one post; author/publisher are the Organization. */
export function articleSchema(blog: BlogPost, content: SiteContent) {
  const path = pathFor("blogPost", "pt", { slug: blog.slug }) ?? "/";
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: blog.title,
    ...(blog.excerpt?.trim() ? { description: plainText(blog.excerpt) } : {}),
    ...(blog.image ? { image: absoluteUrl(blog.image) } : {}),
    ...(blog.date ? { datePublished: blog.date } : {}),
    inLanguage: blog.lang === "pt" ? "pt-BR" : "en",
    mainEntityOfPage: absoluteUrl(path),
    author: {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: content.siteSettings?.site_name?.trim() || SITE_NAME,
      url: `${SITE_URL}/`,
    },
    publisher: { "@id": `${SITE_URL}/#organization` },
  };
}

const EMPLOYMENT_TYPES: Record<string, string> = {
  "full-time": "FULL_TIME",
  "full time": "FULL_TIME",
  "part-time": "PART_TIME",
  "part time": "PART_TIME",
  contract: "CONTRACTOR",
  contractor: "CONTRACTOR",
  internship: "INTERN",
  intern: "INTERN",
  temporary: "TEMPORARY",
  volunteer: "VOLUNTEER",
};

/**
 * JobPosting for one open role on /careers (roles render inline there;
 * there are no detail pages). Only stored facts are emitted: no
 * datePosted exists in the CMS, so none is claimed.
 */
export function jobPostingSchema(job: Career, content: SiteContent) {
  const description = plainText(
    (job.description ?? "").replace(/<[^>]*>/g, " ")
  );
  const employmentType =
    EMPLOYMENT_TYPES[(job.type ?? "").trim().toLowerCase()] || "";
  const location = job.location?.trim() || "";
  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    ...(description ? { description } : {}),
    ...(employmentType ? { employmentType } : {}),
    hiringOrganization: {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: content.siteSettings?.site_name?.trim() || SITE_NAME,
      url: `${SITE_URL}/`,
    },
    ...(location
      ? {
          jobLocation: {
            "@type": "Place",
            address: {
              "@type": "PostalAddress",
              addressLocality: location,
            },
          },
        }
      : {}),
    url: absoluteUrl(pathFor("careers", "pt") ?? "/careers"),
  };
}

/**
 * OfferCatalog from the stored pricing cards, titles and price lines
 * already localised by the caller. A numeric price is claimed only
 * when the price line carries a clean US dollar amount ("from
 * US$ 300", "US$ 150/month"); "Sob consulta" / "On request" cards
 * get no price at all. The stored price line itself always rides
 * along as the offer description so nothing is restated differently.
 */
export function pricingSchema(
  cards: Array<{ title: string; priceLine: string; description?: string }>,
  locale: Locale
): Record<string, unknown> | null {
  const offers: Array<Record<string, unknown>> = [];
  const url = absoluteUrl(pathFor("precos", locale) ?? "/precos");
  for (const card of cards) {
    const priceText = card.priceLine?.trim() || "";
    const match = /US\$\s*([\d.,]+)/.exec(priceText);
    offers.push({
      "@type": "Offer",
      name: card.title,
      url,
      ...(card.description?.trim() || priceText
        ? {
            description: [card.description?.trim(), priceText]
              .filter(Boolean)
              .join(" — "),
          }
        : {}),
      ...(match
        ? {
            price: match[1].replace(/,/g, ""),
            priceCurrency: "USD",
          }
        : {}),
    });
  }
  if (offers.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "OfferCatalog",
    name: SITE_NAME,
    url,
    itemListElement: offers,
  };
}
