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
  /* Phase 3 additions: literals that used to live in components
     (careers chrome, contact form, footer/header literals, hero
     coordinates). Seeded into ui_strings by
     seed-additions-phase3.sql; the dictionary values below are the
     interim net with exactly today's text. */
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
  | "hero.coords";

const UI: Record<UiKey, Record<Locale, string>> = {
  "nav.home": { pt: "Início", en: "Home" },
  "nav.services": { pt: "Serviços", en: "Services" },
  "nav.work": { pt: "Trabalhos", en: "Work" },
  "nav.about": { pt: "Sobre", en: "About" },
  "nav.pricing": { pt: "Preços", en: "Pricing" },
  "nav.blog": { pt: "Blog", en: "Blog" },
  "nav.careers": { pt: "Carreiras", en: "Careers" },
  "nav.seeWork": { pt: "ver trabalhos →", en: "see our work →" },
  "nav.whatWeDo": { pt: "O QUE FAZEMOS", en: "WHAT WE DO" },
  "nav.talkToUs": { pt: "Fale com a gente →", en: "Talk to us →" },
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
  "footer.tagline": {
    pt: "Tecnologia que move o seu negócio para a frente.",
    en: "Technology that moves your business forward.",
  },
  "footer.ctaHeading": {
    pt: "Tem um projeto em mente?",
    en: "Have a project in mind?",
  },
  "footer.ctaLine": {
    pt: "Vamos construir algo incrível juntos.",
    en: "Let's build something amazing together.",
  },
  "footer.backToTop": { pt: "Voltar ao topo", en: "Back to top" },
  "footer.quickLinks": { pt: "Links Rápidos", en: "Quick Links" },
  "footer.company": { pt: "Empresa", en: "Company" },
  "footer.contacts": { pt: "Contactos", en: "Contacts" },
  "footer.privacyShort": { pt: "Privacidade", en: "Privacy" },
  "footer.termsShort": { pt: "Termos", en: "Terms" },
  "skip.toContent": { pt: "Saltar para o conteúdo", en: "Skip to content" },
  "hero.seeWork": { pt: "Ver trabalhos", en: "See our work" },
  "hero.caption": {
    pt: "O nosso estúdio — design, código e produto",
    en: "Our studio — design, code and product",
  },
  "hero.micro": {
    pt: "Conversa direta pelo WhatsApp",
    en: "A direct conversation on WhatsApp",
  },
  "clients.label": { pt: "Clientes", en: "Clients" },
  "services.heading": {
    pt: "Websites, chatbots, design e aplicativos",
    en: "Websites, chatbots, design and apps",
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
  "process.step": { pt: "Passo", en: "Step" },
  "faq.kicker": { pt: "Perguntas frequentes", en: "FAQ" },
  "faq.heading": {
    pt: "Perguntas frequentes",
    en: "Frequently asked questions",
  },
  "faq.helpHeading": { pt: "Ainda tem dúvidas?", en: "Still have questions?" },
  "faq.subline": {
    pt: "Respostas rápidas para as perguntas mais comuns. Se a sua não estiver aqui, fale direto com a equipe, em português.",
    en: "Quick answers to the most common questions. If yours is not here, talk directly with the team, in English.",
  },
  "cta.bandHeading": {
    pt: "Pronto para dar o próximo passo?",
    en: "Ready to take the next step?",
  },
  "cta.bandLine": {
    pt: "Conte o que o seu negócio precisa. A primeira conversa é sem compromisso, e você fala direto com o fundador.",
    en: "Tell us what your business needs. The first conversation is no-obligation, and you talk straight to the founder.",
  },
  "servicos.kicker": { pt: "Serviços", en: "Services" },
  "servicos.heading": {
    pt: "O que podemos fazer pela sua empresa",
    en: "What we can do for your business",
  },
  "servicos.intro": {
    pt: "Quatro frentes, um objetivo: transformar a presença digital da sua empresa em clientes. Escolha por onde começar.",
    en: "Four fronts, one goal: turning your company's digital presence into customers. Choose where to start.",
  },
  "service.includes": { pt: "O que está incluído", en: "What's included" },
  "service.process": { pt: "Como funciona", en: "How it works" },
  "service.relatedCase": { pt: "Trabalho relacionado", en: "Related work" },
  "service.chatbotsDemo": {
    pt: "O balão de conversa no canto desta página é um exemplo real: é um chatbot da One Way a funcionar neste próprio site. Experimente.",
    en: "The chat bubble in the corner of this page is a working example: a One Way chatbot running on this very website. Try it.",
  },
  "service.channels": {
    pt: "Atende nos canais que os seus clientes já usam",
    en: "Available on the channels your customers already use",
  },
  "service.workWithUs": {
    pt: "Como é trabalhar com a gente",
    en: "What working with us is like",
  },
  "service.mockNote": {
    pt: "Conversa de exemplo, só para ilustrar.",
    en: "Sample conversation, for illustration only.",
  },
  "usecase.restaurant": { pt: "Restaurante", en: "Restaurant" },
  "usecase.restaurantLine": {
    pt: "Reservas e cardápio respondidos na hora, mesmo fora do horário.",
    en: "Bookings and menu questions answered right away, even after hours.",
  },
  "usecase.clinic": { pt: "Clínica", en: "Clinic" },
  "usecase.clinicLine": {
    pt: "Agendamentos e dúvidas sobre consultas respondidos sem deixar o paciente esperando.",
    en: "Appointments and questions about consultations answered without keeping patients waiting.",
  },
  "usecase.shop": { pt: "Loja", en: "Shop" },
  "usecase.shopLine": {
    pt: "Preços, disponibilidade e entregas respondidos na hora, para não perder a venda.",
    en: "Prices, availability and delivery questions answered right away, so the sale is not lost.",
  },
  "servicos.fitHeading": {
    pt: "Qual serviço combina com você?",
    en: "Which service fits you?",
  },
  "servicos.pairHeading": {
    pt: "Os serviços se encaixam",
    en: "The services fit together",
  },
  "case.client": { pt: "Cliente", en: "Client" },
  "case.sector": { pt: "Setor", en: "Sector" },
  "case.site": { pt: "Site", en: "Website" },
  "blog.heading": { pt: "Blogs", en: "Blogs" },
  "blog.intro": {
    pt: "Ideias sobre design, desenvolvimento e inteligência artificial da equipa One Way Nepal.",
    en: "Ideas on design, development and artificial intelligence from the One Way Nepal team.",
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
  "case.challenge": { pt: "O desafio", en: "The challenge" },
  "case.solution": { pt: "A solução", en: "The solution" },
  "case.results": { pt: "O resultado", en: "The result" },
  "case.clientSection": { pt: "O cliente", en: "The client" },
  "case.numbers": { pt: "O cliente em números", en: "The client in numbers" },
  "case.deliverables": { pt: "O que fizemos", en: "What we did" },
  "case.visitSite": { pt: "Visite o site", en: "Visit the website" },
  "case.servicesUsed": { pt: "Serviços usados", en: "Services used" },
  "sobre.kicker": { pt: "Sobre", en: "About" },
  "sobre.heading": { pt: "Sobre a One Way", en: "About One Way" },
  "sobre.whoHeading": { pt: "Quem somos", en: "Who we are" },
  "sobre.bridgeHeading": { pt: "Brasil e Nepal", en: "Brazil and Nepal" },
  "sobre.processHeading": { pt: "Como trabalhamos", en: "How we work" },
  "sobre.valuesHeading": { pt: "No que acreditamos", en: "What we believe" },
  "sobre.photoAlt": {
    pt: "Boudhanath, em Catmandu",
    en: "Boudhanath, in Kathmandu",
  },
  "sobre.photoCaption": {
    pt: "Boudhanath, Catmandu. Foto de Sunil Nepali, via Pexels",
    en: "Boudhanath, Kathmandu. Photo by Sunil Nepali, via Pexels",
  },
  "precos.kicker": { pt: "Preços", en: "Pricing" },
  "precos.heading": { pt: "Compare os nossos pacotes", en: "Compare our packages" },
  "precos.intro": {
    pt: "Escolha um pacote para ver os seus planos Económico, Intermédio e Padrão.",
    en: "Choose a package to see its Economic, Budget and Standard plans.",
  },
  "precos.different": {
    pt: "Tem algo diferente em mente?",
    en: "Have something different in mind?",
  },
  "precos.showAllFeatures": {
    pt: "Ver todas as características",
    en: "See all features",
  },
  "precos.showLessFeatures": { pt: "Ver menos", en: "Show less" },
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
  "chat.panelName": { pt: "One Way Bot", en: "One Way Bot" },
  "chat.live": { pt: "Ao vivo", en: "Live" },
  "chat.ask": { pt: "Escreva sua pergunta...", en: "Ask a question..." },
  "chat.send": { pt: "Enviar", en: "Send" },
  "chat.panelOpener": {
    pt: "Se quiser mais detalhes sobre algum destes pontos, é só me dizer!",
    en: "If you'd like more details on any of these, just let me know!",
  },
  "chat.panelUser": {
    pt: "Posso agendar uma conversa?",
    en: "Can I book an appointment?",
  },
  "chat.panelReply": {
    pt: "Claro! Posso agendar para você. Pode me dizer:",
    en: "Sure! I can set that up for you. Could you please let me know:",
  },
  "chat.fieldName": { pt: "Seu nome", en: "Your name" },
  "chat.fieldDate": { pt: "O melhor dia para você", en: "Preferred date" },
  "chat.fieldTime": { pt: "O melhor horário", en: "Preferred time" },
  "chat.fieldContact": {
    pt: "Seu WhatsApp ou e-mail para a confirmação",
    en: "Phone number or email for the confirmation",
  },
  "chat.panelClose": {
    pt: "Com esses dados, confirmo o agendamento para você.",
    en: "Once I have those details, I'll confirm the appointment for you.",
  },
  "faq.prompt": {
    pt: "Prefere perguntar diretamente?",
    en: "Prefer to ask directly?",
  },
  /* Phase 3 additions (interim net — the ui_strings rows seeded by
     seed-additions-phase3.sql win whenever the database has them).
     The careers and contact-form copy renders in English on BOTH
     locales today, so both locales carry the same literal here and
     in the seed; the admin can translate the PT rows later. */
  "careers.kicker": { pt: "Join the team", en: "Join the team" },
  "careers.heading": { pt: "Careers", en: "Careers" },
  "careers.intro": {
    pt: "We build brands, products and intelligence. Come build with us.",
    en: "We build brands, products and intelligence. Come build with us.",
  },
  "careers.emptyBefore": {
    pt: "No open positions right now. Drop us a line at",
    en: "No open positions right now. Drop us a line at",
  },
  "careers.emptyAfter": {
    pt: "for future opportunities.",
    en: "for future opportunities.",
  },
  "careers.apply": { pt: "Apply", en: "Apply" },
  "careers.subject": { pt: "Application — {title}", en: "Application — {title}" },
  "contact.aria": { pt: "Contact us", en: "Contact us" },
  "contact.closeAria": { pt: "Close contact form", en: "Close contact form" },
  "contact.kicker": { pt: "Let's talk", en: "Let's talk" },
  "contact.heading": { pt: "Get in touch.", en: "Get in touch." },
  "contact.sub": {
    pt: "Fill out the form below to connect with our team.",
    en: "Fill out the form below to connect with our team.",
  },
  "contact.nameLabel": { pt: "Name", en: "Name" },
  "contact.namePlaceholder": {
    pt: "Enter your full name",
    en: "Enter your full name",
  },
  "contact.emailLabel": { pt: "Your Email", en: "Your Email" },
  "contact.emailPlaceholder": {
    pt: "Enter your email address",
    en: "Enter your email address",
  },
  "contact.messageLabel": {
    pt: "Tell us more about your project",
    en: "Tell us more about your project",
  },
  "contact.messagePlaceholder": {
    pt: "Something about your great idea",
    en: "Something about your great idea",
  },
  "contact.submit": { pt: "Submit the request", en: "Submit the request" },
  "contact.sending": { pt: "Sending…", en: "Sending…" },
  "contact.success": {
    pt: "Thanks! Your message has been sent — we'll get back to you soon.",
    en: "Thanks! Your message has been sent — we'll get back to you soon.",
  },
  "contact.errorGeneric": {
    pt: "Something went wrong. Please try again.",
    en: "Something went wrong. Please try again.",
  },
  "contact.notConfigured": {
    pt: "Email service is not configured yet. Add NEXT_PUBLIC_EMAILJS_SERVICE_ID, NEXT_PUBLIC_EMAILJS_TEMPLATE_ID and NEXT_PUBLIC_EMAILJS_PUBLIC_KEY to .env.local.",
    en: "Email service is not configured yet. Add NEXT_PUBLIC_EMAILJS_SERVICE_ID, NEXT_PUBLIC_EMAILJS_TEMPLATE_ID and NEXT_PUBLIC_EMAILJS_PUBLIC_KEY to .env.local.",
  },
  "footer.privacyFull": {
    pt: "Política de Privacidade",
    en: "Privacy Policy",
  },
  "footer.termsFull": {
    pt: "Termos e Condições",
    en: "Terms & Conditions",
  },
  "footer.tokenAddress": { pt: "[A]", en: "[A]" },
  "footer.tokenPhone": { pt: "[T]", en: "[T]" },
  "footer.tokenEmail": { pt: "[M]", en: "[M]" },
  "footer.tokenWhatsapp": { pt: "[W]", en: "[W]" },
  "footer.tokenFacebook": { pt: "[FB]", en: "[FB]" },
  "footer.tokenInstagram": { pt: "[IG]", en: "[IG]" },
  "footer.tokenTiktok": { pt: "[TT]", en: "[TT]" },
  "nav.ariaPrimary": { pt: "Primary", en: "Primary" },
  "nav.ariaMobile": { pt: "Mobile", en: "Mobile" },
  "header.slideshowAria": {
    pt: "Trabalhos de design e desenvolvimento",
    en: "Trabalhos de design e desenvolvimento",
  },
  "hero.coords": {
    pt: "27.655282° N, 85.316853° L · LALITPUR, NEPAL",
    en: "27.655282° N, 85.316853° E · LALITPUR, NEPAL",
  },
};

/* ------------------------------------------------------------------ */
/* Database overrides (CMS conversion Phase 3)                         */
/* ------------------------------------------------------------------ */

/**
 * The ui_strings table, loaded by the content store and primed into
 * this module once per render (see src/lib/prime.ts — the layouts
 * and the content-receiving server components call it; client
 * components prime from their props). Resolution is DB-first: a
 * non-empty database value always wins, and the code dictionary
 * above remains only as the interim net until Phase 5. The map
 * carries BOTH locales, so t() stays a pure lookup by (locale, key).
 */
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

/** UI chrome string for a locale: database first, dictionary as net. */
export function t(locale: Locale, key: UiKey): string {
  return uiText(locale, key) ?? UI[key][locale];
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
  return (
    uiText(locale, `whatsapp.page.${routeKey}`) ??
    PAGE_NAMES[routeKey]?.[locale] ??
    PAGE_NAMES.home[locale]
  );
}

const WHATSAPP_TEMPLATES: Record<Locale, string> = {
  pt: "Olá! Vim pela página {page} do site da One Way e quero saber mais.",
  en: "Hello! I came from the {page} page on the One Way website and I'd like to know more.",
};

function whatsAppTemplate(locale: Locale): string {
  return uiText(locale, "whatsapp.template") ?? WHATSAPP_TEMPLATES[locale];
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
    match: ["design", "gráfico", "grafico", "logo", "identidade"],
    icons: ["Palette", "PenTool"],
    text: {
      pt: "Identidade visual, logotipos e materiais que fazem a sua empresa parecer tão profissional quanto ela é.",
      en: "Visual identity, logos and materials that make your business look as professional as it is.",
    },
  },
  {
    match: ["aplicativ", "app", "mobile", "android", "ios"],
    icons: ["Smartphone"],
    text: {
      pt: "Aplicativos Android e iOS para a sua empresa vender, atender e organizar o dia a dia.",
      en: "Android and iOS apps for your business to sell, serve customers and organise day-to-day work.",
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
  /* The matched entry's index is its ui_strings key
   * (service.oneliner.{i}, seeded in the same order): a database
   * value wins over the dictionary text of the same entry. */
  for (let i = 0; i < SERVICE_ONE_LINERS.length; i++) {
    const entry = SERVICE_ONE_LINERS[i];
    if (entry.match.some((word) => label.includes(word))) {
      return uiText(locale, `service.oneliner.${i}`) ?? entry.text[locale];
    }
  }
  for (let i = 0; i < SERVICE_ONE_LINERS.length; i++) {
    const entry = SERVICE_ONE_LINERS[i];
    if (entry.icons.includes(service.icon)) {
      return uiText(locale, `service.oneliner.${i}`) ?? entry.text[locale];
    }
  }
  return "";
}

/* ------------------------------------------------------------------ */
/* English service-page copy (Slice C)                                 */
/* ------------------------------------------------------------------ */

/**
 * Faithful EN translations of the core services' page copy, keyed
 * by PT slug. The CMS stores PT only; an EN service page exists ONLY
 * for slugs present here — any other slug has no EN twin (the EN route
 * 404s). Keep in sync with the seeded PT copy in content.json.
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
 * Natural service pairings for the /servicos overview, one line each.
 * No bundles, no discounts: just how the services combine in practice.
 */
export const SERVICE_PAIRINGS: Array<{ pt: string; en: string }> = [
  {
    pt: "Site + chatbot: o site apresenta o seu negócio e o chatbot atende quem chega, a qualquer hora.",
    en: "Website + chatbot: the website presents your business and the chatbot answers whoever arrives, at any hour.",
  },
  {
    pt: "Marca + site: a identidade visual nova aplicada em um site com a mesma cara.",
    en: "Brand + website: your new visual identity applied to a website with the same look.",
  },
  {
    pt: "Site + app: o site traz clientes novos e o app cuida de quem já é cliente.",
    en: "Website + app: the website brings new customers and the app takes care of the ones you already have.",
  },
];

/**
 * The pairing lines for a locale: the ui_strings rows
 * service.pairing.0..n when the database has them (seeded in the
 * same order as SERVICE_PAIRINGS), the code constant as the net.
 */
export function servicePairings(locale: Locale): string[] {
  const fromDb: string[] = [];
  for (let i = 0; ; i++) {
    const value = uiText(locale, `service.pairing.${i}`);
    if (value === undefined) break;
    fromDb.push(value);
  }
  return fromDb.length > 0
    ? fromDb
    : SERVICE_PAIRINGS.map((pair) => pair[locale]);
}

export const SERVICE_EN: Record<string, ServiceEnCopy> = {
  websites: {
    label: "Websites",
    pageTitle: "Websites that turn visits into customers",
    summary: "Fast, professional websites that turn visits into quote requests.",
    includesTitle: "What's included, with no fine print",
    includes: [
      "Professional design with your company's identity: your colours, logo and style applied on every page, so the site looks like your business.",
      "Fast and optimised for mobile: pages load quickly and work well on phones, which is where most customers will see your site.",
      "WhatsApp button on every page: visitors reach you in one tap, without hunting for your number.",
      "Optimised for Google (basic SEO): titles, descriptions and structure prepared so the site can be found in searches.",
      "Website published and ready to receive customers: we put the site online and hand over all the access details to you.",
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
    audienceTitle: "A website for people who want to be found",
    audience: [
      "My business only shows up on Instagram.",
      "My old website does not work well on phones.",
      "I am just starting out and have no online presence.",
      "I need to explain my products properly.",
    ],
    audienceNote: "",
    audienceImage: "/images/site/svc-web-audience.jpg",
    extras: [
      {
        heading: "What kind of website makes sense for you?",
        intro: "Not every business needs the same website. These are the formats we build most:",
        items: [
          {
            title: "Company website",
            text: "Presents your business, your services and your contacts. It is the base of your online presence.",
          },
          {
            title: "Product catalogue",
            text: "Shows your products with photos and descriptions, and each item takes the customer straight to WhatsApp.",
          },
          {
            title: "One-page website",
            text: "Everything on a single page: who you are, what you do and how to reach you. Simple and direct.",
          },
          {
            title: "Campaign landing page",
            text: "A page made for one specific promotion, such as a launch or a special offer.",
          },
          {
            title: "Rebuild of an existing website",
            text: "Your current site, remade with a fresh look, faster and working well on phones.",
          },
        ],
        note: "",
        image: "/images/site/svc-web-types.jpg",
        visual: "",
      },
    ],
    workStyle: [
      {
        title: "What we do",
        text: "We design and build the website, take care of the technical side and put everything online.",
      },
      {
        title: "What we ask from you",
        text: "Your business texts, photos and logo, if you already have them. If not, we help you organise them. If the domain is already yours, we ask for access to it.",
      },
      {
        title: "After delivery",
        text: "You keep all the access details and can ask for content updates whenever you need them. Small fixes and adjustments are arranged with us, with no fuss.",
      },
    ],
    workImage: "/images/site/svc-web-work.jpg",
    fitLine: "My business only shows up on Instagram",
  },
  chatbots: {
    label: "Chatbots",
    pageTitle: "Chatbots that answer 24 hours a day",
    summary:
      "Automatic support on your website and WhatsApp, 24 hours a day, so you never miss a customer.",
    includesTitle: "",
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
    audienceTitle: "Who a chatbot helps",
    audience: [
      "I answer the same questions every day.",
      "Messages arrive at night and I only see them the next day.",
      "I serve customers at the counter and cannot stop to answer my phone.",
      "I lose orders because I took too long to reply.",
    ],
    audienceNote: "",
    audienceImage: "/images/site/svc-bot-audience.jpg",
    extras: [
      {
        heading: "What a chatbot can do for you",
        intro: "The chatbot handles the repeated everyday conversations:",
        items: [
          {
            title: "Answer frequent questions",
            text: "Opening hours, address, products and services. The answers are your company's own information.",
          },
          {
            title: "Collect the details of a quote request",
            text: "The chatbot asks what you need to know and hands the request to your team, organised.",
          },
          {
            title: "Show an options menu",
            text: "The customer picks the topic and goes straight to the point, without getting lost in the conversation.",
          },
          {
            title: "Hand the conversation to a person",
            text: "When the topic needs a human, the chatbot brings in your team and passes on the context.",
          },
        ],
        note: "And when a conversation goes beyond what it knows, the chatbot does not make things up: it hands the conversation to a person on your team.",
        image: "",
        visual: "chat",
      },
      {
        heading: "On your website, on WhatsApp, or both",
        intro:
          "The same chatbot can answer in both places. The difference is how the customer reaches it:",
        items: [
          {
            title: "On your website",
            text: "Visitors find the chatbot right there and get answers without leaving the page. Good for people who found you on Google.",
          },
          {
            title: "On WhatsApp",
            text: "The customer talks in the app they already use every day, at any hour. Good for people who already message you.",
          },
          {
            title: "On both",
            text: "The service stays the same on both channels, with the same answers and the same care.",
          },
        ],
        note: "",
        image: "/images/site/svc-bot-channels.jpg",
        visual: "",
      },
    ],
    workStyle: [
      {
        title: "What we do",
        text: "We set up the chatbot with your company's information, test the conversations with you and switch it on.",
      },
      {
        title: "What we ask from you",
        text: "The right answers from your business: the questions customers ask most, your opening hours, and the rules for when a conversation should go to a person. You know the answers, we organise them.",
      },
      {
        title: "After delivery",
        text: "When your business changes, such as hours or products, the chatbot needs updating, and we adjust it with you. The chatbot supports your team, it does not replace human service.",
      },
    ],
    workImage: "/images/site/svc-bot-work.jpg",
    fitLine: "I answer the same questions all day on WhatsApp",
  },
  "design-grafico": {
    label: "Graphic Design",
    pageTitle: "Graphic Design",
    summary:
      "Visual identity, logos and materials that make your business look as professional as it is.",
    includesTitle: "",
    includes: [
      "Logo and visual identity",
      "Social media materials",
      "Presentations and business proposals",
      "Business cards, flyers and printed materials",
      "Brand usage guide",
    ],
    processSteps: [
      { title: "Conversation and references", text: "" },
      { title: "Concepts and directions", text: "" },
      { title: "Refinement with you", text: "" },
      { title: "Delivery of the final files", text: "" },
    ],
    audienceTitle: "Design for anyone who wants a brand that looks the part",
    audience: [
      "My brand is just a name, it has no face.",
      "Every material I make comes out looking different.",
      "My old logo no longer fits my business.",
      "I want materials that match the quality of my work.",
    ],
    audienceNote: "",
    audienceImage: "/images/site/svc-design-audience.jpg",
    extras: [
      {
        heading: "From the logo to printed materials",
        intro: "We work on projects of different sizes, from a first logo to a complete brand:",
        items: [
          {
            title: "Logo",
            text: "Your business's main mark, made to be recognised anywhere.",
          },
          {
            title: "Complete visual identity",
            text: "Logo, colours, typography and usage rules, so everything comes out with the same face.",
          },
          {
            title: "Brand refresh",
            text: "Your current brand, carefully updated, without losing what customers already recognise.",
          },
          {
            title: "Everyday materials",
            text: "Business cards, social media posts, flyers and leaflets, always in the brand's identity.",
          },
        ],
        note: "",
        image: "",
        visual: "",
      },
      {
        heading: "What you receive at the end",
        intro: "",
        items: [
          {
            title: "Logo versions",
            text: "For light and dark backgrounds, and a version to use as a profile picture on social media.",
          },
          {
            title: "Colour palette and typography",
            text: "Your brand's colours and typefaces, defined and written down so you always use them the same way.",
          },
          {
            title: "Ready-to-use files",
            text: "Files for social media (PNG) and for print (vector and PDF), ready to send to the printer or publish.",
          },
          {
            title: "An organised folder",
            text: "Everything delivered in one organised folder, with a simple brand usage guide.",
          },
        ],
        note: "",
        image: "/images/site/svc-design-deliverables.jpg",
        visual: "",
      },
    ],
    workStyle: [
      {
        title: "What we do",
        text: "We create the concepts, refine the chosen direction with you and prepare all the final files.",
      },
      {
        title: "What we ask from you",
        text: "References of what you like and what you do not like, the materials you already use, and the places where the brand will appear.",
      },
      {
        title: "After delivery",
        text: "You receive everything organised in one folder, ready to use. When you need new materials in the same identity, just call us.",
      },
    ],
    workImage: "/images/site/svc-design-work.jpg",
    fitLine: "My brand does not have a defined look",
  },
  apps: {
    label: "Apps",
    pageTitle: "Mobile Apps",
    summary:
      "Android and iOS apps for your business to sell, serve customers and organise day-to-day work.",
    includesTitle: "",
    includes: [
      "Android and iOS app",
      "Screen design and user experience",
      "Integration with your systems",
      "Publishing on the app stores",
      "Maintenance and evolution",
    ],
    processSteps: [
      { title: "Idea and scope", text: "" },
      { title: "Clickable prototype", text: "" },
      { title: "Development and testing", text: "" },
      { title: "Publishing and follow-up", text: "" },
    ],
    audienceTitle: "Who an app is for",
    audience: [
      "My customers use my service on their phones every day.",
      "I receive orders and bookings in scattered messages and lose track of them.",
      "My team works out in the field and needs to record everything on their phones.",
      "I want a space of my own for my customers, without depending on social media.",
    ],
    audienceNote:
      "And an honest note: not every business needs an app. Below, we explain when a website or a chatbot is the better answer.",
    audienceImage: "/images/site/svc-apps-audience.jpg",
    extras: [
      {
        heading: "What kind of app?",
        intro: "The right kind depends on what your customers and your team do every day:",
        items: [
          {
            title: "Catalogue and orders",
            text: "Customers see your products and place orders in the app, without relying on scattered messages.",
          },
          {
            title: "Bookings and reservations",
            text: "Schedules organised in the app, with customers booking on their own and your team just following along.",
          },
          {
            title: "Customer area",
            text: "A logged-in space where customers follow orders, documents or the progress of a service.",
          },
          {
            title: "Internal team tool",
            text: "An app for staff working in the field or at the counter to record visits, deliveries and tasks.",
          },
        ],
        note: "",
        image: "/images/site/svc-apps-types.jpg",
        visual: "",
      },
      {
        heading: "An app, a website, or both?",
        intro:
          "Being honest here saves time and money: sometimes a website or a chatbot is the faster, simpler answer.",
        items: [
          {
            title: "A website is enough when",
            text: "The goal is to be found, present the business and receive enquiries. It opens on any phone, with nothing to install.",
          },
          {
            title: "An app makes sense when",
            text: "Customers come back often, use the service frequently and benefit from an icon on the home screen and quick access.",
          },
          {
            title: "Android, iOS or both",
            text: "The choice depends on who your customers are and the phones they use. We talk it through with you before deciding.",
          },
        ],
        note: "",
        image: "/images/site/svc-apps-choice.jpg",
        visual: "",
      },
    ],
    workStyle: [
      {
        title: "What we do",
        text: "We design the screens, build the app, test it with you and take care of publishing it on the stores.",
      },
      {
        title: "What we ask from you",
        text: "To define with us the main actions users will take in the app, and which platforms it needs to be on.",
      },
      {
        title: "After delivery",
        text: "The store accounts stay in your own name, and the store fees are paid separately, directly to the stores. Updates after launch are arranged with us.",
      },
    ],
    workImage: "/images/site/svc-apps-work.jpg",
    fitLine: "My customers would use my service on their phones every day",
  },
};

/* ------------------------------------------------------------------ */
/* Service translations registry (CMS conversion Phase 3)              */
/* ------------------------------------------------------------------ */

/**
 * EN service copy sourced from the service_translations table,
 * primed from the content store's services (each carries its
 * translations). Keyed by the PT slug, like SERVICE_EN. A service
 * with a translation row renders its EN page ENTIRELY from the row —
 * copy and EN slug alike; the code maps below stay as the interim
 * net for services without a row.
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
  return serviceI18n.get(slug)?.copy ?? SERVICE_EN[slug];
}

/**
 * Display label for a service in a locale: on English pages the EN
 * label from the service's translation row (carried on the service
 * itself, or primed in the registry; a slim `labelEn` prop wins the
 * same way), then the SERVICE_EN label (so "Design Gráfico" never
 * leaks into EN chrome), then the CMS label.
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
      return SERVICE_EN[service.slug]?.label ?? service.label;
    }
  }
  return service.label;
}

/* ------------------------------------------------------------------ */
/* Service slug mapping PT <-> EN                                      */
/* ------------------------------------------------------------------ */

/**
 * PT slug → EN slug for the services that have an English page. Most
 * slugs are shared; Design Gráfico shortens to "design" in English.
 * Services absent here have no EN twin (their EN route 404s and links
 * fall back to the Portuguese page).
 */
export const SERVICE_EN_SLUG: Record<string, string> = {
  websites: "websites",
  chatbots: "chatbots",
  "design-grafico": "design",
  apps: "apps",
};

/** EN slug for a PT service slug, or undefined when it has no EN page. */
export function serviceEnSlug(ptSlug: string): string | undefined {
  return serviceI18n.get(ptSlug)?.enSlug ?? SERVICE_EN_SLUG[ptSlug];
}

/** PT slug for an EN service slug, or undefined when unknown. */
export function servicePtSlug(enSlug: string): string | undefined {
  for (const [pt, entry] of serviceI18n) {
    if (entry.enSlug === enSlug) return pt;
  }
  for (const [pt, en] of Object.entries(SERVICE_EN_SLUG)) {
    if (en === enSlug) return pt;
  }
  return undefined;
}

/** EN page copy addressed by the EN URL slug (e.g. "design"). */
export function serviceEnByEnSlug(enSlug: string): ServiceEnCopy | undefined {
  const ptSlug = servicePtSlug(enSlug);
  return ptSlug ? serviceEn(ptSlug) : undefined;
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
  "Contato direto": {
    title: "Direct contact",
    text: "You talk to Matheus from the first conversation to launch, with no middlemen and no account managers.",
  },
  "Clareza de direção": {
    title: "Clear direction",
    text: "One path, well defined, so everyone knows where the project is heading.",
  },
  "Ao seu lado": {
    title: "Beside you",
    text: "Our work does not end at launch. We stay beside you afterward.",
  },
};

export function valueEn(
  ptTitle: string,
  index?: number
): { title: string; text: string } | undefined {
  /* The ui_strings rows about.value.{i}.title/.text are positional
   * (seeded in the values' stored order): when the caller knows the
   * value's index, a database row wins over the code map. */
  if (index !== undefined) {
    const title = uiText("en", `about.value.${index}.title`);
    if (title !== undefined) {
      return { title, text: uiText("en", `about.value.${index}.text`) ?? "" };
    }
  }
  return VALUE_EN[ptTitle];
}
