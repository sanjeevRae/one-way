import Link from "next/link";
import type { SiteContent } from "@/lib/content";
import { formatDate } from "@/lib/format";

/**
 * Blog index body, shared by /blogs and its EN twin /en/blogs. Posts
 * keep their own language (the existing posts are English); only the
 * page chrome/metadata differ per locale, so the listing itself is
 * identical on both.
 */
export default function BlogIndex({ content }: { content: SiteContent }) {
  return (
    <main className="content-main">
      <section className="page-hero">
        <span className="page-kicker">Insights</span>
        <h1>Blogs</h1>
        <p>Ideas on design, development and artificial intelligence from the One Way Nepal team.</p>
      </section>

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
    </main>
  );
}
