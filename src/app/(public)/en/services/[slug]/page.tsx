import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getContentStore } from "@/lib/db";
import ServicePage from "@/components/sections/ServicePage";
import SetLang from "@/components/SetLang";
import { serviceEnByEnSlug, servicePtSlug } from "@/lib/i18n";
import { primeContent } from "@/lib/prime";
import { pageMetadata, ogImageFor, SITE_NAME } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  /* The store loads first so the slug/copy lookups below resolve
   * from the service_translations rows (primed) — the only source;
   * a service without a translation row 404s in English. */
  const content = await getContentStore();
  primeContent(content);
  const en = serviceEnByEnSlug(slug);
  if (!en) return {};
  const service = (content.services ?? []).find(
    (s) => s.slug === servicePtSlug(slug)
  );
  if (!service) return {};
  return pageMetadata({
    locale: "en",
    routeKey: "service",
    slug,
    twinSlug: servicePtSlug(slug),
    title: `${en.pageTitle || service.label} | ${SITE_NAME}`,
    description: en.summary?.trim() || "",
    image: ogImageFor(content, "service", "en"),
  });
}

/**
 * EN service pages exist ONLY for the core slugs with full English
 * copy — a service_translations row, or the dictionary as the
 * interim net — any other slug has no EN twin and 404s here (the PT
 * page remains the canonical one). The URL slug is the English one
 * ("design"); it resolves to the PT service ("design-grafico")
 * through the translation row's slug (or the slug map in i18n).
 */
export default async function EnglishServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const content = await getContentStore();
  primeContent(content);
  const en = serviceEnByEnSlug(slug);
  if (!en) notFound();

  const service = (content.services ?? []).find(
    (s) => s.slug === servicePtSlug(slug)
  );
  if (!service) notFound();

  return (
    <>
      <SetLang lang="en" />
      <ServicePage
        content={content}
        locale="en"
        service={service}
        display={{
          pageTitle: en.pageTitle,
          summary: en.summary,
          includesTitle: en.includesTitle,
          includes: en.includes,
          processSteps: en.processSteps,
          audienceTitle: en.audienceTitle,
          audience: en.audience,
          audienceNote: en.audienceNote,
          audienceImage: en.audienceImage,
          extras: en.extras,
          workStyle: en.workStyle,
          workImage: en.workImage,
        }}
      />
    </>
  );
}
