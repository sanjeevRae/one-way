import type { MetadataRoute } from "next";
import { getContentStore } from "@/lib/db";
import { pathFor, type RouteKey } from "@/lib/routes";
import { serviceEnSlug } from "@/lib/i18n";
import { primeContent } from "@/lib/prime";
import { SITE_URL, absoluteUrl } from "@/lib/seo";

// Content-driven (services, cases and posts come from the CMS), so the
// sitemap renders per request like the pages themselves.
export const dynamic = "force-dynamic";

type ChangeFrequency = NonNullable<
  MetadataRoute.Sitemap[number]["changeFrequency"]
>;

/**
 * Every public URL, generated from the route table: static routes in
 * both locales where a twin exists, one entry per service (EN only for
 * the core slugs that have an EN page), per case study (both locales)
 * and per blog post. Entries with a twin carry hreflang alternates
 * (pt-BR, en, x-default = the PT URL, matching the page metadata);
 * the shared single-URL documents (careers, legal) and PT-only blog
 * posts advertise only themselves. lastModified is claimed only where
 * the CMS stores a real date (blog posts) — never invented.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const content = await getContentStore();
  primeContent(content);
  const entries: MetadataRoute.Sitemap = [];
  const seen = new Set<string>();

  const addPair = (
    ptPath: string | null,
    enPath: string | null,
    options: {
      priority: number;
      changeFrequency: ChangeFrequency;
      lastModified?: Date;
    }
  ) => {
    const languages: Record<string, string> = {};
    // Shared single-URL documents claim no locale, only x-default.
    if (ptPath && enPath !== ptPath) languages["pt-BR"] = absoluteUrl(ptPath);
    if (enPath && enPath !== ptPath) languages["en"] = absoluteUrl(enPath);
    if (ptPath) languages["x-default"] = absoluteUrl(ptPath);

    for (const path of [ptPath, enPath]) {
      if (!path || seen.has(path)) continue;
      seen.add(path);
      entries.push({
        url: `${SITE_URL}${path}`,
        changeFrequency: options.changeFrequency,
        priority: options.priority,
        ...(options.lastModified
          ? { lastModified: options.lastModified }
          : {}),
        alternates: { languages },
      });
    }
  };

  const staticRoutes: Array<{
    key: RouteKey;
    priority: number;
    changeFrequency: ChangeFrequency;
  }> = [
    { key: "home", priority: 1, changeFrequency: "weekly" },
    { key: "servicos", priority: 0.9, changeFrequency: "monthly" },
    { key: "trabalhos", priority: 0.8, changeFrequency: "monthly" },
    { key: "sobre", priority: 0.7, changeFrequency: "monthly" },
    { key: "precos", priority: 0.8, changeFrequency: "monthly" },
    { key: "blogs", priority: 0.7, changeFrequency: "weekly" },
    { key: "careers", priority: 0.5, changeFrequency: "weekly" },
    { key: "privacy", priority: 0.3, changeFrequency: "yearly" },
    { key: "terms", priority: 0.3, changeFrequency: "yearly" },
  ];
  for (const { key, priority, changeFrequency } of staticRoutes) {
    // Shared single-URL pages (careers, legal) have en === pt;
    // addPair() dedupes them and advertises only x-default.
    addPair(pathFor(key, "pt"), pathFor(key, "en"), {
      priority,
      changeFrequency,
    });
  }

  for (const service of content.services ?? []) {
    if (!service.slug) continue;
    const enSlug = serviceEnSlug(service.slug);
    addPair(
      pathFor("service", "pt", { slug: service.slug }),
      enSlug ? pathFor("service", "en", { slug: enSlug }) : null,
      { priority: 0.8, changeFrequency: "monthly" }
    );
  }

  for (const work of content.works ?? []) {
    if (!work.slug) continue;
    addPair(
      pathFor("case", "pt", { slug: work.slug }),
      pathFor("case", "en", { slug: work.slug }),
      { priority: 0.7, changeFrequency: "monthly" }
    );
  }

  for (const blog of content.blogs ?? []) {
    if (!blog.slug) continue;
    const parsed = blog.date ? new Date(blog.date) : null;
    addPair(pathFor("blogPost", "pt", { slug: blog.slug }), null, {
      priority: 0.6,
      changeFrequency: "monthly",
      ...(parsed && !Number.isNaN(parsed.getTime())
        ? { lastModified: parsed }
        : {}),
    });
  }

  return entries;
}
