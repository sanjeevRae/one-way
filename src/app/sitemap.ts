import type { MetadataRoute } from "next";
import { getContentStore } from "@/lib/db";
import { pathFor, type RouteKey } from "@/lib/routes";
import { serviceEnSlug } from "@/lib/i18n";
import { primeContent } from "@/lib/prime";
import { SITE_URL } from "@/lib/seo";

// Content-driven (services, cases and posts come from the CMS), so the
// sitemap renders per request like the pages themselves.
export const dynamic = "force-dynamic";

/**
 * Every public URL, generated from the route table: static routes in
 * both locales where a twin exists, one entry per service (EN only for
 * the core slugs that have an EN page), per case study (both locales)
 * and per blog post.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const content = await getContentStore();
  primeContent(content);
  const entries: MetadataRoute.Sitemap = [];
  const seen = new Set<string>();

  const add = (
    path: string | null,
    options?: { lastModified?: Date; priority?: number }
  ) => {
    if (!path || seen.has(path)) return;
    seen.add(path);
    entries.push({
      url: `${SITE_URL}${path}`,
      ...(options?.lastModified ? { lastModified: options.lastModified } : {}),
      ...(options?.priority ? { priority: options.priority } : {}),
    });
  };

  const staticRoutes: Array<{ key: RouteKey; priority: number }> = [
    { key: "home", priority: 1 },
    { key: "servicos", priority: 0.9 },
    { key: "trabalhos", priority: 0.8 },
    { key: "sobre", priority: 0.7 },
    { key: "precos", priority: 0.8 },
    { key: "blogs", priority: 0.7 },
    { key: "careers", priority: 0.5 },
    { key: "privacy", priority: 0.3 },
    { key: "terms", priority: 0.3 },
  ];
  for (const { key, priority } of staticRoutes) {
    // Shared single-URL pages (careers, legal) have en === pt; add()
    // dedupes them.
    add(pathFor(key, "pt"), { priority });
    add(pathFor(key, "en"), { priority });
  }

  for (const service of content.services ?? []) {
    if (!service.slug) continue;
    add(pathFor("service", "pt", { slug: service.slug }), { priority: 0.8 });
    const enSlug = serviceEnSlug(service.slug);
    if (enSlug) {
      add(pathFor("service", "en", { slug: enSlug }), { priority: 0.8 });
    }
  }

  for (const work of content.works ?? []) {
    if (!work.slug) continue;
    add(pathFor("case", "pt", { slug: work.slug }), { priority: 0.7 });
    add(pathFor("case", "en", { slug: work.slug }), { priority: 0.7 });
  }

  for (const blog of content.blogs ?? []) {
    if (!blog.slug) continue;
    const parsed = blog.date ? new Date(blog.date) : null;
    add(pathFor("blogPost", "pt", { slug: blog.slug }), {
      priority: 0.6,
      ...(parsed && !Number.isNaN(parsed.getTime())
        ? { lastModified: parsed }
        : {}),
    });
  }

  return entries;
}
