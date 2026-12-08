import { promises as fs } from "fs";
import path from "path";

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  image?: string;
  content: string;
  /** Post language. Existing posts predate the field and default to "en". */
  lang?: "pt" | "en";
}

export interface Career {
  id: string;
  title: string;
  location: string;
  type: string;
  description: string;
}

export interface LegalPageData {
  id?: string;
  slug?: string;
  title: string;
  content: string;
}

export interface Testimonial {
  id: string;
  quote: string;
  name: string;
  role: string;
  company: string;
  image?: string;
}

/** A client shown in the homepage logo strip. */
export interface ClientItem {
  id: string;
  name: string;
  logo: string;
  url?: string;
  /** Slug of the work item holding this client's case study, if any. */
  caseSlug?: string;
}

/** The /sobre page content: intro, founder block, name meaning,
 *  Brazil & Nepal note, process steps, values and the closing line. */
export interface AboutContent {
  /** "Quem somos" paragraphs, separated by a blank line. */
  whoWeAre: string;
  founderPhoto: string;
  founderGreeting: string;
  founderRole: string;
  founderHelp: string;
  /** Optional phrase inside founderHelp that gets the gold hand-drawn underline. */
  founderHighlight: string;
  founderBridge: string;
  founderStory: string;
  nameTitle: string;
  nameText: string;
  /** "Brasil e Nepal" paragraph. */
  bridgeText: string;
  /** "Como trabalhamos" steps, in the homepage capsule style. */
  steps: { title: string; text: string }[];
  values: { title: string; text: string }[];
  /** One line directly above the closing CTA band. */
  closingLine: string;
}

export const EMPTY_ABOUT: AboutContent = {
  whoWeAre: "",
  founderPhoto: "",
  founderGreeting: "",
  founderRole: "",
  founderHelp: "",
  founderHighlight: "",
  founderBridge: "",
  founderStory: "",
  nameTitle: "",
  nameText: "",
  bridgeText: "",
  steps: [],
  values: [],
  closingLine: "",
};

export interface Faq {
  id: string;
  question: string;
  answer: string;
}

import type { IntroStat } from "./intro";
import {
  DEFAULT_SERVICES_HEADING,
  DEFAULT_SERVICES_KICKER,
  DEFAULT_SERVICES_MORE,
  DEFAULT_WORK_HEADING,
  DEFAULT_WORK_SUBTEXT,
  deriveServiceSlug,
  deriveWorkSlug,
  normalizeProcessSteps,
  normalizeStringList,
  type ProcessStep,
  type ServiceExtra,
  type ServiceExtraItem,
  type ServiceItem,
  type ServiceTranslation,
  type WorkItem,
} from "./sections";
import type { Translations } from "./i18n";
import { DEFAULT_PRICING_PACKAGES, type PricingPackage } from "./pricing";
import {
  DEFAULT_SECTION_VISIBILITY,
  DEFAULT_SOCIAL_VISIBILITY,
  normalizeSectionVisibility,
  normalizeSocialVisibility,
  type SectionVisibility,
  type SocialVisibility,
} from "./site";

export type {
  IntroStat,
  ProcessStep,
  ServiceItem,
  WorkItem,
  PricingPackage,
  SectionVisibility,
  SocialVisibility,
};

