"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Hero from "@/components/sections/Hero";
import LogoStrip from "@/components/sections/LogoStrip";
import ServicesOverview from "@/components/sections/ServicesOverview";
import FounderTeaser from "@/components/sections/FounderTeaser";
import NameMeaning from "@/components/sections/NameMeaning";
import Testimonials from "@/components/sections/Testimonials";
import HomeProcess from "@/components/sections/HomeProcess";
import FaqTeaser from "@/components/sections/FaqTeaser";
import CtaBand from "@/components/sections/CtaBand";
import ServicePage, { type ServiceDisplay } from "@/components/sections/ServicePage";
import WorkIndex from "@/components/sections/WorkIndex";
import CaseStudy from "@/components/sections/CaseStudy";
import { workHasCase } from "@/components/sections/LogoStrip";
import AboutSections from "@/components/sections/AboutSections";
import { PricingViewBody } from "@/components/sections/PricingViewBody";
import BlogIndex from "@/components/sections/BlogIndex";
import SmoothToc from "@/components/SmoothToc";
import { renderRich } from "@/components/ContentRenderer";
import type { SiteContent } from "@/lib/content";
import { setFallbackListener, t, tr, type Locale } from "@/lib/i18n";
import { formatDate } from "@/lib/format";
import { primeContent } from "@/lib/prime";
import { deriveServiceSlug } from "@/lib/sections";
import { focalStyle } from "@/lib/imageFocal";

/**
 * The iframe side of the admin visual editor (Phase 1: Homepage;
 * Phase 2: every visual tab). The admin panel posts the folded DRAFT
 * store plus a target describing what to show; this page renders the
 * REAL public components with that draft, so what the admin sees is
 * the site — never a mock-up. Nothing here fetches or falls back to
 * published content: without a draft message the page shows only a
 * neutral waiting state, and the route itself is session-gated.
 *
 * Two pages have no extracted body component — the blog article and
 * the careers list are composed inline by their routes — so their
 * markup is reproduced here verbatim, rendered with the same
 * renderRich() the routes use and the same classes. Everything else
 * renders the shared section components untouched.
 *
 * The wrappers/extras exist only in this preview document: click-to-
 * select, selection outlines, record highlights, "hidden on the site"
 * veils and divider labels between an index and its detail page.
 */

export type PreviewSectionKey =
  | "hero"
  | "services"
  | "process"
  | "founder"
  | "name"
  | "reviews"
  | "faq"
  | "cta";

export type AboutSectionKey = "who" | "founder" | "bridge" | "values";

export type PreviewTarget =
  | { kind: "home"; section: PreviewSectionKey }
  | { kind: "service"; id: string }
  | { kind: "work"; id: string }
  | { kind: "about"; section: AboutSectionKey }
  | { kind: "pricing" }
  | { kind: "blog"; id: string; slug: string }
  | { kind: "testimonial"; id: string }
  | { kind: "client"; id: string }
  | { kind: "faq"; id: string }
  | { kind: "career"; id: string };

/**
 * WS2 click-to-field: the descriptor stamped (as a data attribute,
 * preview document only) on elements the admin can click to jump to
 * the exact field that edits them. `tab` is the panel tab to open;
 * `section` the home/about section inside it; `recordId` the
 * master-detail record to select; `index` an expansion index (home
 * process steps); `field` the data-ow-field anchor waiting in the
 * destination editor; `uiKey` a Website-wording key (the panel
 * pre-filters its search with it); `block` a Branding disclosure to
 * open. Public components never see these — the stamps are applied
 * to the rendered DOM by the effect below, after each commit.
 */
export interface PreviewNavTarget {
  tab: string;
  section?: string;
  recordId?: string;
  index?: number;
  field?: string;
  uiKey?: string;
  block?: string;
}

const SECTION_LABELS: Record<PreviewSectionKey, string> = {
  hero: "Hero",
  services: "Services strip",
  process: "Process steps",
  founder: "Founder",
  name: "Name meaning",
  reviews: "Customer reviews",
  faq: "Questions & answers",
  cta: "Closing call to action",
};

/** About-page blocks, located by the classes AboutSections renders —
 *  the component itself stays untouched. */
const ABOUT_ANCHORS: Record<AboutSectionKey, string> = {
  who: ".ow-about-text--first",
  founder: ".ow-founder",
  bridge: ".ow-about-text:not(.ow-about-text--first)",
  values: ".ow-values",
};

interface StoreMessage {
  type: "ow-preview-store";
  content: SiteContent;
  locale: Locale;
  target: PreviewTarget;
  /** Whether the no-English fallback markers are shown (panel toggle). */
  markers?: boolean;
}

interface FocusMessage {
  type: "ow-preview-focus";
  anchor: string;
}

function isStoreMessage(data: unknown): data is StoreMessage {
  if (!data || typeof data !== "object") return false;
  const d = data as Record<string, unknown>;
  return (
    d.type === "ow-preview-store" &&
    !!d.content &&
    typeof d.content === "object" &&
    (d.locale === "pt" || d.locale === "en") &&
    !!d.target &&
    typeof d.target === "object" &&
    (d.markers === undefined || typeof d.markers === "boolean")
  );
}

/**
 * EN→PT fallback fields seen during the current render pass. The
 * resolvers in i18n.ts report into this sink (via setFallbackListener)
 * while the sections render; a post-commit effect reads it to post
 * the count to the panel and to veil the affected sections. It is
 * cleared at the top of every render, before any section runs.
 */
const fallbackSink = new Set<string>();

function isFocusMessage(data: unknown): data is FocusMessage {
  if (!data || typeof data !== "object") return false;
  const d = data as Record<string, unknown>;
  return d.type === "ow-preview-focus" && typeof d.anchor === "string";
}

function EmptyNote({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="admin-preview-empty">
      <strong>{title}</strong>
      <span>{children}</span>
    </div>
  );
}

