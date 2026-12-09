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

  return (
    <div id="admin-preview-root" onClickCapture={blockLinks}>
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
      onClickCapture={() => {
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
  );
}

/* ---------------------------- Services ---------------------------- */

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

  let display: ServiceDisplay;
  if (locale === "en") {
    const trRow = service.translations?.en;
    if (!trRow) {
      return (
        <EmptyNote title="No English version yet">
          This service has no English page until its English fields are
          filled in — the English site shows nothing for it yet.
        </EmptyNote>
      );
    }
    display = {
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
  } else {
    display = {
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
            <img src={blog.image} alt={blog.title} loading="lazy" decoding="async" />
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
