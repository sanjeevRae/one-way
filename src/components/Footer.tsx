import Image from "next/image";
import Link from "next/link";
import { headers } from "next/headers";
import { Mail, MapPin, Phone } from "lucide-react";
import { getContentStore } from "@/lib/db";
import { serviceEnSlug, t, whatsAppHref, whatsAppMessage, type Locale } from "@/lib/i18n";
import { pathFor } from "@/lib/routes";
import { deriveServiceSlug } from "@/lib/sections";
import {
  DEFAULT_CONTACT_ADDRESS,
  DEFAULT_CONTACT_EMAIL,
  DEFAULT_CONTACT_PHONE,
  safeSocialUrl,
} from "@/lib/site";

/**
 * Public site footer (server component). Contact details come from the
 * Branding fields with the same built-in defaults the homepage footer
 * used; "" in the CMS means "unset". Social icons honour the admin
 * social-visibility switches. WhatsApp and email are PLAIN links here —
 * the filled CTA lives only in the header, hero and final band. The
 * footer is a deep-teal field (V4) whose brand area carries the real
 * logo lockup (compass + "One way" wordmark + "Move Forward") at a
 * modest height, with no extra brand text beside it. The artwork is
 * public/logo-lockup.png — logo.png's white linework with its baked-in
 * teal background (#125D59, a different teal) keyed out to
 * transparency so it sits cleanly on the footer.
 * The locale follows the x-locale header the proxy stamps from the
 * URL (PT when absent), so /en pages get the English footer.
 */