export default function AdminPreview() {
  const [store, setStore] = useState<SiteContent | null>(null);
  const [locale, setLocale] = useState<Locale>("pt");
  const [markers, setMarkers] = useState(true);
  const [target, setTarget] = useState<PreviewTarget>({ kind: "home", section: "hero" });
  const wraps = useRef<Partial<Record<PreviewSectionKey, HTMLDivElement | null>>>({});
  const caseWrap = useRef<HTMLDivElement | null>(null);
  const articleWrap = useRef<HTMLDivElement | null>(null);
  const focusWanted = useRef<string | null>(null);

  /* Draft channel: accept store messages only from our own origin
   * (the parent admin document), and announce readiness so the panel
   * sends the first store as soon as we can take it. */
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (isStoreMessage(event.data)) {
        setStore(event.data.content);
        setLocale(event.data.locale);
        setMarkers(event.data.markers !== false);
        setTarget(event.data.target);
      } else if (isFocusMessage(event.data)) {
        focusWanted.current = event.data.anchor;
      }
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "ow-preview-ready" }, window.location.origin);
    return () => {
      window.removeEventListener("message", onMessage);
      setFallbackListener(null);
    };
  }, []);

  /* After each render: scroll a requested focus anchor into view and
   * outline the selected record's card in index-style previews. The
   * cards carry no hooks of their own, so they are matched by their
   * position in the store — the same order the index renders. */
  useEffect(() => {
    if (!store) return;
    const root = document.getElementById("admin-preview-root");
    if (!root) return;
    root
      .querySelectorAll(".admin-preview-highlight")
      .forEach((el) => el.classList.remove("admin-preview-highlight"));
    const highlightAt = (selector: string, index: number) => {
      if (index < 0) return;
      const el = root.querySelectorAll(selector)[index];
      if (el) el.classList.add("admin-preview-highlight");
    };
    if (target.kind === "work") {
      highlightAt(".ow-work-card", (store.works ?? []).findIndex((w) => w.id === target.id));
    } else if (target.kind === "blog") {
      highlightAt(".blog-card", (store.blogs ?? []).findIndex((b) => b.id === target.id));
    } else if (target.kind === "faq") {
      highlightAt(".faq-grid-item", (store.faqs ?? []).findIndex((f) => f.id === target.id));
    } else if (target.kind === "career") {
      highlightAt(".career-card", (store.careers ?? []).findIndex((c) => c.id === target.id));
    } else if (target.kind === "client") {
      const idx = (store.clients ?? []).findIndex((c) => c.id === target.id);
      highlightAt(".ow-logo-cell, .ow-featured-case", idx);
    }

    const anchor = focusWanted.current;
    if (!anchor) return;
    focusWanted.current = null;
    let el: Element | null = null;
    if (target.kind === "home") {
      el = wraps.current[anchor as PreviewSectionKey] ?? null;
    } else if (target.kind === "about") {
      el = root.querySelector(ABOUT_ANCHORS[anchor as AboutSectionKey] ?? "") ?? null;
    } else if (anchor === "case") {
      el = caseWrap.current;
    } else if (anchor === "article") {
      el = articleWrap.current;
    }
    if (el) el.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [store, target]);

  /* WS2: stamp click-to-field descriptors onto the rendered DOM.
   * Runs after every commit (draft edits re-render the sections, and
   * React may reuse nodes, so stale stamps are cleared first). The
   * stamps live only in this document — the public components and
   * their markup are untouched, and the public site never renders
   * this page. */
  useEffect(() => {
    if (!store) return;
    const root = document.getElementById("admin-preview-root");
    if (!root) return;
    stampNavTargets(root, store, target, locale);
  }, [store, locale, target]);

  /* After each commit: tell the panel which locale this frame
   * ACTUALLY applied (the badge by the preview reads this echo, not
   * the requested locale, so a stale or stuck frame cannot pretend
   * it switched), report how many rendered fields are showing
   * Portuguese fallback in an English preview, and veil the sections
   * those fields live in. The fallback fields come from the resolver
   * signal collected in fallbackSink during the render — never from
   * guessing at the rendered text. Preview-only: the veils are DOM
   * nodes added inside this document and removed again on the next
   * commit; no public component or page is involved. */
  useEffect(() => {
    if (!store) return;
    const origin = window.location.origin;
    window.parent.postMessage({ type: "ow-preview-applied", locale }, origin);
    const keys = locale === "en" ? Array.from(fallbackSink) : [];
    window.parent.postMessage(
      { type: "ow-preview-fallbacks", count: keys.length },
      origin
    );

    const root = document.getElementById("admin-preview-root");
    if (!root) return;
    root
      .querySelectorAll(".admin-preview-veil--fallback")
      .forEach((el) => el.remove());
    root
      .querySelectorAll(".ow-fallback-mark")
      .forEach((el) => el.classList.remove("ow-fallback-mark"));
    if (locale !== "en" || !markers || keys.length === 0) return;

    const applyVeil = (el: Element | null, count: number) => {
      if (!el || count <= 0) return;
      el.classList.add("ow-fallback-mark");
      const veil = document.createElement("span");
      veil.className = "admin-preview-veil admin-preview-veil--fallback";
      veil.textContent =
        count === 1
          ? "No English text yet — showing Portuguese"
          : `${count} fields have no English yet — showing Portuguese`;
      el.appendChild(veil);
    };
    const FOUNDER_KEYS = [
      "founderGreeting",
      "founderHelp",
      "founderHighlight",
      "founderBridge",
      "founderRole",
      "founderStory",
    ];
    if (target.kind === "home") {
      const perSection = new Map<PreviewSectionKey, number>();
      const bump = (key: PreviewSectionKey) =>
        perSection.set(key, (perSection.get(key) ?? 0) + 1);
      for (const key of keys) {
        if (
          key === "heroKicker" ||
          key === "heroHeading" ||
          key === "heroOutcome"
        ) {
          bump("hero");
        } else if (key.startsWith("serviceLabel:")) {
          bump("services");
        } else if (FOUNDER_KEYS.includes(key)) {
          bump("founder");
        } else if (key === "nameTitle" || key === "nameText") {
          bump("name");
        } else if (key.startsWith("homeProcess.")) {
          bump("process");
        } else if (key.startsWith("faq.")) {
          bump("faq");
        }
        // works.* (the client strip's featured-case text) has no
        // section wrap of its own — it is counted above, not veiled.
      }
      perSection.forEach((count, key) => applyVeil(wraps.current[key] ?? null, count));
    } else if (target.kind === "about") {
      const perAnchor = new Map<AboutSectionKey, number>();
      const bump = (key: AboutSectionKey) =>
        perAnchor.set(key, (perAnchor.get(key) ?? 0) + 1);
      for (const key of keys) {
        if (key === "whoWeAre") bump("who");
        else if (key === "bridgeText") bump("bridge");
        else if (FOUNDER_KEYS.includes(key)) bump("founder");
        else if (key.startsWith("about.value.")) bump("values");
      }
      perAnchor.forEach((count, key) =>
        applyVeil(root.querySelector(ABOUT_ANCHORS[key]), count)
      );
    } else if (target.kind === "work") {
      const count = keys.filter((k) => k.startsWith("works.")).length;
      applyVeil(caseWrap.current, count);
    } else if (target.kind === "faq") {
      const count = keys.filter((k) => k.startsWith("faq.")).length;
      applyVeil(root.querySelector("main"), count);
    } else if (target.kind === "client") {
      const count = keys.filter((k) => k.startsWith("works.")).length;
      applyVeil(root.querySelector("main"), count);
    }
  }, [store, locale, target, markers]);

  /* The root layout injects the site's chat-widget script into every
   * document, this one included. Inside the preview its floating
   * launcher would cover the sections and eat clicks, so any element
   * a third-party script appends to <body> after load is hidden —
   * the preview document renders sections and nothing else. */
  useEffect(() => {
    const root = document.getElementById("admin-preview-root");
    if (!root) return;
    const known = new Set<Element>(Array.from(document.body.children));
    const hide = (node: Element) => {
      if (known.has(node) || node === root) return;
      if (node.contains(root)) return;
      const tag = node.tagName;
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "LINK") return;
      (node as HTMLElement).style.display = "none";
    };
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((node) => {
          if (node instanceof Element) hide(node);
        });
      }
    });
    observer.observe(document.body, { childList: true });
    return () => observer.disconnect();
  }, []);

  if (!store) {
    return (
      <div id="admin-preview-root">
        <div className="admin-preview-waiting">
          <p>Waiting for the editor…</p>
          <p className="admin-preview-waiting-sub">
            The preview shows your unsaved changes here as you type.
          </p>
        </div>
      </div>
    );
  }

  // Re-prime the module registries (ui strings, service copy, pricing
  // texts, image slots) from THIS draft before any section renders —
  // the sections read them synchronously, and a stale prime would lag
  // the preview one edit behind.
  primeContent(store);

  // Arm the resolver fallback signal for THIS render pass: cleared
  // before any section runs, read by the post-commit effect above.
  fallbackSink.clear();
  setFallbackListener((field) => {
    fallbackSink.add(field);
  });

  /* Section links must never navigate the preview away from the
   * editor's draft, whatever target is on show. */
  const blockLinks = (e: React.SyntheticEvent) => {
    const anchor = (e.target as HTMLElement).closest("a");
    if (anchor) e.preventDefault();
  };

  /* WS2: one delegated click dispatch for the whole preview. A click
   * on (or inside) a stamped element posts its descriptor to the
   * panel, which navigates to the exact field. Links still never
   * navigate (blockLinks above); the preview's own controls (pricing
   * package tabs, feature expanders, service tabs) keep working —
   * nothing here stops propagation. Pricing plan/feature elements
   * carry a PARTIAL descriptor (data-ow-ptarget): the package they
   * belong to is whichever one this document's selector is showing
   * at click time, read from the active package button's stamp. */
  const onRootClick = (e: React.SyntheticEvent) => {
    blockLinks(e);
    const node = e.target as HTMLElement;
    if (!node.closest) return;
    const origin = window.location.origin;
    const partialEl = node.closest("[data-ow-ptarget]");
    if (partialEl) {
      try {
        const p = JSON.parse(
          partialEl.getAttribute("data-ow-ptarget") ?? "{}"
        ) as { plan?: number; feature?: number; part?: string };
        const activeBtn = document.querySelector(
          ".pricing-package-btn.active, .pricing-package-btn[aria-selected='true']"
        );
        const pkgRaw = activeBtn?.getAttribute("data-ow-target");
        const pkg = pkgRaw
          ? (JSON.parse(pkgRaw) as PreviewNavTarget)
          : null;
        if (pkg?.recordId && typeof p.plan === "number") {
          const field =
            p.part === "label" || p.part === "value"
              ? `plans.${p.plan}.features.${p.feature ?? 0}.${p.part}`
              : `plans.${p.plan}.${p.part === "price" ? "price" : "name"}`;
          window.parent.postMessage(
            {
              type: "ow-preview-select",
              target: { tab: "pricing", recordId: pkg.recordId, field },
            },
            origin
          );
        }
      } catch {
        // Stamps are written by this same module; a parse failure
        // simply means no navigation for this click.
      }
      return;
    }
    const hit = node.closest("[data-ow-target]");
    if (!hit) return;
    const raw = hit.getAttribute("data-ow-target");
    if (!raw) return;
    try {
      const target = JSON.parse(raw) as PreviewNavTarget;
      window.parent.postMessage({ type: "ow-preview-select", target }, origin);
    } catch {
      // As above: no navigation on a malformed stamp.
    }
  };

  return (
    <div id="admin-preview-root" onClickCapture={onRootClick}>
      {target.kind === "home" && renderHome(store, locale, target.section, wraps)}
      {target.kind === "service" && renderService(store, locale, target.id)}
      {target.kind === "work" && renderWork(store, locale, target.id, caseWrap)}
      {target.kind === "about" && renderAbout(store, locale)}
      {target.kind === "pricing" && <PricingViewBody locale={locale} store={store} />}
      {target.kind === "blog" && renderBlog(store, locale, target, articleWrap)}
      {target.kind === "testimonial" && renderTestimonial(store, locale, target.id)}
      {target.kind === "client" && renderClient(store, locale)}
      {target.kind === "faq" && renderFaq(store, locale)}
      {target.kind === "career" && renderCareer(store, locale)}
    </div>
  );
}

