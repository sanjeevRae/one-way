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
import type { SiteContent } from "@/lib/content";
import { tr, type Locale } from "@/lib/i18n";
import { primeContent } from "@/lib/prime";

/**
 * The iframe side of the Homepage visual editor (Visual Editor
 * Phase 1). The admin panel posts the folded DRAFT store here; this
 * page renders the REAL homepage section components with it, in the
 * homepage's own order and visibility gating, so what the admin sees
 * is the site — never a mock-up. Nothing here fetches or falls back
 * to published content: without a draft message the page shows only a
 * neutral waiting state, and the route itself is session-gated.
 *
 * The section wrappers exist only in this preview document: they add
 * click-to-select, a selection outline and "hidden on the site"
 * veils. The section components themselves are untouched.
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

interface StoreMessage {
  type: "ow-preview-store";
  content: SiteContent;
  locale: Locale;
  section: PreviewSectionKey;
}

interface FocusMessage {
  type: "ow-preview-focus";
  section: PreviewSectionKey;
}

function isStoreMessage(data: unknown): data is StoreMessage {
  if (!data || typeof data !== "object") return false;
  const d = data as Record<string, unknown>;
  return (
    d.type === "ow-preview-store" &&
    !!d.content &&
    typeof d.content === "object" &&
    (d.locale === "pt" || d.locale === "en")
  );
}

function isFocusMessage(data: unknown): data is FocusMessage {
  if (!data || typeof data !== "object") return false;
  return (data as Record<string, unknown>).type === "ow-preview-focus";
}

export default function AdminPreview() {
  const [store, setStore] = useState<SiteContent | null>(null);
  const [locale, setLocale] = useState<Locale>("pt");
  const [section, setSection] = useState<PreviewSectionKey>("hero");
  const wraps = useRef<Partial<Record<PreviewSectionKey, HTMLDivElement | null>>>({});
  const focusWanted = useRef<PreviewSectionKey | null>(null);

  /* Draft channel: accept store messages only from our own origin
   * (the parent admin document), and announce readiness so the panel
   * sends the first store as soon as we can take it. */
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (isStoreMessage(event.data)) {
        setStore(event.data.content);
        setLocale(event.data.locale);
        setSection(event.data.section);
      } else if (isFocusMessage(event.data)) {
        focusWanted.current = event.data.section;
        setSection(event.data.section);
      }
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "ow-preview-ready" }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  /* Scroll the focused section into view once it has rendered. */
  useEffect(() => {
    const target = focusWanted.current;
    if (!target || !store) return;
    focusWanted.current = null;
    const el = wraps.current[target];
    if (el) {
      el.scrollIntoView({ block: "start", behavior: "smooth" });
    }
  }, [store, section]);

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
        // Section links must never navigate the preview away from the
        // editor's draft; every other click just selects the section.
        const anchor = (e.target as HTMLElement).closest("a");
        if (anchor) e.preventDefault();
        window.parent.postMessage(
          { type: "ow-preview-select", section: key },
          window.location.origin
        );
      }}
    >
      {opts.empty ? (
        <div className="admin-preview-empty">
          <strong>{SECTION_LABELS[key]}</strong>
          <span>
            Nothing to show yet — this section appears on the site once it
            has content.
          </span>
        </div>
      ) : (
        node
      )}
      {opts.hiddenOnSite && (
        <span className="admin-preview-veil">Hidden on the site</span>
      )}
    </div>
  );

  return (
    <div id="admin-preview-root">
      <main className="ow-home">
        {wrap("hero", <Hero content={store} locale={locale} />, {
          empty: heroEmpty,
        })}
        <LogoStrip content={store} locale={locale} />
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
    </div>
  );
}
