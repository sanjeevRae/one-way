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