/* ------------------------------ Home ------------------------------ */

function renderHome(
  store: SiteContent,
  locale: Locale,
  section: PreviewSectionKey,
  wraps: React.MutableRefObject<Partial<Record<PreviewSectionKey, HTMLDivElement | null>>>
) {
  const visibility = store.sectionVisibility;
  const about = store.about;
  const heroEmpty =
    !tr(locale, store.heroHeading, store.translations, "heroHeading").trim() &&
    !tr(locale, store.heroOutcome, store.translations, "heroOutcome").trim();
  const servicesEmpty = (store.services ?? []).length === 0;
  const founderEmpty =
    !about?.founderPhoto.trim() || !about?.founderGreeting.trim();
  const nameEmpty = !(about?.nameText ?? "").trim();
  const reviewsEmpty =
    (store.testimonials ?? []).filter((item) => item.quote.trim() !== "").length === 0;
  const processEmpty =
    (store.homeProcess ?? []).filter(
      (step) => step.title.trim() !== "" || step.text.trim() !== ""
    ).length === 0;
  const faqEmpty =
    (store.faqs ?? []).filter((f) => f.question.trim() !== "").length === 0;

  const wrap = (
    key: PreviewSectionKey,
    node: ReactNode,
    opts: { empty?: boolean; hiddenOnSite?: boolean } = {}
  ) => (
    <div
      key={key}
      data-preview-section={key}
      ref={(el) => {
        wraps.current[key] = el;
      }}
      className={`admin-preview-wrap${section === key ? " is-selected" : ""}${
        opts.hiddenOnSite ? " is-hidden-on-site" : ""
      }`}
      onClickCapture={(e) => {
        // A click on a WS2-stamped element is dispatched by the root
        // handler with field precision — the section-level message
        // must not follow it and override the landing.
        if (
          (e.target as HTMLElement).closest?.(
            "[data-ow-target],[data-ow-ptarget]"
          )
        ) {
          return;
        }
        window.parent.postMessage(
          { type: "ow-preview-select", section: key },
          window.location.origin
        );
      }}
    >
      {opts.empty ? (
        <EmptyNote title={SECTION_LABELS[key]}>
          Nothing to show yet — this section appears on the site once it
          has content.
        </EmptyNote>
      ) : (
        node
      )}
      {opts.hiddenOnSite && (
        <span className="admin-preview-veil">Hidden on the site</span>
      )}
    </div>
  );

  return (
    <main className="ow-home">
      {wrap("hero", <Hero content={store} locale={locale} />, {
        empty: heroEmpty,
      })}
      <div
        className="admin-preview-wrap admin-preview-wrap--bare"
        onClickCapture={(e) => {
          if (
            (e.target as HTMLElement).closest?.(
              "[data-ow-target],[data-ow-ptarget]"
            )
          ) {
            return;
          }
          window.parent.postMessage(
            { type: "ow-preview-select", target: { tab: "clients" } },
            window.location.origin
          );
        }}
      >
        <LogoStrip content={store} locale={locale} />
      </div>
      {wrap("services", <ServicesOverview content={store} locale={locale} />, {
        empty: servicesEmpty,
        hiddenOnSite: !visibility.services,
      })}
      {wrap("founder", <FounderTeaser content={store} locale={locale} />, {
        empty: founderEmpty,
      })}
      {wrap("name", <NameMeaning content={store} locale={locale} />, {
        empty: nameEmpty,
      })}
      {wrap("reviews", <Testimonials content={store} locale={locale} />, {
        empty: reviewsEmpty,
        hiddenOnSite: !visibility.testimonials,
      })}
      {wrap("process", <HomeProcess content={store} locale={locale} />, {
        empty: processEmpty,
        hiddenOnSite: !visibility.process,
      })}
      {wrap("faq", <FaqTeaser content={store} locale={locale} />, {
        empty: faqEmpty,
        hiddenOnSite: !visibility.faqs,
      })}
      {wrap("cta", <CtaBand content={store} locale={locale} routeKey="home" />)}
    </main>
  );
}

