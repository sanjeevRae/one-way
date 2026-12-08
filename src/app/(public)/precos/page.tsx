import type { Metadata } from "next";
import PricingView from "@/components/sections/PricingView";
import { getContentStore } from "@/lib/db";
import { pageMetadata } from "@/lib/seo";

// Server-render per request so admin edits in MySQL show live (CMS behavior).
export const dynamic = "force-dynamic";

/* Title/description come from page_seo ('precos', PT row — seeded
 * with the literals that used to be hardcoded here). */
export async function generateMetadata(): Promise<Metadata> {
  const content = await getContentStore();
  const seo = content.pageSeo?.precos?.pt;
  return pageMetadata({
    locale: "pt",
    routeKey: "precos",
    title: seo?.title?.trim() || "",
    description:
      seo?.description?.trim() || "",
    ...(seo?.ogImage?.trim() ? { image: seo.ogImage.trim() } : {}),
  });
}

export default function PricingPage() {
  return <PricingView locale="pt" />;
}
