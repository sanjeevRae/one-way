import type { Metadata } from "next";
import { renderRich } from "@/components/ContentRenderer";
import SmoothToc from "@/components/SmoothToc";
import { getContentStore } from "@/lib/db";

// Server-render per request so admin edits in MySQL show live (CMS behavior).
export const dynamic = "force-dynamic";

/* The tab title comes from page_seo ('privacy' — seeded with the
 * literal that used to be hardcoded here). The page is a single
 * shared document for both locales, so the PT row is the canonical
 * one, exactly as the static export behaved. */
export async function generateMetadata(): Promise<Metadata> {
  const content = await getContentStore();
  const seo = content.pageSeo?.privacy?.pt;
  return {
    title: seo?.title?.trim() || "Privacy Policy | One Way Nepal",
  };
}

export default async function PrivacyPolicyPage() {
  const { privacyPolicy } = await getContentStore();
  const { toc, html } = renderRich(privacyPolicy.content);

  return (
    <main className="content-main">
      <div className="legal-layout">
        <aside className="legal-toc">
          <SmoothToc items={toc} title="Contents" />
        </aside>
        <article className="legal-page">
          <h1>{privacyPolicy.title || "Privacy Policy"}</h1>
          <p className="legal-updated">Last updated: January 2026</p>
          <div
            className="prose-blocks"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </article>
      </div>
    </main>
  );
}