import type { Metadata } from "next";
import PricingView from "@/components/sections/PricingView";
import SetLang from "@/components/SetLang";
import { getContentStore } from "@/lib/db";
import { pageMetadata } from "@/lib/seo";

// EN twin of /precos: English page chrome, package data as stored.
export const dynamic = "force-dynamic";

/* Title/description come from page_seo ('precos', EN row — seeded
 * with the literals that used to be hardcoded here). */
export async function generateMetadata(): Promise<Metadata> {
  const content = await getContentStore();
  const seo = content.pageSeo?.precos?.en;
  return pageMetadata({
    locale: "en",
    routeKey: "precos",
    title: seo?.title?.trim() || "Pricing | One Way Nepal",
    description:
      seo?.description?.trim() ||
      "Compare website, chatbot and digital presence packages from One Way Nepal.",
    ...(seo?.ogImage?.trim() ? { image: seo.ogImage.trim() } : {}),
  });
}

export default function EnglishPricingPage() {
  return (
    <>
      <SetLang lang="en" />
      <PricingView locale="en" />
    </>
  );
}
