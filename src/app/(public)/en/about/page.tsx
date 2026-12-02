import type { Metadata } from "next";
import { getContentStore } from "@/lib/db";
import AboutSections from "@/components/sections/AboutSections";
import SetLang from "@/components/SetLang";
import { t, tr } from "@/lib/i18n";
import { pageMetadata, plainText, DEFAULT_DESCRIPTION } from "@/lib/seo";

// EN twin of /sobre: name meaning via the translations map, values via
// the dictionary (untranslated values are omitted, never shown in PT).
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = "en" as const;
  const content = await getContentStore();
  const nameText = plainText(
    tr(locale, content.about?.nameText ?? "", content.translations, "nameText")
  );
  const description =
    nameText.length > 180
      ? `${nameText.slice(0, nameText.lastIndexOf(" ", 180))}…`
      : nameText || DEFAULT_DESCRIPTION.en;
  return pageMetadata({
    locale,
    routeKey: "sobre",
    title: `${t(locale, "sobre.heading")} | One Way Nepal`,
    description,
  });
}

export default async function EnglishAboutPage() {
  const content = await getContentStore();
  return (
    <>
      <SetLang lang="en" />
      <AboutSections content={content} locale="en" />
    </>
  );
}
