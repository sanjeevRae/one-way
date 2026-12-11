import type { Metadata } from "next";
import { getContentStore } from "@/lib/db";
import WorkIndex from "@/components/sections/WorkIndex";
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

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = "pt" as const;
  const content = await getContentStore();
  return pageMetadata({
    locale,
    routeKey: "trabalhos",
    title: `${t(locale, "work.heading")} | ${SITE_NAME}`,
    description: t(locale, "work.intro"),
    image: ogImageFor(content, "trabalhos", locale),
  });
}

export default async function TrabalhosPage() {
  const content = await getContentStore();
  const locale = "pt" as const;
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
      <JsonLd
        data={breadcrumbSchema([
          { name: t(locale, "crumb.home"), path: pathFor("home", locale) ?? "/" },
          { name: t(locale, "work.heading"), path: pathFor("trabalhos", locale) ?? "/trabalhos" },
        ])}
      />
      {cases && <JsonLd data={cases} />}
      <WorkIndex content={content} locale="pt" />
    </>
  );
}
