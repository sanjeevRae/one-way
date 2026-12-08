import Image from "next/image";
import Link from "next/link";
import { headers } from "next/headers";
import { Mail, MapPin, Phone } from "lucide-react";
import { getContentStore } from "@/lib/db";
import { primeContent } from "@/lib/prime";
import { serviceEnSlug, serviceLabel, t, whatsAppHref, whatsAppMessage, type Locale } from "@/lib/i18n";
import { pathFor } from "@/lib/routes";
import LocaleSwitchLink from "@/components/LocaleSwitchLink";
import CompassRose from "@/components/visual/CompassRose";
import BackToTopButton from "@/components/BackToTopButton";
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
 * footer is a deep-teal field (V4) whose brand area carries a
 * HORIZONTAL lockup: the original compass artwork (the compass band
 * cropped from public/logo-lockup.png) beside the "One Way" wordmark
 * set as live text, with "Technology Pvt. Ltd." under it and the
 * "Move Forward" strapline on its own third row below that: a gold
 * rule then the words in italic serif gold, the group inset a touch
 * from the stack's left edge, exactly as in Meena's artwork. (The
 * artwork is logo.png's white linework with its
 * baked-in teal background, #125D59, keyed out to transparency so it
 * sits cleanly on the footer.)
 * The locale follows the x-locale header the proxy stamps from the
 * URL (PT when absent), so /en pages get the English footer.
 */
/**
 * Brand glyphs as inline SVG (filled, currentColor, sized by the
 * circle CSS). They used to be remote SVGs from s.magecdn.com loaded
 * through next/image — the image optimizer refuses SVG and answers
 * 400 ("url" parameter is not allowed), so the footer rendered
 * broken-image glyphs in every mode. Inline, they can never break,
 * and the per-network visibility switches still gate them.
 */
function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width={18}
      height={18}
      fill="currentColor"
      fillRule="evenodd"
      clipRule="evenodd"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm.7 2.3h8.6a3.4 3.4 0 0 1 3.4 3.4v8.6a3.4 3.4 0 0 1-3.4 3.4H7.7a3.4 3.4 0 0 1-3.4-3.4V7.7a3.4 3.4 0 0 1 3.4-3.4zM12 8.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2zm0 1.3a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6zm5.2-4.05a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3z" />
    </svg>
  );
}

/**
 * WhatsApp glyph for the contact line, drawn OUTLINE-style (the same
 * path as the filled glyph in WhatsAppButton, stroked instead of
 * filled) so it sits naturally beside the lucide outline icons
 * (MapPin / Phone / Mail) the other contact lines use.
 */
function WhatsAppIcon() {
  return (
    <svg
      className="site-footer-wa-icon"
      viewBox="0 0 24 24"
      width={15}
      height={15}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
    </svg>
  );
}

/**
 * Display text for a social row in the mobile Contacts list (round
 * 19): the settings store only profile URLs, never handles, so the
 * handle is derived from the URL's last path segment ("@name" for
 * Instagram/TikTok, the bare page slug for Facebook), falling back
 * to the network label when the URL has no usable segment.
 */
function socialHandle(key: string, label: string, href: string): string {
  try {
    const parts = new URL(href).pathname.split("/").filter(Boolean);
    const last = parts[parts.length - 1];
    if (last) return key === "facebook" ? last : `@${last}`;
  } catch {
    /* fall through to the label */
  }
  return label;
}

function TikTokIcon() {
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );
}

