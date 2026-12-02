import type { Metadata } from "next";
import { getContentStore } from "@/lib/db";
import ServicesOverview from "@/components/sections/ServicesOverview";
import CtaBand from "@/components/sections/CtaBand";
import { t } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";

// /servicos is a real destination (the nav label links here): the
// services overview plus the final band — no bespoke hub design.
export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  const locale = "pt" as const;
  return pageMetadata({
    locale,
    routeKey: "servicos",
    title: `${t(locale, "nav.services")} | One Way Nepal`,
    description: t(locale, "servicos.intro"),
  });
}

export default async function ServicosPage() {
  const content = await getContentStore();
  const locale = "pt" as const;
  return (
    <main className="ow-page">
      <div className="ow-wrap">
        <header className="ow-page-head">
          <p className="ow-kicker">{t(locale, "servicos.kicker")}</p>
          <h1>{t(locale, "servicos.heading")}</h1>
          <p className="ow-lede">{t(locale, "servicos.intro")}</p>
        </header>
      </div>
      <ServicesOverview content={content} locale={locale} withHeading={false} />
      <CtaBand content={content} locale={locale} routeKey="servicos" />
    </main>
  );
}
