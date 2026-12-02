import { getContentStore } from "@/lib/db";
import HomeSections from "@/components/sections/HomeSections";
import SetLang from "@/components/SetLang";

// English home: the same sections as /, with chrome and CMS strings
// read through the translations map (PT base as fallback).
export const dynamic = "force-dynamic";

export default async function EnglishHomePage() {
  const content = await getContentStore();
  return (
    <>
      <SetLang lang="en" />
      <HomeSections content={content} locale="en" />
    </>
  );
}
