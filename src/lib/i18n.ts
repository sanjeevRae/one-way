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
  | "skip.toContent"
  | "hero.seeWork"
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
  | "faq.kicker"
  | "faq.heading"
  | "cta.bandHeading"
  | "servicos.kicker"
  | "servicos.heading"
  | "servicos.intro"
  | "service.includes"
  | "service.process"
  | "service.relatedCase"
  | "service.chatbotsDemo"
  | "crumb.home"
  | "crumb.services"
  | "work.kicker"
  | "work.heading"
  | "work.intro"
  | "work.readCase"
  | "work.enNote"
  | "case.challenge"
  | "case.solution"
  | "case.results"
  | "case.servicesUsed"
  | "sobre.kicker"
  | "sobre.heading"
  | "sobre.valuesHeading"
  | "precos.kicker"
  | "precos.heading"
  | "precos.intro"
  | "precos.different"
  | "instagram.kicker"
  | "instagram.heading"
  | "instagram.text"
  | "instagram.follow"
  | "instagram.viewOn"
  | "instagram.frameTitle"
  | "chat.botName"
  | "chat.visitor"
  | "chat.bot"
  | "chat.pill"
  | "chat.telemetry"
  | "faq.prompt";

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
  "hero.seeWork": { pt: "Ver trabalhos", en: "See our work" },
  "clients.label": { pt: "Clientes", en: "Clients" },
  "services.heading": {
    pt: "Websites, chatbots e presença digital",
    en: "Websites, chatbots and digital presence",
  },
  "services.notSure": {
    pt: "Não sabe por onde começar?",
    en: "Not sure where to start?",
  },
  "services.learnMore": { pt: "saiba mais", en: "learn more" },
  "founder.more": { pt: "Mais sobre nós →", en: "More about us →" },
  "name.more": {
    pt: "A nossa história completa →",
    en: "Our full story →",
  },
  "testimonials.kicker": { pt: "Depoimentos", en: "Testimonials" },
  "testimonials.heading": {
    pt: "O que dizem os nossos clientes",
    en: "What our clients say",
  },
  "process.kicker": { pt: "Processo", en: "Process" },
  "process.heading": { pt: "Como funciona", en: "How it works" },
  "faq.kicker": { pt: "Perguntas frequentes", en: "FAQ" },
  "faq.heading": {
    pt: "Perguntas frequentes",
    en: "Frequently asked questions",
  },
  "cta.bandHeading": {
    pt: "Pronto para dar o próximo passo?",
    en: "Ready to take the next step?",
  },
  "servicos.kicker": { pt: "Serviços", en: "Services" },
  "servicos.heading": {
    pt: "O que podemos fazer pela sua empresa",
    en: "What we can do for your business",
  },
  "servicos.intro": {
    pt: "Três frentes, um objetivo: transformar a presença digital da sua empresa em clientes. Escolha por onde começar.",
    en: "Three fronts, one goal: turning your company's digital presence into customers. Choose where to start.",
  },
  "service.includes": { pt: "O que está incluído", en: "What's included" },
  "service.process": { pt: "Como funciona", en: "How it works" },
  "service.relatedCase": { pt: "Trabalho relacionado", en: "Related work" },
  "service.chatbotsDemo": {
    pt: "O balão de conversa no canto desta página é um exemplo real: é um chatbot da One Way a funcionar neste próprio site. Experimente.",
    en: "The chat bubble in the corner of this page is a working example: a One Way chatbot running on this very website. Try it.",
  },
  "crumb.home": { pt: "Início", en: "Home" },
  "crumb.services": { pt: "Serviços", en: "Services" },
  "work.kicker": { pt: "Trabalhos", en: "Work" },
  "work.heading": { pt: "Trabalhos selecionados", en: "Selected work" },
  "work.intro": {
    pt: "Projetos que criámos com empresas que confiaram em nós.",
    en: "Projects we created with companies that trusted us.",
  },
  "work.readCase": { pt: "Ver o caso →", en: "Read the case study →" },
  "work.enNote": {
    pt: "",
    en: "Our case studies are published in Portuguese — the links below open the original pages.",
  },
  "case.challenge": { pt: "O desafio", en: "The challenge" },
  "case.solution": { pt: "A solução", en: "The solution" },
  "case.results": { pt: "Resultados", en: "Results" },
  "case.servicesUsed": { pt: "Serviços usados", en: "Services used" },
  "sobre.kicker": { pt: "Sobre", en: "About" },
  "sobre.heading": { pt: "Sobre a One Way", en: "About One Way" },
  "sobre.valuesHeading": { pt: "Os nossos valores", en: "Our values" },
  "precos.kicker": { pt: "Preços", en: "Pricing" },
  "precos.heading": { pt: "Compare os nossos pacotes", en: "Compare our packages" },
  "precos.intro": {
    pt: "Selecione um pacote à esquerda para ver os planos Economic, Budget e Standard lado a lado.",
    en: "Select a package on the left to see its Economic, Budget and Standard plans side by side.",
  },
  "precos.different": {
    pt: "Tem algo diferente em mente?",
    en: "Have something different in mind?",
  },
  "instagram.kicker": { pt: "Instagram", en: "Instagram" },
  "instagram.heading": {
    pt: "Acompanhe a One Way no Instagram",
    en: "Follow One Way on Instagram",
  },
  "instagram.text": {
    pt: "Bastidores, projetos e dicas de presença digital — acompanhe o caminho da One Way, um passo de cada vez.",
    en: "Behind the scenes, projects and digital presence tips — follow One Way's journey, one step at a time.",
  },
  "instagram.follow": {
    pt: "Seguir @onewaynepal",
    en: "Follow @onewaynepal",
  },
  "instagram.viewOn": {
    pt: "Ver no Instagram →",
    en: "View on Instagram →",
  },
  "instagram.frameTitle": {
    pt: "Publicação da One Way no Instagram",
    en: "One Way post on Instagram",
  },
  "chat.botName": { pt: "One Way Bot • Online", en: "One Way Bot • Online" },
  "chat.visitor": {
    pt: "Olá! Preciso de um site + atendimento automático.",
    en: "Hi! I need a website + automatic support.",
  },
  "chat.bot": {
    pt: "Perfeito. Qual o segmento da sua empresa?",
    en: "Perfect. What does your business do?",
  },
  "chat.pill": { pt: "Agendar diagnóstico →", en: "Book a diagnosis →" },
  "chat.telemetry": {
    pt: "27.7172° N · 85.3240° E — Kathmandu // PT • EN",
    en: "27.7172° N · 85.3240° E — Kathmandu // PT • EN",
  },
  "faq.prompt": {
    pt: "Prefere perguntar diretamente?",
    en: "Prefer to ask directly?",
  },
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