export default async function Footer() {
  const content = await getContentStore();
  const requestHeaders = await headers();
  const locale: Locale = requestHeaders.get("x-locale") === "en" ? "en" : "pt";
  const otherLocale: Locale = locale === "pt" ? "en" : "pt";

  const contactAddress = content.contactAddress?.trim() || DEFAULT_CONTACT_ADDRESS;
  const contactPhone = content.contactPhone?.trim() || DEFAULT_CONTACT_PHONE;
  const contactEmail = content.contactEmail?.trim() || DEFAULT_CONTACT_EMAIL;
  const telHref = contactPhone.replace(/[^+\d]/g, "");

  const socialVisibility = content.socialVisibility;
  const socials = [
    {
      key: "facebook",
      label: "Facebook",
      href: safeSocialUrl(content.socialFacebook),
      icon: "https://s.magecdn.com/social/mw-facebook.svg",
      visible: socialVisibility.facebook,
    },
    {
      key: "instagram",
      label: "Instagram",
      href: safeSocialUrl(content.socialInstagram),
      icon: "https://s.magecdn.com/social/mw-instagram.svg",
      visible: socialVisibility.instagram,
    },
    {
      key: "tiktok",
      label: "TikTok",
      href: safeSocialUrl(content.socialTiktok),
      icon: "https://s.magecdn.com/social/mw-tiktok.svg",
      visible: socialVisibility.tiktok,
    },
  ];

  // Service links point at each service's own page, exactly like the
  // header panel: on EN, only the core slugs have an EN page, so the
  // others fall back to their Portuguese page instead of a 404.
  const services = (content.services ?? []).map((s) => {
    const slug = deriveServiceSlug({ slug: s.slug, label: String(s.label ?? "") });
    const href =
      (locale === "en" && serviceEnSlug(slug)
        ? pathFor("service", "en", { slug: serviceEnSlug(slug) })
        : null) ??
      pathFor("service", "pt", { slug }) ??
      pathFor("servicos", locale) ??
      "/servicos";
    return { id: String(s.id), label: String(s.label ?? ""), href };
  });

  const siteLinks: Array<{ href: string | null; label: string }> = [
    { href: pathFor("home", locale), label: t(locale, "nav.home") },
    { href: pathFor("trabalhos", locale), label: t(locale, "nav.work") },
    { href: pathFor("sobre", locale), label: t(locale, "nav.about") },
    { href: pathFor("precos", locale), label: t(locale, "nav.pricing") },
    { href: pathFor("blogs", locale), label: t(locale, "nav.blog") },
    { href: pathFor("careers", locale), label: t(locale, "nav.careers") },
  ];

  return (
    <footer className="site-footer">
      <div className="site-footer-grid">
        <div className="site-footer-brand">
          <Link
            href={pathFor("home", locale) ?? "/"}
            className="site-footer-logo"
            aria-label="One Way Nepal"
          >
            <Image
              src="/logo-lockup.png"
              alt="One Way — Technology Pvt. Ltd."
              width={320}
              height={320}
              unoptimized
              className="site-footer-logo-img"
            />
          </Link>
          <div className="site-footer-contact">
            <p>
              <MapPin size={15} />
              <span>{contactAddress}</span>
            </p>
            <p>
              <Phone size={15} />
              <a href={`tel:${telHref}`}>{contactPhone}</a>
            </p>
            <p>
              <Mail size={15} />
              <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
            </p>
            <p>
              <span className="site-footer-wa-label">{t(locale, "footer.whatsapp")}:</span>{" "}
              <a
                href={whatsAppHref(contactPhone, whatsAppMessage(locale, "home"))}
                target="_blank"
                rel="noopener noreferrer"
              >
                {contactPhone}
              </a>
            </p>
          </div>
          <div className="site-footer-social-wrap">
            <h3>{t(locale, "footer.stayInTouch")}</h3>
            <div className="site-footer-socials">
              {socials
                .filter((s) => s.visible)
                .map((s) => (
                  <a
                    key={s.key}
                    href={s.href}
                    aria-label={s.label}
                    {...(s.href !== "#"
                      ? { target: "_blank", rel: "noopener noreferrer" }
                      : {})}
                  >
                    <Image src={s.icon} alt="" width={18} height={18} />
                  </a>
                ))}
            </div>
          </div>
        </div>

        <nav className="site-footer-col" aria-label={t(locale, "footer.services")}>
          <h3>{t(locale, "footer.services")}</h3>
          {services.map((service) => (
            <Link key={service.id} href={service.href}>
              {service.label}
            </Link>
          ))}
          <Link href={pathFor("trabalhos", locale) ?? "/trabalhos"}>
            {t(locale, "nav.seeWork")}
          </Link>
        </nav>

        <nav className="site-footer-col" aria-label={t(locale, "footer.site")}>
          <h3>{t(locale, "footer.site")}</h3>
          {siteLinks.map((link) =>
            link.href ? (
              <Link key={link.label} href={link.href}>
                {link.label}
              </Link>
            ) : null
          )}
        </nav>

        <nav className="site-footer-col" aria-label={t(locale, "footer.legal")}>
          <h3>{t(locale, "footer.legal")}</h3>
          <Link href={pathFor("privacy", locale) ?? "/privacy-policy"}>
            Privacy Policy
          </Link>
          <Link href={pathFor("terms", locale) ?? "/terms-and-conditions"}>
            Terms &amp; Conditions
          </Link>
          <Link href="/admin">Admin</Link>
        </nav>
      </div>

      <div className="site-footer-bottom">
        <p>
          © {new Date().getFullYear()} OneWayNepal. {t(locale, "footer.rights")}
        </p>
        <div className="site-lang-switch" role="group" aria-label={t(locale, "lang.label")}>
          {locale === "pt" ? (
            <span className="is-active" aria-current="true">
              {t(locale, "lang.pt")}
            </span>
          ) : (
            <Link href={pathFor("home", otherLocale) ?? "/"}>{t(locale, "lang.pt")}</Link>
          )}
          <span aria-hidden="true">/</span>
          {locale === "en" ? (
            <span className="is-active" aria-current="true">
              {t(locale, "lang.en")}
            </span>
          ) : (
            <Link href={pathFor("home", otherLocale) ?? "/en"}>{t(locale, "lang.en")}</Link>
          )}
        </div>
      </div>
    </footer>
  );
}
