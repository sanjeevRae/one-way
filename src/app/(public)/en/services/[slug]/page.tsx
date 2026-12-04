import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getContentStore } from "@/lib/db";
import ServicePage from "@/components/sections/ServicePage";
import SetLang from "@/components/SetLang";
import { serviceEnByEnSlug, servicePtSlug } from "@/lib/i18n";
import { pageMetadata, DEFAULT_DESCRIPTION } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const en = serviceEnByEnSlug(slug);
  if (!en) return {};
  const content = await getContentStore();
  const service = (content.services ?? []).find(
    (s) => s.slug === servicePtSlug(slug)
  );
  if (!service) return {};
  return pageMetadata({
    locale: "en",
    routeKey: "service",
    slug,
    twinSlug: servicePtSlug(slug),
    title: `${en.pageTitle || service.label} | One Way Nepal`,
    description: en.summary?.trim() || DEFAULT_DESCRIPTION.en,
  });
}

/**
 * EN service pages exist ONLY for the core slugs with full English
 * copy in the dictionary — any other slug has no EN twin and 404s
 * here (the PT page remains the canonical one). The URL slug is the
 * English one ("design"); it resolves to the PT service
 * ("design-grafico") through the slug map in i18n.
 */
export default async function EnglishServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const en = serviceEnByEnSlug(slug);
  if (!en) notFound();

  const content = await getContentStore();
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
