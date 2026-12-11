import type { Metadata } from "next";
import { getContentStore } from "@/lib/db";
import BlogIndex from "@/components/sections/BlogIndex";
import JsonLd from "@/components/JsonLd";
import { t } from "@/lib/i18n";
import { pathFor } from "@/lib/routes";
import {
  pageMetadata,
  breadcrumbSchema,
  itemListSchema,
  ogImageFor,
} from "@/lib/seo";

// Server-render per request so admin edits in MySQL show live (CMS behavior).
export const dynamic = "force-dynamic";

/* Title/description come from page_seo ('blogs', PT row — seeded
 * with the literals that used to be hardcoded here). */
export async function generateMetadata(): Promise<Metadata> {
  const content = await getContentStore();
  const seo = content.pageSeo?.blogs?.pt;
  return pageMetadata({
    locale: "pt",
    routeKey: "blogs",
    title: seo?.title?.trim() || "",
    description:
      seo?.description?.trim() || "",
    image: ogImageFor(content, "blogs", "pt"),
  });
}

export default async function BlogsPage() {
  const content = await getContentStore();
  const locale = "pt" as const;
  const posts = itemListSchema(
    (content.blogs ?? [])
      .filter((b) => b.slug)
      .map((b) => ({
        name: b.title,
        path: pathFor("blogPost", locale, { slug: b.slug }) ?? "",
      }))
  );
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: t(locale, "crumb.home"), path: pathFor("home", locale) ?? "/" },
          { name: t(locale, "nav.blog"), path: pathFor("blogs", locale) ?? "/blogs" },
        ])}
      />
      {posts && <JsonLd data={posts} />}
      <BlogIndex content={content} locale="pt" />
    </>
  );
}
