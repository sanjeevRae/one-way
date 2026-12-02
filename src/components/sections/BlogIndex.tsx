import Link from "next/link";
import PageBanner from "./PageBanner";
import type { SiteContent } from "@/lib/content";
import { t, type Locale } from "@/lib/i18n";
import { formatDate } from "@/lib/format";

/**
 * Blog index body, shared by /blogs and its EN twin /en/blogs. Posts
 * keep their own language (the existing posts are English); only the
 * page chrome differs per locale, so the listing itself is identical
 * on both. Redesign R2: the deep-teal banner opens the page.
 */
export default function BlogIndex({
  content,
  locale,
}: {
  content: SiteContent;
  locale: Locale;
}) {
  return (
    <main className="ow-blog-main">
      <PageBanner
        eyebrow={t(locale, "nav.blog")}
        title={t(locale, "blog.heading")}
        intro={t(locale, "blog.intro")}
      />
      <div className="ow-blog-inner">
        {content.blogs.length === 0 ? (
          <p className="empty-state">No blog posts yet. Check back soon.</p>
        ) : (
          <div className="blog-grid">
            {content.blogs.map((blog) => (
              <article className="blog-card" key={blog.id}>
                <time dateTime={blog.date}>{formatDate(blog.date)}</time>
                <h2>
                  <Link href={`/blogs/${blog.slug}`}>{blog.title}</Link>
                </h2>
                <p>{blog.excerpt}</p>
                <Link href={`/blogs/${blog.slug}`} className="blog-read">
                  Read more →
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