export interface SiteContent {
  blogs: BlogPost[];
  privacyPolicy: LegalPageData;
  terms: LegalPageData;
  careers: Career[];
  testimonials: Testimonial[];
  faqs: Faq[];
  heroLogo: string;
  heroImage: string;
  /** Homepage hero copy (PT base; EN in `translations`). */
  heroKicker: string;
  heroHeading: string;
  heroOutcome: string;
  /**
   * Site-level EN string map, keyed by field name: heroKicker,
   * heroHeading, heroOutcome, nameTitle, nameText (the last two belong
   * to `about`), homeProcess steps as homeProcess.{i}.title /
   * homeProcess.{i}.text, and FAQ entries as faq.{i}.question /
   * faq.{i}.answer. Read through tr() in src/lib/i18n.ts.
   */
  translations: Translations;
  /** Clients for the homepage logo strip. */
  clients: ClientItem[];
  /** /sobre content: founder block, name meaning, values. */
  about: AboutContent;
  /** Generic process steps shown on the homepage. */
  homeProcess: ProcessStep[];
  introKicker: string;
  introHeading: string;
  introStats: IntroStat[];
  servicesKicker: string;
  servicesHeading: string;
  servicesMore: number;
  services: ServiceItem[];
  workHeading: string;
  workSubtext: string;
  works: WorkItem[];
  pricingPackages: PricingPackage[];
  pricingHero: string;
  pricingNoteHeading: string;
  pricingNoteText: string;
  pricingNoteContact: string;
  /** Footer contact + social links; "" means unset (footer uses defaults). */
  contactAddress: string;
  contactPhone: string;
  contactEmail: string;
  socialFacebook: string;
  socialInstagram: string;
  socialTiktok: string;
  /** Homepage section show/hide switches from the admin Branding tab. */
  sectionVisibility: SectionVisibility;
  /** Footer social-icon show/hide switches from the admin Branding tab. */
  socialVisibility: SocialVisibility;
  /**
   * Every UI string from the ui_strings table, as ui[locale][key]
   * (CMS conversion Phase 1/2). Empty until the database has the table;
   * components still read the code dictionary in src/lib/i18n.ts for now.
   */
  ui: Record<string, Record<string, string>>;
  /**
   * The section_group of each ui_strings key (uiGroups[key]), used by the
   * admin UI Text editor to group keys (nav, footer, home, …). Keys with
   * no stored group are absent here and the editor falls back to the
   * key's prefix.
   */
  uiGroups: Record<string, string>;
  /** Per-route SEO from the page_seo table: pageSeo[routeKey][locale]. */
  pageSeo: Record<string, { pt?: PageSeoEntry; en?: PageSeoEntry }>;
  /**
   * The shared pricing feature vocabulary from pricing_feature_texts:
   * pricingFeatureTexts[locale].label[sourceKey] / .value[sourceKey].
   */
  pricingFeatureTexts: Record<
    string,
    { label: Record<string, string>; value: Record<string, string> }
  >;
  /**
   * Extra site_settings keys loaded by the store: the img_* media slots,
   * chat widget src/org and the brand/site identity values (Phase 1 seed).
   */
  siteSettings: Record<string, string>;
  /**
   * The content_meta.content_version counter at load time (0 when the
   * database has no counter yet). The Phase 2 cache revalidates against
   * this value; every admin save increments it.
   */
  contentVersion: number;
}

/** One page_seo row: the <title>, meta description and OG image of a route. */
export interface PageSeoEntry {
  title: string;
  description: string;
  ogImage: string;
}

export const DEFAULT_PRICING_NOTE_HEADING = "Every project includes";
export const DEFAULT_PRICING_NOTE_TEXT =
  "A clear timeline before we start, honest communication throughout, and a handover you fully own — code, assets and accounts. Prices above are starting points in NPR and are confirmed after a short discovery call.";
export const DEFAULT_PRICING_NOTE_CONTACT = "info@onewaynepal.com";

export const DEFAULT_CONTENT: SiteContent = {
  blogs: [],
  privacyPolicy: { title: "Privacy Policy", content: "" },
  terms: { title: "Terms & Conditions", content: "" },
  careers: [],
  testimonials: [],
  faqs: [],
  heroLogo: "",
  heroImage: "",
  heroKicker: "",
  heroHeading: "",
  heroOutcome: "",
  translations: {},
  clients: [],
  about: { ...EMPTY_ABOUT, values: [] },
  homeProcess: [],
  introKicker: "",
  introHeading: "",
  introStats: [],
  servicesKicker: DEFAULT_SERVICES_KICKER,
  servicesHeading: DEFAULT_SERVICES_HEADING,
  servicesMore: DEFAULT_SERVICES_MORE,
  services: [],
  workHeading: DEFAULT_WORK_HEADING,
  workSubtext: DEFAULT_WORK_SUBTEXT,
  works: [],
  pricingPackages: [],
  pricingHero: "",
  pricingNoteHeading: DEFAULT_PRICING_NOTE_HEADING,
  pricingNoteText: DEFAULT_PRICING_NOTE_TEXT,
  pricingNoteContact: DEFAULT_PRICING_NOTE_CONTACT,
  contactAddress: "",
  contactPhone: "",
  contactEmail: "",
  socialFacebook: "",
  socialInstagram: "",
  socialTiktok: "",
  sectionVisibility: { ...DEFAULT_SECTION_VISIBILITY },
  socialVisibility: { ...DEFAULT_SOCIAL_VISIBILITY },
  ui: {},
  uiGroups: {},
  pageSeo: {},
  pricingFeatureTexts: {},
  siteSettings: {},
  contentVersion: 0,
};

