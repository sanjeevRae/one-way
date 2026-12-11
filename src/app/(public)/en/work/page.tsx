import type { Metadata } from "next";
import { getContentStore } from "@/lib/db";
import WorkIndex from "@/components/sections/WorkIndex";
import SetLang from "@/components/SetLang";
import { t } from "@/lib/i18n";
import JsonLd from "@/components/JsonLd";
import { pathFor } from "@/lib/routes";
import {
  pageMetadata,
  breadcrumbSchema,
  itemListSchema,
  ogImageFor,
  SITE_NAME,
} from "@/lib/seo";

// EN work index: EN chrome, the same cases. Case studies have EN
// twins under /en/work/{slug}, so the cards link to the English cases.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = "en" as const;
  const content = await getContentStore();
  return pageMetadata({
    locale,
    routeKey: "trabalhos",
    title: `${t(locale, "work.heading")} | ${SITE_NAME}`,
    description: t(locale, "work.intro"),
    image: ogImageFor(content, "trabalhos", locale),
  });
}

export default async function EnglishWorkPage() {
  const content = await getContentStore();
  const locale = "en" as const;
  const cases = itemListSchema(
    (content.works ?? [])
      .filter((w) => w.slug)
      .map((w) => ({
        name: w.title,
        path: pathFor("case", locale, { slug: w.slug }) ?? "",
      }))
  );
  return (
    <>
      <SetLang lang="en" />
      <JsonLd
        data={breadcrumbSchema([
          { name: t(locale, "crumb.home"), path: pathFor("home", locale) ?? "/en" },
          { name: t(locale, "work.heading"), path: pathFor("trabalhos", locale) ?? "/en/work" },
        ])}
      />
      {cases && <JsonLd data={cases} />}
      <WorkIndex content={content} locale="en" />
    </>
  );
}
