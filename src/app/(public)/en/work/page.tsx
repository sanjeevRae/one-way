import type { Metadata } from "next";
import { getContentStore } from "@/lib/db";
import WorkIndex from "@/components/sections/WorkIndex";
import SetLang from "@/components/SetLang";
import { t } from "@/lib/i18n";
import { pageMetadata, SITE_NAME } from "@/lib/seo";

// EN work index: EN chrome, the same cases. Case studies have EN
// twins under /en/work/{slug}, so the cards link to the English cases.
export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  const locale = "en" as const;
  return pageMetadata({
    locale,
    routeKey: "trabalhos",
    title: `${t(locale, "work.heading")} | ${SITE_NAME}`,
    description: t(locale, "work.intro"),
  });
}

export default async function EnglishWorkPage() {
  const content = await getContentStore();
  return (
    <>
      <SetLang lang="en" />
      <WorkIndex content={content} locale="en" />
    </>
  );
}