/* ---------------------------- Services ---------------------------- */

/** The locale-resolved display copy for one service, or null when
 *  the locale has no version of the page (EN without a translation
 *  row renders the empty note instead). Shared by the renderer and
 *  the WS2 stamper, whose filtered-list index mapping must follow
 *  exactly the arrays ServicePage renders. */
function resolveServiceDisplay(
  store: SiteContent,
  locale: Locale,
  service: NonNullable<SiteContent["services"]>[number]
): ServiceDisplay | null {
  if (locale === "en") {
    const trRow = service.translations?.en;
    if (!trRow) return null;
    return {
      pageTitle: trRow.pageTitle,
      summary: trRow.summary,
      includesTitle: trRow.includesTitle,
      includes: trRow.includes,
      processSteps: trRow.processSteps,
      audienceTitle: trRow.audienceTitle,
      audience: trRow.audience,
      audienceNote: trRow.audienceNote,
      audienceImage: trRow.audienceImage,
      extras: trRow.extras,
      workStyle: trRow.workStyle,
      workImage: trRow.workImage,
    };
  }
  return {
    pageTitle: service.pageTitle ?? "",
    summary: service.summary ?? "",
    includesTitle: service.includesTitle ?? "",
    includes: service.includes ?? [],
    processSteps: service.processSteps ?? [],
    audienceTitle: service.audienceTitle ?? "",
    audience: service.audience ?? [],
    audienceNote: service.audienceNote ?? "",
    audienceImage: service.audienceImage ?? "",
    extras: service.extras ?? [],
    workStyle: service.workStyle ?? [],
    workImage: service.workImage ?? "",
  };
}

function renderService(store: SiteContent, locale: Locale, id: string) {
  const services = store.services ?? [];
  const service =
    services.find((s) => s.id === id) ?? services[0];
  if (!service) {
    return (
      <EmptyNote title="No services yet">
        Add a service and its page preview appears here.
      </EmptyNote>
    );
  }

  const display = resolveServiceDisplay(store, locale, service);
  if (!display) {
    return (
      <EmptyNote title="No English version yet">
        This service has no English page until its English fields are
        filled in — the English site shows nothing for it yet.
      </EmptyNote>
    );
  }

  return (
    <ServicePage content={store} locale={locale} service={service} display={display} />
  );
}

/* ---------------------------- Projects ---------------------------- */

function renderWork(
  store: SiteContent,
  locale: Locale,
  id: string,
  caseWrap: React.RefObject<HTMLDivElement | null>
) {
  const works = store.works ?? [];
  const work = works.find((w) => w.id === id) ?? works[0];
  return (
    <>
      <WorkIndex content={store} locale={locale} />
      {work && workHasCase(work) && (
        <>
          <div className="admin-preview-divider">
            Case page — /{locale === "en" ? "en/work" : "trabalhos"}/{work.slug}
          </div>
          <div ref={caseWrap} className="admin-preview-anchor">
            <CaseStudy content={store} work={work} locale={locale} />
          </div>
        </>
      )}
      {work && !workHasCase(work) && (
        <EmptyNote title="No case page yet">
          This project shows as a card only — its case page appears once
          the problem or solution text is filled in.
        </EmptyNote>
      )}
    </>
  );
}

/* ------------------------------ About ----------------------------- */

function renderAbout(store: SiteContent, locale: Locale) {
  return (
    <div
      onClickCapture={(e) => {
        // Stamped elements are dispatched by the root handler.
        if (
          (e.target as HTMLElement).closest?.(
            "[data-ow-target],[data-ow-ptarget]"
          )
        ) {
          return;
        }
        const host = e.currentTarget;
        const node = e.target as HTMLElement;
        (Object.keys(ABOUT_ANCHORS) as AboutSectionKey[]).forEach((key) => {
          const el = host.querySelector(ABOUT_ANCHORS[key]);
          if (el && el.contains(node)) {
            window.parent.postMessage(
              { type: "ow-preview-select", section: key },
              window.location.origin
            );
          }
        });
      }}
    >
      <AboutSections content={store} locale={locale} />
    </div>
  );
}

/* ------------------------------ Blog ------------------------------ */

function renderBlog(
  store: SiteContent,
  locale: Locale,
  target: { id: string; slug: string },
  articleWrap: React.RefObject<HTMLDivElement | null>
) {
  const post =
    (store.blogs ?? []).find((b) => b.id === target.id) ??
    (store.blogs ?? []).find((b) => b.slug === target.slug);
  return (
    <>
      <BlogIndex content={store} locale={locale} />
      {post ? (
        <>
          <div className="admin-preview-divider">Article page — /blogs/{post.slug}</div>
          <div ref={articleWrap} className="admin-preview-anchor">
            <BlogArticle store={store} postId={post.id} />
          </div>
        </>
      ) : (
        <EmptyNote title="No post selected">
          Pick a post on the left and its article preview appears here,
          under the blog index it is listed in.
        </EmptyNote>
      )}
    </>
  );
}

/** The blog article page, reproduced from the /blogs/[slug] route
 *  (which composes it inline) with the same renderer and classes. */
function BlogArticle({ store, postId }: { store: SiteContent; postId: string }) {
  const blog = (store.blogs ?? []).find((b) => b.id === postId);
  if (!blog) return null;
  const { toc, html } = renderRich(blog.content);
  return (
    <main className="content-main">
      <article className="article-page">
        <time dateTime={blog.date}>{formatDate(blog.date)}</time>
        <h1>{blog.title}</h1>
        {blog.excerpt && <p className="article-excerpt">{blog.excerpt}</p>}
        {blog.image && (
          <div className="article-image">
            <img src={blog.image} alt={blog.title} loading="lazy" decoding="async" style={focalStyle(blog.image)} />
          </div>
        )}
        <div className="article-with-toc">
          <aside className="article-toc-side">
            <SmoothToc items={toc} title="In this article" />
          </aside>
          <div
            className="prose-blocks"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </div>
      </article>
    </main>
  );
}

/* --------------------- Compact single-item tabs -------------------- */

function renderTestimonial(store: SiteContent, locale: Locale, id: string) {
  const item = (store.testimonials ?? []).find((item) => item.id === id);
  if (!item) {
    return (
      <EmptyNote title="No review selected">
        Pick a review on the left and it appears here as it renders on
        the homepage.
      </EmptyNote>
    );
  }
  if (!item.quote.trim()) {
    return (
      <EmptyNote title="Nothing to show yet">
        This review appears here once it has text.
      </EmptyNote>
    );
  }
  return (
    <main className="ow-home">
      <Testimonials content={{ ...store, testimonials: [item] }} locale={locale} />
    </main>
  );
}

function renderClient(store: SiteContent, locale: Locale) {
  if ((store.clients ?? []).filter((c) => c.name.trim() !== "").length === 0) {
    return (
      <EmptyNote title="No clients yet">
        Add a client and the homepage logo strip appears here.
      </EmptyNote>
    );
  }
  return (
    <main className="ow-home">
      <LogoStrip content={store} locale={locale} />
    </main>
  );
}

