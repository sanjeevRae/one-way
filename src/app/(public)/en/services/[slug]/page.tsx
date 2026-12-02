import { notFound } from "next/navigation";
import { getContentStore } from "@/lib/db";
import ServicePage from "@/components/sections/ServicePage";
import SetLang from "@/components/SetLang";
import { serviceEn } from "@/lib/i18n";

export const dynamic = "force-dynamic";

/**
 * EN service pages exist ONLY for the three core slugs with full
 * English copy in the dictionary — any other slug has no EN twin and
 * 404s here (the PT page remains the canonical one).
 */
export default async function EnglishServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const en = serviceEn(slug);
  if (!en) notFound();

  const content = await getContentStore();
  const service = (content.services ?? []).find((s) => s.slug === slug);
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
          includes: en.includes,
          processSteps: en.processSteps,
        }}
      />
    </>
  );
}