export default async function Footer() {
  const content = await getContentStore();
  primeContent(content);
  const requestHeaders = await headers();
  const locale: Locale = requestHeaders.get("x-locale") === "en" ? "en" : "pt";
  const otherLocale: Locale = locale === "pt" ? "en" : "pt";

  /* Brand identity from site_settings (Phase 1 seed keys), with the
   * long-standing literals as the interim net. */
  const settings = content.siteSettings ?? {};
  const siteName = settings.site_name?.trim() || "One Way Nepal";
  const brandWordmark = settings.brand_wordmark?.trim() || "One Way";
  const brandSub = settings.brand_sub?.trim() || "Technology Pvt. Ltd.";
  const brandStrapline = settings.brand_strapline?.trim() || "Move Forward";
  const companyLegalName =
    settings.company_legal_name?.trim() || "One Way Technology Pvt. Ltd.";
  const footerCompass =
    settings.img_footer_compass?.trim() || "/logo-compass.png";

  const contactAddress = content.contactAddress?.trim() || DEFAULT_CONTACT_ADDRESS;
  const contactPhone = content.contactPhone?.trim() || DEFAULT_CONTACT_PHONE;
  const contactEmail = content.contactEmail?.trim() || DEFAULT_CONTACT_EMAIL;
  const telHref = contactPhone.replace(/[^+\d]/g, "");

  const socialVisibility = content.socialVisibility;
  const allSocials = [
    {
      key: "facebook",
      label: "Facebook",
      token: t(locale, "footer.tokenFacebook"),
      href: safeSocialUrl(content.socialFacebook),
      icon: <FacebookIcon />,
      visible: socialVisibility.facebook,
    },
    {
      key: "instagram",
      label: "Instagram",
      token: t(locale, "footer.tokenInstagram"),
      href: safeSocialUrl(content.socialInstagram),
      icon: <InstagramIcon />,
      visible: socialVisibility.instagram,
    },
    {
      key: "tiktok",
      label: "TikTok",
      token: t(locale, "footer.tokenTiktok"),
      href: safeSocialUrl(content.socialTiktok),
      icon: <TikTokIcon />,
      visible: socialVisibility.tiktok,
    },
  ];

  /* An icon renders ONLY when its configured URL is a real link:
     safeSocialUrl degrades empty/invalid settings to "#", and a dead
     "#" icon is worse than none. When nothing is configured the whole
     social block (heading included) disappears; URLs entered later in
     the admin bring the icons back with no code change. */
  const socials = allSocials.filter((s) => s.visible && s.href !== "#");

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
    return {
      id: String(s.id),
      label: serviceLabel(locale, s),
      href,
    };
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
      {/* Desktop-only decoration (round 17): the compass artwork
          oversized and faint, anchored to the bottom-right corner and
          clipped by the footer's own overflow, behind the CTA zone.
          CSS hides it below 768px, so the mobile footer never sees
          it. */}
      <CompassRose size={640} needle="currentColor" className="site-footer-deco" />
      <div className="site-footer-grid">
        <div className="site-footer-brand">
          <Link
            href={pathFor("home", locale) ?? "/"}
            className="site-footer-logo"
            aria-label={siteName}
          >
            {/* Horizontal lockup: the original compass artwork
                (public/logo-compass.png) beside the wordmark set as
                live text; the company line is live text too, and the
                strapline forms a third row under the company line —
                a gold rule then the words in italic serif gold, the
                group inset slightly from the stack's left edge, as
                in Meena's artwork (it wraps under the stack, as one
                unit, when the row cannot fit). */}
            <Image
              src={footerCompass}
              alt=""
              width={266}
              height={270}
              unoptimized
              className="site-footer-logo-compass"
            />
            {/* Mobile-only (round 19 mock): the thin vertical hairline
                between the compass and the wordmark stack. CSS keeps
                it display:none at ≥768px, so the desktop lockup is
                exactly as before. */}
            <span className="site-footer-logo-divider" aria-hidden="true" />
            <span className="site-footer-logo-side">
              <span className="site-footer-logo-wordmark">{brandWordmark}</span>
              <span className="site-footer-logo-sub">{brandSub}</span>
              <span className="site-footer-tagline">
                <span className="site-footer-tagline-rule" aria-hidden="true" />
                <span className="site-footer-tagline-text">{brandStrapline}</span>
              </span>
            </span>
          </Link>
          {/* Desktop-only tagline under the lockup (round 17 design);
              CSS hides it below 768px. */}
          <p className="site-footer-brandline">{t(locale, "footer.tagline")}</p>
          <div className="site-footer-contact">
            {/* Mobile-only (round 19 mock): the Contacts section title.
                CSS keeps it display:none at ≥768px. */}
            <h3 className="site-footer-contacts-title">{t(locale, "footer.contacts")}</h3>
            {/* Mobile-only (round 19 mock, round 20 order): configured
                socials head the Contacts list, as in the mock ([IG],
                [FB] before [M], [T]). The block renders only for
                networks with a real URL (the same `socials` gate as
                the circle row), and CSS hides it at ≥768px, where the
                circle row remains the social treatment — so its DOM
                position here is invisible on desktop. */}
            {socials.map((s) => (
              <p key={s.key} className="site-footer-contact-social">
                <span className="site-footer-contact-token" aria-hidden="true">
                  {s.token}
                </span>
                {s.icon}
                <a href={s.href} target="_blank" rel="noopener noreferrer">
                  {socialHandle(s.key, s.label, s.href)} <span aria-hidden="true">↗</span>
                </a>
              </p>
            ))}
            {/* Round 20 (owner's word): on mobile the rows carry
                italic bracketed TEXT tokens ([A] [T] [M] [W]) in the
                left slot instead of the icon glyphs. The tokens are
                display:none at ≥768px, where the icons stay. */}
            <p>
              <span className="site-footer-contact-token" aria-hidden="true">
                {t(locale, "footer.tokenAddress")}
              </span>
              <MapPin size={15} />
              <span>{contactAddress}</span>
            </p>
            <p>
              <span className="site-footer-contact-token" aria-hidden="true">
                {t(locale, "footer.tokenPhone")}
              </span>
              <Phone size={15} />
              <a href={`tel:${telHref}`}>{contactPhone}</a>
            </p>
            <p>
              <span className="site-footer-contact-token" aria-hidden="true">
                {t(locale, "footer.tokenEmail")}
              </span>
              <Mail size={15} />
              <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
            </p>
            <p className="site-footer-contact-wa">
              <span className="site-footer-contact-token" aria-hidden="true">
                {t(locale, "footer.tokenWhatsapp")}
              </span>
              <WhatsAppIcon />
              <a
                href={whatsAppHref(contactPhone, whatsAppMessage(locale, "home"))}
                target="_blank"
                rel="noopener noreferrer"
              >
                {contactPhone}
              </a>
            </p>
          </div>
          {socials.length > 0 && (
            <div className="site-footer-social-wrap">
              <h3>{t(locale, "footer.stayInTouch")}</h3>
              <div className="site-footer-socials">
                {socials.map((s) => (
                  <a
                    key={s.key}
                    href={s.href}
                    aria-label={s.label}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {s.icon}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="site-footer-cols">
        <nav className="site-footer-col" aria-label={t(locale, "footer.services")}>
          <h3>{t(locale, "footer.services")}</h3>
          {/* Mobile-only (round 19 mock): the column retitles to
              "Quick Links" and gains the services-overview link at
              its head. Both elements are display:none at ≥768px. */}
          <h3 className="site-footer-col-title-mobile">{t(locale, "footer.quickLinks")}</h3>
          <Link
            className="site-footer-overview-link"
            href={pathFor("servicos", locale) ?? "/servicos"}
          >
            {t(locale, "footer.services")}
          </Link>
          {services.map((service) => (
            <Link key={service.id} href={service.href}>
              {service.label}
            </Link>
          ))}
          <Link
            href={pathFor("trabalhos", locale) ?? "/trabalhos"}
            className="site-footer-see-work"
          >
            {t(locale, "nav.seeWork")}
          </Link>
        </nav>

        <nav className="site-footer-col" aria-label={t(locale, "footer.site")}>
          <h3>{t(locale, "footer.site")}</h3>
          {/* Mobile-only (round 19 mock): the column retitles to
              "Company". Display:none at ≥768px. */}
          <h3 className="site-footer-col-title-mobile">{t(locale, "footer.company")}</h3>
          {siteLinks.map((link) =>
            link.href ? (
              <Link key={link.label} href={link.href}>
                {link.label}
              </Link>
            ) : null
          )}
        </nav>

        <nav className="site-footer-col site-footer-col-legal" aria-label={t(locale, "footer.legal")}>
          <h3>{t(locale, "footer.legal")}</h3>
          <Link href={pathFor("privacy", locale) ?? "/privacy-policy"}>
            {t(locale, "footer.privacyFull")}
          </Link>
          <Link href={pathFor("terms", locale) ?? "/terms-and-conditions"}>
            {t(locale, "footer.termsFull")}
          </Link>
        </nav>
        </div>

        {/* Desktop-only CTA zone (round 17 design): heading, line and
            the gold pill to the same WhatsApp target the header's
            Fale conosco uses. CSS hides the whole zone below 768px. */}
        <div className="site-footer-cta">
          <h3 className="site-footer-cta-heading">{t(locale, "footer.ctaHeading")}</h3>
          <p className="site-footer-cta-line">{t(locale, "footer.ctaLine")}</p>
          <a
            className="site-footer-cta-btn"
            href={whatsAppHref(contactPhone, whatsAppMessage(locale, "home"))}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>{t(locale, "cta.contact")}</span>
            <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>

      <div className="site-footer-bottom">
        <p>
          © {new Date().getFullYear()} {companyLegalName} {t(locale, "footer.rights")}
        </p>
        {/* Mobile-only (round 19 mock): the legal pair as short
            arrowed links at the bottom bar's right edge (the Legal
            column itself leaves the mobile columns). Display:none
            at ≥768px, where the Legal column carries them. */}
        <div className="site-footer-legal-links">
          <Link href={pathFor("privacy", locale) ?? "/privacy-policy"}>
            {t(locale, "footer.privacyShort")} <span aria-hidden="true">→</span>
          </Link>
          <Link href={pathFor("terms", locale) ?? "/terms-and-conditions"}>
            {t(locale, "footer.termsShort")} <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="site-lang-switch" role="group" aria-label={t(locale, "lang.label")}>
          {locale === "pt" ? (
            <span className="is-active" aria-current="true">
              {t(locale, "lang.pt")}
            </span>
          ) : (
            <LocaleSwitchLink href={pathFor("home", otherLocale) ?? "/"}>{t(locale, "lang.pt")}</LocaleSwitchLink>
          )}
          <span aria-hidden="true">/</span>
          {locale === "en" ? (
            <span className="is-active" aria-current="true">
              {t(locale, "lang.en")}
            </span>
          ) : (
            <LocaleSwitchLink href={pathFor("home", otherLocale) ?? "/en"}>{t(locale, "lang.en")}</LocaleSwitchLink>
          )}
        </div>
        {/* Desktop-only (round 17): hairline divider + back-to-top,
            both display:none below 768px. */}
        <span className="site-footer-bottom-divider" aria-hidden="true" />
        <BackToTopButton label={t(locale, "footer.backToTop")} />
      </div>
    </footer>
  );
}