function renderFaq(store: SiteContent, locale: Locale) {
  if ((store.faqs ?? []).filter((f) => f.question.trim() !== "").length === 0) {
    return (
      <EmptyNote title="No questions yet">
        Add a question and the homepage questions section appears here.
      </EmptyNote>
    );
  }
  // The teaser's own limit is 5 on the homepage; the editor previews
  // every question so items past the fifth stay checkable, in the
  // same component and order.
  return (
    <main className="ow-home">
      <FaqTeaser content={store} locale={locale} limit={Number.MAX_SAFE_INTEGER} />
    </main>
  );
}

/* ================= WS2: click-to-field stamping =================
 * After each render, walk the preview DOM and stamp data-ow-target
 * descriptors (see PreviewNavTarget) onto the elements the public
 * components rendered. The components stay untouched: every stamp
 * lands on nodes they already produce, located by their classes,
 * and list positions are mapped back to store positions with the
 * same filters the components themselves apply. Stamps exist only
 * in this document. */

type StampFn = (el: Element | null | undefined, t: PreviewNavTarget) => void;

function makeStampers(root: HTMLElement) {
  const stamp: StampFn = (el, t) => {
    if (el) el.setAttribute("data-ow-target", JSON.stringify(t));
  };
  const stampPartial = (
    el: Element | null | undefined,
    p: { plan: number; feature?: number; part: string }
  ) => {
    if (el) el.setAttribute("data-ow-ptarget", JSON.stringify(p));
  };
  const all = (sel: string, scope: ParentNode = root) =>
    Array.from(scope.querySelectorAll(sel));
  const one = (sel: string, scope: ParentNode = root) =>
    scope.querySelector(sel);
  return { stamp, stampPartial, all, one };
}

/** Store indices of the items a list component actually renders,
 *  given the same keep-filter the component applies. */
function renderedIndices<T>(items: T[], keep: (item: T) => boolean): number[] {
  const out: number[] = [];
  items.forEach((item, i) => {
    if (keep(item)) out.push(i);
  });
  return out;
}

const uiTarget = (key: string): PreviewNavTarget => ({ tab: "uitext", uiKey: key });
const CTA_TARGET = uiTarget("cta.contact");

function stampNavTargets(
  root: HTMLElement,
  store: SiteContent,
  target: PreviewTarget,
  locale: Locale
) {
  root
    .querySelectorAll("[data-ow-target],[data-ow-ptarget]")
    .forEach((el) => {
      el.removeAttribute("data-ow-target");
      el.removeAttribute("data-ow-ptarget");
    });
  const S = makeStampers(root);
  switch (target.kind) {
    case "home":
      stampHome(S, root, store);
      break;
    case "service":
      stampService(S, root, store, locale, target.id);
      break;
    case "work":
      stampWork(S, root, store, target.id);
      break;
    case "about":
      stampAbout(S, root, store);
      break;
    case "pricing":
      stampPricing(S, root, store, locale);
      break;
    case "blog":
      stampBlog(S, root, store, target.id);
      break;
    case "testimonial":
      stampTestimonial(S, root, store, target.id);
      break;
    case "client":
      stampClientStrip(S, root, store);
      break;
    case "faq":
      stampFaqSection(S, root, store, Number.MAX_SAFE_INTEGER);
      break;
    case "career":
      stampCareer(S, root, store);
      break;
  }
}

type Stampers = ReturnType<typeof makeStampers>;

/** The client logo strip (homepage + Clients tab share it). */
function stampClientStrip(S: Stampers, scope: ParentNode, store: SiteContent) {
  const { stamp, all } = S;
  const clients = (store.clients ?? []).filter((c) => c.name.trim() !== "");
  const cells = [
    ...all(".ow-logo-cell", scope),
    ...all(".ow-featured-case", scope),
  ];
  cells.forEach((cell, i) => {
    const client = clients[i];
    if (!client) return;
    stamp(cell, { tab: "clients", recordId: client.id, field: "name" });
    const work = client.caseSlug
      ? (store.works ?? []).find((w) => w.slug === client.caseSlug)
      : undefined;
    if (work) {
      stamp(cell.querySelector(".ow-featured-body p"), {
        tab: "work",
        recordId: work.id,
        field: "text",
      });
    }
  });
}

/** The FAQ grid (homepage teaser + Questions tab share it). */
function stampFaqSection(
  S: Stampers,
  scope: ParentNode,
  store: SiteContent,
  limit: number
) {
  const { stamp, all, one } = S;
  stamp(one(".ow-faq-head h2", scope), uiTarget("faq.heading"));
  stamp(one(".ow-faq-subline", scope), uiTarget("faq.subline"));
  stamp(one(".ow-faq-head .whatsapp-btn", scope), CTA_TARGET);
  const idx = renderedIndices(store.faqs ?? [], (f) => f.question.trim() !== "");
  all(".faq-grid-item", scope).forEach((item, k) => {
    const faq = (store.faqs ?? [])[idx[k] ?? -1];
    if (!faq || k >= limit) return;
    stamp(item, { tab: "faqs", recordId: faq.id, field: "question" });
    stamp(item.querySelector(".faq-grid-q"), {
      tab: "faqs",
      recordId: faq.id,
      field: "question",
    });
    stamp(item.querySelector(".faq-grid-a"), {
      tab: "faqs",
      recordId: faq.id,
      field: "answer",
    });
    stamp(item.querySelector(".faq-icon-box"), {
      tab: "faqs",
      recordId: faq.id,
      field: "icon",
    });
  });
}

