import type { Metadata } from "next";
import { getContentStore } from "@/lib/db";
import ServicesOverview from "@/components/sections/ServicesOverview";
import CtaBand from "@/components/sections/CtaBand";
import PageHead from "@/components/sections/PageHead";
import SetLang from "@/components/SetLang";
import { t } from "@/lib/i18n";
import { pageMetadata, SITE_NAME } from "@/lib/seo";

// EN twin of /servicos.
export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  const locale = "en" as const;
  return pageMetadata({
    locale,
    routeKey: "servicos",
    title: `${t(locale, "nav.services")} | ${SITE_NAME}`,
    description: t(locale, "servicos.intro"),
  });
}

export default async function EnglishServicesPage() {
  const content = await getContentStore();
  const locale = "en" as const;
  return (
    <>
      <SetLang lang="en" />
      <main className="ow-page ow-page--banner">
        <PageHead
          eyebrow={t(locale, "servicos.kicker")}
          title={t(locale, "servicos.heading")}
          intro={t(locale, "servicos.intro")}
        />
        <ServicesOverview content={content} locale={locale} withHeading={false} variant="index" />
        <CtaBand content={content} locale={locale} routeKey="servicos" />
      </main>
    </>
  );
}
