"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import {
  Bot,
  Cloud,
  Code2,
  Database,
  Gem,
  Globe,
  LineChart,
  Megaphone,
  Palette,
  PenTool,
  Search,
  ShieldCheck,
  Smartphone,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import {
  localeFromPath,
  serviceEnSlug,
  serviceOneLiner,
  t,
  whatsAppMessage,
  type Locale,
} from "@/lib/i18n";
import { pathFor, twinPath } from "@/lib/routes";
import WhatsAppButton from "@/components/WhatsAppButton";

export interface HeaderService {
  id: string;
  label: string;
  icon: string;
  slug: string;
}

interface HeaderNavProps {
  phone: string;
  logo: string;
  services: HeaderService[];
}

/** CMS services store a Lucide icon name (see SERVICE_ICONS in lib/sections). */
const ICON_MAP: Record<string, LucideIcon> = {
  Code2,
  Smartphone,
  Bot,
  PenTool,
  Palette,
  Gem,
  Megaphone,
  Globe,
  Cloud,
  Database,
  LineChart,
  ShieldCheck,
  Search,
  UsersRound,
};

export default function HeaderNav({ phone, services }: HeaderNavProps) {
  const pathname = usePathname() ?? "/";
  const locale: Locale = localeFromPath(pathname);
  const otherLocale: Locale = locale === "pt" ? "en" : "pt";

  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelPinned, setPanelPinned] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);

  const headerRef = useRef<HTMLElement | null>(null);
  const servicesRef = useRef<HTMLDivElement | null>(null);
  const [panelLeft, setPanelLeft] = useState(-4);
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
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 80);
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

  /* The mega menu hangs from the Services item itself: its left edge
   * sits a few px left of the item's left edge, shifted further left
   * only as much as needed to keep the panel 16px off the viewport's
   * right edge (and never past the left edge either). Measured from
   * the live trigger rect — CSS alone cannot know where the item is. */
  const measurePanelLeft = useCallback(() => {
    const el = servicesRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const panelW = Math.min(1000, window.innerWidth - 40);
    setPanelLeft(
      Math.max(
        16 - rect.left,
        Math.min(-4, window.innerWidth - 16 - panelW - rect.left)
      )
    );
  }, []);

  useEffect(() => {
    if (!panelOpen) return;
    window.addEventListener("resize", measurePanelLeft);
    return () => window.removeEventListener("resize", measurePanelLeft);
  }, [panelOpen, measurePanelLeft]);

  const openOnHover = () => {
    measurePanelLeft();
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setPanelOpen(true), 120);
  };
  const closeOnLeave = () => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    if (!panelPinned) {
      hoverTimer.current = window.setTimeout(() => setPanelOpen(false), 160);
    }
  };
  const togglePin = () => {
    if (panelOpen && panelPinned) {
      closePanel();
    } else {
      measurePanelLeft();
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

  const languageSwitch = (extraClass: string) => (
    <div
      className={`site-lang-switch ${extraClass}`.trim()}
      role="group"
      aria-label={t(locale, "lang.label")}
    >
      <span className={locale === "pt" ? "is-active" : ""} aria-current={locale === "pt" ? "true" : undefined}>
        {locale === "pt" ? (
          t(locale, "lang.pt")
        ) : (
          <Link href={switchHref}>{t(locale, "lang.pt")}</Link>
        )}
      </span>
      <span aria-hidden="true">/</span>
      <span className={locale === "en" ? "is-active" : ""} aria-current={locale === "en" ? "true" : undefined}>
        {locale === "en" ? (
          t(locale, "lang.en")
        ) : (
          <Link href={switchHref}>{t(locale, "lang.en")}</Link>
        )}
      </span>
    </div>
  );

  /* Over the home hero (V4) the header is transparent with white type
   * and no pill — exactly one pill is ever visible, the hero's own. */
  const isHome = pathname === "/" || pathname === "/en" || pathname === "/en/";
  const overHero = isHome && !scrolled && !panelOpen && !drawerOpen;

  return (
    <header
      ref={headerRef}
      className={`site-header${hidden ? " is-hidden" : ""}${isHome ? " is-home" : ""}${overHero ? " is-over-hero" : ""}`}
    >
      <div className="site-header-bar">
        <Link href={pathFor("home", locale) ?? "/"} className="site-brand">
          {/* The mark is the ORIGINAL compass artwork (owner's call —
              an inline-SVG redrawing was rejected). Two copies of the
              same artwork are stacked: the original white one over the
              hero, and a deep-teal recolour of it on the scrolled
              stone bar (where pure white vanished). CSS toggles their
              opacity with the header state; both are 36px, so the
              mark never jumps size. (The CMS `logo` prop is not
              rendered here.) */}
          <span className="site-brand-mark" aria-hidden="true">
            <img className="site-brand-mark-white" src="/logo-transparent.png" alt="" />
            <img className="site-brand-mark-teal" src="/logo-compass-teal.png" alt="" />
          </span>
          <span>One Way Nepal</span>
        </Link>

        <nav className="site-nav" aria-label="Primary">
          <Link href={pathFor("home", locale) ?? "/"} className="site-nav-link">
            {t(locale, "nav.home")}
          </Link>

          <div
            ref={servicesRef}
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

            {panelOpen && (
              <div className="site-services-panel" role="group" aria-label={t(locale, "nav.services")} style={{ left: panelLeft }}>
                <div className="site-services-body">
                  <div className="site-services-main">
                    <p className="site-services-label">{t(locale, "nav.whatWeDo")}</p>
                    <div className="site-services-grid">
                      {services.map((service) => {
                        const oneLiner = serviceOneLiner(locale, service);
                        const Icon = ICON_MAP[service.icon] ?? Code2;
                        // EN pages exist only for the core slugs (full EN
                        // copy in the dictionary); other services link to
                        // their Portuguese page instead of a 404.
                        const href =
                          (locale === "en" && serviceEnSlug(service.slug)
                            ? pathFor("service", "en", { slug: serviceEnSlug(service.slug) })
                            : null) ??
                          pathFor("service", "pt", { slug: service.slug }) ??
                          servicosHref;
                        return (
                          <Link
                            key={service.id}
                            href={href}
                            className="site-services-item"
                            onClick={closePanel}
                          >
                            <span className="site-services-glyph" aria-hidden="true">
                              <Icon size={20} strokeWidth={2.2} />
                            </span>
                            <span>
                              <span className="site-services-name">{service.label}</span>
                              {oneLiner && (
                                <span className="site-services-line">{oneLiner}</span>
                              )}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                  <Link
                    href={pathFor("case", "pt", { slug: "organoeste" }) ?? "/trabalhos/organoeste"}
                    className="site-services-rail"
                    onClick={closePanel}
                  >
                    <span className="site-services-rail-photo">
                      <img src="/images/site/case-organoeste.jpg" alt="" />
                    </span>
                    <span className="site-services-rail-body">
                      <span className="site-services-rail-eyebrow">{t(locale, "nav.featuredWork")}</span>
                      <span className="site-services-rail-title">Organoeste</span>
                      <span className="site-services-rail-text">{t(locale, "nav.featuredText")}</span>
                      <span className="site-services-rail-link">{t(locale, "nav.viewProject")}</span>
                    </span>
                  </Link>
                </div>
                <Link
                  href={pathFor("trabalhos", locale) ?? "/trabalhos"}
                  className="site-services-work"
                  onClick={closePanel}
                >
                  <span>{t(locale, "nav.seeWork").replace(/\s*→\s*$/, "")}</span>
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            )}
          </div>

          {navLink("trabalhos", "nav.work")}
          {navLink("sobre", "nav.about")}
          {navLink("precos", "nav.pricing")}
          {navLink("blogs", "nav.blog")}
        </nav>

        <div className="site-header-actions">
          {languageSwitch("site-lang-desktop")}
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

      {drawerOpen && (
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
              <span>One Way Nepal</span>
              <button
                type="button"
                aria-label={t(locale, "nav.closeMenu")}
                onClick={() => setDrawerOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <nav className="site-drawer-nav" aria-label="Mobile">
              <Link href={pathFor("home", locale) ?? "/"}>{t(locale, "nav.home")}</Link>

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
                  <Link href={servicosHref}>{t(locale, "nav.services")}</Link>
                  {services.map((service) => (
                    <Link
                      key={service.id}
                      href={
                        (locale === "en" && serviceEnSlug(service.slug)
                          ? pathFor("service", "en", { slug: serviceEnSlug(service.slug) })
                          : null) ??
                        pathFor("service", "pt", { slug: service.slug }) ??
                        servicosHref
                      }
                    >
                      {service.label}
                    </Link>
                  ))}
                </div>
              )}

              <Link href={pathFor("trabalhos", locale) ?? "/trabalhos"}>{t(locale, "nav.work")}</Link>
              <Link href={pathFor("sobre", locale) ?? "/sobre"}>{t(locale, "nav.about")}</Link>
              <Link href={pathFor("precos", locale) ?? "/precos"}>{t(locale, "nav.pricing")}</Link>
              <Link href={pathFor("blogs", locale) ?? "/blogs"}>{t(locale, "nav.blog")}</Link>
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
        </div>
      )}
    </header>
  );
}
