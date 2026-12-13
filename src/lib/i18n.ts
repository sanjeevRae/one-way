/**
 * Locale plumbing for the public site.
 *
 * - UI chrome (nav, CTA, footer labels, page copy) comes ONLY from
 *   the ui_strings table in the database, loaded by the content
 *   store and primed into this module once per render (see
 *   src/lib/prime.ts). There is NO code dictionary: a key with no
 *   stored value renders as the key itself and logs a warning, so a
 *   missing row is a visible failure, never a silent substitute.
 * - CMS copy stays PT in the base fields; English lives in ONE
 *   optional `translations` map per entity ({ en: { field: text } },
 *   itself stored in the database) and is read through tr(), which
 *   falls back to the PT base value — both sides are database data.
 * - English service-page copy comes ONLY from the
 *   service_translations table (primed via setServiceI18n): a
 *   service with no translation row has no EN page (its EN route
 *   404s).
 * - WhatsApp prefilled messages are templates in ui_strings so every
 *   placement names the page the visitor came from (WhatsApp passes
 *   no referrer, so the prefill doubles as attribution).
 */

import type { ServiceTranslation } from "./sections";

export type Locale = "pt" | "en";

export const LOCALES: Locale[] = ["pt", "en"];
export const DEFAULT_LOCALE: Locale = "pt";

export function isLocale(value: string): value is Locale {
  return value === "pt" || value === "en";
}

