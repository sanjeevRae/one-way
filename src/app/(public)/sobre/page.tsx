import { getContentStore } from "@/lib/db";
import AboutSections from "@/components/sections/AboutSections";

export const dynamic = "force-dynamic";

export default async function SobrePage() {
  const content = await getContentStore();
  return <AboutSections content={content} locale="pt" />;
}