function stampHome(S: Stampers, root: HTMLElement, store: SiteContent) {
  const { stamp, all, one } = S;
  const sectionWrap = (key: PreviewSectionKey) =>
    root.querySelector(`[data-preview-section="${key}"]`);
  const home = (section: PreviewSectionKey, field: string): PreviewNavTarget => ({
    tab: "intro",
    section,
    field,
  });

  /* Hero */
  const hero = sectionWrap("hero");
  if (hero) {
    stamp(one(".ow-hero-eyebrow", hero), home("hero", "heroKicker"));
    stamp(one(".ow-hero-title", hero), home("hero", "heroHeading"));
    stamp(one(".ow-hero-outcome", hero), home("hero", "heroOutcome"));
    stamp(one(".ow-hero-bg", hero), home("hero", "settings:img_hero_desktop"));
    stamp(
      one(".ow-hero-img-desktop", hero),
      home("hero", "settings:img_hero_desktop")
    );
    stamp(
      one(".ow-hero-img-mobile", hero),
      home("hero", "settings:img_hero_mobile")
    );
    stamp(one(".ow-hero-cta", hero), CTA_TARGET);
    stamp(one(".ow-hero-coords", hero), uiTarget("hero.coords"));
  }

  /* Client strip (bare wrap between hero and services) */
  const logoWrap = root.querySelector(".admin-preview-wrap--bare");
  if (logoWrap) stampClientStrip(S, logoWrap, store);

  /* Services strip */
  const services = sectionWrap("services");
  if (services) {
    stamp(one(".ow-services-head h2", services), uiTarget("services.heading"));
    stamp(one(".ow-services-head .ow-kicker", services), uiTarget("nav.services"));
    stamp(one(".ow-services-intro", services), uiTarget("servicos.intro"));
    const list = store.services ?? [];
    all(".ow-services-strip .ow-service-panel", services).forEach((panel, i) => {
      const svc = list[i];
      if (!svc) return;
      const slug = (svc.slug ?? "").trim() || deriveServiceSlug(svc);
      stamp(panel, { tab: "services", recordId: svc.id, field: "summary" });
      stamp(panel.querySelector(".ow-service-panel-title"), {
        tab: "services",
        recordId: svc.id,
        field: "label",
      });
      stamp(panel.querySelector(".ow-service-panel-desc"), {
        tab: "services",
        recordId: svc.id,
        field: "summary",
      });
      stamp(panel.querySelector(".ow-service-panel-img"), {
        tab: "branding",
        block: "branding-slots",
        field: `settings:img_service_${slug}`,
      });
    });
    /* Mobile tab switcher (same services, one card at a time; the
     * panel's own id carries the service id). */
    all(".ow-services-tab", services).forEach((tab, i) => {
      const svc = list[i];
      if (svc) stamp(tab, { tab: "services", recordId: svc.id, field: "label" });
    });
    all(".ow-service-panel--tab", services).forEach((panel) => {
      const id = panel.id.replace(/^ow-svc-panel-/, "");
      const svc = list.find((s) => s.id === id);
      if (!svc) return;
      const slug = (svc.slug ?? "").trim() || deriveServiceSlug(svc);
      stamp(panel.querySelector(".ow-service-panel-title"), {
        tab: "services",
        recordId: svc.id,
        field: "label",
      });
      stamp(panel.querySelector(".ow-service-panel-desc"), {
        tab: "services",
        recordId: svc.id,
        field: "summary",
      });
      stamp(panel.querySelector(".ow-service-panel-img"), {
        tab: "branding",
        block: "branding-slots",
        field: `settings:img_service_${slug}`,
      });
    });
    const closing = one(".ow-services-closing", services);
    if (closing) {
      stamp(closing, uiTarget("services.notSure"));
      stamp(closing.querySelector(".whatsapp-btn"), CTA_TARGET);
    }
  }

  /* Founder teaser */
  const founder = sectionWrap("founder");
  if (founder) {
    stamp(one(".ow-founder-photo", founder), home("founder", "founderPhoto"));
    stamp(one(".ow-founder-greeting", founder), home("founder", "founderGreeting"));
    stamp(one(".ow-founder-help", founder), home("founder", "founderHelp"));
    stamp(one(".ow-founder-bridge", founder), home("founder", "founderBridge"));
    stamp(one(".ow-founder-link", founder), uiTarget("founder.more"));
  }

  /* Name meaning */
  const name = sectionWrap("name");
  if (name) {
    stamp(one(".ow-name-title", name), home("name", "nameTitle"));
    stamp(one(".ow-name-entry", name), home("name", "nameText"));
    stamp(one(".ow-name-body", name), home("name", "nameText"));
    stamp(one(".ow-quiet-link", name), uiTarget("name.more"));
  }

  /* Reviews */
  const reviews = sectionWrap("reviews");
  if (reviews) {
    stamp(one(".ow-section-head .ow-kicker", reviews), uiTarget("testimonials.kicker"));
    stamp(one(".ow-section-head h2", reviews), uiTarget("testimonials.heading"));
    const idx = renderedIndices(
      store.testimonials ?? [],
      (x) => x.quote.trim() !== ""
    );
    all(".ow-testimonial", reviews).forEach((el, k) => {
      const item = (store.testimonials ?? [])[idx[k] ?? -1];
      if (!item) return;
      stamp(el, { tab: "testimonials", recordId: item.id, field: "quote" });
      stamp(el.querySelector("blockquote"), {
        tab: "testimonials",
        recordId: item.id,
        field: "quote",
      });
      stamp(el.querySelector(".ow-testimonial-photo"), {
        tab: "testimonials",
        recordId: item.id,
        field: "image",
      });
      stamp(el.querySelector("figcaption"), {
        tab: "testimonials",
        recordId: item.id,
        field: "name",
      });
    });
  }

  /* Process steps */
  const process = sectionWrap("process");
  if (process) {
    stamp(one(".ow-kicker", process), uiTarget("process.kicker"));
    stamp(one("h2", process), uiTarget("process.heading"));
    const idx = renderedIndices(
      store.homeProcess ?? [],
      (s) => s.title.trim() !== "" || s.text.trim() !== ""
    );
    all(".ow-process-row", process).forEach((row, k) => {
      const storeIdx = idx[k];
      if (storeIdx === undefined) return;
      const base = `homeProcess.${storeIdx}`;
      stamp(row.querySelector(".ow-process-text"), {
        tab: "intro",
        section: "process",
        index: storeIdx,
        field: `${base}.title`,
      });
      stamp(row.querySelector(".ow-process-desc"), {
        tab: "intro",
        section: "process",
        index: storeIdx,
        field: `${base}.text`,
      });
      stamp(row.querySelector(".ow-process-capsule"), {
        tab: "intro",
        section: "process",
        index: storeIdx,
        field: `${base}.image`,
      });
    });
  }

  /* FAQ teaser (first five on the homepage) */
  const faq = sectionWrap("faq");
  if (faq) stampFaqSection(S, faq, store, 5);

  /* Closing CTA band */
  const cta = sectionWrap("cta");
  if (cta) {
    stamp(one("h2", cta), home("cta", "cta.bandHeading"));
    stamp(one(".ow-cta-line", cta), home("cta", "cta.bandLine"));
    stamp(one(".whatsapp-btn", cta), CTA_TARGET);
    stamp(one(".email-quiet-link", cta), uiTarget("cta.emailQuiet"));
  }
}

