/**
 * One priming call for every database lookup.
 *
 * The content store carries the database structures (ui_strings,
 * service_translations, pricing_feature_texts and the img_*
 * site_settings slots), but the lookup helpers in i18n.ts,
 * pricing.ts and serviceImages.ts are synchronous and shared with
 * client components, so they read module-level registries. This
 * function copies a loaded store into those registries.
 *
 * Server components that hold the store (the layouts, Header, Footer
 * and the content-receiving sections) call it once per render before
 * using the helpers; client components prime from their props
 * instead (see HeaderNav). Resolution is database-only — the
 * registries are the only thing the helpers ever read.
 */

import type { SiteContent } from "./content";
import { setServiceI18n, setUiStrings } from "./i18n";
import { setPricingFeatureTexts } from "./pricing";
import { setServiceImageOverrides } from "./serviceImages";
import { setImageFocal } from "./imageFocal";

export function primeContent(content: SiteContent | null | undefined): void {
  if (!content) return;
  setUiStrings(content.ui);
  setServiceI18n(content.services ?? []);
  setPricingFeatureTexts(content.pricingFeatureTexts);
  setServiceImageOverrides(content.siteSettings);
  setImageFocal(content.imageFocal);
}
