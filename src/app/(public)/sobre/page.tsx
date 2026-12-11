import type { Metadata } from "next";
import { getContentStore } from "@/lib/db";
import AboutSections from "@/components/sections/AboutSections";
import { t, tr } from "@/lib/i18n";
import { pageMetadata, plainText, ogImageFor, SITE_NAME } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = "pt" as const;
  const content = await getContentStore();
  const nameText = plainText(
    tr(locale, content.about?.nameText ?? "", content.translations, "nameText")
  );
  const description =
    nameText.length > 180
      ? `${nameText.slice(0, nameText.lastIndexOf(" ", 180))}…`
      : nameText || "";
  return pageMetadata({
    locale,
    routeKey: "sobre",
    title: `${t(locale, "sobre.heading")} | ${SITE_NAME}`,
    description,
    image: ogImageFor(content, "sobre", locale),
  });
}

export default async function SobrePage() {
  const content = await getContentStore();
  return <AboutSections content={content} locale="pt" />;
}