function stampService(
  S: Stampers,
  root: HTMLElement,
  store: SiteContent,
  locale: Locale,
  id: string
) {
  const { stamp, all, one } = S;
  const services = store.services ?? [];
  const service = services.find((s) => s.id === id) ?? services[0];
  if (!service) return;
  const display = resolveServiceDisplay(store, locale, service);
  if (!display) return;
  const rec = (field: string): PreviewNavTarget => ({
    tab: "services",
    recordId: service.id,
    field,
  });
  const slug = (service.slug ?? "").trim() || deriveServiceSlug(service);

  stamp(one(".ow-head-title", root), rec("pageTitle"));
  stamp(one(".ow-head-intro", root), rec("summary"));
  stamp(one(".ow-head-media", root), {
    tab: "branding",
    block: "branding-slots",
    field: `settings:img_service_${slug}`,
  });

  /* Audience */
  stamp(one(".ow-audience h2", root), rec("audienceTitle"));
  const audIdx = renderedIndices(display.audience, (l) => l.trim() !== "");
  all(".ow-situation-card", root).forEach((card, k) => {
    if (audIdx[k] !== undefined) stamp(card, rec("audience"));
  });
  stamp(one(".ow-audience-note", root), rec("audienceNote"));
  stamp(one(".ow-audience-media", root), {
    tab: "branding",
    block: "branding-slots",
    field: `settings:img_service_audience_${slug}`,
  });

  /* Includes (one textarea in the editor, so every row lands there) */
  stamp(one(".ow-includes h2", root), rec("includesTitle"));
  all(".ow-includes li", root).forEach((li) => stamp(li, rec("includes")));

  /* Extra sections */
  const extraIdx = renderedIndices(
    display.extras,
    (x) => x.heading.trim() !== "" || x.items.length > 0
  );
  all(".ow-extra", root).forEach((section, k) => {
    const x = extraIdx[k];
    if (x === undefined) return;
    stamp(one("h2", section), rec(`extras.${x}.heading`));
    stamp(one(".ow-extra-intro", section), rec(`extras.${x}.intro`));
    stamp(one(".ow-extra-media", section), rec(`extras.${x}.image`));
    stamp(one(".ow-extra-note", section), rec(`extras.${x}.note`));
    all(".ow-extra-list li", section).forEach((li, j) => {
      stamp(li.querySelector("h3"), rec(`extras.${x}.items.${j}.title`));
      stamp(li.querySelector("p"), rec(`extras.${x}.items.${j}.text`));
      stamp(li, rec(`extras.${x}.items.${j}.title`));
    });
  });

  /* Process steps */
  const stepIdx = renderedIndices(
    display.processSteps,
    (s) => s.title.trim() !== "" || s.text.trim() !== ""
  );
  all(".ow-process-step", root).forEach((li, k) => {
    const i = stepIdx[k];
    if (i === undefined) return;
    stamp(li.querySelector("h3"), rec(`steps.${i}.title`));
    stamp(li.querySelector("p"), rec(`steps.${i}.text`));
    stamp(li, rec(`steps.${i}.title`));
  });

  /* Working with us */
  stamp(one(".ow-workstyle-media", root), rec("workImage"));
  const colIdx = renderedIndices(
    display.workStyle,
    (c) => c.title.trim() !== "" || c.text.trim() !== ""
  );
  all(".ow-workstyle-col", root).forEach((col, k) => {
    const i = colIdx[k];
    if (i === undefined) return;
    stamp(col.querySelector("h3"), rec(`workStyle.${i}.title`));
    stamp(col.querySelector("p"), rec(`workStyle.${i}.text`));
    stamp(col, rec(`workStyle.${i}.title`));
  });

  /* Related case + closing band */
  const related = (store.works ?? []).find(
    (w) =>
      (w.caseProblem?.trim() || w.caseSolution?.trim()) &&
      (w.serviceSlugs ?? []).includes(service.slug ?? "")
  );
  if (related) {
    stamp(one(".ow-related-media", root), {
      tab: "work",
      recordId: related.id,
      field: "image",
    });
    stamp(one(".ow-related-body p", root), {
      tab: "work",
      recordId: related.id,
      field: "text",
    });
    stamp(one(".ow-related-body h3", root), {
      tab: "work",
      recordId: related.id,
      field: "title",
    });
  }
  stamp(one(".ow-cta-band h2", root), {
    tab: "intro",
    section: "cta",
    field: "cta.bandHeading",
  });
  stamp(one(".ow-cta-line", root), {
    tab: "intro",
    section: "cta",
    field: "cta.bandLine",
  });
  stamp(one(".ow-cta-band .whatsapp-btn", root), CTA_TARGET);
}

function stampWork(
  S: Stampers,
  root: HTMLElement,
  store: SiteContent,
  id: string
) {
  const { stamp, all, one } = S;
  const works = store.works ?? [];
  /* Index heading (in a case preview the same element is the case
   * title — the case pass below re-stamps it to the record). */
  stamp(one(".ow-head-title", root), uiTarget("work.heading"));
  stamp(one(".ow-head-intro", root), uiTarget("work.intro"));
  stamp(one(".ow-head-eyebrow", root), uiTarget("work.kicker"));
  /* Index cards */
  all(".ow-work-card", root).forEach((card, i) => {
    const work = works[i];
    if (!work) return;
    const rec = (field: string): PreviewNavTarget => ({
      tab: "work",
      recordId: work.id,
      field,
    });
    stamp(card, rec("title"));
    stamp(card.querySelector(".ow-work-media"), rec("image"));
    stamp(card.querySelector("h2"), rec("title"));
    stamp(card.querySelector(".ow-work-body > p:last-of-type"), rec("text"));
    stamp(card.querySelector(".ow-work-tags"), rec("tags"));
  });

  /* Case study of the selected work */
  const work = works.find((w) => w.id === id) ?? works[0];
  if (!work) return;
  const rec = (field: string): PreviewNavTarget => ({
    tab: "work",
    recordId: work.id,
    field,
  });
  const caseRoot = root.querySelector(".ow-case");
  if (!caseRoot) return;
  stamp(one(".ow-head-title", root), rec("title"));
  stamp(one(".ow-case-media", root), rec("image"));
  stamp(one(".ow-case-break", root), rec("caseBreakImage"));
  const mainBlocks = all(".ow-case-main:not(.ow-case-main--tail) .ow-case-block", root);
  const mainFields = [
    work.caseProblem?.trim() ? "caseProblem" : null,
    work.caseSolution?.trim() ? "caseSolution" : null,
    (work.caseClient ?? []).some((p) => p.trim() !== "") ? "caseClient" : null,
  ].filter((f): f is string => f !== null);
  mainBlocks.forEach((block, k) => {
    if (mainFields[k]) stamp(block, rec(mainFields[k]));
  });
  const tailBlocks = all(".ow-case-main--tail .ow-case-block", root);
  const tailFields = [
    (work.caseDeliverables ?? []).some((d) => d.trim() !== "")
      ? "caseDeliverables"
      : null,
    work.caseResults?.trim() ? "caseResults" : null,
  ].filter((f): f is string => f !== null);
  tailBlocks.forEach((block, k) => {
    if (tailFields[k]) stamp(block, rec(tailFields[k]));
  });
  const statIdx = renderedIndices(
    work.caseStats ?? [],
    (s) => s.value.trim() !== "" && s.label.trim() !== ""
  );
  all(".ow-case-stat", root).forEach((el, k) => {
    const i = statIdx[k];
    if (i !== undefined) stamp(el, rec(`caseStats.${i}`));
  });
  stamp(one(".ow-case-stats-caption", root), rec("caseStatsCaption"));
  all(".ow-case-gallery img", root).forEach((img) => stamp(img, rec("gallery")));
  stamp(one(".ow-cta-band h2", root), {
    tab: "intro",
    section: "cta",
    field: "cta.bandHeading",
  });
  stamp(one(".ow-cta-band .whatsapp-btn", root), CTA_TARGET);
}

function stampAbout(S: Stampers, root: HTMLElement, store: SiteContent) {
  const { stamp, all, one } = S;
  const about = (section: AboutSectionKey, field: string): PreviewNavTarget => ({
    tab: "about",
    section,
    field,
  });
  stamp(
    one(".ow-about-text--first .ow-about-prose", root),
    about("who", "whoWeAre")
  );
  stamp(one(".ow-about-photo figure", root), {
    tab: "branding",
    block: "branding-logo",
    field: "settings:img_about_main",
  });
  const founder = root.querySelector(".ow-founder-full");
  if (founder) {
    stamp(one(".ow-founder-photo", founder), about("founder", "founderPhoto"));
    stamp(one(".ow-founder-copy h2", founder), about("founder", "founderGreeting"));
    stamp(one(".ow-founder-role", founder), about("founder", "founderRole"));
    const story = store.about?.founderStory ?? "";
    all(".ow-founder-copy > p", founder).forEach((p) => {
      if (p.classList.contains("ow-founder-role")) return;
      stamp(p, about("founder", story.trim() ? "founderStory" : "founderHelp"));
    });
  }
  const bridgeSection = root.querySelector(
    ".ow-about-text:not(.ow-about-text--first)"
  );
  if (bridgeSection) {
    stamp(
      one(".ow-about-prose", bridgeSection),
      about("bridge", "bridgeText")
    );
  }
  all(".ow-value-row", root).forEach((row, i) => {
    stamp(row.querySelector("h3"), about("values", `values.${i}.title`));
    stamp(row.querySelector("p"), about("values", `values.${i}.text`));
    stamp(row, about("values", `values.${i}.title`));
  });
}

