"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronDown, Menu, X } from "lucide-react";
import {
  localeFromPath,
  mergeServiceI18n,
  serviceEnSlug,
  serviceLabel,
  setUiStrings,
  t,
  whatsAppMessage,
  type Locale,
} from "@/lib/i18n";
import { serviceMenuImage, setServiceImageOverrides } from "@/lib/serviceImages";
import { focalStyle, setImageFocal, type ImageFocalMap } from "@/lib/imageFocal";
import { pathFor, twinPath } from "@/lib/routes";
import WhatsAppButton from "@/components/WhatsAppButton";
import LocaleSwitchLink from "@/components/LocaleSwitchLink";

export interface HeaderService {
  id: string;
  label: string;
  icon: string;
  slug: string;
  /** EN slug + label from the service's translation row, when it has one. */
  enSlug?: string;
  labelEn?: string;
}

interface HeaderNavProps {
  phone: string;
  /** Brand marks from the img_logo_* settings slots (Header resolves them). */
  logoLight: string;
  logoTeal: string;
  /** Brand name from the site_name setting. */
  siteName: string;
  /** The ui_strings map (both locales) from the content store. */
  ui: Record<string, Record<string, string>>;
  /** The site_settings map, for the img_* slot lookups. */
  imageSettings: Record<string, string>;
  imageFocal: ImageFocalMap;
  services: HeaderService[];
}

