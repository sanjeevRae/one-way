/**
 * Editorial photography for the services, keyed by the service's PT
 * slug (the CMS slug is the Portuguese one in both locales). Files
 * live in public/images/site/. A service with no entry simply renders
 * without a photo.
 */
export const SERVICE_IMAGES: Record<string, string> = {
  websites: "/images/site/service-websites.jpg",
  chatbots: "/images/site/service-chatbots.jpg",
  "design-grafico": "/images/site/service-design.jpg",
  apps: "/images/site/service-apps.jpg",
};

export function serviceImage(ptSlug: string | undefined): string | undefined {
  if (!ptSlug) return undefined;
  return SERVICE_IMAGES[ptSlug];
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
  return CASE_IMAGES[slug];
}
