import { getContentStore } from "@/lib/db";
import WorkIndex from "@/components/sections/WorkIndex";
import SetLang from "@/components/SetLang";

// EN work index: EN chrome, the same cases. Case studies themselves
// are PT-only, so the cards link to the Portuguese case pages.
export const dynamic = "force-dynamic";

export default async function EnglishWorkPage() {
  const content = await getContentStore();
  return (
    <>
      <SetLang lang="en" />
      <WorkIndex content={content} locale="en" />
    </>
  );
}
