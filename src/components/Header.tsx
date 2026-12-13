import { getContentStore } from "@/lib/db";
import { deriveServiceSlug } from "@/lib/sections";
import { primeContent } from "@/lib/prime";
import { SITE_NAME } from "@/lib/seo";
import HeaderNav from "@/components/HeaderNav";

/**
 * Public site header (server component). Reads the live CMS content —
 * Branding phone for the WhatsApp CTA, the brand marks, and the
 * services list for the Serviços panel — and hands plain data to the
 * client nav. Locale is PT by default; the client nav refines it from
 * the URL (EN lives under /en).
 *
 * The brand marks come from the img_logo_* site_settings slots (the
 * Branding "Navbar logo" upload, heroLogo, sits under the light
 * slot), the brand name from the site_name setting — the database is
 * the only source; an unset slot renders no mark.
 */
export default async function Header() {
  const content = await getContentStore();
  primeContent(content);
  const phone = content.contactPhone?.trim() || "";
  const settings = content.siteSettings ?? {};
  const logoLight =
    settings.img_logo_light?.trim() || content.heroLogo?.trim() || "";
  const logoTeal = settings.img_logo_teal?.trim() || "";
  const siteName = settings.site_name?.trim() || SITE_NAME;
  const services = (content.services ?? []).map((s) => ({
    id: String(s.id),
    label: String(s.label ?? ""),
    icon: String(s.icon ?? "Code2"),
    slug: deriveServiceSlug({ slug: s.slug, label: String(s.label ?? "") }),
    enSlug: s.translations?.en?.slug?.trim() || undefined,
    labelEn: s.translations?.en?.label?.trim() || undefined,
  }));

  return (
    <HeaderNav
      phone={phone}
      logoLight={logoLight}
      logoTeal={logoTeal}
      siteName={siteName}
      ui={content.ui}
      imageSettings={settings}
      imageFocal={content.imageFocal ?? {}}
      services={services}
    />
  );
}
