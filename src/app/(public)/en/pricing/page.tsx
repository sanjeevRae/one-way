import type { Metadata } from "next";
import PricingView from "@/components/sections/PricingView";
import SetLang from "@/components/SetLang";
import { pageMetadata } from "@/lib/seo";

// EN twin of /precos: English page chrome, package data as stored.
export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  locale: "en",
  routeKey: "precos",
  title: "Pricing | One Way Nepal",
  description:
    "Compare website, chatbot and digital presence packages from One Way Nepal.",
});

export default function EnglishPricingPage() {
  return (
    <>
      <SetLang lang="en" />
      <PricingView locale="en" />
    </>
  );
}
