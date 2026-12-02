import type { Metadata } from "next";
import { getContentStore } from "@/lib/db";
import BlogIndex from "@/components/sections/BlogIndex";
import { pageMetadata } from "@/lib/seo";

// Server-render per request so admin edits in MySQL show live (CMS behavior).
export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  locale: "pt",
  routeKey: "blogs",
  title: "Blogs | One Way Nepal",
  description: "Ideas on design, development and AI from the One Way Nepal team.",
});

export default async function BlogsPage() {
  const content = await getContentStore();
  return <BlogIndex content={content} locale="pt" />;
}
