/**
 * Database abstraction layer.
 *
 * Uses MySQL when DATABASE_HOST / DATABASE_USER are configured.
 * Falls back to the local JSON file when MySQL is not configured.
 */

import type {
  BlogPost,
  Career,
  Faq,
  LegalPageData,
  SiteContent,
  Testimonial,
} from "./content";
import type { IntroStat } from "./intro";
import type { ServiceItem, WorkItem } from "./sections";
import type { PricingPackage } from "./pricing";
import { DEFAULT_PRICING_PACKAGES } from "./pricing";
import {
  DEFAULT_PRICING_NOTE_CONTACT,
  DEFAULT_PRICING_NOTE_HEADING,
  DEFAULT_PRICING_NOTE_TEXT,
  normalizeAbout,
  normalizeClients,
  normalizeServiceItem,
  normalizeTranslations,
  normalizeWorkItem,
} from "./content";
import { normalizeProcessSteps } from "./sections";
import {
  DEFAULT_SERVICES_HEADING,
  DEFAULT_SERVICES_KICKER,
  DEFAULT_SERVICES_MORE,
  DEFAULT_WORK_HEADING,
  DEFAULT_WORK_SUBTEXT,
} from "./sections";
import { validateAndNormalizeBranding } from "./site";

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

function rowToBlog(row: any): BlogPost {
  return {
    id: row.id != null ? String(row.id) : "",
    slug: row.slug ?? "",
    title: row.title ?? "",
    excerpt: row.excerpt ?? "",
    date:
      typeof row.date === "string"
        ? row.date.slice(0, 10)
        : "",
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
  };
}

/* ------------------------------------------------------------------ */
/* Get content                                                        */
/* ------------------------------------------------------------------ */

export async function getContentStore(): Promise<SiteContent> {
  const pool = getPool();

  if (pool) {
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
      "SELECT `key`, `value` FROM site_settings WHERE `key` IN ('hero_logo', 'hero_image', 'hero_kicker', 'hero_heading', 'hero_outcome', 'i18n_en', 'about_who_we_are', 'about_founder_photo', 'about_founder_greeting', 'about_founder_role', 'about_founder_help', 'about_founder_highlight', 'about_founder_bridge', 'about_founder_story', 'about_name_title', 'about_name_text', 'about_bridge_text', 'about_steps', 'about_values', 'about_closing_line', 'intro_kicker', 'intro_heading', 'services_kicker', 'services_heading', 'services_more', 'work_heading', 'work_subtext', 'pricing_hero', 'pricing_note_heading', 'pricing_note_text', 'pricing_note_contact', 'contact_address', 'contact_phone', 'contact_email', 'social_facebook', 'social_instagram', 'social_tiktok', 'visible_intro', 'visible_services', 'visible_work', 'visible_process', 'visible_testimonials', 'visible_faqs', 'visible_facebook', 'visible_instagram', 'visible_tiktok')"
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

    const settingMap = new Map<string, string>();
    for (const row of settingRows as any[]) {
      settingMap.set(row.key, row.value ?? "");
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
      }))
    );

    const servicesKicker =
      settingMap.get("services_kicker")?.trim() || DEFAULT_SERVICES_KICKER;
    const servicesHeading =
      settingMap.get("services_heading")?.trim() || DEFAULT_SERVICES_HEADING;
    const servicesMoreRaw = Number(settingMap.get("services_more"));
    const servicesMore = Number.isFinite(servicesMoreRaw)
      ? servicesMoreRaw
      : DEFAULT_SERVICES_MORE;
    const workHeading = settingMap.get("work_heading")?.trim() || DEFAULT_WORK_HEADING;
    const workSubtext = settingMap.get("work_subtext")?.trim() || DEFAULT_WORK_SUBTEXT;

    const pricingHero = settingMap.get("pricing_hero")?.trim() || "";
    const pricingNoteHeading =
      settingMap.get("pricing_note_heading")?.trim() || DEFAULT_PRICING_NOTE_HEADING;
    const pricingNoteText =
      settingMap.get("pricing_note_text")?.trim() || DEFAULT_PRICING_NOTE_TEXT;
    const pricingNoteContact =
      settingMap.get("pricing_note_contact")?.trim() || DEFAULT_PRICING_NOTE_CONTACT;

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
        });
        plansByPackage.set(pkgId, list);
      }

      pricingPackages = (pricingPackageRows as any[]).map((row) => ({
        id: String(row.id),
        name: String(row.name ?? ""),
        plans: plansByPackage.get(Number(row.id)) ?? [],
      }));
    } else {
      pricingPackages = DEFAULT_PRICING_PACKAGES;
    }

    const legalMap = new Map<string, LegalPageData>();

    for (const row of legalRows as any[]) {
      const legal = rowToLegal(row);

      if (legal.slug) {
        legalMap.set(legal.slug, legal);
      }
    }

    return {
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
          title: "Privacy Policy",
          content: "",
        },

      terms:
        legalMap.get("terms") ?? {
          id: "",
          slug: "terms",
          title: "Terms & Conditions",
          content: "",
        },
    };
    } catch (error) {
      // MySQL is configured but unreachable (e.g. local dev without a running
      // MySQL, or a brief hosting outage). Fall back to the JSON store / built-in
      // defaults instead of crashing the page.
      const message = error instanceof Error ? error.message : String(error);
      console.warn("[db] MySQL unavailable, falling back to JSON store:", message);
    }
  }

  /* JSON fallback */

  const { readContent } = await import("./content");

  return readContent();
}

