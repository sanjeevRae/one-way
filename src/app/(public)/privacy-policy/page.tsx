import type { Metadata } from "next";
import { renderRich } from "@/components/ContentRenderer";
import SmoothToc from "@/components/SmoothToc";
import { getContentStore } from "@/lib/db";
import { primeContent } from "@/lib/prime";
import JsonLd from "@/components/JsonLd";
import { t } from "@/lib/i18n";
import { pathFor } from "@/lib/routes";
import {
  pageMetadata,
  breadcrumbSchema,
  ogImageFor,
} from "@/lib/seo";

// Server-render per request so admin edits in MySQL show live (CMS behavior).
export const dynamic = "force-dynamic";

/* The tab title comes from page_seo ('privacy' — seeded with the
 * literal that used to be hardcoded here). The page is a single
 * shared document for both locales, so the PT row is the canonical
 * one, exactly as the static export behaved. */
export async function generateMetadata(): Promise<Metadata> {
  const content = await getContentStore();
  const seo = content.pageSeo?.privacy?.pt;
  return pageMetadata({
    locale: "pt",
    routeKey: "privacy",
    title: seo?.title?.trim() || "",
    description: seo?.description?.trim() || "",
    image: ogImageFor(content, "privacy", "pt"),
    singleUrl: true,
  });
}

export default async function PrivacyPolicyPage() {
  const content = await getContentStore();
  primeContent(content);
  const { privacyPolicy } = content;
  const { toc, html } = renderRich(privacyPolicy.content);

  return (
    <main className="content-main">
      <JsonLd
        data={breadcrumbSchema([
          { name: t("pt", "crumb.home"), path: pathFor("home", "pt") ?? "/" },
          {
            name: privacyPolicy.title,
            path: pathFor("privacy", "pt") ?? "/",
          },
        ])}
      />
      <div className="legal-layout">
        <aside className="legal-toc">
          <SmoothToc items={toc} title={t("pt", "legal.tocTitle")} />
        </aside>
        <article className="legal-page">
          <h1>{privacyPolicy.title}</h1>
          <p className="legal-updated">{t("pt", "legal.updated")}</p>
          <div
            className="prose-blocks"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </article>
      </div>
    </main>
  );
}