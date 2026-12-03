import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getContentStore } from "@/lib/db";
import CaseStudy, { localizeWork } from "@/components/sections/CaseStudy";
import SetLang from "@/components/SetLang";
import { pageMetadata, DEFAULT_DESCRIPTION } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const content = await getContentStore();
  const work = (content.works ?? []).find((w) => w.slug === slug);
  if (!work) return {};
  const localized = localizeWork(content, work, "en");
  return pageMetadata({
    locale: "en",
    routeKey: "case",
    slug,
    title: `${work.title} | One Way Nepal`,
    description:
      localized.text?.trim() ||
      localized.caseProblem?.trim() ||
      DEFAULT_DESCRIPTION.en,
    type: "article",
    ...(work.image ? { image: work.image } : {}),
  });
}

/** EN twin of /trabalhos/{slug}: the shared CaseStudy component
 *  rendered from the EN translations stored with the case. */
export default async function EnglishCasePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const content = await getContentStore();
  const work = (content.works ?? []).find((w) => w.slug === slug);
  if (!work) notFound();

  return (
    <>
      <SetLang lang="en" />
      <CaseStudy content={content} work={work} locale="en" />
    </>
  );
}
