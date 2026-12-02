import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { getContentStore } from "@/lib/db";
import { t, whatsAppHref, whatsAppMessage } from "@/lib/i18n";
import { pathFor } from "@/lib/routes";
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
 * the filled gold CTA lives only in the header, hero and final band.
 * Copy is PT (the default locale); EN footers arrive with the /en pages.
 */
export default async function Footer() {
  const content = await getContentStore();
  const locale = "pt" as const;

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

  const services = (content.services ?? []).map((s) => ({
    id: String(s.id),
    label: String(s.label ?? ""),
  }));
  const servicosHref = pathFor("servicos", locale) ?? "/servicos";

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
          <Link href={pathFor("home", locale) ?? "/"} className="site-footer-logo">
            <Image src="/icon.png" alt="One Way Nepal" width={40} height={40} />
            <span>One Way Nepal</span>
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
            <Link key={service.id} href={servicosHref}>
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
          <span className="is-active" aria-current="true">
            {t(locale, "lang.pt")}
          </span>
          <span aria-hidden="true">/</span>
          <Link href={pathFor("home", "en") ?? "/en"}>{t(locale, "lang.en")}</Link>
        </div>
      </div>
    </footer>
  );
}
