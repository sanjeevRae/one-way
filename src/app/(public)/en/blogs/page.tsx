import type { Metadata } from "next";
import { getContentStore } from "@/lib/db";
import BlogIndex from "@/components/sections/BlogIndex";
import SetLang from "@/components/SetLang";
import JsonLd from "@/components/JsonLd";
import { t } from "@/lib/i18n";
import { pathFor } from "@/lib/routes";
import {
  pageMetadata,
  breadcrumbSchema,
  itemListSchema,
  ogImageFor,
} from "@/lib/seo";

// EN twin of /blogs (the route table and the header's Blog link have
// always pointed here). Posts keep their own language — the existing
// posts are English — so the listing is the shared one.
export const dynamic = "force-dynamic";

/* Title/description come from page_seo ('blogs', EN row — seeded
 * with the literals that used to be hardcoded here). */
export async function generateMetadata(): Promise<Metadata> {
  const content = await getContentStore();
  const seo = content.pageSeo?.blogs?.en;
  return pageMetadata({
    locale: "en",
    routeKey: "blogs",
    title: seo?.title?.trim() || "",
    description: seo?.description?.trim() || "",
    image: ogImageFor(content, "blogs", "en"),
  });
}

export default async function EnglishBlogsPage() {
  const content = await getContentStore();
  const locale = "en" as const;
  const posts = itemListSchema(
    (content.blogs ?? [])
      .filter((b) => b.slug)
      .map((b) => ({
        name: b.title,
        path: pathFor("blogPost", "pt", { slug: b.slug }) ?? "",
      }))
  );
  return (
    <>
      <SetLang lang="en" />
      <JsonLd
        data={breadcrumbSchema([
          { name: t(locale, "crumb.home"), path: pathFor("home", locale) ?? "/en" },
          { name: t(locale, "nav.blog"), path: pathFor("blogs", locale) ?? "/en/blogs" },
        ])}
      />
      {posts && <JsonLd data={posts} />}
      <BlogIndex content={content} locale="en" />
    </>
  );
}
