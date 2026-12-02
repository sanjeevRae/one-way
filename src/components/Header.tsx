import { getContentStore } from "@/lib/db";
import { DEFAULT_CONTACT_PHONE } from "@/lib/site";
import { deriveServiceSlug } from "@/lib/sections";
import HeaderNav from "@/components/HeaderNav";

/**
 * Public site header (server component). Reads the live CMS content —
 * Branding phone for the WhatsApp CTA, hero logo, and the services list
 * for the Serviços panel — and hands plain data to the client nav.
 * Locale is PT by default; the client nav refines it from the URL
 * (EN lives under /en).
 */
export default async function Header() {
  const content = await getContentStore();
  const phone = content.contactPhone?.trim() || DEFAULT_CONTACT_PHONE;
  const logo = content.heroLogo?.trim() || "/logo-transparent.png";
  const services = (content.services ?? []).map((s) => ({
    id: String(s.id),
    label: String(s.label ?? ""),
    icon: String(s.icon ?? "Code2"),
    slug: deriveServiceSlug({ slug: s.slug, label: String(s.label ?? "") }),
  }));

  return <HeaderNav phone={phone} logo={logo} services={services} />;
}
