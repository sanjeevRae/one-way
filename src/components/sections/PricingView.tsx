import { getContentStore } from "@/lib/db";
import type { SiteContent } from "@/lib/content";
import type { Locale } from "@/lib/i18n";
import { PricingViewBody } from "@/components/sections/PricingViewBody";

/**
 * The pricing page body, shared by /precos (PT chrome) and /en/pricing
 * (EN chrome). Design V3: a light PageHead opens the page and the
 * packages sit on white as hairline-separated blocks. Everything —
 * packages, banner, note strings, phone — comes from the content
 * store (the database) only: there are no built-in packages and no
 * default texts. Package names, plan tier names and feature strings
 * are stored in English and localised for PT from the stored
 * translation rows / feature texts (see the helpers in lib/pricing).
 * The pricing model carries no "recommended" flag, so no column is
 * highlighted.
 *
 * The page component self-fetches the store exactly as it always has;
 * a caller that already holds a store (the admin live preview, with
 * the admin's unsaved draft) may pass it as `content` instead, in
 * which case nothing is fetched. The rendering itself lives in the
 * synchronous PricingViewBody so the client-side preview can render
 * the very same markup from a draft store.
 */
export default async function PricingView({
  locale,
  content,
}: {
  locale: Locale;
  content?: SiteContent;
}) {
  const store = content ?? (await getContentStore());
  return <PricingViewBody locale={locale} store={store} />;
}
