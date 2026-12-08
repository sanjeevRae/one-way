import type { Metadata } from "next";
import { getContentStore } from "@/lib/db";
import BlogIndex from "@/components/sections/BlogIndex";
import { pageMetadata } from "@/lib/seo";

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
    title: seo?.title?.trim() || "Blogs | One Way Nepal",
    description:
      seo?.description?.trim() ||
      "Ideas on design, development and AI from the One Way Nepal team.",
    ...(seo?.ogImage?.trim() ? { image: seo.ogImage.trim() } : {}),
  });
}

export default async function BlogsPage() {
  const content = await getContentStore();
  return <BlogIndex content={content} locale="pt" />;
}
