/** One step in a process list (home process, per-service process). */
export interface ProcessStep {
  title: string;
  text: string;
  /** Photo for the step (home process steps only; stored per step). */
  image?: string;
  /** Background tint for the step card (home process steps only). */
  tint?: string;
}

/**
 * Per-locale copy of a service, stored in the service_translations table.
 * Mirrors the translatable field set of ServiceItem; the PT base copy stays
 * on the service record itself, other locales live here keyed by locale.
 */
export interface ServiceTranslation {
  /** This locale's URL slug (e.g. PT "design-grafico" -> EN "design"). */
  slug: string;
  label: string;
  pageTitle: string;
  summary: string;
  includesTitle: string;
  includes: string[];
  processSteps: ProcessStep[];
  audienceTitle: string;
  audience: string[];
  audienceNote: string;
  audienceImage: string;
  extras: ServiceExtra[];
  workStyle: ProcessStep[];
  workImage: string;
  fitLine: string;
}

/** One titled line inside a service page's extra section. */
export interface ServiceExtraItem {
  title: string;
  text: string;
}

/**
 * A service-specific extra section on the service page (site types,
 * chatbot capabilities, design deliverables, app kinds...). Rendered
 * between the includes and the process when it carries any content.
 */
export interface ServiceExtra {
  heading: string;
  intro: string;
  items: ServiceExtraItem[];
  /** Closing honest line under the items (optional). */
  note: string;
  /** Photo path (public/images/site/...), optional. */
  image: string;
  /** Side visual instead of a photo: "chat" renders the chat mock. */
  visual: string;
}

export interface ServiceItem {
  id: string;
  label: string;
  icon: string;
  /** URL slug for the service page (e.g. "websites"). Derived from the label when empty. */
  slug?: string;
  /** Heading of the service's own page. */
  pageTitle?: string;
  /** One-line summary shown on cards and in the nav panel. */
  summary?: string;
  /** Optional replacement heading for the includes list. */
  includesTitle?: string;
  /** "What's included" bullet list on the service page. */
  includes?: string[];
  /** Service-specific process steps on the service page. */
  processSteps?: ProcessStep[];
  /** "Who this is for" section heading (service page). */
  audienceTitle?: string;
  /** First-person situation lines shown as cards in that section. */
  audience?: string[];
  /** Honest closing line under the situation cards (optional). */
  audienceNote?: string;
  /** Photo for the audience section (public/images/site/...). */
  audienceImage?: string;
  /** Service-specific extra sections, in order. */
  extras?: ServiceExtra[];
  /** "Working with us" columns ({title, text} x3) after the process. */
  workStyle?: ProcessStep[];
  /** Photo for the working-with-us section. */
  workImage?: string;
  /** Situation line for this service on the /servicos "which fits" rows. */
  fitLine?: string;
  /** Per-locale copies from service_translations, keyed by locale ("en"). */
  translations?: Record<string, ServiceTranslation>;
}

export interface CaseStat {
  value: string;
  label: string;
}

export interface WorkItem {
  id: string;
  title: string;
  text: string;
  image: string;
  tags: string[];
  /** URL slug for the case page. Derived from the title when empty. */
  slug?: string;
  /** Case study body sections (case page only). */
  caseProblem?: string;
  caseSolution?: string;
  /** Optional "the client" paragraphs (expanded case layout). */
  caseClient?: string[];
  /** Optional full-width photo break shown after the client section. */
  caseBreakImage?: string;
  /** Optional client operation figures (the client's own published numbers). */
  caseStats?: CaseStat[];
  caseStatsCaption?: string;
  /** Optional deliverables list ("what we did"). */
  caseDeliverables?: string[];
  /** Optional results text — left empty when there are no real figures. */
  caseResults?: string;
  gallery?: string[];
  /** Slugs of the services this case belongs to. */
  serviceSlugs?: string[];
}

export const DEFAULT_SERVICES_KICKER = "Our Services";
export const DEFAULT_SERVICES_HEADING =
  "We aim to provide solutions for businesses worldwide.";
export const DEFAULT_SERVICES_MORE = 4;
export const DEFAULT_WORK_HEADING = "Selected work!";
export const DEFAULT_WORK_SUBTEXT =
  "A selection of work we’re proud to have created with incredible companies.";

/** Icon names the admin can pick for a service. */
export const SERVICE_ICONS = [
  "Code2",
  "Smartphone",
  "Bot",
  "PenTool",
  "Palette",
  "Gem",
  "Megaphone",
  "Globe",
  "Cloud",
  "Database",
  "LineChart",
  "ShieldCheck",
  "Search",
  "UsersRound",
] as const;

/* ------------------------------------------------------------------ */
/* Slug + list normalizers (shared by the JSON and MySQL stores)       */
/* ------------------------------------------------------------------ */

/** URL-safe slug: lowercases, strips accents and non-alphanumerics. */
export function slugifyText(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Service slug: the stored slug when set, otherwise derived from the
 * label — the three rework services map to their locked slugs, anything
 * else is slugified.
 */
export function deriveServiceSlug(service: { slug?: string; label: string }): string {
  const stored = typeof service.slug === "string" ? slugifyText(service.slug) : "";
  if (stored) return stored;
  const label = service.label.toLowerCase();
  if (/website|web design|site/.test(label)) return "websites";
  if (/chatbot|chat/.test(label)) return "chatbots";
  if (/presença|presenca|social|marketing/.test(label)) return "presenca-digital";
  return slugifyText(service.label);
}

/** Work slug: the stored slug when set, otherwise slugified title. */
export function deriveWorkSlug(work: { slug?: string; title: string }): string {
  const stored = typeof work.slug === "string" ? slugifyText(work.slug) : "";
  if (stored) return stored;
  return slugifyText(work.title);
}

/** Normalizes an unknown value into a list of trimmed non-empty strings. */
export function normalizeStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => (typeof v === "string" ? v.trim() : ""))
    .filter((v) => v !== "");
}

/** Normalizes an unknown value into {title, text} process steps. */
export function normalizeProcessSteps(value: unknown): ProcessStep[] {
  if (!Array.isArray(value)) return [];
  return value.map((s: any) => {
    const step: ProcessStep = {
      title: typeof s?.title === "string" ? s.title : "",
      text: typeof s?.text === "string" ? s.text : "",
    };
    // Home process steps carry a photo + tint; keep them when present.
    if (typeof s?.image === "string" && s.image !== "") step.image = s.image;
    if (typeof s?.tint === "string" && s.tint !== "") step.tint = s.tint;
    return step;
  });
}
