import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { renderRich } from "@/components/ContentRenderer";
import SmoothToc from "@/components/SmoothToc";
import { getContentStore } from "@/lib/db";
import { formatDate } from "@/lib/format";
import JsonLd from "@/components/JsonLd";
import { t } from "@/lib/i18n";
import { pathFor } from "@/lib/routes";
import { focalStyle } from "@/lib/imageFocal";
import {
  pageMetadata,
  articleSchema,
  breadcrumbSchema,
  ogImageFor,
  SITE_NAME,
} from "@/lib/seo";

// Server-render per request so admin edits in MySQL show live (CMS behavior).
export const dynamic = "force-dynamic";

interface BlogDetailProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: BlogDetailProps): Promise<Metadata> {
  const { slug } = await params;
  const content = await getContentStore();
  const blog = content.blogs.find((b) => b.slug === slug);
  if (!blog) {
    /* The not-found fallback title comes from page_seo ('blogPost' —
     * seeded with the literal that used to be hardcoded here). */
    const fallback = content.pageSeo?.blogPost?.pt?.title?.trim();
    return { title: fallback || "" };
  }
  // Posts are single-language documents with no locale twin, so the
  // alternates reference only the post's own URL.
  return pageMetadata({
    locale: blog.lang === "pt" ? "pt" : "en",
    routeKey: "blogPost",
    slug,
    title: `${blog.title} | ${SITE_NAME}`,
    description: blog.excerpt,
    type: "article",
    ...(blog.date ? { publishedTime: blog.date } : {}),
    image:
      blog.image ||
      ogImageFor(content, "blogPost", blog.lang === "pt" ? "pt" : "en"),
  });
}

export default async function BlogDetailPage({ params }: BlogDetailProps) {
  const { slug } = await params;
  const content = await getContentStore();
  const blog = content.blogs.find((b) => b.slug === slug);

  if (!blog) notFound();

  const { toc, html } = renderRich(blog.content);

  const locale = blog.lang === "pt" ? ("pt" as const) : ("en" as const);
  return (
    <main className="content-main">
      <JsonLd data={articleSchema(blog, content)} />
      <JsonLd
        data={breadcrumbSchema([
          { name: t(locale, "crumb.home"), path: pathFor("home", locale) ?? "/" },
          { name: t(locale, "nav.blog"), path: pathFor("blogs", locale) ?? "/blogs" },
          {
            name: blog.title,
            path: pathFor("blogPost", "pt", { slug: blog.slug }) ?? "/blogs",
          },
        ])}
      />
      <article className="article-page">
        <time dateTime={blog.date}>{formatDate(blog.date)}</time>
        <h1>{blog.title}</h1>
        {blog.excerpt && <p className="article-excerpt">{blog.excerpt}</p>}
        {blog.image && (
          <div className="article-image">
            <img src={blog.image} alt={blog.title} loading="lazy" decoding="async" style={focalStyle(blog.image)} />
          </div>
        )}
        <div className="article-with-toc">
          <aside className="article-toc-side">
            <SmoothToc items={toc} title="In this article" />
          </aside>
          <div
            className="prose-blocks"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </div>
      </article>
    </main>
  );
}