import type { Metadata } from "next";
import { getContentStore } from "@/lib/db";
import BlogIndex from "@/components/sections/BlogIndex";
import SetLang from "@/components/SetLang";
import { pageMetadata } from "@/lib/seo";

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
    title: seo?.title?.trim() || "Blogs | One Way Nepal",
    description:
      seo?.description?.trim() ||
      "Ideas on design, development and AI from the One Way Nepal team.",
    ...(seo?.ogImage?.trim() ? { image: seo.ogImage.trim() } : {}),
  });
}

export default async function EnglishBlogsPage() {
  const content = await getContentStore();
  return (
    <>
      <SetLang lang="en" />
      <BlogIndex content={content} locale="en" />
    </>
  );
}
