/**
 * Locale plumbing for the public site (Slice A foundation).
 *
 * - UI chrome (nav, CTA, footer labels) comes from the dictionary below.
 * - CMS copy stays PT in the base fields; English lives in ONE optional
 *   `translations` map per entity ({ en: { field: text } }) and is read
 *   through tr(), which always falls back to the PT base value.
 * - WhatsApp prefilled messages are templates here so every placement
 *   names the page the visitor came from (WhatsApp passes no referrer,
 *   so the prefill doubles as attribution).
 */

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
/* UI chrome dictionary                                                */
/* ------------------------------------------------------------------ */

export type UiKey =
  | "nav.home"
  | "nav.services"
  | "nav.work"
  | "nav.about"
  | "nav.pricing"
  | "nav.blog"
  | "nav.careers"
  | "nav.seeWork"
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
  | "skip.toContent";

const UI: Record<UiKey, Record<Locale, string>> = {
  "nav.home": { pt: "Início", en: "Home" },
  "nav.services": { pt: "Serviços", en: "Services" },
  "nav.work": { pt: "Trabalhos", en: "Work" },
  "nav.about": { pt: "Sobre", en: "About" },
  "nav.pricing": { pt: "Preços", en: "Pricing" },
  "nav.blog": { pt: "Blog", en: "Blog" },
  "nav.careers": { pt: "Carreiras", en: "Careers" },
  "nav.seeWork": { pt: "ver trabalhos →", en: "see our work →" },
  "nav.openMenu": { pt: "Abrir menu", en: "Open menu" },
  "nav.closeMenu": { pt: "Fechar menu", en: "Close menu" },
  "cta.contact": { pt: "Fale conosco", en: "Talk to us" },
  "cta.emailQuiet": { pt: "ou envie um e-mail", en: "or send an email" },
  "lang.label": { pt: "Idioma", en: "Language" },
  "lang.pt": { pt: "PT", en: "PT" },
  "lang.en": { pt: "EN", en: "EN" },
  "footer.services": { pt: "Serviços", en: "Services" },
  "footer.site": { pt: "Site", en: "Site" },
  "footer.legal": { pt: "Legal", en: "Legal" },
  "footer.contact": { pt: "Contacto", en: "Contact" },
  "footer.stayInTouch": { pt: "Siga-nos", en: "Follow us" },
  "footer.rights": {
    pt: "Todos os direitos reservados.",
    en: "All rights reserved.",
  },
  "footer.whatsapp": { pt: "WhatsApp", en: "WhatsApp" },
  "skip.toContent": { pt: "Saltar para o conteúdo", en: "Skip to content" },
};

/** UI chrome string for a locale. */
export function t(locale: Locale, key: UiKey): string {
  return UI[key][locale];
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
  }
  return baseValue;
}

/* ------------------------------------------------------------------ */
/* WhatsApp                                                            */
/* ------------------------------------------------------------------ */

/** Page names used inside the prefilled WhatsApp message, per route. */
const PAGE_NAMES: Record<string, Record<Locale, string>> = {
  home: { pt: "inicial", en: "home" },
  servicos: { pt: "Serviços", en: "Services" },
  service: { pt: "Serviços", en: "Services" },
  trabalhos: { pt: "Trabalhos", en: "Work" },
  case: { pt: "Trabalhos", en: "Work" },
  sobre: { pt: "Sobre", en: "About" },
  precos: { pt: "Preços", en: "Pricing" },
  blogs: { pt: "Blog", en: "Blog" },
  blogPost: { pt: "Blog", en: "Blog" },
  careers: { pt: "Carreiras", en: "Careers" },
  privacy: { pt: "Privacidade", en: "Privacy" },
  terms: { pt: "Termos", en: "Terms" },
};

export function pageName(locale: Locale, routeKey: string): string {
  return PAGE_NAMES[routeKey]?.[locale] ?? PAGE_NAMES.home[locale];
}

const WHATSAPP_TEMPLATES: Record<Locale, string> = {
  pt: "Olá! Vim pela página {page} do site da One Way e quero saber mais.",
  en: "Hello! I came from the {page} page on the One Way website and I'd like to know more.",
};

/** Prefilled WhatsApp message naming the source page. */
export function whatsAppMessage(locale: Locale, routeKey: string): string {
  return WHATSAPP_TEMPLATES[locale].replace(
    "{page}",
    pageName(locale, routeKey)
  );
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
 * The Serviços panel shows icon + label + one line per service. CMS
 * services currently carry only label + icon (page fields arrive in a
 * later slice), so the one-liner is dictionary copy keyed by the known
 * service identities — matched on label keywords first, then the icon
 * the admin picked. Unknown services fall back to no one-liner.
 */
const SERVICE_ONE_LINERS: Array<{
  match: string[];
  icons: string[];
  text: Record<Locale, string>;
}> = [
  {
    match: ["website", "web", "site"],
    icons: ["Code2", "Globe", "Smartphone"],
    text: {
      pt: "Sites rápidos e profissionais que transformam visitas em pedidos de orçamento.",
      en: "Fast, professional websites that turn visits into quote requests.",
    },
  },
  {
    match: ["chatbot", "chat", "bot", "ia", "ai"],
    icons: ["Bot"],
    text: {
      pt: "Atendimento automático no site e no WhatsApp, 24 horas por dia, sem perder nenhum cliente.",
      en: "Automatic support on your website and WhatsApp, 24 hours a day, so you never miss a customer.",
    },
  },
  {
    match: ["presença", "presenca", "digital", "marketing", "social", "seo"],
    icons: ["Megaphone", "Search", "LineChart"],
    text: {
      pt: "Google, redes sociais e conteúdo alinhados para a sua empresa ser encontrada e lembrada.",
      en: "Google, social media and content aligned so your business gets found and remembered.",
    },
  },
];

export function serviceOneLiner(
  locale: Locale,
  service: { label: string; icon: string }
): string {
  const label = service.label.toLowerCase();
  for (const entry of SERVICE_ONE_LINERS) {
    if (entry.match.some((word) => label.includes(word))) {
      return entry.text[locale];
    }
  }
  for (const entry of SERVICE_ONE_LINERS) {
    if (entry.icons.includes(service.icon)) {
      return entry.text[locale];
    }
  }
  return "";
}
