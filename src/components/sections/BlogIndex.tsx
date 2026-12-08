import Link from "next/link";
import PageHead from "./PageHead";
import type { SiteContent } from "@/lib/content";
import { t, type Locale } from "@/lib/i18n";
import { formatDate } from "@/lib/format";

/**
 * Blog index body, shared by /blogs and its EN twin /en/blogs. Posts
 * keep their own language (the existing posts are English); only the
 * page chrome differs per locale, so the listing itself is identical
 * on both. Design V3: a light PageHead opens the page and the posts
 * run as hairline rows.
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
      <PageHead
        eyebrow={t(locale, "nav.blog")}
        title={t(locale, "blog.heading")}
        intro={t(locale, "blog.intro")}
      />
      <div className="ow-blog-inner">
        {content.blogs.length === 0 ? (
          <p className="empty-state">{t(locale, "blog.empty")}</p>
        ) : (
          <div className="blog-grid">
            {content.blogs.map((blog, i) => (
              <article
                className="blog-card"
                key={blog.id}
                {...(i >= 3 ? { "data-reveal": "small" } : {})}
              >
                <time dateTime={blog.date}>{formatDate(blog.date)}</time>
                <h2>
                  <Link href={`/blogs/${blog.slug}`}>{blog.title}</Link>
                </h2>
                <p>{blog.excerpt}</p>
                <Link href={`/blogs/${blog.slug}`} className="blog-read">
                  {t(locale, "blog.readMore")}
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
