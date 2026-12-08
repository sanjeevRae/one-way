import type { Metadata } from "next";
import { getContentStore } from "@/lib/db";
import WorkIndex from "@/components/sections/WorkIndex";
import { t } from "@/lib/i18n";
import { pageMetadata, SITE_NAME } from "@/lib/seo";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  const locale = "pt" as const;
  return pageMetadata({
    locale,
    routeKey: "trabalhos",
    title: `${t(locale, "work.heading")} | ${SITE_NAME}`,
    description: t(locale, "work.intro"),
  });
}

export default async function TrabalhosPage() {
  const content = await getContentStore();
  return <WorkIndex content={content} locale="pt" />;
}