export default function HeaderNav({
  phone,
  logoLight,
  logoTeal,
  siteName,
  ui,
  imageSettings,
  imageFocal,
  services,
}: HeaderNavProps) {
  /* Prime the DB-first lookups for the browser: the server render was
   * primed by the layouts, but after hydration this module starts
   * empty — the props carry the same store data across. */
  setUiStrings(ui);
  setServiceImageOverrides(imageSettings);
  setImageFocal(imageFocal);
  mergeServiceI18n(
    services.map((s) => ({ slug: s.slug, enSlug: s.enSlug, labelEn: s.labelEn }))
  );
  /* Right-zone slideshow of the mega menu: portfolio images that
   * crossfade while the panel is open. The slides are the services'
   * menu photographs from the img_service_menu_* settings slots, in
   * the long-standing display order (websites, apps, design,
   * chatbots); a service whose slot is unset contributes no slide. */
  const menuSlides = ["websites", "apps", "design-grafico", "chatbots"]
    .map((slug) => serviceMenuImage(slug))
    .filter((src): src is string => Boolean(src));
  const pathname = usePathname() ?? "/";
  const locale: Locale = localeFromPath(pathname);
  const otherLocale: Locale = locale === "pt" ? "en" : "pt";

  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  /* Past ~24px of scroll the bar firms up (hairline + a whisper of
   * shadow, see .is-past-top in globals.css). Height never changes
   * and this state never hides the header. */
  const [pastTop, setPastTop] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelPinned, setPanelPinned] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);

  const headerRef = useRef<HTMLElement | null>(null);
  /* Which service row is hovered in the mega menu — drives the
   * panel's left photo. Reset to the first service on each open. */
  const [activeService, setActiveService] = useState(0);
  /* Which slide the panel's right-zone slideshow is showing. */
  const [activeSlide, setActiveSlide] = useState(0);
  const hoverTimer = useRef<number | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const lastScrollY = useRef(0);

  const servicosHref = pathFor("servicos", locale) ?? "/servicos";
  const twin = twinPath(pathname);
  const switchHref = twin ?? pathFor("home", otherLocale) ?? "/";
  const message = whatsAppMessage(locale, "home");

  const closePanel = useCallback(() => {
    setPanelOpen(false);
    setPanelPinned(false);
  }, []);

  /* Smart-sticky: hide on scroll down, show on scroll up — never while
   * the panel/drawer is open or focus is inside the header. Also tracks
   * the >80px scroll point that ends the home hero's transparent
   * over-photo header state (V4). */
  useEffect(() => {
    lastScrollY.current = window.scrollY;
    setScrolled(window.scrollY > 80);
    setPastTop(window.scrollY > 24);
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 80);
      setPastTop(y > 24);
      const focusInside =
        headerRef.current?.contains(document.activeElement) ?? false;
      if (panelOpen || drawerOpen || focusInside) {
        setHidden(false);
      } else if (y > 96 && y > lastScrollY.current + 4) {
        setHidden(true);
      } else if (y < lastScrollY.current - 4 || y <= 96) {
        setHidden(false);
      }
      lastScrollY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [panelOpen, drawerOpen]);

  /* Close everything on navigation. */
  useEffect(() => {
    closePanel();
    setDrawerOpen(false);
    setMobileServicesOpen(false);
  }, [pathname, closePanel]);

  /* Panel: Escape + outside click close it. */
  useEffect(() => {
    if (!panelOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closePanel();
    };
    const onPointer = (e: PointerEvent) => {
      if (
        headerRef.current &&
        !headerRef.current.contains(e.target as Node)
      ) {
        closePanel();
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [panelOpen, closePanel]);

  /* Drawer: scroll lock, focus trap, Escape. */
  useEffect(() => {
    if (!drawerOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const drawer = drawerRef.current;
    const focusables = () =>
      drawer
        ? Array.from(
            drawer.querySelectorAll<HTMLElement>(
              'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )
          )
        : [];
    focusables()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawerOpen(false);
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen]);

  useEffect(() => {
    if (panelOpen) setActiveService(0);
  }, [panelOpen]);

  /* Slideshow: advance every 4s while the panel is open, restarting
   * from the first slide on each open. Reduced-motion visitors stay
   * on the first slide (the CSS also drops the fade for them). */
  useEffect(() => {
    if (!panelOpen) return;
    setActiveSlide(0);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(
      () => setActiveSlide((s) => (s + 1) % Math.max(menuSlides.length, 1)),
      4000
    );
    return () => window.clearInterval(id);
  }, [panelOpen]);

  const openOnHover = () => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setPanelOpen(true), 120);
  };
  const closeOnLeave = () => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    if (!panelPinned) {
      hoverTimer.current = window.setTimeout(() => setPanelOpen(false), 160);
    }
  };
  /* The panel hangs flush under the whole header (not inside the
   * Services item), so it carries its own hover handlers: entering it
   * cancels a pending close, leaving it closes like the trigger does. */
  const keepPanelOpen = () => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
  };
  const togglePin = () => {
    if (panelOpen && panelPinned) {
      closePanel();
    } else {
      setPanelOpen(true);
      setPanelPinned(true);
    }
  };

  const navLink = (
    key: "trabalhos" | "sobre" | "precos" | "blogs",
    labelKey: Parameters<typeof t>[1]
  ) => {
    const href = pathFor(key, locale);
    return href ? (
      <Link href={href} className="site-nav-link">
        {t(locale, labelKey)}
      </Link>
    ) : null;
  };

  /* Twin switches keep the scroll position (the same page, translated);
   * the fallback target (other locale's home, for PT-only pages) is a
   * different destination and keeps the default scroll-to-top. */
  const languageSwitch = (extraClass: string) => (
    <div
      className={`site-lang-switch ${extraClass}`.trim()}
      role="group"
      aria-label="Idioma / Language"
    >
      <span className={`site-lang-seg${locale === "pt" ? " is-active" : ""}`} aria-current={locale === "pt" ? "true" : undefined}>
        {locale === "pt" ? (
          t(locale, "lang.pt")
        ) : (
          <LocaleSwitchLink href={switchHref} scroll={twin === null}>
            {t(locale, "lang.pt")}
          </LocaleSwitchLink>
        )}
      </span>
      <span className={`site-lang-seg${locale === "en" ? " is-active" : ""}`} aria-current={locale === "en" ? "true" : undefined}>
        {locale === "en" ? (
          t(locale, "lang.en")
        ) : (
          <LocaleSwitchLink href={switchHref} scroll={twin === null}>
            {t(locale, "lang.en")}
          </LocaleSwitchLink>
        )}
      </span>
    </div>
  );

  /* Over the home hero (V4) the header is transparent with white type
   * and no pill — exactly one pill is ever visible, the hero's own. */
  const isHome = pathname === "/" || pathname === "/en" || pathname === "/en/";
  const overHero = isHome && !scrolled && !panelOpen && !drawerOpen;

  /* Mega menu photography: each service's menu photograph comes
   * from its img_service_menu_<slug> settings slot; the panel's
   * single left photo crossfades between them as rows are hovered.
   * A service with no slot set shows no photo. */
  const photoOf = (slug: string) => serviceMenuImage(slug);
  const activeIndex = Math.min(activeService, Math.max(services.length - 1, 0));
  // EN pages exist only for services with a translation row (full
  // EN copy in service_translations); other services link to their
  // Portuguese page instead of a 404.
  const serviceHref = (service: HeaderService) =>
    (locale === "en" && serviceEnSlug(service.slug)
      ? pathFor("service", "en", { slug: serviceEnSlug(service.slug) })
      : null) ??
    pathFor("service", "pt", { slug: service.slug }) ??
    servicosHref;

  return (
    <header
      ref={headerRef}
      className={`site-header${hidden ? " is-hidden" : ""}${isHome ? " is-home" : ""}${overHero ? " is-over-hero" : ""}${pastTop ? " is-past-top" : ""}`}
    >
      <div className="site-header-bar">
        <Link href={pathFor("home", locale) ?? "/"} className="site-brand">
          {/* The mark is the ORIGINAL compass artwork (owner's call —
              an inline-SVG redrawing was rejected). Two copies of the
              same artwork are stacked: the original white one over the
              hero, and a deep-teal recolour of it on the scrolled
              stone bar (where pure white vanished). CSS toggles their
              opacity with the header state; both are 36px, so the
              mark never jumps size. (The paths come from the
              img_logo_light / img_logo_teal settings slots, resolved
              by the server Header.) */}
          <span className="site-brand-mark" aria-hidden="true">
            {logoLight && (
              <img className="site-brand-mark-white" src={logoLight} alt="" decoding="async" />
            )}
            {logoTeal && (
              <img className="site-brand-mark-teal" src={logoTeal} alt="" decoding="async" />
            )}
          </span>
          <span>{siteName}</span>
        </Link>

        <nav className="site-nav" aria-label={t(locale, "nav.ariaPrimary")}>
          <Link href={pathFor("home", locale) ?? "/"} className="site-nav-link">
            {t(locale, "nav.home")}
          </Link>

          <div
            className="site-nav-services"
            onMouseEnter={openOnHover}
            onMouseLeave={closeOnLeave}
          >
            <span className="site-nav-services-trigger">
              <Link href={servicosHref} className="site-nav-link">
                {t(locale, "nav.services")}
              </Link>
              <button
                type="button"
                className="site-nav-disclosure"
                aria-expanded={panelOpen}
                aria-haspopup="true"
                aria-label={t(locale, "nav.services")}
                onClick={togglePin}
              >
                <ChevronDown size={15} />
              </button>
            </span>
          </div>

          {navLink("trabalhos", "nav.work")}
          {navLink("sobre", "nav.about")}
          {navLink("precos", "nav.pricing")}
          {navLink("blogs", "nav.blog")}
        </nav>

        <div className="site-header-actions">
          {languageSwitch("site-lang-desktop")}
          {languageSwitch("site-lang-mobile")}
          <WhatsAppButton
            phone={phone}
            message={message}
            placement="header"
            className="site-header-cta"
          >
            {t(locale, "cta.contact")}
          </WhatsAppButton>
          <button
            type="button"
            className="site-burger"
            aria-label={t(locale, "nav.openMenu")}
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            <Menu size={20} />
          </button>
        </div>
      </div>

      {panelOpen && (
        <div
          className="site-services-panel"
          role="group"
          aria-label={t(locale, "nav.services")}
          onMouseEnter={keepPanelOpen}
          onMouseLeave={closeOnLeave}
        >
          <div className="site-services-inner">
            {/* Left: one full-height photo in a hairline box,
                crossfading to the hovered service's photo. */}
            <div className="site-services-image" aria-hidden="true">
              {services.map((service, i) => {
                const photo = photoOf(service.slug);
                return photo ? (
                  <img
                    key={service.id}
                    src={photo}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className={i === activeIndex ? "is-active" : ""}
                    style={focalStyle(photo)}
                  />
                ) : null;
              })}
            </div>

            {/* Middle: the services as large-type rows. */}
            <div className="site-services-main">
              <p className="site-services-label">{t(locale, "nav.whatWeDo")}</p>
              <div className="site-services-list">
                {services.map((service, i) => (
                  <Link
                    key={service.id}
                    href={serviceHref(service)}
                    className="site-services-row"
                    onClick={closePanel}
                    onMouseEnter={() => setActiveService(i)}
                    onFocus={() => setActiveService(i)}
                  >
                    <span className="site-services-row-name">{serviceLabel(locale, service)}</span>
                    <ArrowUpRight
                      className="site-services-row-arrow"
                      size={20}
                      aria-hidden="true"
                    />
                  </Link>
                ))}
              </div>
            </div>

            {/* Right: a crossfading slideshow of portfolio images,
                auto-advancing while the panel is open. */}
            <div
              className="site-services-photo"
              role="img"
              aria-label={t(locale, "header.slideshowAria")}
            >
              {menuSlides.map((src, i) => (
                <img
                  key={src}
                  src={src}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className={i === activeSlide ? "is-active" : ""}
                  style={focalStyle(src)}
                />
              ))}
              <div className="site-services-dots" aria-hidden="true">
                {menuSlides.map((src, i) => (
                  <span
                    key={src}
                    className={`site-services-dot${i === activeSlide ? " is-active" : ""}`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Bottom: a slim help strip for visitors who do not know
              which service they need — straight to WhatsApp. */}
          <div className="site-services-help">
            <p className="site-services-help-text">
              {t(locale, "services.notSure")}{" "}
              <WhatsAppButton
                phone={phone}
                message={message}
                placement="mega-menu"
                variant="quiet"
                className="site-services-help-link"
              >
                {t(locale, "nav.talkToUs")}
              </WhatsAppButton>
            </p>
          </div>
        </div>
      )}

      {/* The drawer is portalled to <body>: the header's backdrop-filter
          makes it a containing block for fixed descendants, which clipped
          this overlay (and the drawer inside it) to the header's own
          68px height. At body level, inset: 0 spans the real viewport. */}
      {drawerOpen &&
        createPortal(
        <div className="site-drawer-overlay" onClick={() => setDrawerOpen(false)}>
          <div
            ref={drawerRef}
            className="site-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={t(locale, "nav.openMenu")}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="site-drawer-head">
              <span>{siteName}</span>
              <button
                type="button"
                aria-label={t(locale, "nav.closeMenu")}
                onClick={() => setDrawerOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <nav className="site-drawer-nav" aria-label={t(locale, "nav.ariaMobile")}>
              <Link href={pathFor("home", locale) ?? "/"} onClick={() => setDrawerOpen(false)}>{t(locale, "nav.home")}</Link>

              <button
                type="button"
                className="site-drawer-accordion"
                aria-expanded={mobileServicesOpen}
                onClick={() => setMobileServicesOpen((v) => !v)}
              >
                {t(locale, "nav.services")}
                <ChevronDown size={16} className={mobileServicesOpen ? "is-open" : ""} />
              </button>
              {mobileServicesOpen && (
                <div className="site-drawer-sub">
                  <Link href={servicosHref} onClick={() => setDrawerOpen(false)}>{t(locale, "nav.services")}</Link>
                  {services.map((service) => (
                    <Link
                      key={service.id}
                      onClick={() => setDrawerOpen(false)}
                      href={
                        (locale === "en" && serviceEnSlug(service.slug)
                          ? pathFor("service", "en", { slug: serviceEnSlug(service.slug) })
                          : null) ??
                        pathFor("service", "pt", { slug: service.slug }) ??
                        servicosHref
                      }
                    >
                      {serviceLabel(locale, service)}
                    </Link>
                  ))}
                </div>
              )}

              <Link href={pathFor("trabalhos", locale) ?? "/trabalhos"} onClick={() => setDrawerOpen(false)}>{t(locale, "nav.work")}</Link>
              <Link href={pathFor("sobre", locale) ?? "/sobre"} onClick={() => setDrawerOpen(false)}>{t(locale, "nav.about")}</Link>
              <Link href={pathFor("precos", locale) ?? "/precos"} onClick={() => setDrawerOpen(false)}>{t(locale, "nav.pricing")}</Link>
              <Link href={pathFor("blogs", locale) ?? "/blogs"} onClick={() => setDrawerOpen(false)}>{t(locale, "nav.blog")}</Link>
              <Link href={pathFor("careers", locale) ?? "/careers"} onClick={() => setDrawerOpen(false)}>{t(locale, "nav.careers")}</Link>
            </nav>

            <div className="site-drawer-foot">
              {languageSwitch("")}
              <WhatsAppButton
                phone={phone}
                message={message}
                placement="mobile-drawer"
                className="site-drawer-cta"
              >
                {t(locale, "cta.contact")}
              </WhatsAppButton>
            </div>
          </div>
        </div>,
        document.body
        )}
    </header>
  );
}
