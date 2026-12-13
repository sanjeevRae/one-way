/**
 * Database layer — MySQL is the ONLY content source.
 *
 * There is no file-based fallback: when DATABASE_HOST / DATABASE_USER
 * are not configured, or MySQL cannot be reached and no cached store
 * exists, the load fails loudly with ContentUnavailableError (the
 * production server answers page requests with a clean 503 in that
 * state — see server.js). src/data/content.json is a historical
 * migration source only and is never read or written at runtime.
 */

import { cache } from "react";
import { tmpdir } from "os";
import path from "path";
import { writeFileSync } from "fs";
import type {
  BlogPost,
  Career,
  Faq,
  LegalPageData,
  PageSeoEntry,
  SiteContent,
  Testimonial,
} from "./content";
import type { IntroStat } from "./intro";
import type { ServiceItem, ServiceTranslation, WorkItem } from "./sections";
import type { PricingPackage } from "./pricing";
import {
  normalizeAbout,
  normalizeClients,
  normalizeServiceItem,
  normalizeServiceTranslation,
  normalizeTranslations,
  normalizeWorkItem,
} from "./content";
import { normalizeProcessSteps } from "./sections";
import { DEFAULT_SERVICES_MORE } from "./sections";
import { validateAndNormalizeBranding } from "./site";
import { CANONICAL_PRICING_PLANS } from "./pricing-canonical";
import { normalizeImageFocal, type ImageFocalMap } from "./imageFocal";

/**
 * Raised when the content store cannot be produced at all: the
 * database is not configured, or it is unreachable and this process
 * holds no cached store to serve. Callers that can answer with a
 * status (API routes) map it to 503; page requests in this state are
 * answered 503 by the production server's availability gate
 * (server.js), driven by the heartbeat below.
 */
export class ContentUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ContentUnavailableError";
  }
}

/** The exact configuration error for an unconfigured database. */
function databaseNotConfiguredError(): ContentUnavailableError {
  return new ContentUnavailableError(
    "[db] Database is not configured: set DATABASE_HOST and DATABASE_USER " +
      "(plus DATABASE_PASSWORD / DATABASE_NAME as needed). DATABASE_URL alone " +
      "is not supported. The site has no file-based content fallback."
  );
}

/* ------------------------------------------------------------------ */
/* Availability heartbeat                                              */
/*                                                                     */
/* Every successful store load (and every save) records a heartbeat  */
/* in the OS temp dir: { pid, loadedAt, version }. server.js reads   */
/* it to tell a warm process (serve pages from the cache even while  */
/* MySQL is down) from a cold one (answer 503). The pid ties the     */
/* heartbeat to THIS process, so a stale file from a previous run    */
/* never marks a fresh process warm. The path is computed identically */
/* in server.js — keep the two in sync.                              */
/* ------------------------------------------------------------------ */

export const CONTENT_HEALTH_FILE = path.join(
  tmpdir(),
  "oneway-content-health.json"
);

function writeContentHeartbeat(version: number | null): void {
  try {
    writeFileSync(
      CONTENT_HEALTH_FILE,
      JSON.stringify({ pid: process.pid, loadedAt: Date.now(), version }),
      "utf-8"
    );
  } catch {
    // The heartbeat is an availability signal for the server gate;
    // failing to write it must never fail a content load.
  }
}

/* ------------------------------------------------------------------ */
/* Database configuration                                             */
/* ------------------------------------------------------------------ */

function getPoolConfig() {
  const databaseUrl = process.env.DATABASE_URL;

  // If DATABASE_URL exists, this version does not use it.
  // Individual DATABASE_* variables are used below.
  if (databaseUrl) {
    return null;
  }

  const host = process.env.DATABASE_HOST;
  const user = process.env.DATABASE_USER;

  if (!host || !user) {
    return null;
  }

  return {
    host,
    user,
    password: process.env.DATABASE_PASSWORD || "",
    database: process.env.DATABASE_NAME || "oneway_nepal",
    port: process.env.DATABASE_PORT
      ? Number(process.env.DATABASE_PORT)
      : 3306,
  };
}

/* ------------------------------------------------------------------ */
/* MySQL pool                                                         */
/* ------------------------------------------------------------------ */

let _pool: any = null;