/** Locale of a pathname: /en and /en/… are English, everything else PT. */
export function localeFromPath(pathname: string): Locale {
  const clean = pathname.split(/[?#]/)[0];
  return clean === "/en" || clean.startsWith("/en/") ? "en" : "pt";
}

/* ------------------------------------------------------------------ */
/* UI string keys                                                      */
/* ------------------------------------------------------------------ */

/**
 * The key catalogue: every UI string the site can render. The VALUES
 * live only in the ui_strings table (seeded by seed.sql +
 * seed-additions-phase3.sql + seed-additions-phase5a.sql, editable
 * in the admin UI Text tab).
 */
export type UiKey =
  | "nav.home"
  | "nav.services"
  | "nav.work"
  | "nav.about"
  | "nav.pricing"
  | "nav.blog"
  | "nav.careers"
  | "nav.seeWork"
  | "nav.whatWeDo"
  | "nav.talkToUs"
  | "nav.openMenu"
  | "nav.closeMenu"
  | "cta.contact"
  | "cta.emailQuiet"
  | "lang.label"
  | "lang.pt"
  | "lang.en"
  | "footer.services"
  | "footer.site"
  | "footer.legal"
  | "footer.contact"
  | "footer.stayInTouch"
  | "footer.rights"
  | "footer.whatsapp"
  | "footer.tagline"
  | "footer.ctaHeading"
  | "footer.ctaLine"
  | "footer.backToTop"
  | "footer.quickLinks"
  | "footer.company"
  | "footer.contacts"
  | "footer.privacyShort"
  | "footer.termsShort"
  | "skip.toContent"
  | "hero.seeWork"
  | "hero.caption"
  | "hero.micro"
  | "clients.label"
  | "services.heading"
  | "services.notSure"
  | "services.learnMore"
  | "founder.more"
  | "name.more"
  | "testimonials.kicker"
  | "testimonials.heading"
  | "process.kicker"
  | "process.heading"
  | "process.step"
  | "faq.kicker"
  | "faq.heading"
  | "faq.helpHeading"
  | "faq.subline"
  | "cta.bandHeading"
  | "cta.bandLine"
  | "servicos.kicker"
  | "servicos.heading"
  | "servicos.intro"
  | "service.includes"
  | "service.process"
  | "service.relatedCase"
  | "service.chatbotsDemo"
  | "service.channels"
  | "service.workWithUs"
  | "service.mockNote"
  | "usecase.restaurant"
  | "usecase.restaurantLine"
  | "usecase.clinic"
  | "usecase.clinicLine"
  | "usecase.shop"
  | "usecase.shopLine"
  | "servicos.fitHeading"
  | "servicos.pairHeading"
  | "case.client"
  | "case.sector"
  | "case.site"
  | "blog.heading"
  | "blog.intro"
  | "crumb.home"
  | "crumb.services"
  | "work.kicker"
  | "work.heading"
  | "work.intro"
  | "work.readCase"
  | "case.challenge"
  | "case.solution"
  | "case.results"
  | "case.clientSection"
  | "case.numbers"
  | "case.deliverables"
  | "case.visitSite"
  | "case.servicesUsed"
  | "sobre.kicker"
  | "sobre.heading"
  | "sobre.whoHeading"
  | "sobre.bridgeHeading"
  | "sobre.processHeading"
  | "sobre.valuesHeading"
  | "sobre.photoAlt"
  | "sobre.photoCaption"
  | "precos.kicker"
  | "precos.heading"
  | "precos.intro"
  | "precos.different"
  | "precos.showAllFeatures"
  | "precos.showLessFeatures"
  | "precos.usdNote"
  | "precos.ctaText"
  | "chat.botName"
  | "chat.visitor"
  | "chat.bot"
  | "chat.pill"
  | "chat.telemetry"
  | "chat.panelName"
  | "chat.live"
  | "chat.ask"
  | "chat.send"
  | "chat.panelOpener"
  | "chat.panelUser"
  | "chat.panelReply"
  | "chat.fieldName"
  | "chat.fieldDate"
  | "chat.fieldTime"
  | "chat.fieldContact"
  | "chat.panelClose"
  | "faq.prompt"
  /* Literals that used to live in components (careers chrome,
     contact form, footer/header literals, hero coordinates),
     seeded by seed-additions-phase3.sql. */
  | "careers.kicker"
  | "careers.heading"
  | "careers.intro"
  | "careers.emptyBefore"
  | "careers.emptyAfter"
  | "careers.apply"
  | "careers.subject"
  | "contact.aria"
  | "contact.closeAria"
  | "contact.kicker"
  | "contact.heading"
  | "contact.sub"
  | "contact.nameLabel"
  | "contact.namePlaceholder"
  | "contact.emailLabel"
  | "contact.emailPlaceholder"
  | "contact.messageLabel"
  | "contact.messagePlaceholder"
  | "contact.submit"
  | "contact.sending"
  | "contact.success"
  | "contact.errorGeneric"
  | "contact.notConfigured"
  | "footer.privacyFull"
  | "footer.termsFull"
  | "footer.tokenAddress"
  | "footer.tokenPhone"
  | "footer.tokenEmail"
  | "footer.tokenWhatsapp"
  | "footer.tokenFacebook"
  | "footer.tokenInstagram"
  | "footer.tokenTiktok"
  | "nav.ariaPrimary"
  | "nav.ariaMobile"
  | "header.slideshowAria"
  | "hero.coords"
  /* Phase 5A additions, seeded by seed-additions-phase5a.sql: the
     404 page copy and the legal pages' table-of-contents title. */
  | "notfound.title"
  | "notfound.lede"
  | "notfound.enNote"
  | "notfound.backHome"
  | "notfound.enHome"
  | "notfound.whatsapp"
  | "legal.tocTitle"
  | "legal.updated"
  | "blog.empty"
  | "blog.readMore";

/* ------------------------------------------------------------------ */
/* The ui_strings registry (primed from the content store)             */
/* ------------------------------------------------------------------ */

let uiOverride: Record<string, Record<string, string>> = {};

/** Replaces the primed ui_strings map (server: from the store). */
export function setUiStrings(
  ui: Record<string, Record<string, string>> | undefined
): void {
  uiOverride = ui ?? {};
}

/** The database value for a key, or undefined when unset/empty. */
export function uiText(locale: Locale, key: string): string | undefined {
  const value = uiOverride[locale]?.[key];
  return typeof value === "string" && value !== "" ? value : undefined;
}

const warnedKeys = new Set<string>();

/**
 * UI chrome string for a locale — database only. A key with no
 * stored value renders as the key itself (a visible failure) and
 * logs a warning once per key+locale; there is no code substitute.
 */
export function t(locale: Locale, key: UiKey): string {
  const value = uiText(locale, key);
  if (value !== undefined) return value;
  const warnId = `${locale}:${key}`;
  if (!warnedKeys.has(warnId)) {
    warnedKeys.add(warnId);
    console.warn(
      `[i18n] Missing ui_strings value for "${key}" (${locale}) — rendering the key itself.`
    );
  }
  return key;
}

/* ------------------------------------------------------------------ */
/* CMS translations                                                    */
/* ------------------------------------------------------------------ */

/**
 * The one translations shape used across entities: an optional map with
 * an `en` bag of field → translated string. PT is always the base field
 * on the entity itself, so there are no twin columns.
 */
export interface Translations {
  en?: Record<string, string>;
}

/* ------------------------------------------------------------------ */
/* Preview-only fallback signal                                        */
/* ------------------------------------------------------------------ */

/**
 * Optional observer for EN→PT fallbacks, installed ONLY by the admin
 * preview document (AdminPreview) so it can mark the strings that are
 * being shown in Portuguese because no English text is stored. The
 * public site never installs it, and every resolver below returns
 * exactly the same value whether it is installed or not — this is a
 * pure side channel, never a behaviour change.
 */
type FallbackListener = (field: string) => void;
let fallbackListener: FallbackListener | null = null;

export function setFallbackListener(listener: FallbackListener | null): void {
  fallbackListener = listener;
}

function noteFallback(field: string): void {
  if (fallbackListener) fallbackListener(field);
}

/**
 * Reads a CMS string in the requested locale: the EN translation when it
 * exists and is non-empty, otherwise the PT base value.
 */
export function tr(
  locale: Locale,
  baseValue: string,
  translations: Translations | undefined,
  field: string
): string {
  if (locale === "en") {
    const translated = translations?.en?.[field];
    if (typeof translated === "string" && translated.trim() !== "") {
      return translated;
    }
    if (baseValue.trim() !== "") noteFallback(field);
  }
  return baseValue;
}

/* ------------------------------------------------------------------ */
/* WhatsApp                                                            */
/* ------------------------------------------------------------------ */

/** Page name used inside the prefilled WhatsApp message, per route —
 *  the ui_strings row whatsapp.page.{routeKey}, nothing else. */
export function pageName(locale: Locale, routeKey: string): string {
  const key = `whatsapp.page.${routeKey}`;
  return uiText(locale, key) ?? key;
}

function whatsAppTemplate(locale: Locale): string {
  return uiText(locale, "whatsapp.template") ?? "whatsapp.template";
}

/** Prefilled WhatsApp message naming the source page. */
export function whatsAppMessage(locale: Locale, routeKey: string): string {
  return whatsAppTemplate(locale).replace("{page}", pageName(locale, routeKey));
}

/** Prefilled message naming a specific page (e.g. one service by name). */
export function whatsAppMessageFor(locale: Locale, pageLabel: string): string {
  return whatsAppTemplate(locale).replace("{page}", pageLabel);
}

/** wa.me link for a display phone number ("+977-9828626238" → digits). */
export function whatsAppHref(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/* ------------------------------------------------------------------ */
/* Services panel one-liners                                           */
/* ------------------------------------------------------------------ */

/**
 * The Serviços panel shows icon + label + one line per service. The
 * one-liner TEXT lives only in ui_strings (service.oneliner.{i});
 * what remains in code is the structural matcher — which entry
 * applies to a service, matched on label keywords first, then the
 * icon the admin picked. The matcher entries are index-aligned with
 * the seeded rows. A service matching no entry, or whose entry has
 * no stored text, renders no one-liner.
 */
const SERVICE_ONE_LINER_MATCHERS: Array<{
  match: string[];
  icons: string[];
}> = [
  { match: ["website", "web", "site"], icons: ["Code2", "Globe", "Smartphone"] },
  { match: ["chatbot", "chat", "bot", "ia", "ai"], icons: ["Bot"] },
  {
    match: ["design", "gráfico", "grafico", "logo", "identidade"],
    icons: ["Palette", "PenTool"],
  },
  {
    match: ["aplicativ", "app", "mobile", "android", "ios"],
    icons: ["Smartphone"],
  },
  {
    match: ["presença", "presenca", "digital", "marketing", "social", "seo"],
    icons: ["Megaphone", "Search", "LineChart"],
  },
];

export function serviceOneLiner(
  locale: Locale,
  service: { label: string; icon: string }
): string {
  const label = service.label.toLowerCase();
  for (let i = 0; i < SERVICE_ONE_LINER_MATCHERS.length; i++) {
    const entry = SERVICE_ONE_LINER_MATCHERS[i];
    if (entry.match.some((word) => label.includes(word))) {
      return uiText(locale, `service.oneliner.${i}`) ?? "";
    }
  }
  for (let i = 0; i < SERVICE_ONE_LINER_MATCHERS.length; i++) {
    const entry = SERVICE_ONE_LINER_MATCHERS[i];
    if (entry.icons.includes(service.icon)) {
      return uiText(locale, `service.oneliner.${i}`) ?? "";
    }
  }
  return "";
}

/* ------------------------------------------------------------------ */
/* English service-page copy (from service_translations)               */
/* ------------------------------------------------------------------ */

/**
 * The render shape of a service's English page copy. It is built
 * ONLY from the service's service_translations row (locale "en") —
 * there is no code-held copy. A service without a row has no EN
 * page at all.
 */
export interface ServiceEnCopy {
  /** Short EN display label ("Graphic Design"), used wherever the
   *  CMS (PT) label would otherwise show on an English page. */
  label: string;
  pageTitle: string;
  summary: string;
  includesTitle: string;
  includes: string[];
  processSteps: Array<{ title: string; text: string }>;
  audienceTitle: string;
  audience: string[];
  audienceNote: string;
  audienceImage: string;
  extras: Array<{
    heading: string;
    intro: string;
    items: Array<{ title: string; text: string }>;
    note: string;
    image: string;
    visual: string;
  }>;
  workStyle: Array<{ title: string; text: string }>;
  workImage: string;
  fitLine: string;
}

/**
 * Natural service pairings for the /servicos overview, one line
 * each — the ui_strings rows service.pairing.0..n only. With no
 * stored rows the section renders no lines.
 */
export function servicePairings(locale: Locale): string[] {
  const fromDb: string[] = [];
  for (let i = 0; ; i++) {
    const value = uiText(locale, `service.pairing.${i}`);
    if (value === undefined) break;
    fromDb.push(value);
  }
  return fromDb;
}

/* ------------------------------------------------------------------ */
/* Service translations registry                                       */
/* ------------------------------------------------------------------ */

/**
 * EN service copy sourced from the service_translations table,
 * primed from the content store's services (each carries its
 * translations). Keyed by the PT slug. A service with a translation
 * row renders its EN page ENTIRELY from the row — copy and EN slug
 * alike; a service without one has no EN page.
 */
interface ServiceI18nEntry {
  enSlug?: string;
  labelEn?: string;
  copy?: ServiceEnCopy;
}

const serviceI18n = new Map<string, ServiceI18nEntry>();

function copyFromTranslation(tr: ServiceTranslation): ServiceEnCopy {
  return {
    label: tr.label,
    pageTitle: tr.pageTitle,
    summary: tr.summary,
    includesTitle: tr.includesTitle,
    includes: tr.includes,
    processSteps: tr.processSteps,
    audienceTitle: tr.audienceTitle,
    audience: tr.audience,
    audienceNote: tr.audienceNote,
    audienceImage: tr.audienceImage,
    extras: tr.extras,
    workStyle: tr.workStyle,
    workImage: tr.workImage,
    fitLine: tr.fitLine,
  };
}

/** Replaces the registry from full store services (server priming). */
export function setServiceI18n(
  services: Array<{
    slug?: string;
    translations?: Record<string, ServiceTranslation>;
  }>
): void {
  serviceI18n.clear();
  for (const service of services) {
    const ptSlug = service.slug?.trim();
    const tr = service.translations?.en;
    if (!ptSlug || !tr) continue;
    serviceI18n.set(ptSlug, {
      enSlug: tr.slug?.trim() || undefined,
      labelEn: tr.label || undefined,
      copy: copyFromTranslation(tr),
    });
  }
}

/**
 * Merges slug/label-only entries (client priming from slim props,
 * e.g. the header nav): fills the EN slug and label without ever
 * discarding a full copy a server prime already registered.
 */
export function mergeServiceI18n(
  entries: Array<{ slug: string; enSlug?: string; labelEn?: string }>
): void {
  for (const entry of entries) {
    if (!entry.slug) continue;
    const existing = serviceI18n.get(entry.slug) ?? {};
    serviceI18n.set(entry.slug, {
      ...existing,
      enSlug: existing.enSlug ?? entry.enSlug,
      labelEn: existing.labelEn ?? entry.labelEn,
    });
  }
}

/** EN page copy for a service slug, or undefined when it has no EN twin. */
export function serviceEn(slug: string): ServiceEnCopy | undefined {
  return serviceI18n.get(slug)?.copy;
}

/**
 * Display label for a service in a locale: on English pages the EN
 * label from the service's translation row (carried on the service
 * itself, or primed in the registry; a slim `labelEn` prop wins the
 * same way), then the CMS label (itself database data).
 */
export function serviceLabel(
  locale: Locale,
  service: {
    label: string;
    slug?: string;
    translations?: Record<string, ServiceTranslation>;
    labelEn?: string;
  }
): string {
  if (locale === "en") {
    const fromRow = service.translations?.en?.label;
    if (fromRow?.trim()) return fromRow;
    if (service.labelEn?.trim()) return service.labelEn;
    if (service.slug) {
      const registered = serviceI18n.get(service.slug)?.labelEn;
      if (registered?.trim()) return registered;
    }
    if (service.label.trim() !== "") {
      noteFallback(`serviceLabel:${service.slug ?? service.label}`);
    }
  }
  return service.label;
}

/* ------------------------------------------------------------------ */
/* Service slug mapping PT <-> EN                                      */
/* ------------------------------------------------------------------ */

/**
 * PT slug → EN slug, taken ONLY from the service's translation row
 * (its own `slug` field, e.g. PT "design-grafico" → EN "design").
 * Services without a translation row have no EN twin (their EN
 * route 404s and links fall back to the Portuguese page).
 */

/** EN slug for a PT service slug, or undefined when it has no EN page. */
export function serviceEnSlug(ptSlug: string): string | undefined {
  return serviceI18n.get(ptSlug)?.enSlug;
}

/** PT slug for an EN service slug, or undefined when unknown. */
export function servicePtSlug(enSlug: string): string | undefined {
  for (const [pt, entry] of serviceI18n) {
    if (entry.enSlug === enSlug) return pt;
  }
  return undefined;
}

/** EN page copy addressed by the EN URL slug (e.g. "design"). */
export function serviceEnByEnSlug(enSlug: string): ServiceEnCopy | undefined {
  const ptSlug = servicePtSlug(enSlug);
  return ptSlug ? serviceEn(ptSlug) : undefined;
}

/* ------------------------------------------------------------------ */
/* English values for /sobre                                           */
/* ------------------------------------------------------------------ */

/**
 * EN translations of the /sobre values, from the ui_strings rows
 * about.value.{i}.title/.text (positional, in the values' stored
 * order). A value with no stored translation is omitted on the EN
 * page rather than shown in Portuguese.
 */
export function valueEn(
  ptTitle: string,
  index?: number
): { title: string; text: string } | undefined {
  void ptTitle; // kept for call-site compatibility; lookup is positional
  if (index === undefined) return undefined;
  const title = uiText("en", `about.value.${index}.title`);
  if (title === undefined) {
    noteFallback(`about.value.${index}`);
    return undefined;
  }
  return { title, text: uiText("en", `about.value.${index}.text`) ?? "" };
}
