/**
 * Editorial photography for the services, keyed by the service's PT
 * slug (the CMS slug is the Portuguese one in both locales). Files
 * live in public/images/site/. A service with no entry simply renders
 * without a photo.
 *
 * CMS conversion Phase 3: the paths are data first — the site_settings
 * slots img_service_<slug> / img_service_menu_<slug> /
 * img_service_audience_<slug> / img_case_<slug> (seeded with the map
 * values below) win whenever set; the code maps remain the interim
 * net. Primed from the store via src/lib/prime.ts.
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

export const SERVICE_IMAGES: Record<string, string> = {
  websites: "/images/site/service-websites.jpg",
  chatbots: "/images/site/service-chatbots.jpg",
  "design-grafico": "/images/site/service-design.jpg",
  apps: "/images/site/service-apps.jpg",
};

export function serviceImage(ptSlug: string | undefined): string | undefined {
  if (!ptSlug) return undefined;
  return slot(`img_service_${ptSlug}`) ?? SERVICE_IMAGES[ptSlug];
}

/**
 * Mega-menu photography (premium polish): the menu's left hover panel
 * uses the slide-*.jpg set (menu-only assets) instead of the service
 * photographs, so each service-*.jpg keeps only two exposures — the
 * homepage panels and its own detail-page header.
 */
export const SERVICE_MENU_IMAGES: Record<string, string> = {
  websites: "/images/site/slide-web.jpg",
  chatbots: "/images/site/slide-pack.jpg",
  "design-grafico": "/images/site/slide-brand.jpg",
  apps: "/images/site/slide-app.jpg",
};

export function serviceMenuImage(ptSlug: string | undefined): string | undefined {
  if (!ptSlug) return undefined;
  return slot(`img_service_menu_${ptSlug}`) ?? SERVICE_MENU_IMAGES[ptSlug];
}

/**
 * Services-overview photography (premium polish): the /servicos and
 * /en/services panels use each service's audience photograph (the
 * same files the detail pages use in their "who this is for" layout)
 * instead of repeating the service-*.jpg set a third time.
 */
export const SERVICE_AUDIENCE_IMAGES: Record<string, string> = {
  websites: "/images/site/svc-web-audience.jpg",
  chatbots: "/images/site/svc-bot-audience.jpg",
  "design-grafico": "/images/site/svc-design-audience.jpg",
  apps: "/images/site/svc-apps-audience.jpg",
};

export function serviceAudienceImage(
  ptSlug: string | undefined
): string | undefined {
  if (!ptSlug) return undefined;
  return slot(`img_service_audience_${ptSlug}`) ?? SERVICE_AUDIENCE_IMAGES[ptSlug];
}

/**
 * Editorial photography for case studies, keyed by the work's slug.
 * Used only when the work carries no image of its own in the CMS.
 */
export const CASE_IMAGES: Record<string, string> = {
  organoeste: "/images/site/case-organoeste.jpg",
  onewaychat: "/images/site/case-onewaychat.png",
};

/** The work's own CMS image if set, else the staged case photograph. */
export function caseImage(
  slug: string | undefined,
  ownImage: string | undefined
): string | undefined {
  if (ownImage && ownImage.trim() !== "") return ownImage;
  if (!slug) return undefined;
  return slot(`img_case_${slug}`) ?? CASE_IMAGES[slug];
}
