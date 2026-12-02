import type { Metadata } from "next";
import PricingView from "@/components/sections/PricingView";

// Server-render per request so admin edits in MySQL show live (CMS behavior).
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Preços | One Way Nepal",
  description:
    "Compare os pacotes de websites, chatbots e presença digital da One Way Nepal.",
};

export default function PricingPage() {
  return <PricingView locale="pt" />;
}
