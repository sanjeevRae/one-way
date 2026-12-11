import type { Metadata } from "next";
import { getContentStore } from "@/lib/db";
import HomeSections from "@/components/sections/HomeSections";
import JsonLd from "@/components/JsonLd";
import SetLang from "@/components/SetLang";
import {
  plainText,
  pageMetadata,
  organizationSchema,
  websiteSchema,
  homeFaqSchema,
  ogImageFor,
} from "@/lib/seo";
import { t, tr } from "@/lib/i18n";

// English home: the same sections as /, with chrome and CMS strings
// read through the translations map (PT base as fallback).
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContentStore();
  const locale = "en" as const;
  const heading =
    plainText(tr(locale, content.heroHeading, content.translations, "heroHeading")) ||
    t(locale, "services.heading");
  const outcome =
    tr(locale, content.heroOutcome, content.translations, "heroOutcome").trim() ||
    "";
  return pageMetadata({
    locale,
    routeKey: "home",
    title: `One Way Nepal — ${heading}`,
    description: outcome,
    image: ogImageFor(content, "home", locale),
  });
}

export default async function EnglishHomePage() {
  const content = await getContentStore();
  return (
    <>
      <SetLang lang="en" />
      <JsonLd data={organizationSchema(content)} />
      <JsonLd data={websiteSchema(content, "en")} />
      {homeFaqSchema(content, "en") && (
        <JsonLd data={homeFaqSchema(content, "en")!} />
      )}
      <HomeSections content={content} locale="en" />
    </>
  );
}