/* ------------------------------------------------------------------ */
/* Normalizers for the rework fields (shared by both content stores)   */
/* ------------------------------------------------------------------ */

function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/** Keeps only string entries of the EN map; {} when absent/invalid. */
export function normalizeTranslations(value: unknown): Translations {
  const en = (value as Translations | undefined)?.en;
  if (!en || typeof en !== "object") return {};
  const clean: Record<string, string> = {};
  for (const [key, val] of Object.entries(en)) {
    if (typeof val === "string") clean[key] = val;
  }
  return Object.keys(clean).length > 0 ? { en: clean } : {};
}

export function normalizeClients(value: unknown): ClientItem[] {
  if (!Array.isArray(value)) return [];
  return value.map((c: any, i: number) => ({
    id: typeof c?.id === "string" ? c.id : `client${i + 1}`,
    name: str(c?.name),
    logo: str(c?.logo),
    url: typeof c?.url === "string" && c.url !== "" ? c.url : undefined,
    caseSlug:
      typeof c?.caseSlug === "string" && c.caseSlug !== "" ? c.caseSlug : undefined,
  }));
}

export function normalizeAbout(value: unknown): AboutContent {
  const a = (value ?? {}) as Partial<AboutContent>;
  return {
    whoWeAre: str(a.whoWeAre),
    founderPhoto: str(a.founderPhoto),
    founderGreeting: str(a.founderGreeting),
    founderRole: str(a.founderRole),
    founderHelp: str(a.founderHelp),
    founderHighlight: str(a.founderHighlight),
    founderBridge: str(a.founderBridge),
    founderStory: str(a.founderStory),
    nameTitle: str(a.nameTitle),
    nameText: str(a.nameText),
    bridgeText: str(a.bridgeText),
    steps: Array.isArray(a.steps)
      ? a.steps.map((s: any) => ({ title: str(s?.title), text: str(s?.text) }))
      : [],
    values: Array.isArray(a.values)
      ? a.values.map((v: any) => ({ title: str(v?.title), text: str(v?.text) }))
      : [],
    closingLine: str(a.closingLine),
  };
}

/** Normalizes one raw service_translations record (DB row or JSON value). */
export function normalizeServiceTranslation(raw: any): ServiceTranslation {
  return {
    slug: str(raw?.slug),
    label: str(raw?.label),
    pageTitle: str(raw?.pageTitle),
    summary: str(raw?.summary),
    includesTitle: str(raw?.includesTitle),
    includes: normalizeStringList(raw?.includes),
    processSteps: normalizeProcessSteps(raw?.processSteps),
    audienceTitle: str(raw?.audienceTitle),
    audience: normalizeStringList(raw?.audience),
    audienceNote: str(raw?.audienceNote),
    audienceImage: str(raw?.audienceImage),
    extras: normalizeServiceExtras(raw?.extras),
    workStyle: normalizeProcessSteps(raw?.workStyle),
    workImage: str(raw?.workImage),
    fitLine: str(raw?.fitLine),
  };
}