function stampPricing(
  S: Stampers,
  root: HTMLElement,
  store: SiteContent,
  locale: Locale
) {
  const { stamp, stampPartial, all, one } = S;
  stamp(one(".ow-head-eyebrow", root), uiTarget("precos.kicker"));
  stamp(one(".ow-head-title", root), uiTarget("precos.heading"));
  stamp(one(".ow-head-intro", root), uiTarget("precos.intro"));
  stamp(one(".pricing-hero", root), { tab: "pricing", field: "pricingHero" });

  const packages = store.pricingPackages ?? [];
  all(".pricing-package-btn", root).forEach((btn, i) => {
    const pkg = packages[i];
    if (pkg) stamp(btn, { tab: "pricing", recordId: pkg.id, field: "name" });
  });

  /* Plan cards belong to the package the selector currently shows;
   * they carry partial descriptors and the click dispatcher merges
   * the active package at click time. A Portuguese feature label,
   * though, is the feature-texts vocabulary's wording — when a
   * vocabulary entry exists for the stored (English) label, the
   * label click goes straight to that entry instead. */
  const activeBtn = root.querySelector(
    ".pricing-package-btn.active, .pricing-package-btn[aria-selected='true']"
  );
  const activeIdx = activeBtn
    ? all(".pricing-package-btn", root).indexOf(activeBtn)
    : 0;
  const activePkg = packages[activeIdx] ?? packages[0];
  all(".pricing-plan", root).forEach((card, p) => {
    stampPartial(card, { plan: p, part: "name" });
    stampPartial(card.querySelector("h3"), { plan: p, part: "name" });
    stampPartial(card.querySelector(".pricing-plan-price"), {
      plan: p,
      part: "price",
    });
    all("li", card).forEach((li, f) => {
      stampPartial(li.querySelector(".pricing-feature-value"), {
        plan: p,
        feature: f,
        part: "value",
      });
      const labelEl = li.querySelector(".pricing-feature-label");
      const source = activePkg?.plans[p]?.features[f]?.label ?? "";
      const key = source.trim().toLowerCase();
      const vocab =
        locale === "pt" &&
        key &&
        store.pricingFeatureTexts?.pt?.label?.[key] !== undefined;
      if (vocab) {
        stamp(labelEl, {
          tab: "pricing",
          recordId: activePkg?.id,
          field: `featureText:label:${key}`,
        });
      } else {
        stampPartial(labelEl, { plan: p, feature: f, part: "label" });
      }
    });
    stamp(card.querySelector(".whatsapp-btn"), CTA_TARGET);
  });

  stamp(one(".pricing-note h2", root), {
    tab: "pricing",
    field: "pricingNoteHeading",
  });
  stamp(one(".pricing-note p", root), {
    tab: "pricing",
    field: "pricingNoteText",
  });
  stamp(one(".pricing-note a", root), {
    tab: "pricing",
    field: "pricingNoteContact",
  });
}

function stampBlog(
  S: Stampers,
  root: HTMLElement,
  store: SiteContent,
  id: string
) {
  const { stamp, all, one } = S;
  stamp(one(".ow-head-title", root), uiTarget("blog.heading"));
  stamp(one(".ow-head-intro", root), uiTarget("blog.intro"));
  stamp(one(".ow-head-eyebrow", root), uiTarget("blog.kicker"));
  const blogs = store.blogs ?? [];
  all(".blog-card", root).forEach((card, i) => {
    const post = blogs[i];
    if (!post) return;
    const rec = (field: string): PreviewNavTarget => ({
      tab: "blogs",
      recordId: post.id,
      field,
    });
    stamp(card, rec("title"));
    stamp(card.querySelector("h2"), rec("title"));
    stamp(card.querySelector("p"), rec("excerpt"));
  });
  const article = root.querySelector(".article-page");
  if (article) {
    const post = blogs.find((b) => b.id === id) ?? blogs[0];
    if (post) {
      const rec = (field: string): PreviewNavTarget => ({
        tab: "blogs",
        recordId: post.id,
        field,
      });
      stamp(one("h1", article), rec("title"));
      stamp(one(".article-excerpt", article), rec("excerpt"));
      stamp(one(".article-image", article), rec("image"));
      stamp(one(".prose-blocks", article), rec("content"));
      stamp(one("time", article), rec("date"));
    }
  }
}

function stampTestimonial(
  S: Stampers,
  root: HTMLElement,
  store: SiteContent,
  id: string
) {
  const { stamp, one } = S;
  const item = (store.testimonials ?? []).find((x) => x.id === id);
  const el = one(".ow-testimonial", root);
  if (!item || !el) return;
  const rec = (field: string): PreviewNavTarget => ({
    tab: "testimonials",
    recordId: item.id,
    field,
  });
  stamp(el, rec("quote"));
  stamp(el.querySelector("blockquote"), rec("quote"));
  stamp(el.querySelector(".ow-testimonial-photo"), rec("image"));
  stamp(el.querySelector("figcaption"), rec("name"));
}

function stampCareer(S: Stampers, root: HTMLElement, store: SiteContent) {
  const { stamp, all, one } = S;
  stamp(one(".page-kicker", root), uiTarget("careers.kicker"));
  stamp(one(".page-hero h1", root), uiTarget("careers.heading"));
  stamp(one(".page-hero > p", root), uiTarget("careers.intro"));
  const careers = store.careers ?? [];
  all(".career-card", root).forEach((card, i) => {
    const job = careers[i];
    if (!job) return;
    const rec = (field: string): PreviewNavTarget => ({
      tab: "careers",
      recordId: job.id,
      field,
    });
    stamp(card, rec("title"));
    stamp(card.querySelector("h2"), rec("title"));
    stamp(card.querySelector(".career-meta"), rec("location"));
    stamp(card.querySelector(".career-description"), rec("description"));
    stamp(card.querySelector(".career-apply"), uiTarget("careers.apply"));
  });
}

/** The careers page body, reproduced from the /careers route (which
 *  composes it inline) with the same renderer and classes. */
function renderCareer(store: SiteContent, locale: Locale) {
  const careers = store.careers ?? [];
  const email = store.contactEmail?.trim() || "";
  return (
    <main className="content-main">
      <section className="page-hero">
        <span className="page-kicker">{t(locale, "careers.kicker")}</span>
        <h1>{t(locale, "careers.heading")}</h1>
        <p>{t(locale, "careers.intro")}</p>
      </section>

      {careers.length === 0 ? (
        <p className="empty-state">
          {t(locale, "careers.emptyBefore")}{" "}
          <a href={`mailto:${email}`}>{email}</a>{" "}
          {t(locale, "careers.emptyAfter")}
        </p>
      ) : (
        <div className="careers-list">
          {careers.map((job) => {
            const { html } = renderRich(job.description);
            return (
              <article className="career-card" key={job.id}>
                <div className="career-card-head">
                  <div>
                    <h2>{job.title}</h2>
                    <div className="career-meta">
                      <span>{job.type}</span>
                      <span>{job.location}</span>
                    </div>
                  </div>
                  <a
                    className="career-apply"
                    href={`mailto:${email}?subject=${encodeURIComponent(
                      t(locale, "careers.subject").replace("{title}", job.title)
                    )}`}
                  >
                    {t(locale, "careers.apply")}
                  </a>
                </div>
                <div
                  className="career-description prose-blocks"
                  dangerouslySetInnerHTML={{ __html: html }}
                />
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
