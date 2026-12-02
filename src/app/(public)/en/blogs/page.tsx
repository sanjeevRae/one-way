import type { Metadata } from "next";
import { getContentStore } from "@/lib/db";
import BlogIndex from "@/components/sections/BlogIndex";
import SetLang from "@/components/SetLang";
import { pageMetadata } from "@/lib/seo";

// EN twin of /blogs (the route table and the header's Blog link have
// always pointed here). Posts keep their own language — the existing
// posts are English — so the listing is the shared one.
export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  locale: "en",
  routeKey: "blogs",
  title: "Blogs | One Way Nepal",
  description: "Ideas on design, development and AI from the One Way Nepal team.",
});

export default async function EnglishBlogsPage() {
  const content = await getContentStore();
  return (
    <>
      <SetLang lang="en" />
      <BlogIndex content={content} locale="en" />
    </>
  );
}
