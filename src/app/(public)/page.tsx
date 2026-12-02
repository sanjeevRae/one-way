import type { Metadata } from "next";
import { getContentStore } from "@/lib/db";
import HomeSections from "@/components/sections/HomeSections";
import JsonLd from "@/components/JsonLd";
import { plainText, pageMetadata, organizationSchema, DEFAULT_DESCRIPTION } from "@/lib/seo";
import { t, tr } from "@/lib/i18n";

// The homepage renders the live CMS content on the server, so the first
// paint (and search crawlers) see exactly what is stored — no
// client-side fetch and no hardcoded fallback content.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContentStore();
  const locale = "pt" as const;
  const heading =
    plainText(tr(locale, content.heroHeading, content.translations, "heroHeading")) ||
    t(locale, "services.heading");
  const outcome =
    tr(locale, content.heroOutcome, content.translations, "heroOutcome").trim() ||
    DEFAULT_DESCRIPTION.pt;
  return pageMetadata({
    locale,
    routeKey: "home",
    title: `One Way Nepal — ${heading}`,
    description: outcome,
  });
}

export default async function HomePage() {
  const content = await getContentStore();
  return (
    <>
      <JsonLd data={organizationSchema(content)} />
      <HomeSections content={content} locale="pt" />
    </>
  );
}