/** Prefilled message naming a specific page (e.g. one service by name). */
export function whatsAppMessageFor(locale: Locale, pageLabel: string): string {
  return WHATSAPP_TEMPLATES[locale].replace("{page}", pageLabel);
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

/* ------------------------------------------------------------------ */
/* English service-page copy (Slice C)                                 */
/* ------------------------------------------------------------------ */

/**
 * Faithful EN translations of the three core services' page copy, keyed
 * by slug. The CMS stores PT only; an EN service page exists ONLY for
 * slugs present here — any other slug has no EN twin (the EN route
 * 404s). Keep in sync with the seeded PT copy in content.json.
 */
export interface ServiceEnCopy {
  pageTitle: string;
  summary: string;
  includes: string[];
  processSteps: Array<{ title: string; text: string }>;
}

export const SERVICE_EN: Record<string, ServiceEnCopy> = {
  websites: {
    pageTitle: "Websites that turn visits into customers",
    summary: "Fast, professional websites that turn visits into quote requests.",
    includes: [
      "Professional design with your company's identity",
      "Fast and optimised for mobile",
      "WhatsApp button on every page",
      "Optimised for Google (basic SEO)",
      "Website published and ready to receive customers",
    ],
    processSteps: [
      {
        title: "Conversation and proposal",
        text: "We learn about your business and send a proposal with a fixed price and timeline.",
      },
      {
        title: "Design and build",
        text: "We build the website with your identity and show you the progress as we go.",
      },
      {
        title: "Review with you",
        text: "You review the pages and we make the final adjustments before publishing.",
      },
      {
        title: "Publishing and handover",
        text: "We publish the website and hand everything over, with the access details in your hands.",
      },
    ],
  },
  chatbots: {
    pageTitle: "Chatbots that answer 24 hours a day",
    summary:
      "Automatic support on your website and WhatsApp, 24 hours a day, so you never miss a customer.",
    includes: [
      "Automatic support on your website and WhatsApp",
      "Answers with your company's information",
      "Lead and quote-request capture",
      "Handover to a human when needed",
      "Setup and training done by us",
    ],
    processSteps: [
      {
        title: "Mapping the questions",
        text: "We map the questions your customers ask every day.",
      },
      {
        title: "Chatbot setup",
        text: "We configure the answers with your company's information.",
      },
      {
        title: "Testing with you",
        text: "We test the conversations together and adjust the tone and answers.",
      },
      {
        title: "Activation and fine-tuning",
        text: "We activate the chatbot and keep adjusting it based on real use.",
      },
    ],
  },
  "presenca-digital": {
    pageTitle: "Digital presence that gets your business found",
    summary:
      "Google, social media and content aligned so your business gets found and remembered.",
    includes: [
      "Google business profile set up",
      "Social media aligned with your brand",
      "Content designed for your audience",
      "Consistent company information across the internet",
      "A simple report of what was done",
    ],
    processSteps: [
      {
        title: "Diagnosis",
        text: "We analyse how your business appears today on Google and social media.",
      },
      {
        title: "Action plan",
        text: "We define what gets done first, with clear priorities.",
      },
      {
        title: "Execution and publishing",
        text: "We set up the profiles and publish the agreed content.",
      },
      {
        title: "Follow-up",
        text: "We stay close to adjust and keep your presence up to date.",
      },
    ],
  },
};

/** EN page copy for a service slug, or undefined when it has no EN twin. */
export function serviceEn(slug: string): ServiceEnCopy | undefined {
  return SERVICE_EN[slug];
}

/* ------------------------------------------------------------------ */
/* English values for /sobre (Slice C)                                 */
/* ------------------------------------------------------------------ */

/**
 * EN translations of the seeded /sobre values, keyed by their PT title.
 * Values without an entry here are omitted on the EN page rather than
 * shown in Portuguese.
 */
export const VALUE_EN: Record<string, { title: string; text: string }> = {
  "Direção clara": {
    title: "Clear direction",
    text: "Before building, we define together where your business wants to go.",
  },
  "Feito para vender": {
    title: "Built to sell",
    text: "Every page and every chatbot answer exists to turn visits into customers.",
  },
  "Parceria de verdade": {
    title: "A real partnership",
    text: "After delivery, we stay close to adjust, improve and answer quickly.",
  },
};

export function valueEn(ptTitle: string): { title: string; text: string } | undefined {
  return VALUE_EN[ptTitle];
}
