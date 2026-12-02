import { getContentStore } from "@/lib/db";
import WorkIndex from "@/components/sections/WorkIndex";

export const dynamic = "force-dynamic";

export default async function TrabalhosPage() {
  const content = await getContentStore();
  return <WorkIndex content={content} locale="pt" />;
}