function getPool(): any | null {
  if (_pool) {
    return _pool;
  }

  const config = getPoolConfig();

  if (!config) {
    return null;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mysql = require("mysql2/promise");

    _pool = mysql.createPool({
      host: config.host,
      user: config.user,
      password: config.password,
      database: config.database,
      port: config.port,

      waitForConnections: true,
      connectionLimit: 5,
      queueLimit: 0,
    });

    return _pool;
  } catch (error) {
    console.error("[db] Failed to create MySQL pool:", error);
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Row converters                                                     */
/* ------------------------------------------------------------------ */

/**
 * Blog dates: mysql2 returns DATE columns as JS Date objects (the pool
 * does not set dateStrings), while stored rows keep "YYYY-MM-DD"
 * strings. Format Date values to that same string shape — previously a
 * Date fell through to "" and blog dates never rendered from MySQL.
 * Local date parts are used (not toISOString) so the calendar day the
 * pool parsed is the day that comes back out, in any server timezone.
 */
function blogDateString(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
  }
  if (typeof value === "string") return value.slice(0, 10);
  return "";
}

function rowToBlog(row: any): BlogPost {
  return {
    id: row.id != null ? String(row.id) : "",
    slug: row.slug ?? "",
    title: row.title ?? "",
    excerpt: row.excerpt ?? "",
    date: blogDateString(row.date),
    image: row.image ?? undefined,
    content: row.content ?? "",
    lang: row.lang === "pt" ? "pt" : "en",
  };
}

function rowToCareer(row: any): Career {
  return {
    id: row.id != null ? String(row.id) : "",
    title: row.title ?? "",
    location: row.location ?? "",
    type: row.type ?? "",
    description: row.description ?? "",
  };
}

function rowToLegal(row: any): LegalPageData {
  return {
    id: row.id != null ? String(row.id) : "",
    slug: row.slug ?? "",
    title: row.title ?? "",
    content: row.content ?? "",
  };
}

function rowToTestimonial(row: any): Testimonial {
  return {
    id: row.id != null ? String(row.id) : "",
    quote: row.quote ?? "",
    name: row.name ?? "",
    role: row.role ?? "",
    company: row.company ?? "",
    image: row.image ?? undefined,
  };
}

/** Parses a JSON-array column (services.includes, works.gallery, …). */
function parseJsonArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string" || value.trim() === "") return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Splits a comma-separated column (tags, service_slugs) into a list. */
function splitCsv(value: unknown): string[] {
  return String(value ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

function rowToFaq(row: any): Faq {
  return {
    id: row.id != null ? String(row.id) : "",
    question: row.question ?? "",
    answer: row.answer ?? "",
    // The icon column arrives with faq-icon-migration-2026-12-09.sql.
    // On a pre-migration database the SELECT * has no icon field, and
    // every FAQ simply reads as "default" — the load never fails.
    icon: row.icon != null ? String(row.icon) : "",
  };
}

/**
 * Runs a read against one of the CMS-conversion tables (Phase 1 migration:
 * ui_strings, service_translations, the pricing translation tables,
 * page_seo, content_meta). Those tables may not exist yet on a database
 * that has not run the migration — a failed read comes back empty instead
 * of failing the whole store load. This tolerance is scaffolding for the
 * migration window only; it is NOT a content fallback (the existing
 * content tables keep their exact current behaviour).
 */
async function queryOrEmpty(pool: any, sql: string): Promise<any[]> {
  try {
    const [rows] = await pool.query(sql);
    return rows as any[];
  } catch {
    return [];
  }
}

/** site_settings keys beyond the classic content fields: the Phase 1 media
 *  slots, chat widget configuration and brand/site identity values. */
const EXTRA_SETTING_KEYS = [
  "img_hero_desktop",
  "img_hero_mobile",
  "img_logo_light",
  "img_logo_teal",
  "img_footer_compass",
  "img_about_main",
  "chat_widget_src",
  "chat_widget_org",
  "site_name",
  "site_url",
  "brand_wordmark",
  "brand_sub",
  "brand_strapline",
  "company_legal_name",
  "pricing_cta_whatsapp",
] as const;

/* ------------------------------------------------------------------ */
/* Get content (uncached load — see the cache layer below)            */
/* ------------------------------------------------------------------ */

async function loadContentStoreUncached(): Promise<{
  store: SiteContent;
  /** The content_meta counter this store was loaded at, or null when the
   *  counter is unknown (a pre-migration database). */
  version: number | null;
}> {
  const pool = getPool();

  if (!pool) {
    throw databaseNotConfiguredError();
  }

  try {
      const [blogRows] = await pool.query(
      "SELECT * FROM blogs ORDER BY date DESC, id DESC"
    );

    const [careerRows] = await pool.query(
      "SELECT * FROM careers ORDER BY id DESC"
    );

    const [legalRows] = await pool.query(
      "SELECT * FROM legal_pages WHERE slug IN ('privacy', 'terms')"
    );

    const [testimonialRows] = await pool.query(
      "SELECT * FROM testimonials ORDER BY id ASC"
    );

    const [faqRows] = await pool.query(
      "SELECT * FROM faqs ORDER BY id ASC"
    );

    const [settingRows] = await pool.query(
      "SELECT `key`, `value` FROM site_settings WHERE `key` IN ('hero_logo', 'hero_image', 'hero_kicker', 'hero_heading', 'hero_outcome', 'i18n_en', 'about_who_we_are', 'about_founder_photo', 'about_founder_greeting', 'about_founder_role', 'about_founder_help', 'about_founder_highlight', 'about_founder_bridge', 'about_founder_story', 'about_name_title', 'about_name_text', 'about_bridge_text', 'about_steps', 'about_values', 'about_closing_line', 'intro_kicker', 'intro_heading', 'services_kicker', 'services_heading', 'services_more', 'work_heading', 'work_subtext', 'pricing_hero', 'pricing_note_heading', 'pricing_note_text', 'pricing_note_contact', 'contact_address', 'contact_phone', 'contact_email', 'social_facebook', 'social_instagram', 'social_tiktok', 'visible_intro', 'visible_services', 'visible_work', 'visible_process', 'visible_testimonials', 'visible_faqs', 'visible_facebook', 'visible_instagram', 'visible_tiktok', 'img_hero_desktop', 'img_hero_mobile', 'img_logo_light', 'img_logo_teal', 'img_footer_compass', 'img_about_main', 'chat_widget_src', 'chat_widget_org', 'site_name', 'site_url', 'brand_wordmark', 'brand_sub', 'brand_strapline', 'company_legal_name', 'pricing_cta_whatsapp')"
    );

    const [introStatRows] = await pool.query(
      "SELECT * FROM intro_stats ORDER BY sort_order ASC, id ASC"
    );

    const [serviceRows] = await pool.query(
      "SELECT * FROM services ORDER BY sort_order ASC, id ASC"
    );

    const [workRows] = await pool.query(
      "SELECT * FROM works ORDER BY sort_order ASC, id ASC"
    );

    const [pricingPackageRows] = await pool.query(
      "SELECT * FROM pricing_packages ORDER BY sort_order ASC, id ASC"
    );

    const [pricingPlanRows] = await pool.query(
      "SELECT * FROM pricing_plans ORDER BY sort_order ASC, id ASC"
    );

    // Rework tables (Slice B). They may not exist yet on a database that
    // has not run the additive migration in src/data/schema.sql — treat a
    // missing table as empty rather than failing the whole read.
    let clientRows: any[] = [];
    try {
      const [rows] = await pool.query(
        "SELECT * FROM clients ORDER BY sort_order ASC, id ASC"
      );
      clientRows = rows as any[];
    } catch {
      clientRows = [];
    }

    let homeProcessRows: any[] = [];
    try {
      const [rows] = await pool.query(
        "SELECT * FROM home_process_steps ORDER BY sort_order ASC, id ASC"
      );
      homeProcessRows = rows as any[];
    } catch {
      homeProcessRows = [];
    }

    /* CMS-conversion structures (Phase 1 migration). Each read is guarded
       on its own: a database that has not run the migration yet yields
       empty structures, never a failed load. */
    const uiStringRows = await queryOrEmpty(
      pool,
      "SELECT string_key, locale, value, section_group FROM ui_strings"
    );
    /* The img_* media slots include dynamic per-service / per-case keys
       (img_service_<slug>, img_case_<slug>, …) that the fixed settings
       list above cannot name, so they are merged in with their own
       query. Guarded like the other Phase 1 reads. */
    const imgSettingRows = await queryOrEmpty(
      pool,
      "SELECT `key`, `value` FROM site_settings WHERE `key` LIKE 'img\\_%'"
    );
    const serviceTranslationRows = await queryOrEmpty(
      pool,
      "SELECT * FROM service_translations"
    );
    /* SELECT * so the description/items columns (pricing-card-content
     * migration) are read when present and simply absent before it. */
    const pricingPackageTranslationRows = await queryOrEmpty(
      pool,
      "SELECT * FROM pricing_package_translations"
    );
    const pricingPlanTranslationRows = await queryOrEmpty(
      pool,
      "SELECT plan_id, locale, name FROM pricing_plan_translations"
    );
    const pricingFeatureTextRows = await queryOrEmpty(
      pool,
      "SELECT kind, source_key, locale, translated_text FROM pricing_feature_texts"
    );
    const pageSeoRows = await queryOrEmpty(
      pool,
      "SELECT route_key, locale, title, description, og_image FROM page_seo"
    );
    /* Focal points (focal-migration-2026-12-13.sql). Guarded like the
       Phase 1 reads: before the migration the map is empty and every
       image keeps its stylesheet position. */
    const imageFocalRows = await queryOrEmpty(
      pool,
      "SELECT image_path, focal_x, focal_y FROM image_focal"
    );

    // The content_version counter needs its own handling (not queryOrEmpty):
    // the cache layer must distinguish "counter read" from "no counter".
    let loadedVersion: number | null = null;
    try {
      const [rows] = await pool.query(
        "SELECT content_version FROM content_meta WHERE id = 1"
      );
      const row = (rows as any[])[0];
      loadedVersion = row ? Number(row.content_version) || 0 : 0;
    } catch {
      loadedVersion = null;
    }

    const settingMap = new Map<string, string>();
    for (const row of settingRows as any[]) {
      settingMap.set(row.key, row.value ?? "");
    }
    for (const row of imgSettingRows as any[]) {
      const key = String(row.key ?? "");
      if (key) settingMap.set(key, row.value ?? "");
    }

    /* Assemble the Phase 1 structures into their store shapes. */
    const ui: Record<string, Record<string, string>> = { pt: {}, en: {} };
    const uiGroups: Record<string, string> = {};
    for (const row of uiStringRows) {
      const locale = String(row.locale ?? "");
      const key = String(row.string_key ?? "");
      if (!locale || !key) continue;
      (ui[locale] ??= {})[key] = String(row.value ?? "");
      const group = String(row.section_group ?? "");
      if (group && !uiGroups[key]) uiGroups[key] = group;
    }

    const serviceTranslationsById = new Map<
      number,
      Record<string, ServiceTranslation>
    >();
    for (const row of serviceTranslationRows) {
      const serviceId = Number(row.service_id);
      const locale = String(row.locale ?? "");
      if (!serviceId || !locale) continue;
      const byLocale = serviceTranslationsById.get(serviceId) ?? {};
      byLocale[locale] = normalizeServiceTranslation({
        slug: String(row.slug ?? ""),
        label: String(row.label ?? ""),
        pageTitle: String(row.page_title ?? ""),
        summary: String(row.summary ?? ""),
        includesTitle: String(row.includes_title ?? ""),
        includes: parseJsonArray(row.includes),
        processSteps: parseJsonArray(row.process_steps),
        audienceTitle: String(row.audience_title ?? ""),
        audience: parseJsonArray(row.audience),
        audienceNote: String(row.audience_note ?? ""),
        audienceImage: String(row.audience_image ?? ""),
        extras: parseJsonArray(row.extras),
        workStyle: parseJsonArray(row.work_style),
        workImage: String(row.work_image ?? ""),
        fitLine: String(row.fit_line ?? ""),
      });
      serviceTranslationsById.set(serviceId, byLocale);
    }

    const packageTranslationsById = new Map<
      number,
      Record<string, { name: string; description: string; items: string }>
    >();
    for (const row of pricingPackageTranslationRows) {
      const packageId = Number(row.package_id);
      const locale = String(row.locale ?? "");
      if (!packageId || !locale) continue;
      const byLocale = packageTranslationsById.get(packageId) ?? {};
      byLocale[locale] = {
        name: String(row.name ?? ""),
        description: String(row.description ?? ""),
        items: String(row.items ?? ""),
      };
      packageTranslationsById.set(packageId, byLocale);
    }

    const planTranslationsById = new Map<
      number,
      Record<string, { name: string }>
    >();
    for (const row of pricingPlanTranslationRows) {
      const planId = Number(row.plan_id);
      const locale = String(row.locale ?? "");
      if (!planId || !locale) continue;
      const byLocale = planTranslationsById.get(planId) ?? {};
      byLocale[locale] = { name: String(row.name ?? "") };
      planTranslationsById.set(planId, byLocale);
    }

    const pricingFeatureTexts: SiteContent["pricingFeatureTexts"] = {};
    for (const row of pricingFeatureTextRows) {
      const locale = String(row.locale ?? "");
      const kind = String(row.kind ?? "");
      const sourceKey = String(row.source_key ?? "");
      if (!locale || (kind !== "label" && kind !== "value") || !sourceKey) {
        continue;
      }
      const byLocale = (pricingFeatureTexts[locale] ??= { label: {}, value: {} });
      byLocale[kind] = {
        ...byLocale[kind],
        [sourceKey]: String(row.translated_text ?? ""),
      };
    }

    const pageSeo: SiteContent["pageSeo"] = {};
    for (const row of pageSeoRows) {
      const routeKey = String(row.route_key ?? "");
      const locale = String(row.locale ?? "");
      if (!routeKey || (locale !== "pt" && locale !== "en")) continue;
      const entry: PageSeoEntry = {
        title: String(row.title ?? ""),
        description: String(row.description ?? ""),
        ogImage: String(row.og_image ?? ""),
      };
      (pageSeo[routeKey] ??= {})[locale] = entry;
    }

    const siteSettings: Record<string, string> = {};
    for (const key of EXTRA_SETTING_KEYS) {
      siteSettings[key] = settingMap.get(key) ?? "";
    }
    // Every img_* slot present in the table rides along (the dynamic
    // per-service / per-case slots included), so the admin settings
    // editor sees and can round-trip them all.
    for (const [key, value] of settingMap) {
      if (key.startsWith("img_")) siteSettings[key] = value;
    }

    const heroLogo = settingMap.get("hero_logo") ?? "";
    const heroImage = settingMap.get("hero_image") ?? "";

    const introKicker = settingMap.get("intro_kicker") ?? "";
    const introHeading = settingMap.get("intro_heading") ?? "";

    const introStats: IntroStat[] = (introStatRows as any[]).map((row) => ({
      id: String(row.id),
      value: Number(row.stat_value) || 0,
      label: String(row.label ?? ""),
    }));

    const services: ServiceItem[] = (serviceRows as any[]).map((row, i) =>
      normalizeServiceItem(
        {
          id: String(row.id),
          label: String(row.label ?? ""),
          icon: String(row.icon ?? "Code2"),
          slug: String(row.slug ?? ""),
          pageTitle: String(row.page_title ?? ""),
          summary: String(row.summary ?? ""),
          includesTitle: String(row.includes_title ?? ""),
          includes: parseJsonArray(row.includes),
          processSteps: parseJsonArray(row.process_steps),
          audienceTitle: String(row.audience_title ?? ""),
          audience: parseJsonArray(row.audience),
          audienceNote: String(row.audience_note ?? ""),
          audienceImage: String(row.audience_image ?? ""),
          extras: parseJsonArray(row.extras),
          workStyle: parseJsonArray(row.work_style),
          workImage: String(row.work_image ?? ""),
          fitLine: String(row.fit_line ?? ""),
          translations: serviceTranslationsById.get(Number(row.id)),
        },
        i
      )
    );

    const works: WorkItem[] = (workRows as any[]).map((row, i) =>
      normalizeWorkItem(
        {
          id: String(row.id),
          title: String(row.title ?? ""),
          text: String(row.text ?? ""),
          image: String(row.image ?? ""),
          tags: splitCsv(row.tags),
          slug: String(row.slug ?? ""),
          caseProblem: String(row.case_problem ?? ""),
          caseSolution: String(row.case_solution ?? ""),
          caseResults: String(row.case_results ?? ""),
          // Extended case fields (Phase 1 columns). SELECT * yields
          // undefined for them on a pre-migration database, which the
          // normalizer reads as empty — same tolerance as the new tables.
          caseClient: parseJsonArray(row.case_client),
          caseStats: parseJsonArray(row.case_stats),
          caseStatsCaption: String(row.case_stats_caption ?? ""),
          caseBreakImage:
            row.case_break_image != null ? String(row.case_break_image) : "",
          caseDeliverables: parseJsonArray(row.case_deliverables),
          gallery: parseJsonArray(row.gallery),
          serviceSlugs: splitCsv(row.service_slugs),
        },
        i
      )
    );

    const heroKicker = settingMap.get("hero_kicker") ?? "";
    const heroHeading = settingMap.get("hero_heading") ?? "";
    const heroOutcome = settingMap.get("hero_outcome") ?? "";

    let translations = normalizeTranslations(undefined);
    const i18nRaw = settingMap.get("i18n_en");
    if (i18nRaw) {
      try {
        translations = normalizeTranslations({ en: JSON.parse(i18nRaw) });
      } catch {
        translations = normalizeTranslations(undefined);
      }
    }

    const clients = normalizeClients(
      clientRows.map((row) => ({
        id: String(row.id),
        name: String(row.name ?? ""),
        logo: String(row.logo ?? ""),
        url: String(row.url ?? ""),
        caseSlug: String(row.case_slug ?? ""),
      }))
    );

    const about = normalizeAbout({
      whoWeAre: settingMap.get("about_who_we_are") ?? "",
      founderPhoto: settingMap.get("about_founder_photo") ?? "",
      founderGreeting: settingMap.get("about_founder_greeting") ?? "",
      founderRole: settingMap.get("about_founder_role") ?? "",
      founderHelp: settingMap.get("about_founder_help") ?? "",
      founderHighlight: settingMap.get("about_founder_highlight") ?? "",
      founderBridge: settingMap.get("about_founder_bridge") ?? "",
      founderStory: settingMap.get("about_founder_story") ?? "",
      nameTitle: settingMap.get("about_name_title") ?? "",
      nameText: settingMap.get("about_name_text") ?? "",
      bridgeText: settingMap.get("about_bridge_text") ?? "",
      steps: parseJsonArray(settingMap.get("about_steps")),
      values: parseJsonArray(settingMap.get("about_values")),
      closingLine: settingMap.get("about_closing_line") ?? "",
    });

    const homeProcess = normalizeProcessSteps(
      homeProcessRows.map((row) => ({
        title: String(row.title ?? ""),
        text: String(row.text ?? ""),
        // Per-step photo + tint (Phase 1 columns; absent pre-migration).
        ...(row.image ? { image: String(row.image) } : {}),
        ...(row.tint ? { tint: String(row.tint) } : {}),
      }))
    );

    const servicesKicker = settingMap.get("services_kicker")?.trim() || "";
    const servicesHeading = settingMap.get("services_heading")?.trim() || "";
    const servicesMoreRaw = Number(settingMap.get("services_more"));
    const servicesMore = Number.isFinite(servicesMoreRaw)
      ? servicesMoreRaw
      : DEFAULT_SERVICES_MORE;
    const workHeading = settingMap.get("work_heading")?.trim() || "";
    const workSubtext = settingMap.get("work_subtext")?.trim() || "";

    const pricingHero = settingMap.get("pricing_hero")?.trim() || "";
    const pricingNoteHeading =
      settingMap.get("pricing_note_heading")?.trim() || "";
    const pricingNoteText = settingMap.get("pricing_note_text")?.trim() || "";
    const pricingNoteContact =
      settingMap.get("pricing_note_contact")?.trim() || "";

    const contactAddress = settingMap.get("contact_address") ?? "";
    const contactPhone = settingMap.get("contact_phone") ?? "";
    const contactEmail = settingMap.get("contact_email") ?? "";
    const socialFacebook = settingMap.get("social_facebook") ?? "";
    const socialInstagram = settingMap.get("social_instagram") ?? "";
    const socialTiktok = settingMap.get("social_tiktok") ?? "";
    // Only an explicit "0" hides a section — a missing key means visible.
    const sectionVisibility = {
      intro: settingMap.get("visible_intro") !== "0",
      services: settingMap.get("visible_services") !== "0",
      work: settingMap.get("visible_work") !== "0",
      process: settingMap.get("visible_process") !== "0",
      testimonials: settingMap.get("visible_testimonials") !== "0",
      faqs: settingMap.get("visible_faqs") !== "0",
    };
    // Same rule for the footer social icons: only an explicit "0" hides one.
    const socialVisibility = {
      facebook: settingMap.get("visible_facebook") !== "0",
      instagram: settingMap.get("visible_instagram") !== "0",
      tiktok: settingMap.get("visible_tiktok") !== "0",
    };

    let pricingPackages: PricingPackage[] = [];
    if ((pricingPackageRows as any[]).length > 0) {
      const plansByPackage = new Map<number, PricingPackage["plans"]>();
      for (const row of pricingPlanRows as any[]) {
        const pkgId = Number(row.package_id);
        let features: PricingPackage["plans"][number]["features"] = [];
        try {
          const parsed = JSON.parse(String(row.features ?? "[]"));
          if (Array.isArray(parsed)) {
            features = parsed.map((f: any) => ({
              label: String(f?.label ?? ""),
              value: String(f?.value ?? ""),
            }));
          }
        } catch {
          features = [];
        }
        const list = plansByPackage.get(pkgId) ?? [];
        list.push({
          name: String(row.name ?? ""),
          price: String(row.price ?? ""),
          features,
          translations: planTranslationsById.get(Number(row.id)),
        });
        plansByPackage.set(pkgId, list);
      }

      pricingPackages = (pricingPackageRows as any[]).map((row) => ({
        id: String(row.id),
        name: String(row.name ?? ""),
        description: String(row.description ?? ""),
        items: String(row.items ?? ""),
        translations: packageTranslationsById.get(Number(row.id)),
        plans: plansByPackage.get(Number(row.id)) ?? [],
      }));
    }

    const legalMap = new Map<string, LegalPageData>();

    for (const row of legalRows as any[]) {
      const legal = rowToLegal(row);

      if (legal.slug) {
        legalMap.set(legal.slug, legal);
      }
    }

    writeContentHeartbeat(loadedVersion);

    return {
      store: {
      blogs: (blogRows as any[]).map(rowToBlog),

      careers: (careerRows as any[]).map(rowToCareer),

      testimonials: (testimonialRows as any[]).map(rowToTestimonial),

      faqs: (faqRows as any[]).map(rowToFaq),

      heroLogo,
      heroImage,

      heroKicker,
      heroHeading,
      heroOutcome,
      translations,
      clients,
      about,
      homeProcess,

      introKicker,
      introHeading,
      introStats,

      servicesKicker,
      servicesHeading,
      servicesMore,
      services,

      workHeading,
      workSubtext,
      works,

      pricingPackages,

      pricingHero,
      pricingNoteHeading,
      pricingNoteText,
      pricingNoteContact,

      contactAddress,
      contactPhone,
      contactEmail,
      socialFacebook,
      socialInstagram,
      socialTiktok,
      sectionVisibility,
      socialVisibility,

      privacyPolicy:
        legalMap.get("privacy") ?? {
          id: "",
          slug: "privacy",
          title: "",
          content: "",
        },

      terms:
        legalMap.get("terms") ?? {
          id: "",
          slug: "terms",
          title: "",
          content: "",
        },

      ui,
      uiGroups,
      pageSeo,
      pricingFeatureTexts,
      siteSettings,
      imageFocal: normalizeImageFocal(
        Object.fromEntries(
          imageFocalRows.map((row) => [
            String(row.image_path ?? ""),
            { x: Number(row.focal_x), y: Number(row.focal_y) },
          ])
        )
      ),
      contentVersion: loadedVersion ?? 0,
      },
      version: loadedVersion,
    };
  } catch (error) {
    // MySQL is configured but the read failed (database down, bad
    // credentials, a missing core table). Propagate: the cache layer
    // serves the last good store when one exists (degraded mode) and
    // surfaces ContentUnavailableError when it does not — there is no
    // other content source to fall back to.
    throw error;
  }
}

/* ------------------------------------------------------------------ */
/* Content store cache                                                */
/*                                                                    */
/* getContentStore() is called by the Header, the page component and  */
/* the Footer of every render. Two layers keep that cheap:            */
/*                                                                    */
/* 1. React cache() memoises the load within a single request, so     */
/*    one render runs the store load once, not three times.           */
/* 2. A module-level in-memory cache reuses the assembled store       */
/*    across requests for a short TTL (CONTENT_CACHE_TTL_MS, default  */
/*    60s), coalescing concurrent loads into one (single-flight).     */
/*    When the TTL lapses, freshness is decided by ONE cheap query —  */
/*    the content_version counter in content_meta, which every admin  */
/*    save increments: an unchanged version re-serves the cached      */
/*    store, a changed version triggers a full reload. If the         */
/*    version check itself fails (database unreachable) the cached    */
/*    store is served anyway (degraded mode) rather than erroring.    */
/*    A successful admin save clears the cache immediately, so an     */
/*    edit is visible on the very next page view in this process.     */
/* ------------------------------------------------------------------ */

const STORE_CACHE_TTL_MS = (() => {
  const parsed = Number(process.env.CONTENT_CACHE_TTL_MS);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 60_000;
})();

interface StoreCacheEntry {
  store: SiteContent;
  /** content_version the store was loaded at; null when unknown. */
  version: number | null;
  loadedAt: number;
}

let _storeCache: StoreCacheEntry | null = null;
let _storeInflight: Promise<SiteContent> | null = null;
/** Bumped by every invalidation; a load that started before an
 *  invalidation must not repopulate the cache with pre-save data. */
let _storeEpoch = 0;

/** Drops the cached store. Called after every successful content save. */
export function invalidateContentCache(): void {
  _storeEpoch += 1;
  _storeCache = null;
}

type VersionCheck =
  | { kind: "ok"; version: number }
  /** content_meta does not exist yet (pre-migration database). */
  | { kind: "unavailable" }
  /** The counter query failed (e.g. database unreachable). */
  | { kind: "error" };

async function checkContentVersion(): Promise<VersionCheck> {
  const pool = getPool();
  if (!pool) return { kind: "unavailable" };
  try {
    const [rows] = await pool.query(
      "SELECT content_version FROM content_meta WHERE id = 1"
    );
    const row = (rows as any[])[0];
    return { kind: "ok", version: row ? Number(row.content_version) || 0 : 0 };
  } catch (error: any) {
    if (error?.code === "ER_NO_SUCH_TABLE") return { kind: "unavailable" };
    return { kind: "error" };
  }
}

async function loadContentStoreCached(): Promise<SiteContent> {
  if (_storeCache && Date.now() - _storeCache.loadedAt < STORE_CACHE_TTL_MS) {
    return _storeCache.store;
  }
  // Single-flight: concurrent callers share one in-progress load.
  if (_storeInflight) return _storeInflight;

  const epoch = _storeEpoch;
  _storeInflight = (async () => {
    try {
      if (_storeCache) {
        const check = await checkContentVersion();
        if (
          check.kind === "ok" &&
          _storeCache.version !== null &&
          check.version === _storeCache.version
        ) {
          // Nothing was saved since the load: re-serve and renew the TTL.
          _storeCache.loadedAt = Date.now();
          return _storeCache.store;
        }
        if (check.kind === "error") {
          // Degraded mode: the database cannot be reached, so serve the
          // last good store and back off for another TTL instead of
          // hammering a down database on every request.
          _storeCache.loadedAt = Date.now();
          return _storeCache.store;
        }
        // "unavailable" (pre-migration) or the version moved:
        // fall through to a full reload.
      }

      const { store, version } = await loadContentStoreUncached();
      if (epoch === _storeEpoch) {
        _storeCache = { store, version, loadedAt: Date.now() };
      }
      return store;
    } catch (error) {
      // A warm cache beats an error page (degraded mode). With no
      // cache there is nothing legitimate to serve: surface the
      // failure as ContentUnavailableError so callers can answer 503.
      if (_storeCache) return _storeCache.store;
      if (error instanceof ContentUnavailableError) throw error;
      throw new ContentUnavailableError(
        `[db] Content store unavailable: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    } finally {
      _storeInflight = null;
    }
  })();
  return _storeInflight;
}

/**
 * The content store, memoised per request (React cache) and cached across
 * requests (see the cache layer above). This is the only read path the
 * site and the admin API use.
 */
export const getContentStore = cache(
  async (): Promise<SiteContent> => loadContentStoreCached()
);

/**
 * A store read that bypasses both caches (Phase 3 auto-translate): the
 * save path diffs the submitted payload against the store as it exists
 * in the database at THIS moment, never against a possibly stale
 * cached copy.
 */
export async function loadContentStoreFresh(): Promise<SiteContent> {
  const { store } = await loadContentStoreUncached();
  return store;
}

/** The shared MySQL pool (null when the database is not configured).
 *  Used by the translation module for its own two tables; all content
 *  reads/writes still go through getContentStore / saveContentStore. */
export function getDbPool(): any | null {
  return getPool();
}

/* ------------------------------------------------------------------ */
/* Save content                                                       */
/* ------------------------------------------------------------------ */

/* The faqs.icon column arrives with faq-icon-migration-2026-12-09.sql.
 * Until that file runs, saves must keep working exactly as they did
 * before the icon picker existed, so the FAQ insert checks whether the
 * column is there and leaves the icon out when it is not. Probed per
 * save with a short memo — the same pattern as the translation-tables
 * probe in translate.ts — so running the migration takes effect
 * without a restart beyond the memo window. */
let faqIconColumnProbe: { ok: boolean; at: number } | null = null;

async function faqIconColumnAvailable(pool: any): Promise<boolean> {
  if (faqIconColumnProbe && Date.now() - faqIconColumnProbe.at < 30_000) {
    return faqIconColumnProbe.ok;
  }
  let ok = true;
  try {
    await pool.query("SELECT icon FROM faqs LIMIT 1");
  } catch {
    ok = false;
  }
  faqIconColumnProbe = { ok, at: Date.now() };
  return ok;
}

/* The pricing card description/items columns arrive with
 * pricing-card-content-2026-12-13.sql. Same probe pattern: until the
 * file runs, saves write the card title/price exactly as before and
 * simply leave the new text out. */
let pricingCardColumnsProbe: { ok: boolean; at: number } | null = null;

async function pricingCardColumnsAvailable(pool: any): Promise<boolean> {
  if (
    pricingCardColumnsProbe &&
    Date.now() - pricingCardColumnsProbe.at < 30_000
  ) {
    return pricingCardColumnsProbe.ok;
  }
  let ok = true;
  try {
    await pool.query(
      "SELECT description, items FROM pricing_packages LIMIT 1"
    );
    await pool.query(
      "SELECT description, items FROM pricing_package_translations LIMIT 1"
    );
  } catch {
    ok = false;
  }
  pricingCardColumnsProbe = { ok, at: Date.now() };
  return ok;
}

export async function saveContentStore(
  content: SiteContent
): Promise<void> {
  // Validate + normalize the admin-editable branding fields (footer contact,
  // social links, section visibility) before anything is persisted.
  // Throws ValidationError on bad input.
  validateAndNormalizeBranding(content);

  const pool = getPool();

  if (!pool) {
    throw databaseNotConfiguredError();
  }

  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    /* -------------------------------------------------------------- */
    /* Blogs                                                           */
    /* -------------------------------------------------------------- */

    const existing = (
      await conn.query(
        "SELECT id, slug FROM blogs"
      )
    )[0] as any[];

    const existingMap = new Map(
      existing.map((row) => [
        row.slug,
        row.id,
      ])
    );

    for (const blog of content.blogs) {
      if (existingMap.has(blog.slug)) {
        await conn.query(
          `
          UPDATE blogs
          SET
            title = ?,
            excerpt = ?,
            date = ?,
            image = ?,
            content = ?,
            lang = ?
          WHERE slug = ?
          `,
          [
            blog.title,
            blog.excerpt,
            blog.date || null,
            blog.image || null,
            blog.content,
            blog.lang === "pt" ? "pt" : "en",
            blog.slug,
          ]
        );
      } else {
        await conn.query(
          `
          INSERT INTO blogs
          (slug, title, excerpt, date, image, content, lang)
          VALUES (?, ?, ?, ?, ?, ?, ?)
          `,
          [
            blog.slug,
            blog.title,
            blog.excerpt,
            blog.date || null,
            blog.image || null,
            blog.content,
            blog.lang === "pt" ? "pt" : "en",
          ]
        );
      }
    }

    /* Delete blogs removed from the CMS */

    const storeSlugs = new Set(
      content.blogs.map(
        (blog) => blog.slug
      )
    );

    for (const row of existing) {
      if (!storeSlugs.has(row.slug)) {
        await conn.query(
          "DELETE FROM blogs WHERE id = ?",
          [row.id]
        );
      }
    }

    /* -------------------------------------------------------------- */
    /* Careers                                                        */
    /* -------------------------------------------------------------- */

    await conn.query(
      "DELETE FROM careers"
    );

    for (const career of content.careers) {
      await conn.query(
        `
        INSERT INTO careers
        (title, location, type, description)
        VALUES (?, ?, ?, ?)
        `,
        [
          career.title,
          career.location,
          career.type,
          career.description,
        ]
      );
    }

    /* -------------------------------------------------------------- */
    /* Legal pages                                                    */
    /* -------------------------------------------------------------- */

    const legalPages: LegalPageData[] = [
      content.privacyPolicy,
      content.terms,
    ];

    for (const legal of legalPages) {
      if (!legal.slug) {
        continue;
      }

      await conn.query(
        `
        UPDATE legal_pages
        SET
          title = ?,
          content = ?
        WHERE slug = ?
        `,
        [
          legal.title,
          legal.content,
          legal.slug,
        ]
      );
    }

    /* -------------------------------------------------------------- */
    /* Testimonials                                                   */
    /* -------------------------------------------------------------- */

    await conn.query("DELETE FROM testimonials");

    for (const t of content.testimonials ?? []) {
      await conn.query(
        `
        INSERT INTO testimonials
        (quote, name, role, company, image)
        VALUES (?, ?, ?, ?, ?)
        `,
        [t.quote, t.name, t.role, t.company || "", t.image || null]
      );
    }

    /* -------------------------------------------------------------- */
    /* FAQs                                                           */
    /* -------------------------------------------------------------- */

    await conn.query("DELETE FROM faqs");

    const saveFaqIcon = await faqIconColumnAvailable(pool);

    for (const f of content.faqs ?? []) {
      if (saveFaqIcon) {
        await conn.query(
          `
        INSERT INTO faqs
        (question, answer, icon)
        VALUES (?, ?, ?)
        `,
          [f.question, f.answer, f.icon || ""]
        );
      } else {
        await conn.query(
          `
        INSERT INTO faqs
        (question, answer)
        VALUES (?, ?)
        `,
          [f.question, f.answer]
        );
      }
    }

    /* -------------------------------------------------------------- */
    /* Site settings (hero logo & hero image)                         */
    /* -------------------------------------------------------------- */

    const settings: Array<[string, string]> = [
      ["hero_logo", content.heroLogo || ""],
      ["hero_image", content.heroImage || ""],
      ["hero_kicker", content.heroKicker || ""],
      ["hero_heading", content.heroHeading || ""],
      ["hero_outcome", content.heroOutcome || ""],
      ["i18n_en", JSON.stringify(content.translations?.en ?? {})],
      ["about_who_we_are", content.about?.whoWeAre || ""],
      ["about_founder_photo", content.about?.founderPhoto || ""],
      ["about_founder_greeting", content.about?.founderGreeting || ""],
      ["about_founder_role", content.about?.founderRole || ""],
      ["about_founder_help", content.about?.founderHelp || ""],
      ["about_founder_highlight", content.about?.founderHighlight || ""],
      ["about_founder_bridge", content.about?.founderBridge || ""],
      ["about_founder_story", content.about?.founderStory || ""],
      ["about_name_title", content.about?.nameTitle || ""],
      ["about_name_text", content.about?.nameText || ""],
      ["about_bridge_text", content.about?.bridgeText || ""],
      ["about_steps", JSON.stringify(content.about?.steps ?? [])],
      ["about_values", JSON.stringify(content.about?.values ?? [])],
      ["about_closing_line", content.about?.closingLine || ""],
      ["intro_kicker", content.introKicker || ""],
      ["intro_heading", content.introHeading || ""],
      ["services_kicker", content.servicesKicker || ""],
      ["services_heading", content.servicesHeading || ""],
      ["services_more", String(content.servicesMore ?? 4)],
      ["work_heading", content.workHeading || ""],
      ["work_subtext", content.workSubtext || ""],
      ["pricing_hero", content.pricingHero || ""],
      ["pricing_note_heading", content.pricingNoteHeading || ""],
      ["pricing_note_text", content.pricingNoteText || ""],
      ["pricing_note_contact", content.pricingNoteContact || ""],
      ["contact_address", content.contactAddress || ""],
      ["contact_phone", content.contactPhone || ""],
      ["contact_email", content.contactEmail || ""],
      ["social_facebook", content.socialFacebook || ""],
      ["social_instagram", content.socialInstagram || ""],
      ["social_tiktok", content.socialTiktok || ""],
      ["visible_intro", content.sectionVisibility.intro ? "1" : "0"],
      ["visible_services", content.sectionVisibility.services ? "1" : "0"],
      ["visible_work", content.sectionVisibility.work ? "1" : "0"],
      ["visible_process", content.sectionVisibility.process ? "1" : "0"],
      ["visible_testimonials", content.sectionVisibility.testimonials ? "1" : "0"],
      ["visible_faqs", content.sectionVisibility.faqs ? "1" : "0"],
      ["visible_facebook", content.socialVisibility.facebook ? "1" : "0"],
      ["visible_instagram", content.socialVisibility.instagram ? "1" : "0"],
      ["visible_tiktok", content.socialVisibility.tiktok ? "1" : "0"],
    ];

    /* Phase 4: the extra site_settings keys (the img_* media slots, the
       chat widget configuration and the brand/site identity values) ride
       in the same upsert, taken from the payload's siteSettings map —
       the fixed EXTRA_SETTING_KEYS always, plus every img_* slot the
       payload carries (the dynamic per-service / per-case slots
       included). Skipped entirely when the payload has no siteSettings
       object (an older client), so a save can never blank them out. */
    if (content.siteSettings && typeof content.siteSettings === "object") {
      for (const key of EXTRA_SETTING_KEYS) {
        settings.push([key, String(content.siteSettings[key] ?? "")]);
      }
      for (const [key, value] of Object.entries(content.siteSettings)) {
        if (key.startsWith("img_")) {
          settings.push([key, String(value ?? "")]);
        }
      }
    }

    for (const [key, value] of settings) {
      await conn.query(
        `
      INSERT INTO site_settings (`+"`key`"+`, `+"`value`"+`)
      VALUES (?, ?)
      ON DUPLICATE KEY UPDATE `+"`value`"+` = ?
      `,
        [key, value, value]
      );
    }

    /* -------------------------------------------------------------- */
    /* Intro stats                                                    */
    /* -------------------------------------------------------------- */

    await conn.query("DELETE FROM intro_stats");
    for (let i = 0; i < content.introStats.length; i++) {
      const stat = content.introStats[i];
      await conn.query(
        "INSERT INTO intro_stats (stat_value, label, sort_order) VALUES (?, ?, ?)",
        [Number(stat.value) || 0, String(stat.label ?? ""), i]
      );
    }

    /* -------------------------------------------------------------- */
    /* Services                                                       */
    /* -------------------------------------------------------------- */

    /* Per-locale service copy lives in service_translations, keyed by
       service id — and the services table is fully replaced below, so the
       ids change. Capture the stored translations keyed by service slug
       first; after the re-insert they are written back against the new
       ids (the payload's own `translations` win when present). Guarded:
       the table may not exist on a pre-migration database. */
    const storedServiceTranslations = new Map<
      string,
      Record<string, ServiceTranslation>
    >();
    try {
      const [rows] = await conn.query(
        "SELECT s.slug AS svc_slug, t.* FROM service_translations t JOIN services s ON s.id = t.service_id"
      );
      for (const row of rows as any[]) {
        const slug = String(row.svc_slug ?? "");
        const locale = String(row.locale ?? "");
        if (!slug || !locale) continue;
        const byLocale = storedServiceTranslations.get(slug) ?? {};
        byLocale[locale] = normalizeServiceTranslation({
          slug: String(row.slug ?? ""),
          label: String(row.label ?? ""),
          pageTitle: String(row.page_title ?? ""),
          summary: String(row.summary ?? ""),
          includesTitle: String(row.includes_title ?? ""),
          includes: parseJsonArray(row.includes),
          processSteps: parseJsonArray(row.process_steps),
          audienceTitle: String(row.audience_title ?? ""),
          audience: parseJsonArray(row.audience),
          audienceNote: String(row.audience_note ?? ""),
          audienceImage: String(row.audience_image ?? ""),
          extras: parseJsonArray(row.extras),
          workStyle: parseJsonArray(row.work_style),
          workImage: String(row.work_image ?? ""),
          fitLine: String(row.fit_line ?? ""),
        });
        storedServiceTranslations.set(slug, byLocale);
      }
    } catch (error) {
      console.warn(
        "[db] service_translations unavailable, skipping translation capture:",
        error
      );
    }

    await conn.query("DELETE FROM services");
    const newServiceIds: number[] = [];
    for (let i = 0; i < content.services.length; i++) {
      const srv = content.services[i];
      const [srvResult]: any = await conn.query(
        "INSERT INTO services (label, icon, slug, page_title, summary, includes_title, includes, process_steps, audience_title, audience, audience_note, audience_image, extras, work_style, work_image, fit_line, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [
          String(srv.label ?? ""),
          String(srv.icon ?? "Code2"),
          String(srv.slug ?? ""),
          String(srv.pageTitle ?? ""),
          String(srv.summary ?? ""),
          String(srv.includesTitle ?? ""),
          JSON.stringify(srv.includes ?? []),
          JSON.stringify(srv.processSteps ?? []),
          String(srv.audienceTitle ?? ""),
          JSON.stringify(srv.audience ?? []),
          String(srv.audienceNote ?? ""),
          String(srv.audienceImage ?? ""),
          JSON.stringify(srv.extras ?? []),
          JSON.stringify(srv.workStyle ?? []),
          String(srv.workImage ?? ""),
          String(srv.fitLine ?? ""),
          i,
        ]
      );
      newServiceIds.push(Number(srvResult?.insertId) || 0);
    }

    /* Write the translations back against the new service ids. */
    if (
      storedServiceTranslations.size > 0 ||
      content.services.some((srv) => srv.translations)
    ) {
      try {
        await conn.query("DELETE FROM service_translations");
        for (let i = 0; i < content.services.length; i++) {
          const srv = content.services[i];
          const serviceId = newServiceIds[i];
          if (!serviceId) continue;
          const byLocale =
            srv.translations ??
            storedServiceTranslations.get(String(srv.slug ?? ""));
          if (!byLocale) continue;
          for (const [locale, tr] of Object.entries(byLocale)) {
            await conn.query(
              "INSERT INTO service_translations (service_id, locale, slug, label, page_title, summary, includes_title, includes, process_steps, audience_title, audience, audience_note, audience_image, extras, work_style, work_image, fit_line) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
              [
                serviceId,
                locale,
                String(tr.slug ?? ""),
                String(tr.label ?? ""),
                String(tr.pageTitle ?? ""),
                String(tr.summary ?? ""),
                String(tr.includesTitle ?? ""),
                JSON.stringify(tr.includes ?? []),
                JSON.stringify(tr.processSteps ?? []),
                String(tr.audienceTitle ?? ""),
                JSON.stringify(tr.audience ?? []),
                String(tr.audienceNote ?? ""),
                String(tr.audienceImage ?? ""),
                JSON.stringify(tr.extras ?? []),
                JSON.stringify(tr.workStyle ?? []),
                String(tr.workImage ?? ""),
                String(tr.fitLine ?? ""),
              ]
            );
          }
        }
      } catch (error) {
        console.warn(
          "[db] service_translations unavailable, skipping translation save:",
          error
        );
      }
    }

    /* -------------------------------------------------------------- */
    /* Works                                                          */
    /* -------------------------------------------------------------- */

    await conn.query("DELETE FROM works");
    for (let i = 0; i < content.works.length; i++) {
      const work = content.works[i];
      const [workResult]: any = await conn.query(
        "INSERT INTO works (title, `text`, image, tags, slug, case_problem, case_solution, case_results, gallery, service_slugs, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [
          String(work.title ?? ""),
          String(work.text ?? ""),
          String(work.image ?? ""),
          (work.tags ?? []).map((t) => String(t).trim()).filter(Boolean).join(","),
          String(work.slug ?? ""),
          String(work.caseProblem ?? ""),
          String(work.caseSolution ?? ""),
          String(work.caseResults ?? ""),
          JSON.stringify(work.gallery ?? []),
          (work.serviceSlugs ?? []).map((t) => String(t).trim()).filter(Boolean).join(","),
          i,
        ]
      );
      /* The extended case fields live in their own columns (Phase 1) that
         a pre-migration database does not have, so they are written with
         a separate guarded UPDATE instead of joining the INSERT above —
         a missing column must not fail the whole save. */
      const newWorkId = Number(workResult?.insertId) || 0;
      const hasExtendedCase =
        (work.caseClient?.length ?? 0) > 0 ||
        (work.caseStats?.length ?? 0) > 0 ||
        Boolean(work.caseStatsCaption) ||
        Boolean(work.caseBreakImage) ||
        (work.caseDeliverables?.length ?? 0) > 0;
      if (newWorkId && hasExtendedCase) {
        try {
          await conn.query(
            "UPDATE works SET case_client = ?, case_stats = ?, case_stats_caption = ?, case_break_image = ?, case_deliverables = ? WHERE id = ?",
            [
              JSON.stringify(work.caseClient ?? []),
              JSON.stringify(work.caseStats ?? []),
              String(work.caseStatsCaption ?? ""),
              work.caseBreakImage ? String(work.caseBreakImage) : null,
              JSON.stringify(work.caseDeliverables ?? []),
              newWorkId,
            ]
          );
        } catch (error) {
          console.warn(
            "[db] works extended columns unavailable, skipping extended case save:",
            error
          );
        }
      }
    }

    /* -------------------------------------------------------------- */
    /* Clients (logo strip) + home process steps — rework tables.     */
    /* Guarded: on a database that has not run the additive schema    */
    /* migration yet these tables may not exist; skipping the writes  */
    /* keeps the rest of the save working.                            */
    /* -------------------------------------------------------------- */

    try {
      await conn.query("DELETE FROM clients");
      const clients = content.clients ?? [];
      for (let i = 0; i < clients.length; i++) {
        const client = clients[i];
        await conn.query(
          "INSERT INTO clients (name, logo, url, case_slug, sort_order) VALUES (?, ?, ?, ?, ?)",
          [
            String(client.name ?? ""),
            String(client.logo ?? ""),
            client.url ? String(client.url) : null,
            client.caseSlug ? String(client.caseSlug) : null,
            i,
          ]
        );
      }
    } catch (error) {
      console.warn("[db] clients table unavailable, skipping client save:", error);
    }

    try {
      await conn.query("DELETE FROM home_process_steps");
      const steps = content.homeProcess ?? [];
      for (let i = 0; i < steps.length; i++) {
        const [stepResult]: any = await conn.query(
          "INSERT INTO home_process_steps (title, `text`, sort_order) VALUES (?, ?, ?)",
          [String(steps[i].title ?? ""), String(steps[i].text ?? ""), i]
        );
        /* Per-step photo + tint (Phase 1 columns) ride in a guarded
           UPDATE, like the works extended fields: a pre-migration
           database without the columns keeps saving the base fields. */
        const stepId = Number(stepResult?.insertId) || 0;
        if (stepId && (steps[i].image || steps[i].tint)) {
          try {
            await conn.query(
              "UPDATE home_process_steps SET image = ?, tint = ? WHERE id = ?",
              [String(steps[i].image ?? ""), String(steps[i].tint ?? ""), stepId]
            );
          } catch (error) {
            console.warn(
              "[db] home_process_steps image/tint columns unavailable, skipping:",
              error
            );
          }
        }
      }
    } catch (error) {
      console.warn("[db] home_process_steps table unavailable, skipping save:", error);
    }

    /* -------------------------------------------------------------- */
    /* Pricing packages & plans                                       */
    /* -------------------------------------------------------------- */

    /* Package/plan translations are keyed by row id and the pricing
       tables are fully replaced below, so capture them first — packages
       by stored name, plans by package name + position — and write them
       back against the new ids (payload values win when present).
       Guarded: the tables may not exist on a pre-migration database. */
    const pricingCardColumns = await pricingCardColumnsAvailable(pool);
    const storedPackageTranslations = new Map<
      string,
      Record<string, { name: string; description: string; items: string }>
    >();
    const storedPlanTranslations = new Map<
      string,
      Record<string, { name: string }>
    >();
    try {
      const [pkgRows] = await conn.query(
        pricingCardColumns
          ? "SELECT pk.name AS pkg_name, t.locale, t.name, t.description, t.items FROM pricing_package_translations t JOIN pricing_packages pk ON pk.id = t.package_id"
          : "SELECT pk.name AS pkg_name, t.locale, t.name FROM pricing_package_translations t JOIN pricing_packages pk ON pk.id = t.package_id"
      );
      for (const row of pkgRows as any[]) {
        const byLocale =
          storedPackageTranslations.get(String(row.pkg_name ?? "")) ?? {};
        byLocale[String(row.locale ?? "")] = {
          name: String(row.name ?? ""),
          description: String(row.description ?? ""),
          items: String(row.items ?? ""),
        };
        storedPackageTranslations.set(String(row.pkg_name ?? ""), byLocale);
      }
      const [planRows] = await conn.query(
        "SELECT pk.name AS pkg_name, pl.sort_order AS plan_order, t.locale, t.name FROM pricing_plan_translations t JOIN pricing_plans pl ON pl.id = t.plan_id JOIN pricing_packages pk ON pk.id = pl.package_id"
      );
      for (const row of planRows as any[]) {
        const key = `${String(row.pkg_name ?? "")}#${Number(row.plan_order) || 0}`;
        const byLocale = storedPlanTranslations.get(key) ?? {};
        byLocale[String(row.locale ?? "")] = { name: String(row.name ?? "") };
        storedPlanTranslations.set(key, byLocale);
      }
    } catch (error) {
      console.warn(
        "[db] pricing translation tables unavailable, skipping translation capture:",
        error
      );
    }

    await conn.query("DELETE FROM pricing_plans");
    await conn.query("DELETE FROM pricing_packages");
    const newPackageIds: number[] = [];
    const newPlanIds: number[][] = [];
    for (let i = 0; i < content.pricingPackages.length; i++) {
      const pkg = content.pricingPackages[i];
      const [pkgResult]: any = pricingCardColumns
        ? await conn.query(
            "INSERT INTO pricing_packages (name, description, items, sort_order) VALUES (?, ?, ?, ?)",
            [
              String(pkg.name ?? ""),
              String(pkg.description ?? ""),
              String(pkg.items ?? ""),
              i,
            ]
          )
        : await conn.query(
            "INSERT INTO pricing_packages (name, sort_order) VALUES (?, ?)",
            [String(pkg.name ?? ""), i]
          );
      const packageId = Number(pkgResult?.insertId) || 0;
      newPackageIds.push(packageId);
      newPlanIds.push([]);
      for (let j = 0; j < pkg.plans.length; j++) {
        const pl = pkg.plans[j];
        const [planResult]: any = await conn.query(
          "INSERT INTO pricing_plans (package_id, name, price, features, sort_order) VALUES (?, ?, ?, ?, ?)",
          [
            packageId,
            String(pl.name ?? ""),
            String(pl.price ?? ""),
            JSON.stringify(pl.features ?? []),
            j,
          ]
        );
        newPlanIds[i].push(Number(planResult?.insertId) || 0);
      }
    }

    /* Write the pricing translations back against the new ids. */
    if (
      storedPackageTranslations.size > 0 ||
      storedPlanTranslations.size > 0 ||
      content.pricingPackages.some(
        (pkg) => pkg.translations || pkg.plans.some((pl) => pl.translations)
      )
    ) {
      try {
        await conn.query("DELETE FROM pricing_package_translations");
        await conn.query("DELETE FROM pricing_plan_translations");
        for (let i = 0; i < content.pricingPackages.length; i++) {
          const pkg = content.pricingPackages[i];
          const packageId = newPackageIds[i];
          if (!packageId) continue;
          const pkgByLocale =
            pkg.translations ??
            storedPackageTranslations.get(String(pkg.name ?? ""));
          if (pkgByLocale) {
            for (const [locale, tr] of Object.entries(pkgByLocale)) {
              if (pricingCardColumns) {
                await conn.query(
                  "INSERT INTO pricing_package_translations (package_id, locale, name, description, items) VALUES (?, ?, ?, ?, ?)",
                  [
                    packageId,
                    locale,
                    String(tr.name ?? ""),
                    String(tr.description ?? ""),
                    String(tr.items ?? ""),
                  ]
                );
              } else {
                await conn.query(
                  "INSERT INTO pricing_package_translations (package_id, locale, name) VALUES (?, ?, ?)",
                  [packageId, locale, String(tr.name ?? "")]
                );
              }
            }
          }
          for (let j = 0; j < pkg.plans.length; j++) {
            const planId = newPlanIds[i]?.[j];
            if (!planId) continue;
            const planByLocale =
              pkg.plans[j].translations ??
              storedPlanTranslations.get(`${String(pkg.name ?? "")}#${j}`);
            if (!planByLocale) continue;
            for (const [locale, tr] of Object.entries(planByLocale)) {
              await conn.query(
                "INSERT INTO pricing_plan_translations (plan_id, locale, name) VALUES (?, ?, ?)",
                [planId, locale, String(tr.name ?? "")]
              );
            }
          }
        }
      } catch (error) {
        console.warn(
          "[db] pricing translation tables unavailable, skipping translation save:",
          error
        );
      }
    }

    /* -------------------------------------------------------------- */
    /* UI strings, page SEO, pricing feature texts (Phase 4)          */
    /*                                                                */
    /* These Phase 1 tables are edited from the admin panel and the   */
    /* save must write them back — full replace from the payload,     */
    /* like the other CMS tables. Each write is guarded on its own:   */
    /* a pre-migration database (tables missing) skips with a         */
    /* warning, and an empty payload structure skips too, so a save   */
    /* from a client that never loaded these structures can never     */
    /* wipe them.                                                     */
    /* -------------------------------------------------------------- */

    const uiLocales = Object.entries(content.ui ?? {}).filter(
      ([, dict]) => dict && Object.keys(dict).length > 0
    );
    if (uiLocales.length > 0) {
      try {
        await conn.query("DELETE FROM ui_strings");
        for (const [locale, dict] of uiLocales) {
          for (const [key, value] of Object.entries(dict)) {
            await conn.query(
              "INSERT INTO ui_strings (string_key, locale, value, section_group) VALUES (?, ?, ?, ?)",
              [
                key,
                locale,
                String(value ?? ""),
                String(content.uiGroups?.[key] ?? ""),
              ]
            );
          }
        }
      } catch (error) {
        console.warn(
          "[db] ui_strings unavailable, skipping UI text save:",
          error
        );
      }
    }

    const pageSeoEntries = Object.entries(content.pageSeo ?? {}).filter(
      ([, byLocale]) => byLocale && (byLocale.pt || byLocale.en)
    );
    if (pageSeoEntries.length > 0) {
      try {
        await conn.query("DELETE FROM page_seo");
        for (const [routeKey, byLocale] of pageSeoEntries) {
          for (const locale of ["pt", "en"] as const) {
            const entry = byLocale[locale];
            if (!entry) continue;
            await conn.query(
              "INSERT INTO page_seo (route_key, locale, title, description, og_image) VALUES (?, ?, ?, ?, ?)",
              [
                routeKey,
                locale,
                String(entry.title ?? ""),
                String(entry.description ?? ""),
                entry.ogImage ? String(entry.ogImage) : null,
              ]
            );
          }
        }
      } catch (error) {
        console.warn(
          "[db] page_seo unavailable, skipping page SEO save:",
          error
        );
      }
    }

    const featureTextLocales = Object.entries(
      content.pricingFeatureTexts ?? {}
    ).filter(
      ([, groups]) =>
        groups &&
        (Object.keys(groups.label ?? {}).length > 0 ||
          Object.keys(groups.value ?? {}).length > 0)
    );
    if (featureTextLocales.length > 0) {
      try {
        /* source_text (the canonical stored English text) is not part of
           the store shape — capture it before the replace and write it
           back, so the round-trip does not lose it. */
        const storedSourceText = new Map<string, string>();
        const [ftRows] = await conn.query(
          "SELECT kind, source_key, locale, source_text FROM pricing_feature_texts"
        );
        for (const row of ftRows as any[]) {
          storedSourceText.set(
            `${String(row.kind)}|${String(row.source_key)}|${String(row.locale)}`,
            String(row.source_text ?? "")
          );
        }
        await conn.query("DELETE FROM pricing_feature_texts");
        for (const [locale, groups] of featureTextLocales) {
          for (const kind of ["label", "value"] as const) {
            for (const [sourceKey, text] of Object.entries(
              groups[kind] ?? {}
            )) {
              await conn.query(
                "INSERT INTO pricing_feature_texts (kind, source_key, locale, source_text, translated_text) VALUES (?, ?, ?, ?, ?)",
                [
                  kind,
                  sourceKey,
                  locale,
                  storedSourceText.get(`${kind}|${sourceKey}|${locale}`) ??
                    sourceKey,
                  String(text ?? ""),
                ]
              );
            }
          }
        }
      } catch (error) {
        console.warn(
          "[db] pricing_feature_texts unavailable, skipping feature text save:",
          error
        );
      }
    }

    /* Focal points (image_focal, focal-migration-2026-12-13.sql).
       Full replace of the validated map, guarded like the other
       migration-window tables: before the migration runs the save
       simply skips focal points and never fails. A payload without
       the field (older client) leaves stored rows untouched. */
    if (content.imageFocal && typeof content.imageFocal === "object") {
      // Probe first (faq-icon pattern): a missing table skips cleanly,
      // while a real write error after the probe rolls the save back
      // instead of committing a half-replaced map.
      let focalTableReady = true;
      try {
        await conn.query("SELECT image_path FROM image_focal LIMIT 1");
      } catch {
        focalTableReady = false;
        console.warn("[db] image_focal unavailable, skipping focal save");
      }
      if (focalTableReady) {
        const focal: ImageFocalMap = normalizeImageFocal(content.imageFocal);
        await conn.query("DELETE FROM image_focal");
        for (const [imagePath, point] of Object.entries(focal)) {
          if (imagePath.length > 500) continue;
          await conn.query(
            "INSERT INTO image_focal (image_path, focal_x, focal_y) VALUES (?, ?, ?)",
            [imagePath, point.x, point.y]
          );
        }
      }
    }

    /* Bump the content version inside the same transaction: the Phase 2
       cache revalidates against this counter, so any reader in any
       process can tell the store changed without a full reload. Guarded:
       content_meta may not exist on a pre-migration database. */
    try {
      await conn.query(
        "INSERT INTO content_meta (id, content_version) VALUES (1, 1) ON DUPLICATE KEY UPDATE content_version = content_version + 1"
      );
    } catch (error) {
      console.warn("[db] content_meta unavailable, skipping version bump:", error);
    }

    await conn.commit();

    // The save is durable: drop this process's cached store so the next
    // page view renders the edit immediately, and refresh the
    // availability heartbeat (this process demonstrably holds content).
    invalidateContentCache();
    writeContentHeartbeat(null);
  } catch (error) {
    await conn.rollback();

    console.error(
      "[db] Failed to save content:",
      error
    );

    throw error;
  } finally {
    conn.release();
  }
}

/* ------------------------------------------------------------------ */
/* Pricing "?" repair                                                 */
/* ------------------------------------------------------------------ */

export interface PricingRepairSummary {
  /** Stored "?" values replaced with the canonical value. */
  fixedSymbols: number;
  /** Plans in which at least one value was replaced. */
  fixedPlans: number;
  /** Stored plan ids skipped: no canonical entry could be identified
   *  for the plan (by seed id or by position), or its names / feature
   *  labels no longer match the canonical entry — i.e. the plan was
   *  edited after the seed. */
  skippedPlans: number[];
  /** Plans that matched the canonical structure and needed no change. */
  unchangedPlans: number;
}

/**
 * Repairs the seed-time character damage in pricing_plans.features:
 * values that were ✅ / ❌ (or another non-ASCII character) in the
 * canonical seed but came back from a non-UTF-8 import as "?".
 *
 * Identifying the canonical entry for a stored plan takes two paths,
 * because the save path rewrites the pricing tables with fresh ids on
 * every save: while a database still carries the seed ids, the entry
 * is found by id + package_id; after any save, it is found by package
 * + plan position (sort_order) instead. Either way the match is only
 * accepted when the package name, the plan name and every feature
 * label line up with the canonical entry exactly — a plan the admin
 * has renamed, restructured or re-labelled since the seed never
 * matches and is reported as skipped.
 *
 * For a matched plan, each stored value that is exactly "?" is
 * replaced with the canonical value at that position; every other
 * stored value is left untouched, whatever it is, so any value the
 * admin has set since the seed survives. Only plans that actually
 * changed are written, with a targeted UPDATE per plan (never the
 * full-store replace the save path uses), followed by the standard
 * version bump + cache invalidation.
 */
export async function repairPricingSymbols(): Promise<PricingRepairSummary> {
  const pool = getPool();

  if (!pool) {
    throw databaseNotConfiguredError();
  }

  const canonicalById = new Map(
    CANONICAL_PRICING_PLANS.map((plan) => [
      `${plan.id}:${plan.packageId}`,
      plan,
    ])
  );
  const canonicalByPosition = new Map(
    CANONICAL_PRICING_PLANS.map((plan) => [
      `${plan.packageIndex}:${plan.planIndex}`,
      plan,
    ])
  );

  const summary: PricingRepairSummary = {
    fixedSymbols: 0,
    fixedPlans: 0,
    skippedPlans: [],
    unchangedPlans: 0,
  };

  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [packageRows] = await conn.query(
      "SELECT id, name, sort_order FROM pricing_packages"
    );
    const packageById = new Map<number, { name: string; sortOrder: number }>();
    for (const row of packageRows as any[]) {
      packageById.set(Number(row.id), {
        name: String(row.name ?? ""),
        sortOrder: Number(row.sort_order) || 0,
      });
    }

    const [planRows] = await conn.query(
      "SELECT id, package_id, name, sort_order, features FROM pricing_plans ORDER BY id ASC"
    );

    for (const row of planRows as any[]) {
      const id = Number(row.id);
      const storedPackage = packageById.get(Number(row.package_id));

      let stored: { label: string; value: string }[] | null = null;
      try {
        const parsed = JSON.parse(String(row.features ?? "[]"));
        if (Array.isArray(parsed)) {
          stored = parsed.map((f: any) => ({
            label: String(f?.label ?? ""),
            value: String(f?.value ?? ""),
          }));
        }
      } catch {
        stored = null;
      }

      /* Candidate canonical entry: seed ids first, position second.
         Both candidates must still pass the full identity + structure
         check below before anything is written. */
      const candidates = [
        canonicalById.get(`${id}:${Number(row.package_id)}`),
        storedPackage
          ? canonicalByPosition.get(
              `${storedPackage.sortOrder}:${Number(row.sort_order) || 0}`
            )
          : undefined,
      ];
      const canonical = candidates.find(
        (entry) =>
          entry !== undefined &&
          storedPackage !== undefined &&
          entry.packageName === storedPackage.name &&
          entry.name === String(row.name ?? "") &&
          stored !== null &&
          stored.length === entry.features.length &&
          stored.every(
            (feature, i) => feature.label === entry.features[i].label
          )
      );

      if (!canonical || !stored) {
        summary.skippedPlans.push(id);
        continue;
      }

      let replacements = 0;
      const repaired = stored.map((feature, i) => {
        if (feature.value === "?") {
          replacements += 1;
          return { label: feature.label, value: canonical.features[i].value };
        }
        return feature;
      });

      if (replacements === 0) {
        summary.unchangedPlans += 1;
        continue;
      }

      await conn.query("UPDATE pricing_plans SET features = ? WHERE id = ?", [
        JSON.stringify(repaired),
        id,
      ]);
      summary.fixedSymbols += replacements;
      summary.fixedPlans += 1;
    }

    if (summary.fixedPlans > 0) {
      /* Same version bump as the save path (guarded: content_meta may
         not exist on a pre-migration database). */
      try {
        await conn.query(
          "INSERT INTO content_meta (id, content_version) VALUES (1, 1) ON DUPLICATE KEY UPDATE content_version = content_version + 1"
        );
      } catch (error) {
        console.warn(
          "[db] content_meta unavailable, skipping version bump:",
          error
        );
      }
    }

    await conn.commit();

    if (summary.fixedPlans > 0) {
      invalidateContentCache();
      writeContentHeartbeat(null);
    }

    return summary;
  } catch (error) {
    await conn.rollback();
    console.error("[db] Failed to repair pricing symbols:", error);
    throw error;
  } finally {
    conn.release();
  }
}

/* ------------------------------------------------------------------ */
/* Backend information                                                */
/* ------------------------------------------------------------------ */

export async function getBackendInfo(): Promise<{
  backend: "mysql" | "unconfigured";
  configured: boolean;
}> {
  const configured = Boolean(getPoolConfig());

  return {
    backend: configured ? "mysql" : "unconfigured",

    configured,
  };
}