/* ------------------------------------------------------------------ */
/* Save content                                                       */
/* ------------------------------------------------------------------ */

export async function saveContentStore(
  content: SiteContent
): Promise<void> {
  // Validate + normalize the admin-editable branding fields (footer contact,
  // social links, section visibility) before anything is persisted, on both
  // the MySQL and JSON paths. Throws ValidationError on bad input.
  validateAndNormalizeBranding(content);

  const pool = getPool();

  if (!pool) {
    const { writeContent } = await import("./content");

    await writeContent(content);

    return;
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

    for (const f of content.faqs ?? []) {
      await conn.query(
        `
        INSERT INTO faqs
        (question, answer)
        VALUES (?, ?)
        `,
        [f.question, f.answer]
      );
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

    await conn.query("DELETE FROM services");
    for (let i = 0; i < content.services.length; i++) {
      const srv = content.services[i];
      await conn.query(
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
    }

    /* -------------------------------------------------------------- */
    /* Works                                                          */
    /* -------------------------------------------------------------- */

    await conn.query("DELETE FROM works");
    for (let i = 0; i < content.works.length; i++) {
      const work = content.works[i];
      await conn.query(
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
        await conn.query(
          "INSERT INTO home_process_steps (title, `text`, sort_order) VALUES (?, ?, ?)",
          [String(steps[i].title ?? ""), String(steps[i].text ?? ""), i]
        );
      }
    } catch (error) {
      console.warn("[db] home_process_steps table unavailable, skipping save:", error);
    }

    /* -------------------------------------------------------------- */
    /* Pricing packages & plans                                       */
    /* -------------------------------------------------------------- */

    await conn.query("DELETE FROM pricing_plans");
    await conn.query("DELETE FROM pricing_packages");
    for (let i = 0; i < content.pricingPackages.length; i++) {
      const pkg = content.pricingPackages[i];
      const [pkgResult]: any = await conn.query(
        "INSERT INTO pricing_packages (name, sort_order) VALUES (?, ?)",
        [String(pkg.name ?? ""), i]
      );
      const packageId = Number(pkgResult?.insertId) || 0;
      for (let j = 0; j < pkg.plans.length; j++) {
        const pl = pkg.plans[j];
        await conn.query(
          "INSERT INTO pricing_plans (package_id, name, price, features, sort_order) VALUES (?, ?, ?, ?, ?)",
          [
            packageId,
            String(pl.name ?? ""),
            String(pl.price ?? ""),
            JSON.stringify(pl.features ?? []),
            j,
          ]
        );
      }
    }

    await conn.commit();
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
/* Backend information                                                */
/* ------------------------------------------------------------------ */

export async function getBackendInfo(): Promise<{
  backend: "mysql" | "json";
  configured: boolean;
}> {
  const config = getPoolConfig();

  return {
    backend: getPool()
      ? "mysql"
      : "json",

    configured: Boolean(config),
  };
}