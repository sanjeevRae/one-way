import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getContentStore } from "@/lib/db";
import ServicePage from "@/components/sections/ServicePage";
import { serviceEn, serviceEnSlug, serviceOneLiner } from "@/lib/i18n";
import { primeContent } from "@/lib/prime";
import { pageMetadata, ogImageFor, SITE_NAME } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const content = await getContentStore();
  primeContent(content);
  const service = (content.services ?? []).find((s) => s.slug === slug);
  if (!service) return {};
  const locale = "pt" as const;
  return pageMetadata({
    locale,
    routeKey: "service",
    slug,
    title: `${service.pageTitle || service.label} | ${SITE_NAME}`,
    description:
      service.summary?.trim() ||
      serviceOneLiner(locale, service) ||
      "",
    // EN service pages exist only for the core slugs with full EN copy;
    // their hreflang alternate uses the EN slug (design, not design-grafico).
    image: ogImageFor(content, "service", locale),
    excludeEnTwin: !serviceEn(slug),
    twinSlug: serviceEnSlug(slug),
  });
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const content = await getContentStore();
  primeContent(content);
  const service = (content.services ?? []).find((s) => s.slug === slug);
  if (!service) notFound();

  return (
    <ServicePage
      content={content}
      locale="pt"
      service={service}
      display={{
        pageTitle: service.pageTitle ?? "",
        summary: service.summary ?? "",
        includesTitle: service.includesTitle ?? "",
        includes: service.includes ?? [],
        processSteps: service.processSteps ?? [],
        audienceTitle: service.audienceTitle ?? "",
        audience: service.audience ?? [],
        audienceNote: service.audienceNote ?? "",
        audienceImage: service.audienceImage ?? "",
        extras: service.extras ?? [],
        workStyle: service.workStyle ?? [],
        workImage: service.workImage ?? "",
      }}
    />
  );
}
