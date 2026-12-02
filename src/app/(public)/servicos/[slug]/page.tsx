import { notFound } from "next/navigation";
import { getContentStore } from "@/lib/db";
import ServicePage from "@/components/sections/ServicePage";

export const dynamic = "force-dynamic";

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const content = await getContentStore();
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
        includes: service.includes ?? [],
        processSteps: service.processSteps ?? [],
      }}
    />
  );
}
