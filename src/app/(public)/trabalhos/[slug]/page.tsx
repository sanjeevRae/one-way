import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getContentStore } from "@/lib/db";
import CaseStudy from "@/components/sections/CaseStudy";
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
  // The route table gives cases an EN twin (/en/work/{slug}), so
  // pageMetadata advertises both locales as alternates.
  return pageMetadata({
    locale: "pt",
    routeKey: "case",
    slug,
    title: `${work.title} | One Way Nepal`,
    description:
      work.text?.trim() || work.caseProblem?.trim() || DEFAULT_DESCRIPTION.pt,
    type: "article",
    ...(work.image ? { image: work.image } : {}),
  });
}

/** Case study page (PT). The body lives in the shared CaseStudy
 *  component; the EN twin renders the same component in English. */
export default async function CasePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const content = await getContentStore();
  const work = (content.works ?? []).find((w) => w.slug === slug);
  if (!work) notFound();

  return <CaseStudy content={content} work={work} locale="pt" />;
}