/** Keeps the per-locale copies of a service; undefined when none are usable. */
export function normalizeServiceTranslations(
  value: unknown
): Record<string, ServiceTranslation> | undefined {
  if (!value || typeof value !== "object") return undefined;
  const out: Record<string, ServiceTranslation> = {};
  for (const [locale, entry] of Object.entries(value as Record<string, unknown>)) {
    if (entry && typeof entry === "object") {
      out[locale] = normalizeServiceTranslation(entry);
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/** Keeps per-locale name maps ({ locale: { name } }) used by pricing rows. */
export function normalizeNameTranslations(
  value: unknown
): Record<string, { name: string }> | undefined {
  if (!value || typeof value !== "object") return undefined;
  const out: Record<string, { name: string }> = {};
  for (const [locale, entry] of Object.entries(value as Record<string, any>)) {
    if (typeof entry?.name === "string" && entry.name !== "") {
      out[locale] = { name: entry.name };
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/** Normalizes the ui_strings payload into ui[locale][key] string maps. */
export function normalizeUiStrings(
  value: unknown
): Record<string, Record<string, string>> {
  if (!value || typeof value !== "object") return {};
  const out: Record<string, Record<string, string>> = {};
  for (const [locale, dict] of Object.entries(value as Record<string, unknown>)) {
    if (!dict || typeof dict !== "object") continue;
    const clean: Record<string, string> = {};
    for (const [key, val] of Object.entries(dict as Record<string, unknown>)) {
      if (typeof val === "string") clean[key] = val;
    }
    out[locale] = clean;
  }
  return out;
}

/** Normalizes the page_seo payload into pageSeo[routeKey][locale] entries. */
export function normalizePageSeo(
  value: unknown
): Record<string, { pt?: PageSeoEntry; en?: PageSeoEntry }> {
  if (!value || typeof value !== "object") return {};
  const out: Record<string, { pt?: PageSeoEntry; en?: PageSeoEntry }> = {};
  for (const [routeKey, byLocale] of Object.entries(
    value as Record<string, unknown>
  )) {
    if (!byLocale || typeof byLocale !== "object") continue;
    const entry: { pt?: PageSeoEntry; en?: PageSeoEntry } = {};
    for (const locale of ["pt", "en"] as const) {
      const raw = (byLocale as Record<string, any>)[locale];
      if (raw && typeof raw === "object") {
        entry[locale] = {
          title: str(raw.title),
          description: str(raw.description),
          ogImage: str(raw.ogImage),
        };
      }
    }
    if (entry.pt || entry.en) out[routeKey] = entry;
  }
  return out;
}

/** Normalizes pricing_feature_texts into [locale].label/.value maps. */
export function normalizePricingFeatureTexts(
  value: unknown
): Record<string, { label: Record<string, string>; value: Record<string, string> }> {
  if (!value || typeof value !== "object") return {};
  const out: Record<
    string,
    { label: Record<string, string>; value: Record<string, string> }
  > = {};
  for (const [locale, groups] of Object.entries(value as Record<string, any>)) {
    if (!groups || typeof groups !== "object") continue;
    const clean = { label: {} as Record<string, string>, value: {} as Record<string, string> };
    for (const kind of ["label", "value"] as const) {
      const dict = groups[kind];
      if (!dict || typeof dict !== "object") continue;
      for (const [key, val] of Object.entries(dict as Record<string, unknown>)) {
        if (typeof val === "string") clean[kind][key] = val;
      }
    }
    out[locale] = clean;
  }
  return out;
}

/** Keeps only the string entries of a flat settings record. */
export function normalizeStringMap(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object") return {};
  const out: Record<string, string> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    if (typeof val === "string") out[key] = val;
  }
  return out;
}

/** Normalizes the extra sections of a raw service record. */
export function normalizeServiceExtras(raw: unknown): ServiceExtra[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((x: any) => ({
    heading: str(x?.heading),
    intro: str(x?.intro),
    items: Array.isArray(x?.items)
      ? x.items
          .map((it: any) => ({ title: str(it?.title), text: str(it?.text) }))
          .filter((it: ServiceExtraItem) => it.title || it.text)
      : [],
    note: str(x?.note),
    image: str(x?.image),
    visual: str(x?.visual),
  }));
}

/** Normalizes one raw service record, filling the page fields + slug. */
export function normalizeServiceItem(s: any, i: number): ServiceItem {
  const label = str(s?.label);
  const item: ServiceItem = {
    id: typeof s?.id === "string" ? s.id : `srv${i + 1}`,
    label,
    icon: str(s?.icon) || "Code2",
    pageTitle: str(s?.pageTitle),
    summary: str(s?.summary),
    includesTitle: str(s?.includesTitle),
    includes: normalizeStringList(s?.includes),
    processSteps: normalizeProcessSteps(s?.processSteps),
    audienceTitle: str(s?.audienceTitle),
    audience: normalizeStringList(s?.audience),
    audienceNote: str(s?.audienceNote),
    audienceImage: str(s?.audienceImage),
    extras: normalizeServiceExtras(s?.extras),
    workStyle: normalizeProcessSteps(s?.workStyle),
    workImage: str(s?.workImage),
    fitLine: str(s?.fitLine),
  };
  const serviceTranslations = normalizeServiceTranslations(s?.translations);
  if (serviceTranslations) item.translations = serviceTranslations;
  item.slug = deriveServiceSlug({ slug: s?.slug, label });
  return item;
}

/** Normalizes one raw work record, filling the case fields + slug. */
export function normalizeWorkItem(w: any, i: number): WorkItem {
  const title = str(w?.title);
  const item: WorkItem = {
    id: typeof w?.id === "string" ? w.id : `w${i + 1}`,
    title,
    text: str(w?.text),
    image: str(w?.image),
    tags: Array.isArray(w?.tags) ? w.tags.map(String) : [],
    caseProblem: str(w?.caseProblem),
    caseSolution: str(w?.caseSolution),
    caseClient: normalizeStringList(w?.caseClient),
    caseBreakImage: str(w?.caseBreakImage),
    caseStats: Array.isArray(w?.caseStats)
      ? w.caseStats
          .map((s: any) => ({ value: str(s?.value), label: str(s?.label) }))
          .filter((s: { value: string; label: string }) => s.value || s.label)
      : [],
    caseStatsCaption: str(w?.caseStatsCaption),
    caseDeliverables: normalizeStringList(w?.caseDeliverables),
    caseResults: str(w?.caseResults),
    gallery: normalizeStringList(w?.gallery),
    serviceSlugs: normalizeStringList(w?.serviceSlugs),
  };
  item.slug = deriveWorkSlug({ slug: w?.slug, title });
  return item;
}

const DATA_DIR = path.join(process.cwd(), "src", "data");
const DATA_FILE = path.join(DATA_DIR, "content.json");

/** Reads the content store from disk. Falls back to empty defaults if missing/corrupt. */
export async function readContent(): Promise<SiteContent> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw) as Partial<SiteContent>;
    return {
      blogs: Array.isArray(parsed.blogs)
        ? parsed.blogs.map((b: any) => ({
            ...b,
            lang: b?.lang === "pt" ? "pt" : "en",
          }))
        : [],
      privacyPolicy: parsed.privacyPolicy ?? DEFAULT_CONTENT.privacyPolicy,
      terms: parsed.terms ?? DEFAULT_CONTENT.terms,
      careers: Array.isArray(parsed.careers) ? parsed.careers : [],
      testimonials: Array.isArray(parsed.testimonials)
        ? parsed.testimonials.map((t: any) => ({ ...t, company: str(t?.company) }))
        : [],
      faqs: Array.isArray(parsed.faqs) ? parsed.faqs : [],
      heroLogo: typeof parsed.heroLogo === "string" ? parsed.heroLogo : "",
      heroImage: typeof parsed.heroImage === "string" ? parsed.heroImage : "",
      heroKicker: str(parsed.heroKicker),
      heroHeading: str(parsed.heroHeading),
      heroOutcome: str(parsed.heroOutcome),
      translations: normalizeTranslations(parsed.translations),
      clients: normalizeClients(parsed.clients),
      about: normalizeAbout(parsed.about),
      homeProcess: normalizeProcessSteps(parsed.homeProcess),
      introKicker: typeof parsed.introKicker === "string" ? parsed.introKicker : "",
      introHeading: typeof parsed.introHeading === "string" ? parsed.introHeading : "",
      introStats: Array.isArray(parsed.introStats)
        ? parsed.introStats.map((s: any, i: number) => ({
            id: typeof s?.id === "string" ? s.id : `s${i + 1}`,
            value: Number.isFinite(Number(s?.value)) ? Number(s.value) : 0,
            label: typeof s?.label === "string" ? s.label : "",
          }))
        : [],
      servicesKicker:
        typeof parsed.servicesKicker === "string" && parsed.servicesKicker.trim() !== ""
          ? parsed.servicesKicker
          : DEFAULT_SERVICES_KICKER,
      servicesHeading:
        typeof parsed.servicesHeading === "string" && parsed.servicesHeading.trim() !== ""
          ? parsed.servicesHeading
          : DEFAULT_SERVICES_HEADING,
      servicesMore: Number.isFinite(Number(parsed.servicesMore))
        ? Number(parsed.servicesMore)
        : DEFAULT_SERVICES_MORE,
      services: Array.isArray(parsed.services)
        ? parsed.services.map((s: any, i: number) => normalizeServiceItem(s, i))
        : [],
      workHeading:
        typeof parsed.workHeading === "string" && parsed.workHeading.trim() !== ""
          ? parsed.workHeading
          : DEFAULT_WORK_HEADING,
      workSubtext:
        typeof parsed.workSubtext === "string" && parsed.workSubtext.trim() !== ""
          ? parsed.workSubtext
          : DEFAULT_WORK_SUBTEXT,
      works: Array.isArray(parsed.works)
        ? parsed.works.map((w: any, i: number) => normalizeWorkItem(w, i))
        : [],
      pricingPackages: Array.isArray(parsed.pricingPackages)
        ? parsed.pricingPackages.map((p: any, i: number) => ({
            id: typeof p?.id === "string" ? p.id : `pkg${i + 1}`,
            name: typeof p?.name === "string" ? p.name : "",
            translations: normalizeNameTranslations(p?.translations),
            plans: Array.isArray(p?.plans)
              ? p.plans.map((pl: any) => ({
                  name: typeof pl?.name === "string" ? pl.name : "",
                  price: typeof pl?.price === "string" ? pl.price : "",
                  translations: normalizeNameTranslations(pl?.translations),
                  features: Array.isArray(pl?.features)
                    ? pl.features.map((f: any) => ({
                        label: typeof f?.label === "string" ? f.label : "",
                        value: typeof f?.value === "string" ? f.value : "",
                      }))
                    : [],
                }))
              : [],
          }))
        : [],
      pricingHero: typeof parsed.pricingHero === "string" ? parsed.pricingHero : "",
      pricingNoteHeading:
        typeof parsed.pricingNoteHeading === "string" && parsed.pricingNoteHeading.trim() !== ""
          ? parsed.pricingNoteHeading
          : DEFAULT_PRICING_NOTE_HEADING,
      pricingNoteText:
        typeof parsed.pricingNoteText === "string" && parsed.pricingNoteText.trim() !== ""
          ? parsed.pricingNoteText
          : DEFAULT_PRICING_NOTE_TEXT,
      pricingNoteContact:
        typeof parsed.pricingNoteContact === "string" && parsed.pricingNoteContact.trim() !== ""
          ? parsed.pricingNoteContact
          : DEFAULT_PRICING_NOTE_CONTACT,
      contactAddress: typeof parsed.contactAddress === "string" ? parsed.contactAddress : "",
      contactPhone: typeof parsed.contactPhone === "string" ? parsed.contactPhone : "",
      contactEmail: typeof parsed.contactEmail === "string" ? parsed.contactEmail : "",
      socialFacebook: typeof parsed.socialFacebook === "string" ? parsed.socialFacebook : "",
      socialInstagram: typeof parsed.socialInstagram === "string" ? parsed.socialInstagram : "",
      socialTiktok: typeof parsed.socialTiktok === "string" ? parsed.socialTiktok : "",
      sectionVisibility: normalizeSectionVisibility(parsed.sectionVisibility),
      socialVisibility: normalizeSocialVisibility(parsed.socialVisibility),
      ui: normalizeUiStrings(parsed.ui),
      uiGroups: normalizeStringMap(parsed.uiGroups),
      pageSeo: normalizePageSeo(parsed.pageSeo),
      pricingFeatureTexts: normalizePricingFeatureTexts(parsed.pricingFeatureTexts),
      siteSettings: normalizeStringMap(parsed.siteSettings),
      contentVersion: Number.isFinite(Number(parsed.contentVersion))
        ? Number(parsed.contentVersion)
        : 0,
    };
  } catch {
    return {
      blogs: [],
      privacyPolicy: { ...DEFAULT_CONTENT.privacyPolicy },
      terms: { ...DEFAULT_CONTENT.terms },
      careers: [],
      testimonials: [],
      faqs: [],
      heroLogo: "",
      heroImage: "",
      heroKicker: "",
      heroHeading: "",
      heroOutcome: "",
      translations: {},
      clients: [],
      about: { ...EMPTY_ABOUT, values: [] },
      homeProcess: [],
      introKicker: "",
      introHeading: "",
      introStats: [],
      servicesKicker: DEFAULT_SERVICES_KICKER,
      servicesHeading: DEFAULT_SERVICES_HEADING,
      servicesMore: DEFAULT_SERVICES_MORE,
      services: [],
      workHeading: DEFAULT_WORK_HEADING,
      workSubtext: DEFAULT_WORK_SUBTEXT,
      works: [],
      pricingPackages: DEFAULT_PRICING_PACKAGES,
      pricingHero: "",
      pricingNoteHeading: DEFAULT_PRICING_NOTE_HEADING,
      pricingNoteText: DEFAULT_PRICING_NOTE_TEXT,
      pricingNoteContact: DEFAULT_PRICING_NOTE_CONTACT,
      contactAddress: "",
      contactPhone: "",
      contactEmail: "",
      socialFacebook: "",
      socialInstagram: "",
      socialTiktok: "",
      sectionVisibility: { ...DEFAULT_SECTION_VISIBILITY },
      socialVisibility: { ...DEFAULT_SOCIAL_VISIBILITY },
      ui: {},
      uiGroups: {},
      pageSeo: {},
      pricingFeatureTexts: {},
      siteSettings: {},
      contentVersion: 0,
    };
  }
}

/** Writes the content store to disk. */
export async function writeContent(content: SiteContent): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(content, null, 2), "utf-8");
}