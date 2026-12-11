import type { Metadata } from "next";
import { getContentStore } from "@/lib/db";
import ServicesOverview from "@/components/sections/ServicesOverview";
import CtaBand from "@/components/sections/CtaBand";
import PageHead from "@/components/sections/PageHead";
import SetLang from "@/components/SetLang";
import JsonLd from "@/components/JsonLd";
import { serviceEnSlug, serviceLabel, t } from "@/lib/i18n";
import { pathFor } from "@/lib/routes";
import {
  pageMetadata,
  breadcrumbSchema,
  itemListSchema,
  ogImageFor,
  SITE_NAME,
} from "@/lib/seo";

// EN twin of /servicos.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = "en" as const;
  const content = await getContentStore();
  return pageMetadata({
    locale,
    routeKey: "servicos",
    title: `${t(locale, "nav.services")} | ${SITE_NAME}`,
    description: t(locale, "servicos.intro"),
    image: ogImageFor(content, "servicos", locale),
  });
}

export default async function EnglishServicesPage() {
  const content = await getContentStore();
  const locale = "en" as const;
  return (
    <>
      <SetLang lang="en" />
      <main className="ow-page ow-page--banner">
        <JsonLd
          data={breadcrumbSchema([
            { name: t(locale, "crumb.home"), path: pathFor("home", locale) ?? "/en" },
            { name: t(locale, "nav.services"), path: pathFor("servicos", locale) ?? "/en/services" },
          ])}
        />
        {itemListSchema(
          (content.services ?? [])
            .filter((s) => s.slug && serviceEnSlug(s.slug ?? ""))
            .map((s) => ({
              name: serviceLabel(locale, s),
              path:
                pathFor("service", locale, { slug: serviceEnSlug(s.slug ?? "") ?? s.slug }) ??
                "",
            }))
        ) && (
          <JsonLd
            data={
              itemListSchema(
                (content.services ?? [])
                  .filter((s) => s.slug && serviceEnSlug(s.slug ?? ""))
                  .map((s) => ({
                    name: serviceLabel(locale, s),
                    path:
                      pathFor("service", locale, {
                        slug: serviceEnSlug(s.slug ?? "") ?? s.slug,
                      }) ?? "",
                  }))
              )!
            }
          />
        )}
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
