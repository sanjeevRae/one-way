import { getContentStore } from "@/lib/db";
import AboutSections from "@/components/sections/AboutSections";
import SetLang from "@/components/SetLang";

// EN twin of /sobre: name meaning via the translations map, values via
// the dictionary (untranslated values are omitted, never shown in PT).
export const dynamic = "force-dynamic";

export default async function EnglishAboutPage() {
  const content = await getContentStore();
  return (
    <>
      <SetLang lang="en" />
      <AboutSections content={content} locale="en" />
    </>
  );
}
