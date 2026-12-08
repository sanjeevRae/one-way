/**
 * Editorial photography for the services, resolved ONLY from the
 * site_settings slots img_service_<slug> / img_service_menu_<slug> /
 * img_service_audience_<slug> / img_case_<slug> in the database
 * (seeded with the paths the code maps used to carry, and editable
 * in the admin). A slot that is unset renders no photo — there is no
 * code-side path substitute. Primed from the store via
 * src/lib/prime.ts; the keys are the services' PT slugs (the CMS
 * slug is the Portuguese one in both locales).
 */
let imageSettings: Record<string, string> = {};

export function setServiceImageOverrides(
  settings: Record<string, string> | undefined
): void {
  imageSettings = settings ?? {};
}

function slot(key: string): string | undefined {
  const value = imageSettings[key]?.trim();
  return value ? value : undefined;
}

export function serviceImage(ptSlug: string | undefined): string | undefined {
  if (!ptSlug) return undefined;
  return slot(`img_service_${ptSlug}`);
}

/**
 * Mega-menu photography: the menu's left hover panel uses the
 * menu-only slide set instead of the service photographs, so each
 * service photograph keeps only two exposures — the homepage panels
 * and its own detail-page header.
 */
export function serviceMenuImage(ptSlug: string | undefined): string | undefined {
  if (!ptSlug) return undefined;
  return slot(`img_service_menu_${ptSlug}`);
}

/**
 * Services-overview photography: the /servicos and /en/services
 * panels use each service's audience photograph (the same files the
 * detail pages use in their "who this is for" layout) instead of
 * repeating the service photograph set a third time.
 */
export function serviceAudienceImage(
  ptSlug: string | undefined
): string | undefined {
  if (!ptSlug) return undefined;
  return slot(`img_service_audience_${ptSlug}`);
}

/** The work's own CMS image if set, else its img_case_<slug> slot. */
export function caseImage(
  slug: string | undefined,
  ownImage: string | undefined
): string | undefined {
  if (ownImage && ownImage.trim() !== "") return ownImage;
  if (!slug) return undefined;
  return slot(`img_case_${slug}`);
}
