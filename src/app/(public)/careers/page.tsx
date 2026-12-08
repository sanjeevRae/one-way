import type { Metadata } from "next";
import { headers } from "next/headers";
import { renderRich } from "@/components/ContentRenderer";
import { getContentStore } from "@/lib/db";
import { primeContent } from "@/lib/prime";
import { t, type Locale } from "@/lib/i18n";
import { DEFAULT_CONTACT_EMAIL } from "@/lib/site";

// Server-render per request so admin edits in MySQL show live (CMS behavior).
export const dynamic = "force-dynamic";

/**
 * The careers chrome (kicker, heading, intro, empty state, Apply)
 * used to be English literals baked into this page — on both locales.
 * It now reads ui_strings (group "careers"); the seeded values are
 * exactly those literals in both locales, so the rendering is
 * unchanged until the admin edits or translates the rows. The page
 * metadata comes from page_seo ('careers') the same way, and the
 * contact address from the Branding email field.
 */
export async function generateMetadata(): Promise<Metadata> {
  const content = await getContentStore();
  primeContent(content);
  const requestHeaders = await headers();
  const locale: Locale = requestHeaders.get("x-locale") === "en" ? "en" : "pt";
  const seo = content.pageSeo?.careers?.[locale];
  return {
    title: seo?.title?.trim() || "Careers | One Way Nepal",
    description:
      seo?.description?.trim() ||
      "Join the One Way Nepal team — branding, design, development and AI.",
  };
}

export default async function CareersPage() {
  const content = await getContentStore();
  primeContent(content);
  const { careers } = content;
  const requestHeaders = await headers();
  const locale: Locale = requestHeaders.get("x-locale") === "en" ? "en" : "pt";
  const email = content.contactEmail?.trim() || DEFAULT_CONTACT_EMAIL;

  return (
    <main className="content-main">
      <section className="page-hero">
        <span className="page-kicker">{t(locale, "careers.kicker")}</span>
        <h1>{t(locale, "careers.heading")}</h1>
        <p>{t(locale, "careers.intro")}</p>
      </section>

      {careers.length === 0 ? (
        <p className="empty-state">
          {t(locale, "careers.emptyBefore")}{" "}
          <a href={`mailto:${email}`}>{email}</a>{" "}
          {t(locale, "careers.emptyAfter")}
        </p>
      ) : (
        <div className="careers-list">
          {careers.map((job) => {
            const { html } = renderRich(job.description);
            return (
              <article className="career-card" key={job.id}>
                <div className="career-card-head">
                  <div>
                    <h2>{job.title}</h2>
                    <div className="career-meta">
                      <span>{job.type}</span>
                      <span>{job.location}</span>
                    </div>
                  </div>
                  <a
                    className="career-apply"
                    href={`mailto:${email}?subject=${encodeURIComponent(
                      t(locale, "careers.subject").replace("{title}", job.title)
                    )}`}
                  >
                    {t(locale, "careers.apply")}
                  </a>
                </div>
                <div
                  className="career-description prose-blocks"
                  dangerouslySetInnerHTML={{ __html: html }}
                />
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
