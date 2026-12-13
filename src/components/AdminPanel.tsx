"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pencil, Plus, Save, Trash2, X, ChevronDown, Menu } from "lucide-react";
import MarkdownEditor from "@/components/MarkdownEditor";
import {
  ImageField,
  ImageGalleryField,
  ImageFocalContext,
  TintField,
} from "@/components/ImageField";
import {
  normalizeImageFocal,
  type ImageFocalMap,
  type ImageFocalPoint,
} from "@/lib/imageFocal";
import { FAQ_ICONS, FAQ_ICON_NAMES } from "@/components/sections/faqIcons";
import type { AboutSectionKey, PreviewTarget } from "@/components/AdminPreview";
import type {
  AboutContent,
  BlogPost,
  Career,
  ClientItem,
  Faq,
  PageSeoEntry,
  SiteContent,
  Testimonial,
} from "@/lib/content";
import type { IntroStat } from "@/lib/intro";
import type {
  ProcessStep,
  ServiceExtra,
  ServiceItem,
  ServiceTranslation,
  WorkItem,
} from "@/lib/sections";
import type { PricingPackage } from "@/lib/pricing";
import {
  DEFAULT_SECTION_VISIBILITY,
  DEFAULT_SOCIAL_VISIBILITY,
  normalizeSectionVisibility,
  normalizeSocialVisibility,
  type SectionVisibility,
  type SocialVisibility,
} from "@/lib/site";

type Tab = "dashboard" | "blogs" | "privacy" | "terms" | "careers" | "testimonials" | "faqs" | "branding" | "intro" | "services" | "work" | "clients" | "about" | "pricing" | "uitext" | "seo";
type Status = { kind: "success" | "error"; message: string } | null;

/** The homepage sections the visual editor can select, in navigator
 *  order. Mirrors the sections HomeSections composes (the client logo
 *  strip sits between Hero and Services but has no fields of its own —
 *  it renders the Clients tab's data). */
type HomeSectionKey = "hero" | "process" | "services" | "founder" | "name" | "reviews" | "faq" | "cta";

const HOME_SECTIONS: Array<{ key: HomeSectionKey; label: string }> = [
  { key: "hero", label: "Hero" },
  { key: "process", label: "Process steps" },
  { key: "services", label: "Services strip" },
  { key: "founder", label: "Founder" },
  { key: "name", label: "Name meaning" },
  { key: "reviews", label: "Reviews" },
  { key: "faq", label: "FAQ" },
  { key: "cta", label: "Closing CTA" },
];

/** The About-page blocks the visual editor can select, in page order.
 *  Mirrors the blocks AboutSections composes. */
const ABOUT_SECTIONS: Array<{ key: AboutSectionKey; label: string }> = [
  { key: "who", label: "Who we are" },
  { key: "founder", label: "Founder" },
  { key: "bridge", label: "Brazil & Nepal" },
  { key: "values", label: "Values" },
];

// Local copy of the empty About block (content.ts itself is server-only).
const EMPTY_ABOUT: AboutContent = {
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

const EMPTY_CONTENT: SiteContent = {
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
  servicesKicker: "",
  servicesHeading: "",
  servicesMore: 4,
  services: [],
  workHeading: "",
  workSubtext: "",
  works: [],
  pricingPackages: [],
  pricingHero: "",
  pricingNoteHeading: "",
  pricingNoteText: "",
  pricingNoteContact: "",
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
  imageFocal: {},
  contentVersion: 0,
};

/** Sidebar navigation: friendly names, grouped the way the owner thinks
 *  about the site. Every editor that existed as a tab lives here. */
const NAV_GROUPS: Array<{
  heading?: string;
  items: Array<{ key: Tab; label: string }>;
}> = [
  { items: [{ key: "dashboard", label: "Dashboard" }] },
  {
    heading: "Website",
    items: [
      { key: "intro", label: "Homepage" },
      { key: "about", label: "About us" },
      { key: "services", label: "Services" },
      { key: "work", label: "Projects" },
      { key: "clients", label: "Clients" },
      { key: "testimonials", label: "Customer reviews" },
      { key: "pricing", label: "Pricing" },
    ],
  },
  {
    heading: "Content",
    items: [
      { key: "blogs", label: "Blog posts" },
      { key: "careers", label: "Careers" },
      { key: "faqs", label: "Questions & answers" },
    ],
  },
  {
    heading: "Legal",
    items: [
      { key: "privacy", label: "Privacy Policy" },
      { key: "terms", label: "Terms & Conditions" },
    ],
  },
  {
    heading: "Settings",
    items: [
      { key: "branding", label: "Logo, images & social" },
      { key: "uitext", label: "Website wording" },
      { key: "seo", label: "Google & search appearance" },
    ],
  },
];

/** JSON with sorted object keys — the honest basis for dirty checks, so a
 *  draft is "changed" only when a value actually changed. */
function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value) ?? "null";
  }
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return `{${keys
    .map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`)
    .join(",")}}`;
}

/** Every section's draft state in one bundle — the unit the save bar
 *  snapshots, compares and restores. */
type DraftsBundle = {
  intro: {
    heroKicker: string;
    heroHeading: string;
    heroOutcome: string;
    heroEn: { heroKicker: string; heroHeading: string; heroOutcome: string };
    introKicker: string;
    introHeading: string;
    introStats: IntroStat[];
    homeProcess: ProcessStep[];
  };
  services: {
    kicker: string;
    heading: string;
    more: number;
    items: ServiceItem[];
  };
  work: { heading: string; subtext: string; items: WorkItem[] };
  about: AboutContent;
  pricing: {
    packages: PricingPackage[];
    hero: string;
    noteHeading: string;
    noteText: string;
    noteContact: string;
    featureTexts: SiteContent["pricingFeatureTexts"];
  };
  branding: {
    heroLogo: string;
    heroImage: string;
    address: string;
    phone: string;
    email: string;
    facebook: string;
    instagram: string;
    tiktok: string;
    sectionVisibility: SectionVisibility;
    socialVisibility: SocialVisibility;
    siteSettings: Record<string, string>;
  };
  uitext: { ui: SiteContent["ui"]; uiGroups: Record<string, string> };
  seo: SiteContent["pageSeo"];
  privacy: { title: string; content: string };
  terms: { title: string; content: string };
  focal: ImageFocalMap;
};

/** ui_strings keys no public page ever reads (checked against every
 *  component, 2026-12-09). They stay in the data and in every save —
 *  they are only hidden from the Website wording editor so the list
 *  shows just the texts the site really uses. */
const HIDDEN_UI_KEYS = new Set<string>([
  "whatsapp.page.blogPost",
  "whatsapp.page.blogs",
  "whatsapp.page.careers",
  "whatsapp.page.privacy",
  "whatsapp.page.terms",
  "chat.bot",
  "chat.botName",
  "chat.pill",
  "chat.telemetry",
  "chat.visitor",
  "service.mockNote",
  "faq.helpHeading",
  "faq.kicker",
  "faq.prompt",
  "footer.contact",
  "footer.whatsapp",
  "hero.caption",
  "hero.micro",
  "sobre.processHeading",
]);

/** Friendly section titles for the Website wording (ui_strings) groups. */
const UI_GROUP_LABELS: Record<string, string> = {
  nav: "Menu",
  header: "Top bar",
  home: "Homepage",
  hero: "Homepage headline area",
  services: "Services",
  work: "Projects",
  cases: "Case studies",
  pricing: "Pricing",
  about: "About us",
  blog: "Blog",
  careers: "Careers",
  contact: "Contact form",
  chat: "Chat widget",
  whatsapp: "WhatsApp",
  footer: "Footer",
  cta: "Buttons & calls to action",
  language: "Language switch",
  common: "Used in several places",
  legal: "Legal pages",
  notfound: "Page not found",
  seo: "Search & sharing",
};

/** What each wording group is, in plain words — shown after the text's
 *  friendly name (e.g. nav.home → "Home — menu label"). */
const UI_GROUP_QUALIFIERS: Record<string, string> = {
  nav: "menu label",
  header: "top bar",
  footer: "footer",
  cta: "button text",
  hero: "headline area",
  whatsapp: "WhatsApp message",
  chat: "chat widget",
  language: "language switch",
};

/** "heroHeading" → "Hero heading"; "read_more" → "Read more". */
function humanizeUiPart(part: string): string {
  const words = part
    .replace(/[_-]+/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .trim()
    .toLowerCase();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : part;
}

/** A friendly display name for one ui_strings key: the leaf segment in
 *  plain words plus what kind of text it is (nav.home → "Home — menu
 *  label"). The raw key stays visible underneath as a reference. */
function uiFriendlyName(key: string, group: string): string {
  const parts = key.split(".").filter(Boolean);
  const leaf = parts.length > 1 ? parts[parts.length - 1] : parts[0] ?? key;
  const name = humanizeUiPart(leaf);
  const qualifier = UI_GROUP_QUALIFIERS[group];
  return qualifier ? `${name} — ${qualifier}` : name;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const blankBlog = (): BlogPost => ({
  id: "",
  slug: "",
  title: "",
  excerpt: "",
  date: new Date().toISOString().slice(0, 10),
  content: "",
  lang: "en",
});

/** A translation record seeded from the service's own base fields.
 *  Phase 3: when the admin edits a service that has no English record
 *  yet, the record materialises from the base copy (never blank), so
 *  the English page always renders complete fields and the save-time
 *  diff can tell untouched copies apart from real edits. The slug
 *  stays empty — the server derives it from the translated name. */
const baseServiceTranslationOf = (s: ServiceItem): ServiceTranslation => ({
  slug: "",
  label: s.label ?? "",
  pageTitle: s.pageTitle ?? "",
  summary: s.summary ?? "",
  includesTitle: s.includesTitle ?? "",
  includes: [...(s.includes ?? [])],
  processSteps: (s.processSteps ?? []).map((st) => ({ ...st })),
  audienceTitle: s.audienceTitle ?? "",
  audience: [...(s.audience ?? [])],
  audienceNote: s.audienceNote ?? "",
  audienceImage: s.audienceImage ?? "",
  extras: (s.extras ?? []).map((x) => ({
    ...x,
    items: x.items.map((it) => ({ ...it })),
  })),
  workStyle: (s.workStyle ?? []).map((st) => ({ ...st })),
  workImage: s.workImage ?? "",
  fitLine: s.fitLine ?? "",
});

/** Coerces a raw translations record (from the store) into clean drafts. */
function mapServiceTranslations(
  raw: unknown
): Record<string, ServiceTranslation> | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const out: Record<string, ServiceTranslation> = {};
  for (const [locale, tr] of Object.entries(raw as Record<string, any>)) {
    if (!tr || typeof tr !== "object") continue;
    out[locale] = {
      slug: String(tr.slug ?? ""),
      label: String(tr.label ?? ""),
      pageTitle: String(tr.pageTitle ?? ""),
      summary: String(tr.summary ?? ""),
      includesTitle: String(tr.includesTitle ?? ""),
      includes: Array.isArray(tr.includes) ? tr.includes.map(String) : [],
      processSteps: Array.isArray(tr.processSteps)
        ? tr.processSteps.map((st: any) => ({
            title: String(st?.title ?? ""),
            text: String(st?.text ?? ""),
          }))
        : [],
      audienceTitle: String(tr.audienceTitle ?? ""),
      audience: Array.isArray(tr.audience) ? tr.audience.map(String) : [],
      audienceNote: String(tr.audienceNote ?? ""),
      audienceImage: String(tr.audienceImage ?? ""),
      extras: Array.isArray(tr.extras)
        ? tr.extras.map((x: any) => ({
            heading: String(x?.heading ?? ""),
            intro: String(x?.intro ?? ""),
            items: Array.isArray(x?.items)
              ? x.items.map((it: any) => ({
                  title: String(it?.title ?? ""),
                  text: String(it?.text ?? ""),
                }))
              : [],
            note: String(x?.note ?? ""),
            image: String(x?.image ?? ""),
            visual: String(x?.visual ?? ""),
          }))
        : [],
      workStyle: Array.isArray(tr.workStyle)
        ? tr.workStyle.map((st: any) => ({
            title: String(st?.title ?? ""),
            text: String(st?.text ?? ""),
          }))
        : [],
      workImage: String(tr.workImage ?? ""),
      fitLine: String(tr.fitLine ?? ""),
    };
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

const blankCareer = (): Career => ({
  id: "",
  title: "",
  location: "",
  type: "Full-time",
  description: "",
});

const blankTestimonial = (): Testimonial => ({
  id: "",
  quote: "",
  name: "",
  role: "Founder",
  company: "",
  image: "",
});

const blankClient = (): ClientItem => ({
  id: "",
  name: "",
  logo: "",
  url: "",
  caseSlug: "",
});

const blankFaq = (): Faq => ({
  id: "",
  question: "",
  answer: "",
  icon: "",
});

async function uploadImage(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/upload`, {
    method: "POST",
    body: form,
  });
  // Parse defensively — the server may return plain text/HTML on errors.
  const raw = await res.text();
  let data: { ok?: boolean; path?: string; error?: string } = {};
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error(
      res.ok
        ? "Unexpected server response."
        : `Upload endpoint not available on the server (HTTP ${res.status}). Redeploy the latest build.`
    );
  }
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Upload failed");
  }
  return data.path as string;
}

/** Two-step inline delete, used by every destructive button in the admin:
 *  the first click only arms the button — it turns into "Delete? Yes /
 *  Cancel" in place — Yes runs the original action, Cancel restores the
 *  button. Nothing in the admin deletes on a single click. */
function ConfirmDeleteButton({
  onConfirm,
  ariaLabel,
  prompt = "Delete?",
  children,
}: {
  onConfirm: () => void;
  ariaLabel?: string;
  prompt?: string;
  children: ReactNode;
}) {
  const [armed, setArmed] = useState(false);
  if (armed) {
    return (
      <span className="admin-confirm-delete" role="group" aria-label={ariaLabel}>
        <span className="admin-confirm-delete-prompt">{prompt}</span>
        <button
          type="button"
          className="admin-btn admin-btn-danger-solid"
          onClick={() => {
            setArmed(false);
            onConfirm();
          }}
        >
          Yes
        </button>
        <button
          type="button"
          className="admin-btn"
          onClick={() => setArmed(false)}
        >
          Cancel
        </button>
      </span>
    );
  }
  return (
    <button
      type="button"
      className="admin-btn admin-btn-danger"
      aria-label={ariaLabel}
      onClick={() => setArmed(true)}
    >
      {children}
    </button>
  );
}

/** Normalizes a loaded store's pricing packages into the pricing draft
 *  shape (used by the initial load and by the post-repair reload). */
function toPricingDraft(packages: unknown): PricingPackage[] {
  if (!Array.isArray(packages)) return [];
  return packages.map((p, i) => {
    const pkg = p as PricingPackage;
    return {
      id: typeof pkg.id === "string" ? pkg.id : `pkg${i + 1}`,
      name: String(pkg.name ?? ""),
      translations:
        pkg.translations && typeof pkg.translations === "object"
          ? Object.fromEntries(
              Object.entries(pkg.translations).map(([loc, tr]) => [
                loc,
                { name: String((tr as { name?: unknown })?.name ?? "") },
              ])
            )
          : undefined,
      plans: Array.isArray(pkg.plans)
        ? pkg.plans.map((pl) => ({
            name: String(pl.name ?? ""),
            price: String(pl.price ?? ""),
            translations:
              pl.translations && typeof pl.translations === "object"
                ? Object.fromEntries(
                    Object.entries(pl.translations).map(([loc, tr]) => [
                      loc,
                      { name: String((tr as { name?: unknown })?.name ?? "") },
                    ])
                  )
                : undefined,
            features: Array.isArray(pl.features)
              ? pl.features.map((f: { label: string; value: string }) => ({
                  label: String(f.label ?? ""),
                  value: String(f.value ?? ""),
                }))
              : [],
          }))
        : [],
    };
  });
}

const SEO_PAGE_NAMES: Record<string, string> = {
  default: "Site default",
  blogPost: "Blog post",
  blogs: "Blog index",
  careers: "Careers",
  precos: "Pricing",
  privacy: "Privacy Policy",
  terms: "Terms & Conditions",
};

// Rows with no English editor block (seoFields returns null for them):
// the Portuguese side is always edited and the English side is filled
// by auto-translate on save — shown as one short note instead of a
// silently missing block.
const SEO_PT_ONLY_NOTES: Record<string, string> = {
  blogPost: "This page exists in Portuguese only.",
  privacy: "This page exists in Portuguese only.",
  terms: "This page exists in Portuguese only.",
  default:
    "Write in Portuguese; the English version is translated automatically on save.",
};

export default function AdminPanel() {
  const [tab, setTab] = useState<Tab>("dashboard");
  const [content, setContent] = useState<SiteContent>(EMPTY_CONTENT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const [backend, setBackend] = useState<"mysql" | "unconfigured">("unconfigured");

  const [draftBlog, setDraftBlog] = useState<BlogPost | null>(null);
  const [draftCareer, setDraftCareer] = useState<Career | null>(null);
  const [draftTestimonial, setDraftTestimonial] = useState<Testimonial | null>(null);
  const [draftFaq, setDraftFaq] = useState<Faq | null>(null);
  const [heroLogoDraft, setHeroLogoDraft] = useState("");
  const [heroImageDraft, setHeroImageDraft] = useState("");
  const [contactAddressDraft, setContactAddressDraft] = useState("");
  const [contactPhoneDraft, setContactPhoneDraft] = useState("");
  const [contactEmailDraft, setContactEmailDraft] = useState("");
  const [socialFacebookDraft, setSocialFacebookDraft] = useState("");
  const [socialInstagramDraft, setSocialInstagramDraft] = useState("");
  const [socialTiktokDraft, setSocialTiktokDraft] = useState("");
  const [sectionVisibilityDraft, setSectionVisibilityDraft] =
    useState<SectionVisibility>({ ...DEFAULT_SECTION_VISIBILITY });
  const [socialVisibilityDraft, setSocialVisibilityDraft] =
    useState<SocialVisibility>({ ...DEFAULT_SOCIAL_VISIBILITY });
  const [introKickerDraft, setIntroKickerDraft] = useState("");
  const [introHeadingDraft, setIntroHeadingDraft] = useState("");
  const [introStatsDraft, setIntroStatsDraft] = useState<IntroStat[]>([]);
  const [servicesKickerDraft, setServicesKickerDraft] = useState("");
  const [servicesHeadingDraft, setServicesHeadingDraft] = useState("");
  const [servicesMoreDraft, setServicesMoreDraft] = useState(4);
  const [servicesDraft, setServicesDraft] = useState<ServiceItem[]>([]);
  const [workHeadingDraft, setWorkHeadingDraft] = useState("");
  const [workSubtextDraft, setWorkSubtextDraft] = useState("");
  const [worksDraft, setWorksDraft] = useState<WorkItem[]>([]);
  const [heroKickerDraft, setHeroKickerDraft] = useState("");
  const [heroHeadingDraft, setHeroHeadingDraft] = useState("");
  const [heroOutcomeDraft, setHeroOutcomeDraft] = useState("");
  const [heroEnDraft, setHeroEnDraft] = useState({ heroKicker: "", heroHeading: "", heroOutcome: "" });
  const [homeProcessDraft, setHomeProcessDraft] = useState<ProcessStep[]>([]);
  const [draftClient, setDraftClient] = useState<ClientItem | null>(null);
  const [aboutDraft, setAboutDraft] = useState<AboutContent>({ ...EMPTY_ABOUT, values: [] });
  const [pricingDraft, setPricingDraft] = useState<PricingPackage[]>([]);
  const [pricingHeroDraft, setPricingHeroDraft] = useState("");
  const [pricingSettingsOpen, setPricingSettingsOpen] = useState(false);
  const [expandedPackage, setExpandedPackage] = useState<string | null>(null);
  const [pricingNoteHeadingDraft, setPricingNoteHeadingDraft] = useState("");
  const [pricingNoteTextDraft, setPricingNoteTextDraft] = useState("");
  const [pricingNoteContactDraft, setPricingNoteContactDraft] = useState("");
  /* Pricing "?" repair (POST /api/admin/repair-pricing): two-step arm,
     in-flight flag, and the one-line result shown under the card head. */
  const [pricingRepairArmed, setPricingRepairArmed] = useState(false);
  const [pricingRepairBusy, setPricingRepairBusy] = useState(false);
  const [pricingRepairNote, setPricingRepairNote] = useState<string | null>(null);
  const [privacyDraft, setPrivacyDraft] = useState({ title: "", content: "" });
  const [termsDraft, setTermsDraft] = useState({ title: "", content: "" });
  /* CMS conversion Phase 4: drafts for the database structures the older
     tabs never edited — UI strings, page SEO, the extra site settings
     (media slots / chat widget / identity) and pricing feature texts. */
  const [uiDraft, setUiDraft] = useState<SiteContent["ui"]>({});
  const [uiGroupsDraft, setUiGroupsDraft] = useState<Record<string, string>>({});
  const [uiSearch, setUiSearch] = useState("");
  const [uiShowKeys, setUiShowKeys] = useState(false);
  const [pageSeoDraft, setPageSeoDraft] = useState<SiteContent["pageSeo"]>({});
  const [siteSettingsDraft, setSiteSettingsDraft] = useState<Record<string, string>>({});
  const [imageFocalDraft, setImageFocalDraft] = useState<ImageFocalMap>({});
  const [pricingFeatureTextsDraft, setPricingFeatureTextsDraft] =
    useState<SiteContent["pricingFeatureTexts"]>({});
  const [featureTextNew, setFeatureTextNew] = useState<
    Record<string, { key: string; text: string }>
  >({});
  /* ---- Admin redesign: shell, master-detail selection, save bar ---- */
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [selectedWorkId, setSelectedWorkId] = useState<string | null>(null);
  /* ---- Phase 3: single-language editing + auto-translate ----
   * One global writing language: every bilingual field edits the
   * writing-language side of the draft (the other side is filled in
   * by the server's translation completion at save time). Persisted
   * in localStorage; default Português. The separate previewLang
   * (below) steers ONLY the preview panes, never which fields are
   * shown. */
  const [writingLang, setWritingLangState] = useState<"pt" | "en">("pt");
  useEffect(() => {
    try {
      const v = window.localStorage.getItem("oneway-writing-lang");
      if (v === "en" || v === "pt") setWritingLangState(v);
    } catch {
      // storage unavailable — keep the default
    }
  }, []);
  function setWritingLang(v: "pt" | "en") {
    setWritingLangState(v);
    try {
      window.localStorage.setItem("oneway-writing-lang", v);
    } catch {
      // storage unavailable — the choice lasts for this session only
    }
  }
  /* ---- WS1: ONE preview language for the whole admin ----
   * A single previewLang steers every visual editor's preview pane —
   * the five visual tabs and the compact tabs alike — and persists
   * across tabs and reloads, exactly like the writing language. It
   * is fully independent of the writing language: changing one never
   * touches the other. */
  const [previewLang, setPreviewLangState] = useState<"pt" | "en">("pt");
  useEffect(() => {
    try {
      const v = window.localStorage.getItem("oneway-preview-lang");
      if (v === "en" || v === "pt") setPreviewLangState(v);
    } catch {
      // storage unavailable — keep the default
    }
  }, []);
  function setPreviewLang(v: "pt" | "en") {
    setPreviewLangState(v);
    try {
      window.localStorage.setItem("oneway-preview-lang", v);
    } catch {
      // storage unavailable — the choice lasts for this session only
    }
  }
  /* What the preview iframe last reported it ACTUALLY applied, how
   * many rendered fields are showing Portuguese fallback in an
   * English preview, and whether those fallback markers are visible.
   * All three are reported by AdminPreview (the applied echo and the
   * resolver fallback count), so the badge by the preview tells the
   * truth even when a frame is stale or stuck. */
  const [appliedLocale, setAppliedLocale] = useState<"pt" | "en" | null>(null);
  const [fallbackCount, setFallbackCount] = useState(0);
  const [showFallbackMarkers, setShowFallbackMarkers] = useState(true);
  const [translationPending, setTranslationPending] = useState(0);
  const [saveNote, setSaveNote] = useState("");
  const lastSaveSummary = useRef<{ translatedCount: number; pendingCount: number }>({
    translatedCount: 0,
    pendingCount: 0,
  });
  /* ---- Visual editor (Homepage tab): preview pane + inspector ---- */
  const [homeSection, setHomeSection] = useState<HomeSectionKey>("hero");
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [previewReady, setPreviewReady] = useState(false);
  const [mobilePane, setMobilePane] = useState<"edit" | "preview">("preview");
  const [expandedStep, setExpandedStep] = useState<number | null>(0);
  const [stageWidth, setStageWidth] = useState(0);
  /* ---- Visual editor Phase 2: per-tab preview state. The shared
   * previewLang (above) steers every tab's PREVIEW only — the tabs
   * edit the Portuguese base copy (plus stored translations), and
   * the toggle exists so the English rendering of the same draft can
   * be checked beside the fields. ---- */
  const [aboutSection, setAboutSection] = useState<AboutSectionKey>("who");
  const previewFrameRef = useRef<HTMLIFrameElement | null>(null);
  const previewStageRef = useRef<HTMLDivElement | null>(null);
  const previewTimer = useRef<number | null>(null);
  const [openBlocks, setOpenBlocks] = useState<Record<string, boolean>>({});
  const [saveBarState, setSaveBarState] = useState<"idle" | "saved" | "error">("idle");
  const savedTimer = useRef<number | null>(null);
  const [snapshotJson, setSnapshotJson] = useState<string | null>(null);
  const snapshotData = useRef<DraftsBundle | null>(null);
  const recordSnapshots = useRef<Record<string, string>>({});
  const [snapshotReady, setSnapshotReady] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/content`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load content");
        return res.json() as Promise<SiteContent>;
      })
      .then((data) => {
        if (!active) return;
        const d = data as SiteContent & {
          _backend?: { backend: "mysql" | "unconfigured" };
          _translationPending?: number;
        };
        const { _backend, _translationPending, ...clean } = d;
        if (typeof _translationPending === "number") {
          setTranslationPending(_translationPending);
        }
        setContent({
          ...clean,
          testimonials: Array.isArray(clean.testimonials) ? clean.testimonials : [],
          faqs: Array.isArray(clean.faqs) ? clean.faqs : [],
          heroLogo: typeof clean.heroLogo === "string" ? clean.heroLogo : "",
          heroImage: typeof clean.heroImage === "string" ? clean.heroImage : "",
          heroKicker: typeof clean.heroKicker === "string" ? clean.heroKicker : "",
          heroHeading: typeof clean.heroHeading === "string" ? clean.heroHeading : "",
          heroOutcome: typeof clean.heroOutcome === "string" ? clean.heroOutcome : "",
          translations:
            clean.translations && typeof clean.translations === "object"
              ? clean.translations
              : {},
          clients: Array.isArray(clean.clients) ? clean.clients : [],
          about:
            clean.about && typeof clean.about === "object"
              ? {
                  ...EMPTY_ABOUT,
                  ...clean.about,
                  steps: Array.isArray(clean.about.steps) ? clean.about.steps : [],
                  values: Array.isArray(clean.about.values) ? clean.about.values : [],
                }
              : { ...EMPTY_ABOUT, steps: [], values: [] },
          homeProcess: Array.isArray(clean.homeProcess) ? clean.homeProcess : [],
          introKicker: typeof clean.introKicker === "string" ? clean.introKicker : "",
          introHeading: typeof clean.introHeading === "string" ? clean.introHeading : "",
          introStats: Array.isArray(clean.introStats) ? clean.introStats : [],
          servicesKicker: typeof clean.servicesKicker === "string" ? clean.servicesKicker : "",
          servicesHeading: typeof clean.servicesHeading === "string" ? clean.servicesHeading : "",
          servicesMore: Number.isFinite(Number(clean.servicesMore)) ? Number(clean.servicesMore) : 4,
          services: Array.isArray(clean.services) ? clean.services : [],
          workHeading: typeof clean.workHeading === "string" ? clean.workHeading : "",
          workSubtext: typeof clean.workSubtext === "string" ? clean.workSubtext : "",
          works: Array.isArray(clean.works) ? clean.works : [],
          pricingPackages: Array.isArray(clean.pricingPackages) ? clean.pricingPackages : [],
          pricingHero: typeof clean.pricingHero === "string" ? clean.pricingHero : "",
          pricingNoteHeading: typeof clean.pricingNoteHeading === "string" ? clean.pricingNoteHeading : "",
          pricingNoteText: typeof clean.pricingNoteText === "string" ? clean.pricingNoteText : "",
          pricingNoteContact: typeof clean.pricingNoteContact === "string" ? clean.pricingNoteContact : "",
          contactAddress: typeof clean.contactAddress === "string" ? clean.contactAddress : "",
          contactPhone: typeof clean.contactPhone === "string" ? clean.contactPhone : "",
          contactEmail: typeof clean.contactEmail === "string" ? clean.contactEmail : "",
          socialFacebook: typeof clean.socialFacebook === "string" ? clean.socialFacebook : "",
          socialInstagram: typeof clean.socialInstagram === "string" ? clean.socialInstagram : "",
          socialTiktok: typeof clean.socialTiktok === "string" ? clean.socialTiktok : "",
          sectionVisibility: normalizeSectionVisibility(clean.sectionVisibility),
          socialVisibility: normalizeSocialVisibility(clean.socialVisibility),
          imageFocal: normalizeImageFocal(clean.imageFocal),
        });
        if (_backend) setBackend(_backend.backend);
        setHeroLogoDraft(typeof clean.heroLogo === "string" ? clean.heroLogo : "");
        setHeroImageDraft(typeof clean.heroImage === "string" ? clean.heroImage : "");
        setContactAddressDraft(typeof clean.contactAddress === "string" ? clean.contactAddress : "");
        setContactPhoneDraft(typeof clean.contactPhone === "string" ? clean.contactPhone : "");
        setContactEmailDraft(typeof clean.contactEmail === "string" ? clean.contactEmail : "");
        setSocialFacebookDraft(typeof clean.socialFacebook === "string" ? clean.socialFacebook : "");
        setSocialInstagramDraft(typeof clean.socialInstagram === "string" ? clean.socialInstagram : "");
        setSocialTiktokDraft(typeof clean.socialTiktok === "string" ? clean.socialTiktok : "");
        setSectionVisibilityDraft(normalizeSectionVisibility(clean.sectionVisibility));
        setSocialVisibilityDraft(normalizeSocialVisibility(clean.socialVisibility));
        setIntroKickerDraft(typeof clean.introKicker === "string" ? clean.introKicker : "");
        setIntroHeadingDraft(typeof clean.introHeading === "string" ? clean.introHeading : "");
        setIntroStatsDraft(
          Array.isArray(clean.introStats)
            ? clean.introStats.map((s, i) => ({
                id: typeof s.id === "string" ? s.id : `s${i + 1}`,
                value: Number(s.value) || 0,
                label: String(s.label ?? ""),
              }))
            : []
        );
        setServicesKickerDraft(typeof clean.servicesKicker === "string" ? clean.servicesKicker : "");
        setServicesHeadingDraft(typeof clean.servicesHeading === "string" ? clean.servicesHeading : "");
        setServicesMoreDraft(Number.isFinite(Number(clean.servicesMore)) ? Number(clean.servicesMore) : 4);
        setServicesDraft(
          Array.isArray(clean.services)
            ? clean.services.map((s, i) => ({
                id: typeof s.id === "string" ? s.id : `srv${i + 1}`,
                label: String(s.label ?? ""),
                icon: String(s.icon ?? "Code2"),
                slug: String(s.slug ?? ""),
                pageTitle: String(s.pageTitle ?? ""),
                summary: String(s.summary ?? ""),
                includesTitle: String(s.includesTitle ?? ""),
                includes: Array.isArray(s.includes) ? s.includes.map(String) : [],
                processSteps: Array.isArray(s.processSteps)
                  ? s.processSteps.map((st) => ({
                      title: String(st?.title ?? ""),
                      text: String(st?.text ?? ""),
                    }))
                  : [],
                audienceTitle: String(s.audienceTitle ?? ""),
                audience: Array.isArray(s.audience) ? s.audience.map(String) : [],
                audienceNote: String(s.audienceNote ?? ""),
                audienceImage: String(s.audienceImage ?? ""),
                extras: Array.isArray(s.extras)
                  ? s.extras.map((x) => ({
                      heading: String(x?.heading ?? ""),
                      intro: String(x?.intro ?? ""),
                      items: Array.isArray(x?.items)
                        ? x.items.map((it) => ({
                            title: String(it?.title ?? ""),
                            text: String(it?.text ?? ""),
                          }))
                        : [],
                      note: String(x?.note ?? ""),
                      image: String(x?.image ?? ""),
                      visual: String(x?.visual ?? ""),
                    }))
                  : [],
                workStyle: Array.isArray(s.workStyle)
                  ? s.workStyle.map((st) => ({
                      title: String(st?.title ?? ""),
                      text: String(st?.text ?? ""),
                    }))
                  : [],
                workImage: String(s.workImage ?? ""),
                fitLine: String(s.fitLine ?? ""),
                translations: mapServiceTranslations(s.translations),
              }))
            : []
        );
        setWorkHeadingDraft(typeof clean.workHeading === "string" ? clean.workHeading : "");
        setWorkSubtextDraft(typeof clean.workSubtext === "string" ? clean.workSubtext : "");
        setWorksDraft(
          Array.isArray(clean.works)
            ? clean.works.map((w, i) => ({
                id: typeof w.id === "string" ? w.id : `w${i + 1}`,
                title: String(w.title ?? ""),
                text: String(w.text ?? ""),
                image: String(w.image ?? ""),
                tags: Array.isArray(w.tags) ? w.tags.map(String) : [],
                slug: String(w.slug ?? ""),
                caseProblem: String(w.caseProblem ?? ""),
                caseSolution: String(w.caseSolution ?? ""),
                caseResults: String(w.caseResults ?? ""),
                caseClient: Array.isArray(w.caseClient) ? w.caseClient.map(String) : [],
                caseStats: Array.isArray(w.caseStats)
                  ? w.caseStats.map((st) => ({
                      value: String(st?.value ?? ""),
                      label: String(st?.label ?? ""),
                    }))
                  : [],
                caseStatsCaption: String(w.caseStatsCaption ?? ""),
                caseBreakImage: String(w.caseBreakImage ?? ""),
                caseDeliverables: Array.isArray(w.caseDeliverables)
                  ? w.caseDeliverables.map(String)
                  : [],
                gallery: Array.isArray(w.gallery) ? w.gallery.map(String) : [],
                serviceSlugs: Array.isArray(w.serviceSlugs) ? w.serviceSlugs.map(String) : [],
              }))
            : []
        );
        setHeroKickerDraft(typeof clean.heroKicker === "string" ? clean.heroKicker : "");
        setHeroHeadingDraft(typeof clean.heroHeading === "string" ? clean.heroHeading : "");
        setHeroOutcomeDraft(typeof clean.heroOutcome === "string" ? clean.heroOutcome : "");
        setHeroEnDraft({
          heroKicker: String(clean.translations?.en?.heroKicker ?? ""),
          heroHeading: String(clean.translations?.en?.heroHeading ?? ""),
          heroOutcome: String(clean.translations?.en?.heroOutcome ?? ""),
        });
        setHomeProcessDraft(
          Array.isArray(clean.homeProcess)
            ? clean.homeProcess.map((s) => ({
                title: String(s?.title ?? ""),
                text: String(s?.text ?? ""),
                image: String(s?.image ?? ""),
                tint: String(s?.tint ?? ""),
              }))
            : []
        );
        setAboutDraft(
          clean.about && typeof clean.about === "object"
            ? {
                whoWeAre: String(clean.about.whoWeAre ?? ""),
                founderPhoto: String(clean.about.founderPhoto ?? ""),
                founderGreeting: String(clean.about.founderGreeting ?? ""),
                founderRole: String(clean.about.founderRole ?? ""),
                founderHelp: String(clean.about.founderHelp ?? ""),
                founderHighlight: String(clean.about.founderHighlight ?? ""),
                founderBridge: String(clean.about.founderBridge ?? ""),
                founderStory: String(clean.about.founderStory ?? ""),
                nameTitle: String(clean.about.nameTitle ?? ""),
                nameText: String(clean.about.nameText ?? ""),
                bridgeText: String(clean.about.bridgeText ?? ""),
                steps: Array.isArray(clean.about.steps)
                  ? clean.about.steps.map((s) => ({
                      title: String(s?.title ?? ""),
                      text: String(s?.text ?? ""),
                    }))
                  : [],
                values: Array.isArray(clean.about.values)
                  ? clean.about.values.map((v) => ({
                      title: String(v?.title ?? ""),
                      text: String(v?.text ?? ""),
                    }))
                  : [],
                closingLine: String(clean.about.closingLine ?? ""),
              }
            : { ...EMPTY_ABOUT, steps: [], values: [] }
        );
        setPricingHeroDraft(typeof clean.pricingHero === "string" ? clean.pricingHero : "");
        setPricingNoteHeadingDraft(typeof clean.pricingNoteHeading === "string" ? clean.pricingNoteHeading : "");
        setPricingNoteTextDraft(typeof clean.pricingNoteText === "string" ? clean.pricingNoteText : "");
        setPricingNoteContactDraft(typeof clean.pricingNoteContact === "string" ? clean.pricingNoteContact : "");
        setPricingDraft(toPricingDraft(clean.pricingPackages));
        setUiDraft(
          clean.ui && typeof clean.ui === "object" ? clean.ui : {}
        );
        setUiGroupsDraft(
          clean.uiGroups && typeof clean.uiGroups === "object" ? clean.uiGroups : {}
        );
        setPageSeoDraft(
          clean.pageSeo && typeof clean.pageSeo === "object" ? clean.pageSeo : {}
        );
        setSiteSettingsDraft(
          clean.siteSettings && typeof clean.siteSettings === "object"
            ? clean.siteSettings
            : {}
        );
        setPricingFeatureTextsDraft(
          clean.pricingFeatureTexts && typeof clean.pricingFeatureTexts === "object"
            ? clean.pricingFeatureTexts
            : {}
        );
        setImageFocalDraft(normalizeImageFocal(clean.imageFocal));
        setPrivacyDraft({
          title: d.privacyPolicy.title,
          content: d.privacyPolicy.content,
        });
        setTermsDraft({ title: d.terms.title, content: d.terms.content });
      })
      .catch(() => {
        if (active) {
          setStatus({ kind: "error", message: "Could not load content from server." });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Once the content has loaded, the seeded drafts ARE the saved state —
  // snapshot them so the save bar only lights up for real edits.
  useEffect(() => {
    if (!loading && !snapshotReady) {
      captureSnapshot();
      setSnapshotReady(true);
    }
  }, [loading, snapshotReady]);

  /** Full-store PUT. Resolves true when the server accepted the store. */
  async function persist(next: SiteContent): Promise<boolean> {
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/content`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        // writingLanguage is save metadata for the server's
        // auto-translate completion; it is stripped before storage.
        body: JSON.stringify({ ...next, writingLanguage: writingLang }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "Server rejected the update");
      }
      const data = (await res.json().catch(() => null)) as {
        translatedCount?: number;
        pendingCount?: number;
      } | null;
      const summary = {
        translatedCount:
          typeof data?.translatedCount === "number" ? data.translatedCount : 0,
        pendingCount:
          typeof data?.pendingCount === "number" ? data.pendingCount : 0,
      };
      lastSaveSummary.current = summary;
      setTranslationPending(summary.pendingCount);
      setContent(next);
      setStatus({
        kind: "success",
        message:
          summary.translatedCount > 0
            ? `Saved successfully. ${summary.translatedCount} text${summary.translatedCount === 1 ? "" : "s"} translated automatically.`
            : summary.pendingCount > 0
              ? `Saved successfully. ${summary.pendingCount} translation${summary.pendingCount === 1 ? "" : "s"} pending — will retry automatically.`
              : "Saved successfully.",
      });
      return true;
    } catch (error) {
      setStatus({
        kind: "error",
        message: error instanceof Error ? error.message : "Failed to save changes.",
      });
      return false;
    } finally {
      setSaving(false);
    }
  }

  /* Visibility switches are ordinary draft state now: flipping one only
   * changes the draft, and the save bar's full-store PUT persists it with
   * everything else (saveContentStore writes the visible_* keys from the
   * payload). Nothing is sent to the server on flip. */

  /** Flips one homepage section's visibility in the draft. */
  function toggleSectionVisibility(key: keyof SectionVisibility, checked: boolean) {
    setSectionVisibilityDraft((prev) => ({ ...prev, [key]: checked }));
  }

  /** Flips one footer social icon's visibility in the draft. */
  function toggleSocialVisibility(key: keyof SocialVisibility, checked: boolean) {
    setSocialVisibilityDraft((prev) => ({ ...prev, [key]: checked }));
  }

  /** The show/hide switch inside each social field group in the Branding tab. */
  function renderSocialToggle(key: keyof SocialVisibility, networkName: string) {
    return (
      <>
        <label
          style={{ display: "flex", alignItems: "center", gap: 10, fontWeight: 400, cursor: "pointer", marginTop: 8 }}
        >
          <input
            type="checkbox"
            checked={socialVisibilityDraft[key]}
            onChange={(e) => toggleSocialVisibility(key, e.target.checked)}
          />
          Show the {networkName} icon in the footer
        </label>
        <p className="admin-hint">
          Like everything here, this takes effect when you press Save changes.
        </p>
      </>
    );
  }

  /** The show/hide switch shown at the top of each section's own editor tab. */
  function renderSectionToggle(
    key: keyof SectionVisibility,
    sectionName: string,
    emptyNote?: string
  ) {
    return (
      <div className="admin-field">
        <label>Show on homepage</label>
        <label
          style={{ display: "flex", alignItems: "center", gap: 10, fontWeight: 400, cursor: "pointer" }}
        >
          <input
            type="checkbox"
            checked={sectionVisibilityDraft[key]}
            onChange={(e) => toggleSectionVisibility(key, e.target.checked)}
          />
          Show the {sectionName} section on the homepage
        </label>
        <p className="admin-hint">
          Takes effect when you press Save changes.{emptyNote ? ` ${emptyNote}` : ""}
        </p>
      </div>
    );
  }

  async function logout() {
    try {
      await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/auth/logout`, {
        method: "POST",
      });
    } catch {
      // ignore — reload clears the session anyway
    }
    window.location.href = "/";
  }

  /** Image picker errors surface in the panel's status line, the same
   *  place upload errors always went. */
  function imageError(message: string) {
    setStatus({ kind: "error", message });
  }

  /* ---------------- Blogs ---------------- */

  /** Merges the open blog draft into a store copy (the save bar's step
   *  for this editor). Returns null when validation stops the save. */
  function applyBlog(
    base: SiteContent
  ): { next: SiteContent; final: BlogPost } | null {
    if (!draftBlog) return null;
    if (!draftBlog.title.trim()) {
      setStatus({ kind: "error", message: "Blog title is required." });
      return null;
    }
    const final: BlogPost = {
      ...draftBlog,
      slug: draftBlog.slug.trim() || slugify(draftBlog.title),
      id: draftBlog.id || `blog-${Date.now()}`,
    };
    const exists = base.blogs.some((b) => b.id === final.id);
    const blogs = exists
      ? base.blogs.map((b) => (b.id === final.id ? final : b))
      : [...base.blogs, final];
    return { next: { ...base, blogs }, final };
  }

  function deleteBlog(id: string) {
    persist({ ...content, blogs: content.blogs.filter((b) => b.id !== id) });
    forgetRecord("blog", id, draftBlog?.id, () => setDraftBlog(null));
  }

  /* ---------------- Careers ---------------- */

  function applyCareer(
    base: SiteContent
  ): { next: SiteContent; final: Career } | null {
    if (!draftCareer) return null;
    if (!draftCareer.title.trim()) {
      setStatus({ kind: "error", message: "Job title is required." });
      return null;
    }
    const final: Career = {
      ...draftCareer,
      id: draftCareer.id || `career-${Date.now()}`,
    };
    const exists = base.careers.some((c) => c.id === final.id);
    const careers = exists
      ? base.careers.map((c) => (c.id === final.id ? final : c))
      : [...base.careers, final];
    return { next: { ...base, careers }, final };
  }

  function deleteCareer(id: string) {
    persist({ ...content, careers: content.careers.filter((c) => c.id !== id) });
    forgetRecord("career", id, draftCareer?.id, () => setDraftCareer(null));
  }

  /* ---------------- Testimonials ---------------- */

  function applyTestimonial(
    base: SiteContent
  ): { next: SiteContent; final: Testimonial } | null {
    if (!draftTestimonial) return null;
    if (!draftTestimonial.name.trim() || !draftTestimonial.quote.trim()) {
      setStatus({ kind: "error", message: "Name and review text are required." });
      return null;
    }
    const final: Testimonial = {
      ...draftTestimonial,
      id: draftTestimonial.id || `testimonial-${Date.now()}`,
    };
    const exists = (base.testimonials ?? []).some((t) => t.id === final.id);
    const testimonials = exists
      ? base.testimonials.map((t) => (t.id === final.id ? final : t))
      : [...base.testimonials, final];
    return { next: { ...base, testimonials }, final };
  }

  function deleteTestimonial(id: string) {
    persist({ ...content, testimonials: content.testimonials.filter((t) => t.id !== id) });
    forgetRecord("testimonial", id, draftTestimonial?.id, () => setDraftTestimonial(null));
  }

  /* ---------------- FAQs ---------------- */

  function applyFaq(
    base: SiteContent
  ): { next: SiteContent; final: Faq } | null {
    if (!draftFaq) return null;
    if (!draftFaq.question.trim() || !draftFaq.answer.trim()) {
      setStatus({ kind: "error", message: "Question and answer are required." });
      return null;
    }
    const final: Faq = {
      ...draftFaq,
      id: draftFaq.id || `faq-${Date.now()}`,
    };
    const exists = (base.faqs ?? []).some((f) => f.id === final.id);
    const faqs = exists
      ? base.faqs.map((f) => (f.id === final.id ? final : f))
      : [...base.faqs, final];
    return { next: { ...base, faqs }, final };
  }

  function deleteFaq(id: string) {
    persist({ ...content, faqs: content.faqs.filter((f) => f.id !== id) });
    forgetRecord("faq", id, draftFaq?.id, () => setDraftFaq(null));
  }

  /* ---------------- Branding (hero logo) ---------------- */

  function applyFocal(base: SiteContent): SiteContent {
    return { ...base, imageFocal: imageFocalDraft };
  }

  function setFocalPoint(path: string, point: ImageFocalPoint | null) {
    setImageFocalDraft((prev) => {
      const next = { ...prev };
      if (point) next[path] = point;
      else delete next[path];
      return next;
    });
  }

  function applyBranding(base: SiteContent): SiteContent {
    return {
      ...base,
      heroLogo: heroLogoDraft.trim(),
      heroImage: heroImageDraft.trim(),
      contactAddress: contactAddressDraft.trim(),
      contactPhone: contactPhoneDraft.trim(),
      contactEmail: contactEmailDraft.trim(),
      socialFacebook: socialFacebookDraft.trim(),
      socialInstagram: socialInstagramDraft.trim(),
      socialTiktok: socialTiktokDraft.trim(),
      sectionVisibility: sectionVisibilityDraft,
      socialVisibility: socialVisibilityDraft,
      // The extra site_settings (media slots, chat widget, identity).
      siteSettings: Object.fromEntries(
        Object.entries(siteSettingsDraft).map(([key, value]) => [
          key,
          value.trim(),
        ])
      ),
    };
  }

  /* -------- Site settings (Branding tab, Phase 4) -------- */

  function updateSiteSetting(key: string, value: string) {
    setSiteSettingsDraft((prev) => ({ ...prev, [key]: value }));
  }

  /* ---------------- UI Text (ui_strings) ---------------- */

  function updateUiString(locale: string, key: string, value: string) {
    setUiDraft((prev) => ({
      ...prev,
      [locale]: { ...(prev[locale] ?? {}), [key]: value },
    }));
  }

  function applyUiText(base: SiteContent): SiteContent {
    return { ...base, ui: uiDraft, uiGroups: uiGroupsDraft };
  }

  /* ---------------- Page SEO (page_seo) ---------------- */

  function updatePageSeo(
    routeKey: string,
    locale: "pt" | "en",
    patch: Partial<PageSeoEntry>
  ) {
    setPageSeoDraft((prev) => {
      const current: PageSeoEntry = prev[routeKey]?.[locale] ?? {
        title: "",
        description: "",
        ogImage: "",
      };
      return {
        ...prev,
        [routeKey]: { ...(prev[routeKey] ?? {}), [locale]: { ...current, ...patch } },
      };
    });
  }

  function applyPageSeo(base: SiteContent): SiteContent {
    return { ...base, pageSeo: pageSeoDraft };
  }

  function applyIntro(base: SiteContent): SiteContent {
    // Merge the EN hero strings into the site translations map, keeping
    // any other translated keys (name meaning, home process) untouched.
    const en: Record<string, string> = { ...(base.translations?.en ?? {}) };
    for (const key of ["heroKicker", "heroHeading", "heroOutcome"] as const) {
      const value = heroEnDraft[key].trim();
      if (value) en[key] = value;
      else delete en[key];
    }
    return {
      ...base,
      heroKicker: heroKickerDraft.trim(),
      heroHeading: heroHeadingDraft.trim(),
      heroOutcome: heroOutcomeDraft.trim(),
      translations: Object.keys(en).length > 0 ? { en } : {},
      homeProcess: homeProcessDraft.map((s) => ({
        title: s.title.trim(),
        text: s.text.trim(),
        // Per-step photo + tint (Phase 1 columns) ride along — dropping
        // them here would wipe them from the database on every save.
        image: (s.image ?? "").trim(),
        tint: (s.tint ?? "").trim(),
      })),
      introKicker: introKickerDraft.trim(),
      introHeading: introHeadingDraft.trim(),
      introStats: introStatsDraft.map((s) => ({
        id: s.id,
        value: Number(s.value) || 0,
        label: s.label.trim(),
      })),
    };
  }

  function updateHomeProcessStep(index: number, patch: Partial<ProcessStep>) {
    setHomeProcessDraft((prev) =>
      prev.map((s, i) => (i === index ? { ...s, ...patch } : s))
    );
  }

  function addHomeProcessStep() {
    setHomeProcessDraft((prev) => [...prev, { title: "", text: "" }]);
  }

  function removeHomeProcessStep(index: number) {
    setHomeProcessDraft((prev) => prev.filter((_, i) => i !== index));
  }

  function updateIntroStat(id: string, patch: Partial<IntroStat>) {
    setIntroStatsDraft((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch } : s))
    );
  }

  function addIntroStat() {
    setIntroStatsDraft((prev) => [
      ...prev,
      { id: `s${Date.now()}`, value: 0, label: "" },
    ]);
  }

  function removeIntroStat(id: string) {
    setIntroStatsDraft((prev) => prev.filter((s) => s.id !== id));
  }

  /* ---------------- Services ---------------- */

  /** Trims one service translation the same way saveServices trims the
   *  Portuguese base fields, so what is stored matches what was typed. */
  function cleanServiceTranslation(
    tr: ServiceTranslation
  ): ServiceTranslation {
    return {
      slug: tr.slug.trim(),
      label: tr.label.trim(),
      pageTitle: tr.pageTitle.trim(),
      summary: tr.summary.trim(),
      includesTitle: tr.includesTitle.trim(),
      includes: tr.includes.map((v) => v.trim()).filter(Boolean),
      processSteps: tr.processSteps.map((st) => ({
        title: st.title.trim(),
        text: st.text.trim(),
      })),
      audienceTitle: tr.audienceTitle.trim(),
      audience: tr.audience.map((v) => v.trim()).filter(Boolean),
      audienceNote: tr.audienceNote.trim(),
      audienceImage: tr.audienceImage.trim(),
      extras: tr.extras.map((x) => ({
        heading: x.heading.trim(),
        intro: x.intro.trim(),
        items: x.items.map((it) => ({
          title: it.title.trim(),
          text: it.text.trim(),
        })),
        note: x.note.trim(),
        image: x.image.trim(),
        visual: x.visual.trim(),
      })),
      workStyle: tr.workStyle.map((st) => ({
        title: st.title.trim(),
        text: st.text.trim(),
      })),
      workImage: tr.workImage.trim(),
      fitLine: tr.fitLine.trim(),
    };
  }

  function applyServices(base: SiteContent): SiteContent {
    return {
      ...base,
      servicesKicker: servicesKickerDraft.trim(),
      servicesHeading: servicesHeadingDraft.trim(),
      servicesMore: Number(servicesMoreDraft) || 0,
      services: servicesDraft.map((s) => ({
        id: s.id,
        label: s.label.trim(),
        icon: s.icon,
        slug: (s.slug ?? "").trim(),
        pageTitle: (s.pageTitle ?? "").trim(),
        summary: (s.summary ?? "").trim(),
        includesTitle: (s.includesTitle ?? "").trim(),
        includes: (s.includes ?? []).map((v) => v.trim()).filter(Boolean),
        processSteps: (s.processSteps ?? []).map((st) => ({
          title: st.title.trim(),
          text: st.text.trim(),
        })),
        audienceTitle: (s.audienceTitle ?? "").trim(),
        audience: (s.audience ?? []).map((v) => v.trim()).filter(Boolean),
        audienceNote: (s.audienceNote ?? "").trim(),
        audienceImage: (s.audienceImage ?? "").trim(),
        extras: (s.extras ?? []).map((x) => ({
          heading: x.heading.trim(),
          intro: x.intro.trim(),
          items: x.items.map((it) => ({ title: it.title.trim(), text: it.text.trim() })),
          note: x.note.trim(),
          image: x.image.trim(),
          visual: x.visual.trim(),
        })),
        workStyle: (s.workStyle ?? []).map((st) => ({
          title: st.title.trim(),
          text: st.text.trim(),
        })),
        workImage: (s.workImage ?? "").trim(),
        fitLine: (s.fitLine ?? "").trim(),
        // Per-locale copies (service_translations) — carried through and
        // cleaned; an empty record {} means "no translations", which the
        // save path reads as an explicit removal.
        translations: s.translations
          ? Object.fromEntries(
              Object.entries(s.translations).map(([locale, tr]) => [
                locale,
                cleanServiceTranslation(tr),
              ])
            )
          : undefined,
      })),
    };
  }

  function updateServiceStep(id: string, index: number, patch: Partial<ProcessStep>) {
    setServicesDraft((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              processSteps: (s.processSteps ?? []).map((st, i) =>
                i === index ? { ...st, ...patch } : st
              ),
            }
          : s
      )
    );
  }

  function addServiceStep(id: string) {
    setServicesDraft((prev) =>
      prev.map((s) =>
        s.id === id
          ? { ...s, processSteps: [...(s.processSteps ?? []), { title: "", text: "" }] }
          : s
      )
    );
  }

  function removeServiceStep(id: string, index: number) {
    setServicesDraft((prev) =>
      prev.map((s) =>
        s.id === id
          ? { ...s, processSteps: (s.processSteps ?? []).filter((_, i) => i !== index) }
          : s
      )
    );
  }

  function updateServiceWork(id: string, index: number, patch: Partial<ProcessStep>) {
    setServicesDraft((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              workStyle: (s.workStyle ?? []).map((st, i) =>
                i === index ? { ...st, ...patch } : st
              ),
            }
          : s
      )
    );
  }

  function addServiceWork(id: string) {
    setServicesDraft((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, workStyle: [...(s.workStyle ?? []), { title: "", text: "" }] } : s
      )
    );
  }

  function removeServiceWork(id: string, index: number) {
    setServicesDraft((prev) =>
      prev.map((s) =>
        s.id === id
          ? { ...s, workStyle: (s.workStyle ?? []).filter((_, i) => i !== index) }
          : s
      )
    );
  }

  function updateServiceExtra(id: string, index: number, patch: Partial<ServiceExtra>) {
    setServicesDraft((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              extras: (s.extras ?? []).map((x, i) => (i === index ? { ...x, ...patch } : x)),
            }
          : s
      )
    );
  }

  function addServiceExtra(id: string) {
    setServicesDraft((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              extras: [
                ...(s.extras ?? []),
                { heading: "", intro: "", items: [], note: "", image: "", visual: "" },
              ],
            }
          : s
      )
    );
  }

  function removeServiceExtra(id: string, index: number) {
    setServicesDraft((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, extras: (s.extras ?? []).filter((_, i) => i !== index) } : s
      )
    );
  }

  function updateServiceExtraItem(
    id: string,
    extraIndex: number,
    itemIndex: number,
    patch: Partial<ProcessStep>
  ) {
    setServicesDraft((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              extras: (s.extras ?? []).map((x, xi) =>
                xi === extraIndex
                  ? {
                      ...x,
                      items: x.items.map((it, ii) =>
                        ii === itemIndex ? { ...it, ...patch } : it
                      ),
                    }
                  : x
              ),
            }
          : s
      )
    );
  }

  function addServiceExtraItem(id: string, extraIndex: number) {
    setServicesDraft((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              extras: (s.extras ?? []).map((x, xi) =>
                xi === extraIndex ? { ...x, items: [...x.items, { title: "", text: "" }] } : x
              ),
            }
          : s
      )
    );
  }

  function removeServiceExtraItem(id: string, extraIndex: number, itemIndex: number) {
    setServicesDraft((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              extras: (s.extras ?? []).map((x, xi) =>
                xi === extraIndex
                  ? { ...x, items: x.items.filter((_, ii) => ii !== itemIndex) }
                  : x
              ),
            }
          : s
      )
    );
  }

  function updateService(id: string, patch: Partial<ServiceItem>) {
    setServicesDraft((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }

  function addService() {
    const id = `srv${Date.now()}`;
    setSelectedServiceId(id);
    setServicesDraft((prev) => [
      ...prev,
      {
        id,
        label: "",
        icon: "Code2",
        slug: "",
        pageTitle: "",
        summary: "",
        includesTitle: "",
        includes: [],
        processSteps: [],
        audienceTitle: "",
        audience: [],
        audienceNote: "",
        audienceImage: "",
        extras: [],
        workStyle: [],
        workImage: "",
        fitLine: "",
      },
    ]);
  }

  function removeService(id: string) {
    setServicesDraft((prev) => prev.filter((s) => s.id !== id));
  }

  /* -------- Service translations (the English fieldset) -------- */

  /** Applies a patch to one service's translation for a locale,
   *  creating a blank translation first when none exists yet. */
  function updateServiceTranslation(
    id: string,
    locale: string,
    patch: Partial<ServiceTranslation>
  ) {
    setServicesDraft((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const current = s.translations?.[locale] ?? baseServiceTranslationOf(s);
        return {
          ...s,
          translations: {
            ...(s.translations ?? {}),
            [locale]: { ...current, ...patch },
          },
        };
      })
    );
  }

  function updateServiceTranslationStep(
    id: string,
    locale: string,
    field: "processSteps" | "workStyle",
    index: number,
    patch: Partial<ProcessStep>
  ) {
    setServicesDraft((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const current = s.translations?.[locale] ?? baseServiceTranslationOf(s);
        return {
          ...s,
          translations: {
            ...(s.translations ?? {}),
            [locale]: {
              ...current,
              [field]: current[field].map((st, i) =>
                i === index ? { ...st, ...patch } : st
              ),
            },
          },
        };
      })
    );
  }

  function addServiceTranslationStep(
    id: string,
    locale: string,
    field: "processSteps" | "workStyle"
  ) {
    setServicesDraft((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const current = s.translations?.[locale] ?? baseServiceTranslationOf(s);
        return {
          ...s,
          translations: {
            ...(s.translations ?? {}),
            [locale]: {
              ...current,
              [field]: [...current[field], { title: "", text: "" }],
            },
          },
        };
      })
    );
  }

  function removeServiceTranslationStep(
    id: string,
    locale: string,
    field: "processSteps" | "workStyle",
    index: number
  ) {
    setServicesDraft((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const current = s.translations?.[locale] ?? baseServiceTranslationOf(s);
        return {
          ...s,
          translations: {
            ...(s.translations ?? {}),
            [locale]: {
              ...current,
              [field]: current[field].filter((_, i) => i !== index),
            },
          },
        };
      })
    );
  }

  function updateServiceTranslationExtra(
    id: string,
    locale: string,
    index: number,
    patch: Partial<ServiceExtra>
  ) {
    setServicesDraft((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const current = s.translations?.[locale] ?? baseServiceTranslationOf(s);
        return {
          ...s,
          translations: {
            ...(s.translations ?? {}),
            [locale]: {
              ...current,
              extras: current.extras.map((x, i) =>
                i === index ? { ...x, ...patch } : x
              ),
            },
          },
        };
      })
    );
  }

  function addServiceTranslationExtra(id: string, locale: string) {
    setServicesDraft((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const current = s.translations?.[locale] ?? baseServiceTranslationOf(s);
        return {
          ...s,
          translations: {
            ...(s.translations ?? {}),
            [locale]: {
              ...current,
              extras: [
                ...current.extras,
                { heading: "", intro: "", items: [], note: "", image: "", visual: "" },
              ],
            },
          },
        };
      })
    );
  }

  function removeServiceTranslationExtra(id: string, locale: string, index: number) {
    setServicesDraft((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const current = s.translations?.[locale] ?? baseServiceTranslationOf(s);
        return {
          ...s,
          translations: {
            ...(s.translations ?? {}),
            [locale]: {
              ...current,
              extras: current.extras.filter((_, i) => i !== index),
            },
          },
        };
      })
    );
  }

  function updateServiceTranslationExtraItem(
    id: string,
    locale: string,
    extraIndex: number,
    itemIndex: number,
    patch: Partial<ProcessStep>
  ) {
    setServicesDraft((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const current = s.translations?.[locale] ?? baseServiceTranslationOf(s);
        return {
          ...s,
          translations: {
            ...(s.translations ?? {}),
            [locale]: {
              ...current,
              extras: current.extras.map((x, xi) =>
                xi === extraIndex
                  ? {
                      ...x,
                      items: x.items.map((it, ii) =>
                        ii === itemIndex ? { ...it, ...patch } : it
                      ),
                    }
                  : x
              ),
            },
          },
        };
      })
    );
  }

  function addServiceTranslationExtraItem(
    id: string,
    locale: string,
    extraIndex: number
  ) {
    setServicesDraft((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const current = s.translations?.[locale] ?? baseServiceTranslationOf(s);
        return {
          ...s,
          translations: {
            ...(s.translations ?? {}),
            [locale]: {
              ...current,
              extras: current.extras.map((x, xi) =>
                xi === extraIndex
                  ? { ...x, items: [...x.items, { title: "", text: "" }] }
                  : x
              ),
            },
          },
        };
      })
    );
  }

  function removeServiceTranslationExtraItem(
    id: string,
    locale: string,
    extraIndex: number,
    itemIndex: number
  ) {
    setServicesDraft((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const current = s.translations?.[locale] ?? baseServiceTranslationOf(s);
        return {
          ...s,
          translations: {
            ...(s.translations ?? {}),
            [locale]: {
              ...current,
              extras: current.extras.map((x, xi) =>
                xi === extraIndex
                  ? { ...x, items: x.items.filter((_, ii) => ii !== itemIndex) }
                  : x
              ),
            },
          },
        };
      })
    );
  }

  /* ---------------- Work ---------------- */

  function applyWork(base: SiteContent): SiteContent {
    return {
      ...base,
      workHeading: workHeadingDraft.trim(),
      workSubtext: workSubtextDraft.trim(),
      works: worksDraft.map((w) => ({
        id: w.id,
        title: w.title.trim(),
        text: w.text.trim(),
        image: w.image.trim(),
        tags: w.tags.map((t) => t.trim()).filter(Boolean),
        slug: (w.slug ?? "").trim(),
        caseProblem: (w.caseProblem ?? "").trim(),
        caseSolution: (w.caseSolution ?? "").trim(),
        caseResults: (w.caseResults ?? "").trim(),
        // Extended case fields (Phase 1 columns) — carried through so a
        // Work save writes them instead of wiping them.
        caseClient: (w.caseClient ?? []).map((p) => p.trim()).filter(Boolean),
        caseStats: (w.caseStats ?? [])
          .map((st) => ({ value: st.value.trim(), label: st.label.trim() }))
          .filter((st) => st.value || st.label),
        caseStatsCaption: (w.caseStatsCaption ?? "").trim(),
        caseBreakImage: (w.caseBreakImage ?? "").trim(),
        caseDeliverables: (w.caseDeliverables ?? [])
          .map((d) => d.trim())
          .filter(Boolean),
        gallery: (w.gallery ?? []).map((g) => g.trim()).filter(Boolean),
        serviceSlugs: (w.serviceSlugs ?? []).map((t) => t.trim()).filter(Boolean),
      })),
    };
  }

  function updateWork(id: string, patch: Partial<WorkItem>) {
    setWorksDraft((prev) => prev.map((w) => (w.id === id ? { ...w, ...patch } : w)));
  }

  function addWork() {
    const id = `w${Date.now()}`;
    setSelectedWorkId(id);
    setWorksDraft((prev) => [
      ...prev,
      {
        id,
        title: "",
        text: "",
        image: "",
        tags: [],
        slug: "",
        caseProblem: "",
        caseSolution: "",
        caseResults: "",
        caseClient: [],
        caseStats: [],
        caseStatsCaption: "",
        caseBreakImage: "",
        caseDeliverables: [],
        gallery: [],
        serviceSlugs: [],
      },
    ]);
  }

  function updateWorkStat(
    id: string,
    index: number,
    patch: Partial<{ value: string; label: string }>
  ) {
    setWorksDraft((prev) =>
      prev.map((w) =>
        w.id === id
          ? {
              ...w,
              caseStats: (w.caseStats ?? []).map((st, i) =>
                i === index ? { ...st, ...patch } : st
              ),
            }
          : w
      )
    );
  }

  function addWorkStat(id: string) {
    setWorksDraft((prev) =>
      prev.map((w) =>
        w.id === id
          ? { ...w, caseStats: [...(w.caseStats ?? []), { value: "", label: "" }] }
          : w
      )
    );
  }

  function removeWorkStat(id: string, index: number) {
    setWorksDraft((prev) =>
      prev.map((w) =>
        w.id === id
          ? { ...w, caseStats: (w.caseStats ?? []).filter((_, i) => i !== index) }
          : w
      )
    );
  }

  function removeWork(id: string) {
    setWorksDraft((prev) => prev.filter((w) => w.id !== id));
  }

  /* ---------------- Clients ---------------- */

  function applyClient(
    base: SiteContent
  ): { next: SiteContent; final: ClientItem } | null {
    if (!draftClient) return null;
    if (!draftClient.name.trim()) {
      setStatus({ kind: "error", message: "Client name is required." });
      return null;
    }
    const final: ClientItem = {
      ...draftClient,
      id: draftClient.id || `client-${Date.now()}`,
      name: draftClient.name.trim(),
      logo: draftClient.logo.trim(),
      url: draftClient.url?.trim() || undefined,
      caseSlug: draftClient.caseSlug?.trim() || undefined,
    };
    const exists = (base.clients ?? []).some((c) => c.id === final.id);
    const clients = exists
      ? base.clients.map((c) => (c.id === final.id ? final : c))
      : [...base.clients, final];
    return { next: { ...base, clients }, final };
  }

  function deleteClient(id: string) {
    persist({ ...content, clients: content.clients.filter((c) => c.id !== id) });
    forgetRecord("client", id, draftClient?.id, () => setDraftClient(null));
  }

  /* ---------------- About ---------------- */

  function applyAbout(base: SiteContent): SiteContent {
    return {
      ...base,
      about: {
        whoWeAre: aboutDraft.whoWeAre.trim(),
        founderPhoto: aboutDraft.founderPhoto.trim(),
        founderGreeting: aboutDraft.founderGreeting.trim(),
        founderRole: aboutDraft.founderRole.trim(),
        founderHelp: aboutDraft.founderHelp.trim(),
        founderHighlight: aboutDraft.founderHighlight.trim(),
        founderBridge: aboutDraft.founderBridge.trim(),
        founderStory: aboutDraft.founderStory.trim(),
        nameTitle: aboutDraft.nameTitle.trim(),
        nameText: aboutDraft.nameText.trim(),
        bridgeText: aboutDraft.bridgeText.trim(),
        steps: aboutDraft.steps.map((s) => ({
          title: s.title.trim(),
          text: s.text.trim(),
        })),
        values: aboutDraft.values.map((v) => ({
          title: v.title.trim(),
          text: v.text.trim(),
        })),
        closingLine: aboutDraft.closingLine.trim(),
      },
    };
  }

  function updateAboutStep(index: number, patch: Partial<{ title: string; text: string }>) {
    setAboutDraft((prev) => ({
      ...prev,
      steps: prev.steps.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    }));
  }

  function addAboutStep() {
    setAboutDraft((prev) => ({ ...prev, steps: [...prev.steps, { title: "", text: "" }] }));
  }

  function removeAboutStep(index: number) {
    setAboutDraft((prev) => ({
      ...prev,
      steps: prev.steps.filter((_, i) => i !== index),
    }));
  }

  function updateAboutValue(index: number, patch: Partial<{ title: string; text: string }>) {
    setAboutDraft((prev) => ({
      ...prev,
      values: prev.values.map((v, i) => (i === index ? { ...v, ...patch } : v)),
    }));
  }

  function addAboutValue() {
    setAboutDraft((prev) => ({ ...prev, values: [...prev.values, { title: "", text: "" }] }));
  }

  function removeAboutValue(index: number) {
    setAboutDraft((prev) => ({
      ...prev,
      values: prev.values.filter((_, i) => i !== index),
    }));
  }

  /* ---------------- Pricing ---------------- */

  function applyPricing(base: SiteContent): SiteContent {
    return {
      ...base,
      pricingPackages: pricingDraft.map((p) => ({
        id: p.id,
        name: p.name.trim(),
        // Per-locale package names (pricing_package_translations).
        translations: p.translations
          ? Object.fromEntries(
              Object.entries(p.translations).map(([locale, tr]) => [
                locale,
                { name: tr.name.trim() },
              ])
            )
          : undefined,
        plans: p.plans.map((pl) => ({
          name: pl.name.trim(),
          price: pl.price.trim(),
          // Per-locale plan names (pricing_plan_translations).
          translations: pl.translations
            ? Object.fromEntries(
                Object.entries(pl.translations).map(([locale, tr]) => [
                  locale,
                  { name: tr.name.trim() },
                ])
              )
            : undefined,
          features: pl.features.map((f) => ({
            label: f.label.trim(),
            value: f.value,
          })),
        })),
      })),
      // The shared feature vocabulary (pricing_feature_texts).
      pricingFeatureTexts: pricingFeatureTextsDraft,
      pricingHero: pricingHeroDraft.trim(),
      pricingNoteHeading: pricingNoteHeadingDraft.trim(),
      pricingNoteText: pricingNoteTextDraft.trim(),
      pricingNoteContact: pricingNoteContactDraft.trim(),
    };
  }

  /* -------- Pricing feature texts (shared vocabulary) -------- */

  function updateFeatureText(
    locale: string,
    kind: "label" | "value",
    sourceKey: string,
    text: string
  ) {
    setPricingFeatureTextsDraft((prev) => ({
      ...prev,
      [locale]: {
        label: { ...(prev[locale]?.label ?? {}) },
        value: { ...(prev[locale]?.value ?? {}) },
        [kind]: { ...(prev[locale]?.[kind] ?? {}), [sourceKey]: text },
      },
    }));
  }

  function removeFeatureText(
    locale: string,
    kind: "label" | "value",
    sourceKey: string
  ) {
    setPricingFeatureTextsDraft((prev) => {
      const dict = { ...(prev[locale]?.[kind] ?? {}) };
      delete dict[sourceKey];
      return {
        ...prev,
        [locale]: {
          label: { ...(prev[locale]?.label ?? {}) },
          value: { ...(prev[locale]?.value ?? {}) },
          [kind]: dict,
        },
      };
    });
  }

  function addFeatureText(locale: string, kind: "label" | "value") {
    const slot = `${locale}:${kind}`;
    const draft = featureTextNew[slot];
    const text = (draft?.text ?? "").trim();
    if (!text) {
      setStatus({
        kind: "error",
        message: "Type the feature text first.",
      });
      return;
    }
    // One field, in the writing language. Writing in English adds the
    // wording with an empty translation (filled in on save); writing
    // in Portuguese adds it as its own translation, and the server
    // works out the English wording on save.
    const key = text.toLowerCase();
    updateFeatureText(locale, kind, key, writingLang === "pt" ? text : "");
    setFeatureTextNew((prev) => ({ ...prev, [slot]: { key: "", text: "" } }));
  }

  function updatePricingPackage(id: string, patch: Partial<PricingPackage>) {
    setPricingDraft((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  function addPricingPackage() {
    const id = `pkg${Date.now()}`;
    setPricingDraft((prev) => [
      ...prev,
      {
        id,
        name: "",
        plans: [
          { name: "ECONOMIC", price: "", features: [] },
          { name: "BUDGET", price: "", features: [] },
          { name: "STANDARD", price: "", features: [] },
        ],
      },
    ]);
    setExpandedPackage(id); // open it straight away for editing
  }

  function removePricingPackage(id: string) {
    setPricingDraft((prev) => prev.filter((p) => p.id !== id));
  }

  function updatePricingPlan(
    pkgId: string,
    planIndex: number,
    patch: Partial<PricingPackage["plans"][number]>
  ) {
    setPricingDraft((prev) =>
      prev.map((p) =>
        p.id === pkgId
          ? {
              ...p,
              plans: p.plans.map((pl, i) => (i === planIndex ? { ...pl, ...patch } : pl)),
            }
          : p
      )
    );
  }

  function updatePricingFeature(
    pkgId: string,
    planIndex: number,
    featureIndex: number,
    patch: Partial<{ label: string; value: string }>
  ) {
    setPricingDraft((prev) =>
      prev.map((p) =>
        p.id === pkgId
          ? {
              ...p,
              plans: p.plans.map((pl, i) =>
                i === planIndex
                  ? {
                      ...pl,
                      features: pl.features.map((f, fi) =>
                        fi === featureIndex ? { ...f, ...patch } : f
                      ),
                    }
                  : pl
              ),
            }
          : p
      )
    );
  }

  function addPricingFeature(pkgId: string, planIndex: number) {
    setPricingDraft((prev) =>
      prev.map((p) =>
        p.id === pkgId
          ? {
              ...p,
              plans: p.plans.map((pl, i) =>
                i === planIndex
                  ? { ...pl, features: [...pl.features, { label: "", value: "" }] }
                  : pl
              ),
            }
          : p
      )
    );
  }

  function removePricingFeature(pkgId: string, planIndex: number, featureIndex: number) {
    setPricingDraft((prev) =>
      prev.map((p) =>
        p.id === pkgId
          ? {
              ...p,
              plans: p.plans.map((pl, i) =>
                i === planIndex
                  ? { ...pl, features: pl.features.filter((_, fi) => fi !== featureIndex) }
                  : pl
              ),
            }
          : p
      )
    );
  }

  function applyLegal(
    section: "privacy" | "terms",
    base: SiteContent
  ): SiteContent {
    return section === "privacy"
      ? { ...base, privacyPolicy: privacyDraft }
      : { ...base, terms: termsDraft };
  }

  /* ================= One save model: snapshot, dirty tracking, save bar ===
   *
   * Every section edits DRAFT state. A snapshot of all drafts is taken when
   * the content loads and again after every successful save; the sticky
   * save bar compares the live drafts against that snapshot (per section),
   * so "unsaved changes" is always honest. Save folds ONLY the changed
   * sections' merges into one full-store PUT — the same payload the old
   * per-tab Save buttons sent, one section slice at a time.
   */

  function draftsBundle(): DraftsBundle {
    return {
      intro: {
        heroKicker: heroKickerDraft,
        heroHeading: heroHeadingDraft,
        heroOutcome: heroOutcomeDraft,
        heroEn: heroEnDraft,
        introKicker: introKickerDraft,
        introHeading: introHeadingDraft,
        introStats: introStatsDraft,
        homeProcess: homeProcessDraft,
      },
      services: {
        kicker: servicesKickerDraft,
        heading: servicesHeadingDraft,
        more: servicesMoreDraft,
        items: servicesDraft,
      },
      work: { heading: workHeadingDraft, subtext: workSubtextDraft, items: worksDraft },
      about: aboutDraft,
      pricing: {
        packages: pricingDraft,
        hero: pricingHeroDraft,
        noteHeading: pricingNoteHeadingDraft,
        noteText: pricingNoteTextDraft,
        noteContact: pricingNoteContactDraft,
        featureTexts: pricingFeatureTextsDraft,
      },
      branding: {
        heroLogo: heroLogoDraft,
        heroImage: heroImageDraft,
        address: contactAddressDraft,
        phone: contactPhoneDraft,
        email: contactEmailDraft,
        facebook: socialFacebookDraft,
        instagram: socialInstagramDraft,
        tiktok: socialTiktokDraft,
        sectionVisibility: sectionVisibilityDraft,
        socialVisibility: socialVisibilityDraft,
        siteSettings: siteSettingsDraft,
      },
      uitext: { ui: uiDraft, uiGroups: uiGroupsDraft },
      seo: pageSeoDraft,
      privacy: privacyDraft,
      terms: termsDraft,
      focal: imageFocalDraft,
    };
  }

  function captureSnapshot() {
    const bundle = draftsBundle();
    snapshotData.current = JSON.parse(JSON.stringify(bundle)) as DraftsBundle;
    setSnapshotJson(stableStringify(bundle));
  }

  /**
   * The full draft store for the live preview: EVERY slice folded into
   * the loaded store unconditionally (the save path folds only dirty
   * slices; the preview must show the draft exactly as it would save).
   * The apply* merges are reused untouched — the preview can never
   * diverge from what Save changes would write. An open record editor
   * folds in only when it has unsaved edits AND passes the same
   * validation the save path applies (checked inline first, because
   * the apply* functions report failures through the status line and
   * the preview must not raise save errors as a side effect).
   */
  function buildDraftStore(): SiteContent {
    let next = content;
    if (draftBlog && isRecordDirty("blog", draftBlog) && draftBlog.title.trim()) {
      const r = applyBlog(next);
      if (r) next = r.next;
    }
    if (draftCareer && isRecordDirty("career", draftCareer) && draftCareer.title.trim()) {
      const r = applyCareer(next);
      if (r) next = r.next;
    }
    if (
      draftTestimonial &&
      isRecordDirty("testimonial", draftTestimonial) &&
      draftTestimonial.name.trim() &&
      draftTestimonial.quote.trim()
    ) {
      const r = applyTestimonial(next);
      if (r) next = r.next;
    }
    if (
      draftFaq &&
      isRecordDirty("faq", draftFaq) &&
      draftFaq.question.trim() &&
      draftFaq.answer.trim()
    ) {
      const r = applyFaq(next);
      if (r) next = r.next;
    }
    if (draftClient && isRecordDirty("client", draftClient) && draftClient.name.trim()) {
      const r = applyClient(next);
      if (r) next = r.next;
    }
    next = applyIntro(next);
    next = applyServices(next);
    next = applyWork(next);
    next = applyAbout(next);
    next = applyPricing(next);
    next = applyBranding(next);
    next = applyUiText(next);
    next = applyPageSeo(next);
    next = applyLegal("privacy", next);
    next = applyLegal("terms", next);
    next = applyFocal(next);
    return next;
  }

  function sliceDirty<K extends keyof DraftsBundle>(key: K): boolean {
    const snap = snapshotData.current;
    if (!snap) return false;
    return stableStringify(draftsBundle()[key]) !== stableStringify(snap[key]);
  }

  function restoreBundle(bundle: DraftsBundle) {
    const b = JSON.parse(JSON.stringify(bundle)) as DraftsBundle;
    setHeroKickerDraft(b.intro.heroKicker);
    setHeroHeadingDraft(b.intro.heroHeading);
    setHeroOutcomeDraft(b.intro.heroOutcome);
    setHeroEnDraft(b.intro.heroEn);
    setIntroKickerDraft(b.intro.introKicker);
    setIntroHeadingDraft(b.intro.introHeading);
    setIntroStatsDraft(b.intro.introStats);
    setHomeProcessDraft(b.intro.homeProcess);
    setServicesKickerDraft(b.services.kicker);
    setServicesHeadingDraft(b.services.heading);
    setServicesMoreDraft(b.services.more);
    setServicesDraft(b.services.items);
    setWorkHeadingDraft(b.work.heading);
    setWorkSubtextDraft(b.work.subtext);
    setWorksDraft(b.work.items);
    setAboutDraft(b.about);
    setPricingDraft(b.pricing.packages);
    setPricingHeroDraft(b.pricing.hero);
    setPricingNoteHeadingDraft(b.pricing.noteHeading);
    setPricingNoteTextDraft(b.pricing.noteText);
    setPricingNoteContactDraft(b.pricing.noteContact);
    setPricingFeatureTextsDraft(b.pricing.featureTexts);
    setHeroLogoDraft(b.branding.heroLogo);
    setHeroImageDraft(b.branding.heroImage);
    setContactAddressDraft(b.branding.address);
    setContactPhoneDraft(b.branding.phone);
    setContactEmailDraft(b.branding.email);
    setSocialFacebookDraft(b.branding.facebook);
    setSocialInstagramDraft(b.branding.instagram);
    setSocialTiktokDraft(b.branding.tiktok);
    setSectionVisibilityDraft(b.branding.sectionVisibility);
    setSocialVisibilityDraft(b.branding.socialVisibility);
    setSiteSettingsDraft(b.branding.siteSettings);
    setUiDraft(b.uitext.ui);
    setUiGroupsDraft(b.uitext.uiGroups);
    setPageSeoDraft(b.seo);
    setPrivacyDraft(b.privacy);
    setTermsDraft(b.terms);
    setImageFocalDraft(b.focal ?? {});
  }

  /* -------- Record editors (blog, careers, reviews, FAQs, clients) ------ */

  function isRecordDirty(kind: string, draft: unknown): boolean {
    if (draft == null) return false;
    const snap = recordSnapshots.current[kind];
    if (snap === undefined) return false;
    return stableStringify(draft) !== snap;
  }

  function anyRecordDirty(): boolean {
    return (
      isRecordDirty("blog", draftBlog) ||
      isRecordDirty("career", draftCareer) ||
      isRecordDirty("testimonial", draftTestimonial) ||
      isRecordDirty("faq", draftFaq) ||
      isRecordDirty("client", draftClient)
    );
  }

  /** Opens a record in the detail pane, remembering its saved state. */
  function openRecord<T>(kind: string, record: T, set: (r: T) => void) {
    set(record);
    recordSnapshots.current[kind] = stableStringify(record);
  }

  /** Starts a brand-new record, guarding an unsaved one already open. */
  function startRecord<T>(
    kind: string,
    current: T | null,
    blank: T,
    set: (r: T | null) => void,
    itemName: string
  ) {
    if (
      current &&
      isRecordDirty(kind, current) &&
      !window.confirm(
        `You haven't saved the ${itemName} you're editing. Start a new one and lose those changes?`
      )
    ) {
      return;
    }
    set(blank);
    recordSnapshots.current[kind] = stableStringify(blank);
  }

  /** Closes the detail pane, confirming first when the record has edits. */
  function closeRecord<T>(
    kind: string,
    current: T | null,
    set: (r: T | null) => void,
    itemName: string
  ) {
    if (
      current &&
      isRecordDirty(kind, current) &&
      !window.confirm(`Throw away the changes you made to this ${itemName}?`)
    ) {
      return;
    }
    set(null);
    delete recordSnapshots.current[kind];
  }

  /** After a delete, forget an open editor that pointed at the record. */
  function forgetRecord(kind: string, id: string, currentId: string | undefined, close: () => void) {
    if (currentId !== undefined && currentId === id) {
      close();
      delete recordSnapshots.current[kind];
    }
  }

  /* ------------------------- Save / discard ------------------------------ */

  async function saveAll() {
    if (saving) return;
    let next = content;
    const savedRecords: {
      blog?: BlogPost;
      career?: Career;
      testimonial?: Testimonial;
      faq?: Faq;
      client?: ClientItem;
    } = {};

    // Record editors first — their validation can stop the whole save.
    if (draftBlog && isRecordDirty("blog", draftBlog)) {
      const r = applyBlog(next);
      if (!r) return;
      next = r.next;
      savedRecords.blog = r.final;
    }
    if (draftCareer && isRecordDirty("career", draftCareer)) {
      const r = applyCareer(next);
      if (!r) return;
      next = r.next;
      savedRecords.career = r.final;
    }
    if (draftTestimonial && isRecordDirty("testimonial", draftTestimonial)) {
      const r = applyTestimonial(next);
      if (!r) return;
      next = r.next;
      savedRecords.testimonial = r.final;
    }
    if (draftFaq && isRecordDirty("faq", draftFaq)) {
      const r = applyFaq(next);
      if (!r) return;
      next = r.next;
      savedRecords.faq = r.final;
    }
    if (draftClient && isRecordDirty("client", draftClient)) {
      const r = applyClient(next);
      if (!r) return;
      next = r.next;
      savedRecords.client = r.final;
    }

    // Section slices — only the ones that actually changed.
    if (sliceDirty("intro")) next = applyIntro(next);
    if (sliceDirty("services")) next = applyServices(next);
    if (sliceDirty("work")) next = applyWork(next);
    if (sliceDirty("about")) next = applyAbout(next);
    if (sliceDirty("pricing")) next = applyPricing(next);
    if (sliceDirty("branding")) next = applyBranding(next);
    if (sliceDirty("uitext")) next = applyUiText(next);
    if (sliceDirty("seo")) next = applyPageSeo(next);
    if (sliceDirty("privacy")) next = applyLegal("privacy", next);
    if (sliceDirty("terms")) next = applyLegal("terms", next);
    if (sliceDirty("focal")) next = applyFocal(next);

    const ok = await persist(next);
    if (!ok) {
      setSaveBarState("error");
      return;
    }
    // Keep open record editors open, now showing their saved state.
    if (savedRecords.blog) {
      setDraftBlog({ ...savedRecords.blog });
      recordSnapshots.current.blog = stableStringify(savedRecords.blog);
    }
    if (savedRecords.career) {
      setDraftCareer({ ...savedRecords.career });
      recordSnapshots.current.career = stableStringify(savedRecords.career);
    }
    if (savedRecords.testimonial) {
      setDraftTestimonial({ ...savedRecords.testimonial });
      recordSnapshots.current.testimonial = stableStringify(savedRecords.testimonial);
    }
    if (savedRecords.faq) {
      setDraftFaq({ ...savedRecords.faq });
      recordSnapshots.current.faq = stableStringify(savedRecords.faq);
    }
    if (savedRecords.client) {
      setDraftClient({ ...savedRecords.client });
      recordSnapshots.current.client = stableStringify(savedRecords.client);
    }
    captureSnapshot();
    const summary = lastSaveSummary.current;
    setSaveNote(
      summary.translatedCount > 0
        ? `Saved · ${summary.translatedCount} text${summary.translatedCount === 1 ? "" : "s"} translated automatically`
        : summary.pendingCount > 0
          ? `Saved · ${summary.pendingCount} translation${summary.pendingCount === 1 ? "" : "s"} pending, will retry automatically`
          : ""
    );
    setSaveBarState("saved");
    if (savedTimer.current) window.clearTimeout(savedTimer.current);
    savedTimer.current = window.setTimeout(() => setSaveBarState("idle"), 4000);
  }

  function discardAll() {
    if (snapshotData.current) restoreBundle(snapshotData.current);
    if (draftBlog && isRecordDirty("blog", draftBlog)) {
      setDraftBlog(null);
      delete recordSnapshots.current.blog;
    }
    if (draftCareer && isRecordDirty("career", draftCareer)) {
      setDraftCareer(null);
      delete recordSnapshots.current.career;
    }
    if (draftTestimonial && isRecordDirty("testimonial", draftTestimonial)) {
      setDraftTestimonial(null);
      delete recordSnapshots.current.testimonial;
    }
    if (draftFaq && isRecordDirty("faq", draftFaq)) {
      setDraftFaq(null);
      delete recordSnapshots.current.faq;
    }
    if (draftClient && isRecordDirty("client", draftClient)) {
      setDraftClient(null);
      delete recordSnapshots.current.client;
    }
    setSaveBarState("idle");
    setStatus(null);
  }

  /** Section navigation with the unsaved-changes guard. */
  function goTab(nextTab: Tab): boolean {
    if (nextTab === tab) {
      setDrawerOpen(false);
      return true;
    }
    if (
      dirty &&
      !window.confirm(
        "You have unsaved changes. Leave this section anyway? They stay unsaved (and listed here) until you press Save changes."
      )
    ) {
      return false;
    }
    setTab(nextTab);
    setDrawerOpen(false);
    return true;
  }

  /* ------------------------- Small shared pieces ------------------------- */

  /** PT | EN segmented toggle for editors with per-language fields. */
  function renderLangToggle(
    value: "pt" | "en",
    set: (v: "pt" | "en") => void,
    label: string
  ) {
    return (
      <div className="admin-lang-toggle" role="tablist" aria-label={label}>
        <button
          type="button"
          role="tab"
          aria-selected={value === "pt"}
          className={value === "pt" ? "active" : ""}
          onClick={() => set("pt")}
        >
          PT · Português
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={value === "en"}
          className={value === "en" ? "active" : ""}
          onClick={() => set("en")}
        >
          EN · English
        </button>
      </div>
    );
  }

  /** A collapsible block, used on the long settings-style pages. */
  function renderDisclosure(
    id: string,
    title: string,
    children: React.ReactNode,
    defaultOpen = false
  ) {
    const open = openBlocks[id] ?? defaultOpen;
    return (
      <div className="admin-disclosure" key={id}>
        <button
          type="button"
          className="admin-disclosure-head"
          aria-expanded={open}
          onClick={() =>
            setOpenBlocks((prev) => ({ ...prev, [id]: !open }))
          }
        >
          <span>{title}</span>
          <ChevronDown
            size={16}
            style={{ transform: open ? "rotate(180deg)" : "none", flex: "none" }}
          />
        </button>
        {open && <div className="admin-disclosure-body">{children}</div>}
      </div>
    );
  }

  /* ------------------------------ Dashboard ------------------------------ */

  function renderDashboard() {
    const counts: Array<{
      tab: Tab;
      label: string;
      singular: string;
      n: number;
      emptyTitle: string;
      emptyHint: string;
      add: () => void;
    }> = [
      {
        tab: "services",
        label: "Services",
        singular: "Service",
        n: content.services.length,
        emptyTitle: "No services yet",
        emptyHint: "Add a service",
        add: addService,
      },
      {
        tab: "work",
        label: "Projects",
        singular: "Project",
        n: content.works.length,
        emptyTitle: "No projects yet",
        emptyHint: "Add a project",
        add: addWork,
      },
      {
        tab: "blogs",
        label: "Blog posts",
        singular: "Blog post",
        n: content.blogs.length,
        emptyTitle: "No posts yet",
        emptyHint: "Write the first post",
        add: () => startRecord("blog", draftBlog, blankBlog(), setDraftBlog, "post"),
      },
      {
        tab: "testimonials",
        label: "Customer reviews",
        singular: "Customer review",
        n: content.testimonials.length,
        emptyTitle: "No reviews yet",
        emptyHint: "Add the first review",
        add: () =>
          startRecord("testimonial", draftTestimonial, blankTestimonial(), setDraftTestimonial, "review"),
      },
      {
        tab: "careers",
        label: "Careers",
        singular: "Career opening",
        n: content.careers.length,
        emptyTitle: "No open roles",
        emptyHint: "Add a job",
        add: () => startRecord("career", draftCareer, blankCareer(), setDraftCareer, "job posting"),
      },
    ];
    const actions: Array<{ label: string; hint: string; run: () => void }> = [
      { label: "Edit homepage", hint: "Headline, intro and process steps", run: () => goTab("intro") },
      { label: "Update services", hint: "What you offer, in both languages", run: () => goTab("services") },
      {
        label: "Write a blog post",
        hint: "Publish a new article, or update an old one",
        run: () => {
          if (goTab("blogs")) {
            startRecord("blog", draftBlog, blankBlog(), setDraftBlog, "post");
          }
        },
      },
      { label: "Update pricing", hint: "Packages, plans and prices", run: () => goTab("pricing") },
    ];
    return (
      <div className="admin-dash">
        <div className="admin-card">
          <div className="admin-card-head">
            <h2>Welcome back</h2>
          </div>
          <p className="admin-hint" style={{ marginBottom: 18 }}>
            What would you like to update today? Nothing goes live until you
            press <strong>Save changes</strong>.
          </p>
          <div className="admin-dash-actions">
            {actions.map((a) => (
              <button
                key={a.label}
                type="button"
                className="admin-action-card"
                onClick={a.run}
              >
                <strong>{a.label}</strong>
                <span>{a.hint}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <h3 className="admin-dash-overview-title">Website overview</h3>
          <div className="admin-dash-counts">
            {counts.map((c) =>
              c.n === 0 ? (
                <button
                  key={c.tab}
                  type="button"
                  className="admin-count-card admin-count-card-empty"
                  onClick={() => {
                    if (goTab(c.tab)) c.add();
                  }}
                >
                  <strong>{c.emptyTitle}</strong>
                  <span>{c.emptyHint} →</span>
                </button>
              ) : (
                <button
                  key={c.tab}
                  type="button"
                  className="admin-count-card"
                  onClick={() => goTab(c.tab)}
                >
                  <strong>{c.n}</strong>
                  <span>{c.n === 1 ? c.singular : c.label}</span>
                </button>
              )
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ---------------- Render: Blogs ---------------- */

  function renderBlogList() {
    return (
      <div className="admin-card">
        <div className="admin-card-head">
          <h2>Blog posts ({content.blogs.length})</h2>
        </div>
        <div className="admin-md">
          <div className="admin-md-side">
            <div className="admin-md-list">
              {content.blogs.length === 0 ? (
                <p className="empty-state">No blog posts yet. Write your first one.</p>
              ) : (
                content.blogs.map((blog) => (
                  <div key={blog.id} className="admin-md-row">
                    <button
                      type="button"
                      className={`admin-md-item${draftBlog?.id === blog.id ? " active" : ""}`}
                      onClick={() => {
                        openRecord("blog", { ...blog }, setDraftBlog);
                        postPreviewFocus("article");
                      }}
                    >
                      <strong>{blog.title}</strong>
                      <span>
                        /{blog.slug} · {blog.date} · {blog.lang === "pt" ? "PT" : "EN"}
                      </span>
                    </button>
                    <ConfirmDeleteButton
                      onConfirm={() => deleteBlog(blog.id)}
                      ariaLabel={`Delete post ${blog.title}`}
                    >
                      <Trash2 size={14} />
                    </ConfirmDeleteButton>
                  </div>
                ))
              )}
            </div>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              style={{ marginTop: 10 }}
              onClick={() =>
                startRecord("blog", draftBlog, blankBlog(), setDraftBlog, "post")
              }
            >
              <Plus size={14} /> Write a blog post
            </button>
          </div>
          <div className="admin-md-detail">
            {draftBlog ? (
              <>
                <div className="admin-card-head">
                  <h2>{draftBlog.id ? "Edit blog post" : "New blog post"}</h2>
                  <button
                    type="button"
                    className="admin-btn"
                    onClick={() => closeRecord("blog", draftBlog, setDraftBlog, "post")}
                  >
                    <X size={14} /> Close
                  </button>
                </div>
                <div className="admin-form">
                  <div className="admin-field" data-ow-field="title">
                    <label>Title *</label>
                    <input
                      className="admin-input"
                      value={draftBlog.title}
                      onChange={(e) =>
                        setDraftBlog({
                          ...draftBlog,
                          title: e.target.value,
                          slug: draftBlog.slug || slugify(e.target.value),
                        })
                      }
                      placeholder="Post title"
                    />
                  </div>
                  <div className="admin-form-row">
                    <div className="admin-field" data-ow-field="slug">
                      <label>Slug (URL)</label>
                      <input
                        className="admin-input"
                        value={draftBlog.slug}
                        onChange={(e) => setDraftBlog({ ...draftBlog, slug: e.target.value })}
                        placeholder="auto-from-title"
                      />
                    </div>
                    <div className="admin-field" data-ow-field="date">
                      <label>Date</label>
                      <input
                        className="admin-input"
                        type="date"
                        value={draftBlog.date}
                        onChange={(e) => setDraftBlog({ ...draftBlog, date: e.target.value })}
                      />
                    </div>
                    <div className="admin-field" data-ow-field="lang">
                      <label>Language</label>
                      <select
                        className="admin-input"
                        value={draftBlog.lang === "pt" ? "pt" : "en"}
                        onChange={(e) =>
                          setDraftBlog({
                            ...draftBlog,
                            lang: e.target.value === "pt" ? "pt" : "en",
                          })
                        }
                      >
                        <option value="en">English</option>
                        <option value="pt">Português</option>
                      </select>
                      <p className="admin-hint">
                        The language this post is written in. It is stored with the post
                        and used wherever the site labels a post by language.
                      </p>
                    </div>
                  </div>
                  <div className="admin-field" data-ow-field="excerpt">
                    <label>Excerpt</label>
                    <textarea
                      className="admin-textarea"
                      rows={2}
                      value={draftBlog.excerpt}
                      onChange={(e) => setDraftBlog({ ...draftBlog, excerpt: e.target.value })}
                      placeholder="Short summary shown on the blog list"
                    />
                  </div>
                  <div className="admin-field" data-ow-field="image">
                    <label>Post image (optional)</label>
                    <ImageField
                      value={draftBlog.image ?? ""}
                      onChange={(path) =>
                        setDraftBlog({ ...draftBlog, image: path || undefined })
                      }
                      hint="Shown at the top of the post page. Leave empty for no image."
                      onError={imageError}
                    />
                  </div>
                  <div className="admin-field" data-ow-field="content">
                    <label>Content</label>
                    <MarkdownEditor
                      value={draftBlog.content}
                      onChange={(v) => setDraftBlog({ ...draftBlog, content: v })}
                      rows={12}
                      placeholder="Write your post here…"
                    />
                  </div>
                  <p className="admin-hint">
                    When you&apos;re done, press <strong>Save changes</strong> in
                    the bar at the bottom. That&apos;s what puts the post on the
                    website.
                  </p>
                </div>
              </>
            ) : (
              <p className="empty-state">
                Pick a post on the left to edit it, or write a new one.
              </p>
            )}
          </div>
        </div>
        {renderCompactStage("Preview — blog index & article")}
      </div>
    );
  }
/* ---------------- Render: Careers ---------------- */

  function renderCareerList() {
    return (
      <div className="admin-card">
        <div className="admin-card-head">
          <h2>Careers ({content.careers.length})</h2>
        </div>
        <div className="admin-md">
          <div className="admin-md-side">
            <div className="admin-md-list">
              {content.careers.length === 0 ? (
                <p className="empty-state">No job postings yet. Add your first one.</p>
              ) : (
                content.careers.map((job) => (
                  <div key={job.id} className="admin-md-row">
                    <button
                      type="button"
                      className={`admin-md-item${draftCareer?.id === job.id ? " active" : ""}`}
                      onClick={() =>
                        openRecord("career", { ...job }, setDraftCareer)
                      }
                    >
                      <strong>{job.title}</strong>
                      <span>{job.type} · {job.location}</span>
                    </button>
                    <ConfirmDeleteButton
                      onConfirm={() => deleteCareer(job.id)}
                      ariaLabel={`Delete job ${job.title}`}
                    >
                      <Trash2 size={14} />
                    </ConfirmDeleteButton>
                  </div>
                ))
              )}
            </div>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              style={{ marginTop: 10 }}
              onClick={() =>
                startRecord("career", draftCareer, blankCareer(), setDraftCareer, "job posting")
              }
            >
              <Plus size={14} /> New job
            </button>
          </div>
          <div className="admin-md-detail">
            {draftCareer ? (
              <>
                <div className="admin-card-head">
                  <h2>{draftCareer.id ? "Edit job posting" : "New job posting"}</h2>
                  <button
                    type="button"
                    className="admin-btn"
                    onClick={() => closeRecord("career", draftCareer, setDraftCareer, "job posting")}
                  >
                    <X size={14} /> Close
                  </button>
                </div>
                <div className="admin-form">
                  <div className="admin-field" data-ow-field="title">
                    <label>Job title *</label>
                    <input
                      className="admin-input"
                      value={draftCareer.title}
                      onChange={(e) => setDraftCareer({ ...draftCareer, title: e.target.value })}
                      placeholder="e.g. Senior Product Designer"
                    />
                  </div>
                  <div className="admin-form-row">
                    <div className="admin-field" data-ow-field="location">
                      <label>Location</label>
                      <input
                        className="admin-input"
                        value={draftCareer.location}
                        onChange={(e) => setDraftCareer({ ...draftCareer, location: e.target.value })}
                        placeholder="Kathmandu (Hybrid)"
                      />
                    </div>
                    <div className="admin-field" data-ow-field="type">
                      <label>Type</label>
                      <input
                        className="admin-input"
                        value={draftCareer.type}
                        onChange={(e) => setDraftCareer({ ...draftCareer, type: e.target.value })}
                        placeholder="Full-time"
                      />
                    </div>
                  </div>
                  <div className="admin-field" data-ow-field="description">
                    <label>Description</label>
                    <MarkdownEditor
                      value={draftCareer.description}
                      onChange={(v) => setDraftCareer({ ...draftCareer, description: v })}
                      rows={5}
                      placeholder="Describe the role…"
                    />
                  </div>
                  <p className="admin-hint">
                    Press <strong>Save changes</strong> in the bar at the bottom
                    to put this posting on the website.
                  </p>
                </div>
              </>
            ) : (
              <p className="empty-state">
                Pick a job posting on the left to edit it, or add a new one.
              </p>
            )}
          </div>
        </div>
        {renderCompactStage("Preview — careers page")}
      </div>
    );
  }
/* ---------------- Render: Testimonials ---------------- */

  function renderTestimonialList() {
    return (
      <div className="admin-card">
        <div className="admin-card-head">
          <h2>Customer reviews ({content.testimonials.length})</h2>
        </div>
        {renderSectionToggle("testimonials", "Customer reviews", "It also stays hidden while there are no reviews.")}
        <div className="admin-md" style={{ marginTop: 16 }}>
          <div className="admin-md-side">
            <div className="admin-md-list">
              {content.testimonials.length === 0 ? (
                <p className="empty-state">No reviews yet. Add your first one.</p>
              ) : (
                content.testimonials.map((t) => (
                  <div key={t.id} className="admin-md-row">
                    <button
                      type="button"
                      className={`admin-md-item${draftTestimonial?.id === t.id ? " active" : ""}`}
                      onClick={() =>
                        openRecord(
                          "testimonial",
                          { ...t, image: t.image ?? "" },
                          setDraftTestimonial
                        )
                      }
                    >
                      <strong>{t.name}</strong>
                      <span>
                        {t.role}{t.company ? ` · ${t.company}` : ""} — “{t.quote.slice(0, 60)}{t.quote.length > 60 ? "…" : ""}”
                      </span>
                    </button>
                    <ConfirmDeleteButton
                      onConfirm={() => deleteTestimonial(t.id)}
                      ariaLabel={`Delete review by ${t.name}`}
                    >
                      <Trash2 size={14} />
                    </ConfirmDeleteButton>
                  </div>
                ))
              )}
            </div>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              style={{ marginTop: 10 }}
              onClick={() =>
                startRecord("testimonial", draftTestimonial, blankTestimonial(), setDraftTestimonial, "review")
              }
            >
              <Plus size={14} /> New review
            </button>
          </div>
          <div className="admin-md-detail">
            {draftTestimonial ? (
              <>
                <div className="admin-card-head">
                  <h2>{draftTestimonial.id ? "Edit review" : "New review"}</h2>
                  <button
                    type="button"
                    className="admin-btn"
                    onClick={() => closeRecord("testimonial", draftTestimonial, setDraftTestimonial, "review")}
                  >
                    <X size={14} /> Close
                  </button>
                </div>
                <div className="admin-form">
                  <div className="admin-field" data-ow-field="quote">
                    <label>Review *</label>
                    <textarea
                      className="admin-textarea"
                      rows={3}
                      value={draftTestimonial.quote}
                      onChange={(e) => setDraftTestimonial({ ...draftTestimonial, quote: e.target.value })}
                      placeholder="What the client said…"
                    />
                  </div>
                  <div className="admin-form-row">
                    <div className="admin-field" data-ow-field="name">
                      <label>Name *</label>
                      <input
                        className="admin-input"
                        value={draftTestimonial.name}
                        onChange={(e) => setDraftTestimonial({ ...draftTestimonial, name: e.target.value })}
                        placeholder="e.g. Ram Sherpa"
                      />
                    </div>
                    <div className="admin-field" data-ow-field="role">
                      <label>Designation</label>
                      <input
                        className="admin-input"
                        value={draftTestimonial.role}
                        onChange={(e) => setDraftTestimonial({ ...draftTestimonial, role: e.target.value })}
                        placeholder="e.g. Founder of XYZ Pvt. Ltd."
                      />
                    </div>
                  </div>
                  <div className="admin-field" data-ow-field="company">
                    <label>Company</label>
                    <input
                      className="admin-input"
                      value={draftTestimonial.company}
                      onChange={(e) => setDraftTestimonial({ ...draftTestimonial, company: e.target.value })}
                      placeholder="e.g. XYZ Pvt. Ltd."
                    />
                  </div>
                  <div className="admin-field" data-ow-field="image">
                    <label>Photo</label>
                    <ImageField
                      value={draftTestimonial.image ?? ""}
                      onChange={(path) =>
                        setDraftTestimonial({ ...draftTestimonial, image: path })
                      }
                      thumb="round"
                      hint="A square photo looks best, up to 4 MB."
                      onError={imageError}
                    />
                  </div>
                  <p className="admin-hint">
                    Press <strong>Save changes</strong> in the bar at the bottom
                    to put this review on the website.
                  </p>
                </div>
              </>
            ) : (
              <p className="empty-state">
                Pick a review on the left to edit it, or add a new one.
              </p>
            )}
          </div>
        </div>
        {renderCompactStage("Preview — review on the homepage")}
      </div>
    );
  }
/* ---------------- Render: FAQs ---------------- */

  function renderFaqList() {
    return (
      <div className="admin-card">
        <div className="admin-card-head">
          <h2>Questions &amp; answers ({content.faqs.length})</h2>
        </div>
        {renderSectionToggle("faqs", "Questions & answers", "It also stays hidden while there are no questions.")}
        <div className="admin-md" style={{ marginTop: 16 }}>
          <div className="admin-md-side">
            <div className="admin-md-list">
              {content.faqs.length === 0 ? (
                <p className="empty-state">No questions yet. Add your first one.</p>
              ) : (
                content.faqs.map((f) => (
                  <div key={f.id} className="admin-md-row">
                    <button
                      type="button"
                      className={`admin-md-item${draftFaq?.id === f.id ? " active" : ""}`}
                      onClick={() => openRecord("faq", { ...f }, setDraftFaq)}
                    >
                      <strong>{f.question}</strong>
                      <span>{f.answer.slice(0, 80)}{f.answer.length > 80 ? "…" : ""}</span>
                    </button>
                    <ConfirmDeleteButton
                      onConfirm={() => deleteFaq(f.id)}
                      ariaLabel={`Delete question ${f.question}`}
                    >
                      <Trash2 size={14} />
                    </ConfirmDeleteButton>
                  </div>
                ))
              )}
            </div>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              style={{ marginTop: 10 }}
              onClick={() =>
                startRecord("faq", draftFaq, blankFaq(), setDraftFaq, "question")
              }
            >
              <Plus size={14} /> New question
            </button>
          </div>
          <div className="admin-md-detail">
            {draftFaq ? (
              <>
                <div className="admin-card-head">
                  <h2>{draftFaq.id ? "Edit question" : "New question"}</h2>
                  <button
                    type="button"
                    className="admin-btn"
                    onClick={() => closeRecord("faq", draftFaq, setDraftFaq, "question")}
                  >
                    <X size={14} /> Close
                  </button>
                </div>
                <div className="admin-form">
                  <div className="admin-field" data-ow-field="question">
                    <label>Question *</label>
                    <input
                      className="admin-input"
                      value={draftFaq.question}
                      onChange={(e) => setDraftFaq({ ...draftFaq, question: e.target.value })}
                      placeholder="e.g. How long does a project take?"
                    />
                  </div>
                  <div className="admin-field" data-ow-field="answer">
                    <label>Answer *</label>
                    <textarea
                      className="admin-textarea"
                      rows={5}
                      value={draftFaq.answer}
                      onChange={(e) => setDraftFaq({ ...draftFaq, answer: e.target.value })}
                      placeholder="Write the answer here…"
                    />
                  </div>
                  <div className="admin-field" data-ow-field="icon">
                    <label>Icon</label>
                    <div className="admin-icon-picker">
                      <button
                        type="button"
                        className={`admin-icon-option${draftFaq.icon && FAQ_ICONS[draftFaq.icon] ? "" : " selected"}`}
                        onClick={() => setDraftFaq({ ...draftFaq, icon: "" })}
                      >
                        Default
                      </button>
                      {FAQ_ICON_NAMES.map((name) => (
                        <button
                          key={name}
                          type="button"
                          className={`admin-icon-option${draftFaq.icon === name ? " selected" : ""}`}
                          onClick={() => setDraftFaq({ ...draftFaq, icon: name })}
                          title={name}
                          aria-label={name}
                        >
                          {FAQ_ICONS[name]}
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="admin-hint">
                    Press <strong>Save changes</strong> in the bar at the bottom
                    to put this answer on the website.
                  </p>
                </div>
              </>
            ) : (
              <p className="empty-state">
                Pick a question on the left to edit it, or add a new one.
              </p>
            )}
          </div>
        </div>
        {renderCompactStage("Preview — questions on the homepage")}
      </div>
    );
  }
/* ---------------- Render: Branding ---------------- */

  /* ---------------- Homepage visual editor ----------------------------
   * The Homepage tab is a visual editor: the REAL homepage sections
   * render in the preview iframe from the folded draft (see
   * buildDraftStore + AdminPreview), and the inspector on the right
   * edits only the selected section's fields. Groups inside the
   * inspector: Content, Media, and Style & extras (collapsed). */

  function renderInspGroup(title: string, children: ReactNode) {
    return (
      <section className="admin-insp-group">
        <h3>{title}</h3>
        {children}
      </section>
    );
  }

  function renderHomeInspector() {
    switch (homeSection) {
      case "hero": {
        const media = renderInspGroup(
          "Media",
          <>
            <div className="admin-field" data-ow-field="settings:img_hero_desktop">
              <label>Desktop photo</label>
              <ImageField
                value={siteSettingsDraft.img_hero_desktop ?? ""}
                onChange={(path) => updateSiteSetting("img_hero_desktop", path)}
                emptyText="No desktop photo set"
                onError={imageError}
              />
            </div>
            <div className="admin-field" data-ow-field="settings:img_hero_mobile">
              <label>Phone photo</label>
              <ImageField
                value={siteSettingsDraft.img_hero_mobile ?? ""}
                onChange={(path) => updateSiteSetting("img_hero_mobile", path)}
                emptyText="No phone photo set"
                hint="A portrait photo for phones. Empty = the desktop photo is cropped instead."
                onError={imageError}
              />
            </div>
          </>
        );
        // Phase 3: one fieldset in the writing language. The value
        // shown is the writing side, falling back to the other side
        // when the writing side is empty; edits write the writing
        // side. The other language is translated on save.
        const heroVal = (pt: string, en: string) =>
          writingLang === "pt" ? (pt !== "" ? pt : en) : en !== "" ? en : pt;
        const setHeroField = (
          field: "heroKicker" | "heroHeading" | "heroOutcome",
          v: string
        ) => {
          if (writingLang === "pt") {
            if (field === "heroKicker") setHeroKickerDraft(v);
            else if (field === "heroHeading") setHeroHeadingDraft(v);
            else setHeroOutcomeDraft(v);
          } else {
            setHeroEnDraft({ ...heroEnDraft, [field]: v });
          }
        };
        return (
          <>
            {renderInspGroup(
              "Content",
              <>
                <div className="admin-field" data-ow-field="heroKicker">
                  <label>Small line above</label>
                  <input
                    className="admin-input"
                    value={heroVal(heroKickerDraft, heroEnDraft.heroKicker)}
                    onChange={(e) => setHeroField("heroKicker", e.target.value)}
                    placeholder={
                      writingLang === "pt"
                        ? "estúdio digital — brasil + nepal"
                        : "digital studio — brazil + nepal"
                    }
                  />
                </div>
                <div className="admin-field" data-ow-field="heroHeading">
                  <label>Headline</label>
                  <textarea
                    className="admin-input"
                    rows={2}
                    value={heroVal(heroHeadingDraft, heroEnDraft.heroHeading)}
                    onChange={(e) => setHeroField("heroHeading", e.target.value)}
                    placeholder={
                      writingLang === "pt"
                        ? "Websites, *chatbots* e presença digital para *pequenas e médias empresas*"
                        : "Websites, *chatbots* and digital presence…"
                    }
                  />
                  <p className="admin-hint">
                    Wrap a *word* in stars to set it in italic.
                  </p>
                </div>
                <div className="admin-field" data-ow-field="heroOutcome">
                  <label>Line below</label>
                  <textarea
                    className="admin-input"
                    rows={2}
                    value={heroVal(heroOutcomeDraft, heroEnDraft.heroOutcome)}
                    onChange={(e) => setHeroField("heroOutcome", e.target.value)}
                    placeholder={
                      writingLang === "pt"
                        ? "Transformamos visitantes em clientes no WhatsApp…"
                        : "We turn visitors into WhatsApp customers…"
                    }
                  />
                </div>
              </>
            )}
            {media}
          </>
        );
      }

      case "process": {
        return (
          <>
            {renderSectionToggle("process", "Process steps")}
            {renderInspGroup(
              "Content",
              <>
                {homeProcessDraft.length === 0 && (
                  <p className="admin-hint">
                    No steps yet — the process section stays hidden while empty.
                  </p>
                )}
                {homeProcessDraft.map((step, i) => {
                  const open = expandedStep === i;
                  return (
                    <div key={i} className="admin-insp-step">
                      <button
                        type="button"
                        className="admin-insp-step-head"
                        aria-expanded={open}
                        onClick={() => setExpandedStep(open ? null : i)}
                      >
                        <span className="admin-insp-step-title">
                          {step.title.trim() || `Step ${i + 1}`}
                        </span>
                        <ChevronDown
                          size={15}
                          style={{ transform: open ? "rotate(180deg)" : "none", flex: "none" }}
                        />
                      </button>
                      {open && (
                        <div className="admin-insp-step-body">
                          <div className="admin-field" data-ow-field={`homeProcess.${i}.title`}>
                            <label>Step title</label>
                            <input
                              className="admin-input"
                              value={step.title}
                              onChange={(e) => updateHomeProcessStep(i, { title: e.target.value })}
                              placeholder={`Step ${i + 1} title`}
                            />
                          </div>
                          <div className="admin-field" data-ow-field={`homeProcess.${i}.text`}>
                            <label>Step text</label>
                            <textarea
                              className="admin-input"
                              rows={2}
                              value={step.text}
                              onChange={(e) => updateHomeProcessStep(i, { text: e.target.value })}
                              placeholder="One line about this step"
                            />
                          </div>
                          <div className="admin-field" data-ow-field={`homeProcess.${i}.image`}>
                            <label>Step photo</label>
                            <ImageField
                              compact
                              value={step.image ?? ""}
                              onChange={(path) => updateHomeProcessStep(i, { image: path })}
                              emptyText="No photo — tinted capsule only"
                              onError={imageError}
                            />
                          </div>
                          <div className="admin-field" data-ow-field={`homeProcess.${i}.tint`}>
                            <label>Card tint</label>
                            <TintField
                              value={step.tint ?? ""}
                              onChange={(value) => updateHomeProcessStep(i, { tint: value })}
                            />
                          </div>
                          <ConfirmDeleteButton
                            onConfirm={() => {
                              removeHomeProcessStep(i);
                              setExpandedStep(null);
                            }}
                            ariaLabel={`Remove step ${step.title || i + 1}`}
                          >
                            <Trash2 size={14} /> Remove step
                          </ConfirmDeleteButton>
                        </div>
                      )}
                    </div>
                  );
                })}
                <button
                  type="button"
                  className="admin-btn"
                  onClick={() => {
                    addHomeProcessStep();
                    setExpandedStep(homeProcessDraft.length);
                  }}
                >
                  <Plus size={14} /> Add step
                </button>
              </>
            )}
          </>
        );
      }

      case "services": {
        return (
          <>
            {renderSectionToggle("services", "Services", "It also stays hidden while there are no services in the database.")}
            {renderInspGroup(
              "Content",
              <>
                <p className="admin-hint">
                  The strip shows your services in order. The words and photos
                  live in the Services editor — pick one to jump straight to it.
                </p>
                <div className="admin-insp-list">
                  {servicesDraft.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className="admin-insp-list-row"
                      onClick={() => {
                        setSelectedServiceId(s.id);
                        goTab("services");
                      }}
                    >
                      <strong>{s.label || "Untitled service"}</strong>
                      <span>{s.summary || "No one-line summary yet"}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </>
        );
      }

      case "founder": {
        return (
          <>
            {renderInspGroup(
              "Content",
              <>
                <p className="admin-hint">
                  This section shows on the site only when a photo and a
                  greeting are both set.
                </p>
                <div className="admin-field" data-ow-field="founderGreeting">
                  <label>Greeting</label>
                  <input
                    className="admin-input"
                    value={aboutDraft.founderGreeting}
                    onChange={(e) => setAboutDraft({ ...aboutDraft, founderGreeting: e.target.value })}
                    placeholder="Olá, eu sou o Matheus"
                  />
                </div>
                <div className="admin-field" data-ow-field="founderHelp">
                  <label>“I help…” line</label>
                  <textarea
                    className="admin-input"
                    rows={2}
                    value={aboutDraft.founderHelp}
                    onChange={(e) => setAboutDraft({ ...aboutDraft, founderHelp: e.target.value })}
                    placeholder="Ajudo pequenas e médias empresas a…"
                  />
                </div>
                <div className="admin-field" data-ow-field="founderHighlight">
                  <label>Highlighted phrase</label>
                  <input
                    className="admin-input"
                    value={aboutDraft.founderHighlight}
                    onChange={(e) => setAboutDraft({ ...aboutDraft, founderHighlight: e.target.value })}
                    placeholder="A phrase from the line above"
                  />
                  <p className="admin-hint">
                    Gets the gold hand-drawn underline in the line above.
                  </p>
                </div>
                <div className="admin-field" data-ow-field="founderBridge">
                  <label>Story line</label>
                  <textarea
                    className="admin-input"
                    rows={2}
                    value={aboutDraft.founderBridge}
                    onChange={(e) => setAboutDraft({ ...aboutDraft, founderBridge: e.target.value })}
                    placeholder="The short Brazil–Nepal story line"
                  />
                </div>
              </>
            )}
            {renderInspGroup(
              "Media",
              <div className="admin-field" data-ow-field="founderPhoto">
                <label>Founder photo</label>
                <ImageField
                  value={aboutDraft.founderPhoto}
                  onChange={(path) => setAboutDraft({ ...aboutDraft, founderPhoto: path })}
                  hint="Black & white looks best."
                  onError={imageError}
                />
              </div>
            )}
          </>
        );
      }

      case "name": {
        return renderInspGroup(
          "Content",
          <>
            <div className="admin-field" data-ow-field="nameTitle">
              <label>Section heading</label>
              <input
                className="admin-input"
                value={aboutDraft.nameTitle}
                onChange={(e) => setAboutDraft({ ...aboutDraft, nameTitle: e.target.value })}
                placeholder="O que significa One Way"
              />
            </div>
            <div className="admin-field" data-ow-field="nameText">
              <label>Name story</label>
              <textarea
                className="admin-input"
                rows={6}
                value={aboutDraft.nameText}
                onChange={(e) => setAboutDraft({ ...aboutDraft, nameText: e.target.value })}
                placeholder="one way · inglês — caminho único…"
              />
              <p className="admin-hint">
                The first sentence becomes the small dictionary line; the
                rest is the story.
              </p>
            </div>
          </>
        );
      }

      case "reviews": {
        const n = content.testimonials.length;
        return (
          <>
            {renderSectionToggle("testimonials", "Customer reviews", "It also stays hidden while there are no reviews.")}
            {renderInspGroup(
              "Content",
              <>
                <p className="admin-hint">
                  {n === 0
                    ? "No reviews yet — the section appears on the homepage with the first one."
                    : `${n} review${n === 1 ? "" : "s"} on the site.`}{" "}
                  Reviews are written in their own editor.
                </p>
                <button
                  type="button"
                  className="admin-btn admin-btn-primary"
                  onClick={() => goTab("testimonials")}
                >
                  <Pencil size={14} /> Open reviews editor
                </button>
              </>
            )}
          </>
        );
      }

      case "faq": {
        const n = content.faqs.length;
        return (
          <>
            {renderSectionToggle("faqs", "Questions & answers", "It also stays hidden while there are no questions.")}
            {renderInspGroup(
              "Content",
              <>
                <p className="admin-hint">
                  {n === 0
                    ? "No questions yet — the section appears on the homepage with the first one."
                    : `${n} question${n === 1 ? "" : "s"} on the site (the first five show on the homepage).`}{" "}
                  Questions are written in their own editor.
                </p>
                <button
                  type="button"
                  className="admin-btn admin-btn-primary"
                  onClick={() => goTab("faqs")}
                >
                  <Pencil size={14} /> Open FAQ editor
                </button>
              </>
            )}
          </>
        );
      }

      case "cta": {
        // Phase 3: binds to the writing language (other side as the
        // display fallback), like every bilingual field now.
        const ctaOther = writingLang === "pt" ? "en" : "pt";
        const ctaVal = (key: string) => {
          const w = uiDraft[writingLang]?.[key] ?? "";
          return w !== "" ? w : (uiDraft[ctaOther]?.[key] ?? "");
        };
        return (
          <>
            {renderInspGroup(
              "Content",
              <>
                <div className="admin-field" data-ow-field="cta.bandHeading">
                  <label>Band heading</label>
                  <input
                    className="admin-input"
                    value={ctaVal("cta.bandHeading")}
                    onChange={(e) => updateUiString(writingLang, "cta.bandHeading", e.target.value)}
                    placeholder="Vamos conversar?"
                  />
                </div>
                <div className="admin-field" data-ow-field="cta.bandLine">
                  <label>Band line</label>
                  <textarea
                    className="admin-input"
                    rows={2}
                    value={ctaVal("cta.bandLine")}
                    onChange={(e) => updateUiString(writingLang, "cta.bandLine", e.target.value)}
                    placeholder="One line under the heading"
                  />
                </div>
                <div className="admin-field" data-ow-field="cta.contact">
                  <label>Button label</label>
                  <input
                    className="admin-input"
                    value={ctaVal("cta.contact")}
                    onChange={(e) => updateUiString(writingLang, "cta.contact", e.target.value)}
                    placeholder="Fale conosco"
                  />
                  <p className="admin-hint">
                    This label is shared by every WhatsApp button on the site.
                  </p>
                </div>
              </>
            )}
            {renderDisclosure(
              "home-cta-extras",
              "Style & extras",
              <div className="admin-field">
                <label>WhatsApp number</label>
                <input
                  className="admin-input"
                  value={contactPhoneDraft}
                  onChange={(e) => setContactPhoneDraft(e.target.value)}
                  placeholder="+977 …"
                />
                <p className="admin-hint">
                  Every WhatsApp button on the site writes to this number. It
                  is also the footer phone — edited here, saved with
                  everything else.
                </p>
              </div>
            )}
          </>
        );
      }
    }
  }

  /** Desktop/Mobile switch for the preview frame (every visual tab). */
  function renderDeviceSeg() {
    return (
      <div className="admin-visual-seg" role="group" aria-label="Preview device">
        <button
          type="button"
          className={previewDevice === "desktop" ? "active" : ""}
          aria-pressed={previewDevice === "desktop"}
          onClick={() => setPreviewDevice("desktop")}
        >
          Desktop
        </button>
        <button
          type="button"
          className={previewDevice === "mobile" ? "active" : ""}
          aria-pressed={previewDevice === "mobile"}
          onClick={() => setPreviewDevice("mobile")}
        >
          Mobile
        </button>
      </div>
    );
  }

  /** Edit/Preview switch, shown when the split stacks on narrow
   *  screens (every visual tab). */
  function renderPaneSwitch() {
    return (
      <div className="admin-visual-paneswitch" role="group" aria-label="Editor or preview">
        <button
          type="button"
          className={mobilePane === "preview" ? "active" : ""}
          aria-pressed={mobilePane === "preview"}
          onClick={() => setMobilePane("preview")}
        >
          Preview
        </button>
        <button
          type="button"
          className={mobilePane === "edit" ? "active" : ""}
          aria-pressed={mobilePane === "edit"}
          onClick={() => setMobilePane("edit")}
        >
          Edit
        </button>
      </div>
    );
  }

  /** The status row inside every preview stage: the applied-locale
   *  badge (driven by the iframe's own echo, NOT by the requested
   *  language — a stale frame shows its true language and a "not
   *  switched yet" warning), the count of fields showing Portuguese
   *  fallback in an English preview, and the switch that hides the
   *  in-preview markers. Compact stages also carry the shared PT|EN
   *  toggle, because those tabs have no toolbar of their own. */
  function renderPreviewStatus(withToggle: boolean) {
    return (
      <div className="admin-visual-status">
        {appliedLocale ? (
          <span
            className={`admin-preview-badge${
              appliedLocale !== previewLang ? " is-stale" : ""
            }`}
          >
            Preview: {appliedLocale === "en" ? "English" : "Português"}
            {appliedLocale !== previewLang && " — not switched yet"}
          </span>
        ) : (
          <span className="admin-preview-badge">Preview: …</span>
        )}
        {withToggle &&
          renderLangToggle(previewLang, setPreviewLang, "Preview language")}
        {appliedLocale === "en" && fallbackCount > 0 && (
          <span className="admin-preview-fallback-note">
            {fallbackCount === 1
              ? "1 field has no English yet"
              : `${fallbackCount} fields have no English yet`}
            <button
              type="button"
              className="admin-preview-markers-btn"
              aria-pressed={showFallbackMarkers}
              onClick={() => setShowFallbackMarkers((v) => !v)}
            >
              {showFallbackMarkers ? "Hide markers" : "Show markers"}
            </button>
          </span>
        )}
      </div>
    );
  }

  /** A fresh iframe starts from no applied locale and no fallback
   *  report — the badge must not quote the previous frame. */
  function onPreviewFrameLoad() {
    setPreviewReady(false);
    setAppliedLocale(null);
    setFallbackCount(0);
  }

  /** The preview stage: the real page in an iframe at true device
   *  width, scaled to fit its pane. Only one stage is mounted at a
   *  time — the refs are shared by every visual tab. */
  function renderPreviewStage(chip: string) {
    const deviceWidth = previewDevice === "desktop" ? 1280 : 390;
    const frameHeight = previewDevice === "desktop" ? 900 : 780;
    const scale = stageWidth > 0 ? Math.min(1, stageWidth / deviceWidth) : 1;
    return (
      <div className="admin-visual-stage" ref={previewStageRef}>
        <span className="admin-visual-chip">
          {chip} · {previewDevice === "desktop" ? "Desktop" : "Mobile"}
        </span>
        {renderPreviewStatus(false)}
        <div
          className="admin-visual-framebox"
          style={{
            width: Math.max(1, Math.round(deviceWidth * scale)),
            height: Math.max(1, Math.round(frameHeight * scale)),
          }}
        >
          <iframe
            ref={previewFrameRef}
            src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/admin/preview`}
            title="Live preview"
            onLoad={onPreviewFrameLoad}
            style={{
              width: deviceWidth,
              height: frameHeight,
              transform: `scale(${scale})`,
            }}
          />
        </div>
        {!previewReady && (
          <p className="admin-hint" style={{ textAlign: "center", marginTop: 10 }}>
            Loading the preview…
          </p>
        )}
      </div>
    );
  }

  /** Compact stage for the single-item tabs (blog, careers, reviews,
   *  clients, questions): a fixed desktop frame under the editor —
   *  the previewed item is small, so the stage can be too. */
  function renderCompactStage(chip: string) {
    const deviceWidth = 1280;
    const frameHeight = 620;
    const scale = stageWidth > 0 ? Math.min(1, stageWidth / deviceWidth) : 1;
    return (
      <div className="admin-visual-stage admin-visual-stage--compact" ref={previewStageRef}>
        <span className="admin-visual-chip">{chip}</span>
        {renderPreviewStatus(true)}
        <div
          className="admin-visual-framebox"
          style={{
            width: Math.max(1, Math.round(deviceWidth * scale)),
            height: Math.max(1, Math.round(frameHeight * scale)),
          }}
        >
          <iframe
            ref={previewFrameRef}
            src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/admin/preview`}
            title="Live preview"
            onLoad={onPreviewFrameLoad}
            style={{
              width: deviceWidth,
              height: frameHeight,
              transform: `scale(${scale})`,
            }}
          />
        </div>
        {!previewReady && (
          <p className="admin-hint" style={{ textAlign: "center", marginTop: 10 }}>
            Loading the preview…
          </p>
        )}
      </div>
    );
  }

  function renderIntro() {
    const sectionLabel =
      HOME_SECTIONS.find((s) => s.key === homeSection)?.label ?? "";
    return (
      <div className="admin-card admin-visual-card">
        <div className="admin-card-head">
          <h2>Homepage</h2>
          <span className="admin-hint" style={{ margin: 0 }}>
            What you see is the real page, with your unsaved changes.
          </span>
        </div>

        <div className="admin-visual-toolbar">
          <nav className="admin-visual-nav" aria-label="Homepage sections">
            {HOME_SECTIONS.map((s) => (
              <button
                key={s.key}
                type="button"
                className={`admin-visual-nav-item${homeSection === s.key ? " active" : ""}`}
                aria-current={homeSection === s.key ? "true" : undefined}
                onClick={() => selectHomeSection(s.key)}
              >
                {s.label}
              </button>
            ))}
          </nav>
          <div className="admin-visual-tools">
            {renderLangToggle(previewLang, setPreviewLang, "Preview language")}
            {renderDeviceSeg()}
          </div>
        </div>

        {renderPaneSwitch()}

        <div className={`admin-visual-split pane-${mobilePane}`}>
          {renderPreviewStage(sectionLabel)}
          <div className="admin-visual-inspector">{renderHomeInspector()}</div>
        </div>
      </div>
    );
  }

  /**
   * The per-locale fieldset inside a service card (Phase 4): mirrors the
   * Portuguese fields above it, bound to service.translations[locale] —
   * the service_translations table. Only "en" is wired into the site
   * today, so that is the locale rendered here.
   */
  function renderServiceTranslation(service: ServiceItem, locale: string) {
    const tr = service.translations?.[locale];
    const boxStyle: React.CSSProperties = {
      border: "1px dashed #b9cdc9",
      borderRadius: 10,
      padding: 12,
      marginTop: 12,
      background: "#f7faf9",
    };
    // Phase 3: the fields always render. With no stored English record
    // yet, the view falls back to the Portuguese base field by field,
    // so the editor always shows complete text; the first edit
    // materialises the record from the base copy (see the updaters),
    // and the server translates whatever actually changed on save.
    const base = baseServiceTranslationOf(service);
    const view: ServiceTranslation = tr
      ? {
          slug: tr.slug,
          label: tr.label !== "" ? tr.label : base.label,
          pageTitle: tr.pageTitle !== "" ? tr.pageTitle : base.pageTitle,
          summary: tr.summary !== "" ? tr.summary : base.summary,
          includesTitle:
            tr.includesTitle !== "" ? tr.includesTitle : base.includesTitle,
          includes: tr.includes.length > 0 ? tr.includes : base.includes,
          processSteps:
            tr.processSteps.length > 0 ? tr.processSteps : base.processSteps,
          audienceTitle:
            tr.audienceTitle !== "" ? tr.audienceTitle : base.audienceTitle,
          audience: tr.audience.length > 0 ? tr.audience : base.audience,
          audienceNote:
            tr.audienceNote !== "" ? tr.audienceNote : base.audienceNote,
          audienceImage:
            tr.audienceImage !== "" ? tr.audienceImage : base.audienceImage,
          extras: tr.extras.length > 0 ? tr.extras : base.extras,
          workStyle: tr.workStyle.length > 0 ? tr.workStyle : base.workStyle,
          workImage: tr.workImage !== "" ? tr.workImage : base.workImage,
          fitLine: tr.fitLine !== "" ? tr.fitLine : base.fitLine,
        }
      : base;
    const upd = (patch: Partial<ServiceTranslation>) =>
      updateServiceTranslation(service.id, locale, patch);
    return (
      <div style={boxStyle}>
        <div style={{ display: "grid", gap: 14 }}>
        {renderInspGroup(
          "Content",
          <>
            <div style={{ display: "flex", gap: 8 }}>
              <div data-ow-field="label" className="admin-field" style={{ flex: 1 }}>
                <label>Service name</label>
                <input
                  className="admin-input"
                  value={view.label}
                  onChange={(e) => upd({ label: e.target.value })}
                  placeholder="e.g. Websites"
                />
              </div>
              <div className="admin-field" style={{ width: 150, flex: "none" }} data-ow-field="slug">
                <label>Page link</label>
                <input
                  className="admin-input"
                  value={view.slug}
                  onChange={(e) => upd({ slug: e.target.value })}
                  placeholder="e.g. design"
                />
              </div>
            </div>
            <div className="admin-field" data-ow-field="pageTitle">
              <label>Page heading</label>
              <input
                className="admin-input"
                value={view.pageTitle}
                onChange={(e) => upd({ pageTitle: e.target.value })}
                placeholder="The heading on the English service page"
              />
            </div>
            <div className="admin-field">
              <label>Summary</label>
              <textarea
                className="admin-input"
                rows={2}
                value={view.summary}
                onChange={(e) => upd({ summary: e.target.value })}
                placeholder="One line about this service"
              />
              <p className="admin-hint">Shown on cards and in the menu.</p>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <div className="admin-field" style={{ flex: 1 }} data-ow-field="includesTitle">
                <label>Includes heading</label>
                <input
                  className="admin-input"
                  value={view.includesTitle}
                  onChange={(e) => upd({ includesTitle: e.target.value })}
                  placeholder="Optional override"
                />
              </div>
              <div className="admin-field" style={{ flex: 1 }} data-ow-field="fitLine">
                <label>Situation line</label>
                <input
                  className="admin-input"
                  value={view.fitLine}
                  onChange={(e) => upd({ fitLine: e.target.value })}
                  placeholder="For /en/services"
                />
              </div>
            </div>
            <div className="admin-field" data-ow-field="includes">
              <label>What&apos;s included</label>
              <textarea
                className="admin-input"
                rows={4}
                value={view.includes.join("\n")}
                onChange={(e) => upd({ includes: e.target.value.split("\n") })}
                placeholder="One item per line"
              />
            </div>
            <div className="admin-field" data-ow-field="audienceTitle">
              <label>Who this is for — heading</label>
              <input
                className="admin-input"
                value={view.audienceTitle}
                onChange={(e) => upd({ audienceTitle: e.target.value })}
                placeholder="Heading above the situation cards"
              />
            </div>
            <div className="admin-field" data-ow-field="audience">
              <label>Situation cards</label>
              <textarea
                className="admin-input"
                rows={4}
                value={view.audience.join("\n")}
                onChange={(e) => upd({ audience: e.target.value.split("\n") })}
                placeholder="One first-person line per line"
              />
            </div>
            <div className="admin-field" data-ow-field="audienceNote">
              <label>Honest line</label>
              <input
                className="admin-input"
                value={view.audienceNote}
                onChange={(e) => upd({ audienceNote: e.target.value })}
                placeholder="Optional line under the cards"
              />
            </div>
          </>
        )}
        {renderInspGroup(
          "Process steps",
          <>
            {view.processSteps.map((step, i) => (
              <div
                key={i}
                style={{ display: "flex", gap: 8, alignItems: "flex-start" }}
              >
                <input data-ow-field={`steps.${i}.title`}
                  className="admin-input"
                  style={{ width: 150, flex: "none" }}
                  value={step.title}
                  onChange={(e) =>
                    updateServiceTranslationStep(service.id, locale, "processSteps", i, {
                      title: e.target.value,
                    })
                  }
                  placeholder={`Step ${i + 1} title`}
                />
                <textarea data-ow-field={`steps.${i}.text`}
                  className="admin-input"
                  rows={2}
                  value={step.text}
                  onChange={(e) =>
                    updateServiceTranslationStep(service.id, locale, "processSteps", i, {
                      text: e.target.value,
                    })
                  }
                  placeholder="One line about this step"
                />
                <ConfirmDeleteButton
                  onConfirm={() => removeServiceTranslationStep(service.id, locale, "processSteps", i) }
                  ariaLabel={`Remove English step ${step.title || i + 1}`}
                >
                  <Trash2 size={14} />
                </ConfirmDeleteButton>
              </div>
            ))}
            <div>
              <button
                className="admin-btn"
                onClick={() => addServiceTranslationStep(service.id, locale, "processSteps")}
              >
                <Plus size={14} /> Add step
              </button>
            </div>
          </>
        )}
        {renderInspGroup(
          "Extra sections",
          <>
        {view.extras.map((extra, xi) => (
          <div
            key={xi}
            style={{
              border: "1px solid #e2e6e2",
              borderRadius: 8,
              padding: 10,
              marginBottom: 8,
              background: "#fff",
            }}
          >
            <div style={{ display: "flex", gap: 8, marginBottom: 6 }}>
              <input data-ow-field={`extras.${xi}.heading`}
                className="admin-input"
                value={extra.heading}
                onChange={(e) =>
                  updateServiceTranslationExtra(service.id, locale, xi, {
                    heading: e.target.value,
                  })
                }
                placeholder={`Extra section ${xi + 1} heading`}
              />
              <ConfirmDeleteButton
                onConfirm={() => removeServiceTranslationExtra(service.id, locale, xi)}
                ariaLabel={`Remove English extra section ${extra.heading || xi + 1}`}
              >
                <Trash2 size={14} />
              </ConfirmDeleteButton>
            </div>
            <textarea data-ow-field={`extras.${xi}.intro`}
              className="admin-input"
              rows={2}
              value={extra.intro}
              onChange={(e) =>
                updateServiceTranslationExtra(service.id, locale, xi, {
                  intro: e.target.value,
                })
              }
              placeholder="Intro line (optional)"
              style={{ marginBottom: 6 }}
            />
            {extra.items.map((item, ii) => (
              <div
                key={ii}
                style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 6 }}
              >
                <input data-ow-field={`extras.${xi}.items.${ii}.title`}
                  className="admin-input"
                  style={{ width: 150, flex: "none" }}
                  value={item.title}
                  onChange={(e) =>
                    updateServiceTranslationExtraItem(service.id, locale, xi, ii, {
                      title: e.target.value,
                    })
                  }
                  placeholder={`Item ${ii + 1} title`}
                />
                <textarea data-ow-field={`extras.${xi}.items.${ii}.text`}
                  className="admin-input"
                  rows={2}
                  value={item.text}
                  onChange={(e) =>
                    updateServiceTranslationExtraItem(service.id, locale, xi, ii, {
                      text: e.target.value,
                    })
                  }
                  placeholder="One line about this item"
                />
                <ConfirmDeleteButton
                  onConfirm={() => removeServiceTranslationExtraItem(service.id, locale, xi, ii) }
                  ariaLabel={`Remove English item ${item.title || ii + 1}`}
                >
                  <Trash2 size={14} />
                </ConfirmDeleteButton>
              </div>
            ))}
            <button
              className="admin-btn"
              onClick={() => addServiceTranslationExtraItem(service.id, locale, xi)}
              style={{ marginBottom: 6 }}
            >
              <Plus size={14} /> Add item
            </button>
            <div style={{ display: "flex", gap: 8 }}>
              <input data-ow-field={`extras.${xi}.note`}
                className="admin-input"
                value={extra.note}
                onChange={(e) =>
                  updateServiceTranslationExtra(service.id, locale, xi, {
                    note: e.target.value,
                  })
                }
                placeholder="Closing line (optional)"
              />
              <input data-ow-field={`extras.${xi}.visual`}
                className="admin-input"
                style={{ width: 130, flex: "none" }}
                value={extra.visual}
                onChange={(e) =>
                  updateServiceTranslationExtra(service.id, locale, xi, {
                    visual: e.target.value,
                  })
                }
                placeholder="Visual (chat)"
              />
            </div>
            <div data-ow-field={`extras.${xi}.image`} className="admin-field" style={{ marginTop: 8 }}>
              <label>Section photo (optional)</label>
              <ImageField
                compact
                value={extra.image}
                onChange={(path) =>
                  updateServiceTranslationExtra(service.id, locale, xi, { image: path })
                }
                emptyText="No photo"
                onError={imageError}
              />
            </div>
          </div>
        ))}
            <div>
              <button
                className="admin-btn"
                onClick={() => addServiceTranslationExtra(service.id, locale)}
              >
                <Plus size={14} /> Add extra section
              </button>
            </div>
          </>
        )}
        {renderInspGroup(
          "Working with us",
          <>
            {view.workStyle.map((col, i) => (
              <div
                key={i}
                style={{ display: "flex", gap: 8, alignItems: "flex-start" }}
              >
                <input data-ow-field={`workStyle.${i}.title`}
                  className="admin-input"
                  style={{ width: 150, flex: "none" }}
                  value={col.title}
                  onChange={(e) =>
                    updateServiceTranslationStep(service.id, locale, "workStyle", i, {
                      title: e.target.value,
                    })
                  }
                  placeholder={`Column ${i + 1} title`}
                />
                <textarea data-ow-field={`workStyle.${i}.text`}
                  className="admin-input"
                  rows={2}
                  value={col.text}
                  onChange={(e) =>
                    updateServiceTranslationStep(service.id, locale, "workStyle", i, {
                      text: e.target.value,
                    })
                  }
                  placeholder="One short paragraph"
                />
                <ConfirmDeleteButton
                  onConfirm={() => removeServiceTranslationStep(service.id, locale, "workStyle", i) }
                  ariaLabel={`Remove English column ${col.title || i + 1}`}
                >
                  <Trash2 size={14} />
                </ConfirmDeleteButton>
              </div>
            ))}
            <div>
              <button
                className="admin-btn"
                onClick={() => addServiceTranslationStep(service.id, locale, "workStyle")}
              >
                <Plus size={14} /> Add column
              </button>
            </div>
            <div data-ow-field="workImage" className="admin-field">
              <label>Section photo</label>
              <ImageField
                compact
                value={view.workImage}
                onChange={(path) => upd({ workImage: path })}
                emptyText="No photo"
                onError={imageError}
              />
            </div>
          </>
        )}
        </div>
      </div>
    );
  }

  /** The detail pane for one service: shared bits on top, then the PT or
   *  EN fields depending on the language toggle. */
  function renderServiceDetail(service: ServiceItem) {
    return (
      <div>
        <div className="admin-md-detail-head">
          <strong>{service.label || "Untitled service"}</strong>
          <ConfirmDeleteButton
            onConfirm={() => removeService(service.id)}
            ariaLabel={`Remove service ${service.label || ""}`}
          >
            <Trash2 size={14} /> Delete service
          </ConfirmDeleteButton>
        </div>

        <div style={{ marginTop: 14 }}>
          {writingLang === "pt" ? (
            renderServiceFieldsPt(service)
          ) : (
            renderServiceTranslation(service, "en")
          )}
        </div>
      </div>
    );
  }

  /** The Portuguese fields of one service (the detail pane, PT view),
   *  grouped the way the visual inspector groups every editor:
   *  Content, then the repeatable blocks in their own groups. */
  function renderServiceFieldsPt(service: ServiceItem) {
    // Phase 3 fallback display: an empty Portuguese field shows the
    // English text (writing in either language fills both on save).
    const enT = service.translations?.en;
    const fb = (pt: string, en?: string) => (pt !== "" ? pt : (en ?? ""));
    return (
      <div style={{ display: "grid", gap: 14 }}>
        {renderInspGroup(
          "Content",
          <>
            <div style={{ display: "flex", gap: 8 }}>
              <div className="admin-field" style={{ flex: 1 }} data-ow-field="label">
                <label>Service name</label>
                <input
                  className="admin-input"
                  value={fb(service.label, enT?.label)}
                  onChange={(e) => updateService(service.id, { label: e.target.value })}
                  placeholder="e.g. Websites"
                />
              </div>
              <div className="admin-field" style={{ width: 150, flex: "none" }}>
                <label>Page link</label>
                <input
                  className="admin-input"
                  value={service.slug ?? ""}
                  onChange={(e) => updateService(service.id, { slug: e.target.value })}
                  placeholder="websites"
                />
              </div>
            </div>
            <div className="admin-field" data-ow-field="pageTitle">
              <label>Page heading</label>
              <input
                className="admin-input"
                value={fb(service.pageTitle ?? "", enT?.pageTitle)}
                onChange={(e) => updateService(service.id, { pageTitle: e.target.value })}
                placeholder="The heading on the service's own page"
              />
            </div>
            <div className="admin-field" data-ow-field="summary">
              <label>Summary</label>
              <textarea
                className="admin-input"
                rows={2}
                value={fb(service.summary ?? "", enT?.summary)}
                onChange={(e) => updateService(service.id, { summary: e.target.value })}
                placeholder="One line about this service"
              />
              <p className="admin-hint">Shown on cards and in the menu.</p>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <div className="admin-field" style={{ flex: 1 }} data-ow-field="includesTitle">
                <label>Includes heading</label>
                <input
                  className="admin-input"
                  value={fb(service.includesTitle ?? "", enT?.includesTitle)}
                  onChange={(e) => updateService(service.id, { includesTitle: e.target.value })}
                  placeholder="Optional override"
                />
              </div>
              <div className="admin-field" style={{ flex: 1 }} data-ow-field="fitLine">
                <label>Situation line</label>
                <input
                  className="admin-input"
                  value={fb(service.fitLine ?? "", enT?.fitLine)}
                  onChange={(e) => updateService(service.id, { fitLine: e.target.value })}
                  placeholder="e.g. My business only shows up on Instagram."
                />
              </div>
            </div>
            <div className="admin-field" data-ow-field="includes">
              <label>What&apos;s included</label>
              <textarea
                className="admin-input"
                rows={4}
                value={((service.includes?.length ? service.includes : enT?.includes) ?? []).join("\n")}
                onChange={(e) =>
                  updateService(service.id, {
                    includes: e.target.value.split("\n"),
                  })
                }
                placeholder="One item per line"
              />
            </div>
            <div className="admin-field" data-ow-field="audienceTitle">
              <label>Who this is for — heading</label>
              <input
                className="admin-input"
                value={fb(service.audienceTitle ?? "", enT?.audienceTitle)}
                onChange={(e) => updateService(service.id, { audienceTitle: e.target.value })}
                placeholder="Heading above the situation cards"
              />
            </div>
            <div className="admin-field" data-ow-field="audience">
              <label>Situation cards</label>
              <textarea
                className="admin-input"
                rows={4}
                value={((service.audience?.length ? service.audience : enT?.audience) ?? []).join("\n")}
                onChange={(e) =>
                  updateService(service.id, {
                    audience: e.target.value.split("\n"),
                  })
                }
                placeholder="One first-person line per line"
              />
            </div>
            <div className="admin-field" data-ow-field="audienceNote">
              <label>Honest line</label>
              <input
                className="admin-input"
                value={fb(service.audienceNote ?? "", enT?.audienceNote)}
                onChange={(e) => updateService(service.id, { audienceNote: e.target.value })}
                placeholder="Optional line under the cards"
              />
            </div>
          </>
        )}
        {renderInspGroup(
          "Process steps",
          <>
            {(service.processSteps ?? []).map((step, i) => (
              <div
                key={i}
                style={{ display: "flex", gap: 8, alignItems: "flex-start" }}
              >
                <input data-ow-field={`steps.${i}.title`}
                  className="admin-input"
                  style={{ width: 150, flex: "none" }}
                  value={step.title}
                  onChange={(e) => updateServiceStep(service.id, i, { title: e.target.value })}
                  placeholder={`Step ${i + 1} title`}
                />
                <textarea data-ow-field={`steps.${i}.text`}
                  className="admin-input"
                  rows={2}
                  value={step.text}
                  onChange={(e) => updateServiceStep(service.id, i, { text: e.target.value })}
                  placeholder="One line about this step"
                />
                <ConfirmDeleteButton
                  onConfirm={() => removeServiceStep(service.id, i)}
                  ariaLabel={`Remove step ${step.title || i + 1}`}
                >
                  <Trash2 size={14} />
                </ConfirmDeleteButton>
              </div>
            ))}
            <div>
              <button type="button" className="admin-btn" onClick={() => addServiceStep(service.id)}>
                <Plus size={14} /> Add step
              </button>
            </div>
          </>
        )}
        {renderInspGroup(
          "Extra sections",
          <>
            {(service.extras ?? []).map((extra, xi) => (
              <div
                key={xi}
                style={{
                  border: "1px solid #e2e6e2",
                  borderRadius: 8,
                  padding: 10,
                }}
              >
                <div style={{ display: "flex", gap: 8, marginBottom: 6 }}>
                  <input data-ow-field={`extras.${xi}.heading`}
                    className="admin-input"
                    value={extra.heading}
                    onChange={(e) =>
                      updateServiceExtra(service.id, xi, { heading: e.target.value })
                    }
                    placeholder={`Extra section ${xi + 1} heading`}
                  />
                  <ConfirmDeleteButton
                    onConfirm={() => removeServiceExtra(service.id, xi)}
                    ariaLabel={`Remove extra section ${extra.heading || xi + 1}`}
                  >
                    <Trash2 size={14} />
                  </ConfirmDeleteButton>
                </div>
                <textarea data-ow-field={`extras.${xi}.intro`}
                  className="admin-input"
                  rows={2}
                  value={extra.intro}
                  onChange={(e) =>
                    updateServiceExtra(service.id, xi, { intro: e.target.value })
                  }
                  placeholder="Intro line (optional)"
                  style={{ marginBottom: 6 }}
                />
                {extra.items.map((item, ii) => (
                  <div
                    key={ii}
                    style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 6 }}
                  >
                    <input data-ow-field={`extras.${xi}.items.${ii}.title`}
                      className="admin-input"
                      style={{ width: 150, flex: "none" }}
                      value={item.title}
                      onChange={(e) =>
                        updateServiceExtraItem(service.id, xi, ii, { title: e.target.value })
                      }
                      placeholder={`Item ${ii + 1} title`}
                    />
                    <textarea data-ow-field={`extras.${xi}.items.${ii}.text`}
                      className="admin-input"
                      rows={2}
                      value={item.text}
                      onChange={(e) =>
                        updateServiceExtraItem(service.id, xi, ii, { text: e.target.value })
                      }
                      placeholder="One line about this item"
                    />
                    <ConfirmDeleteButton
                      onConfirm={() => removeServiceExtraItem(service.id, xi, ii)}
                      ariaLabel={`Remove item ${item.title || ii + 1}`}
                    >
                      <Trash2 size={14} />
                    </ConfirmDeleteButton>
                  </div>
                ))}
                <button
                  type="button"
                  className="admin-btn"
                  onClick={() => addServiceExtraItem(service.id, xi)}
                  style={{ marginBottom: 6 }}
                >
                  <Plus size={14} /> Add item
                </button>
                <div style={{ display: "flex", gap: 8 }}>
                  <input data-ow-field={`extras.${xi}.note`}
                    className="admin-input"
                    value={extra.note}
                    onChange={(e) =>
                      updateServiceExtra(service.id, xi, { note: e.target.value })
                    }
                    placeholder="Closing line (optional)"
                  />
                  <input data-ow-field={`extras.${xi}.visual`}
                    className="admin-input"
                    style={{ width: 130, flex: "none" }}
                    value={extra.visual}
                    onChange={(e) =>
                      updateServiceExtra(service.id, xi, { visual: e.target.value })
                    }
                    placeholder="Visual (chat)"
                  />
                </div>
                <div data-ow-field={`extras.${xi}.image`} className="admin-field" style={{ marginTop: 8 }}>
                  <label>Section photo</label>
                  <ImageField
                    compact
                    value={extra.image}
                    onChange={(path) => updateServiceExtra(service.id, xi, { image: path })}
                    emptyText="No photo"
                    onError={imageError}
                  />
                </div>
              </div>
            ))}
            <div>
              <button type="button" className="admin-btn" onClick={() => addServiceExtra(service.id)}>
                <Plus size={14} /> Add extra section
              </button>
            </div>
          </>
        )}
        {renderInspGroup(
          "Working with us",
          <>
            {(service.workStyle ?? []).map((col, i) => (
              <div
                key={i}
                style={{ display: "flex", gap: 8, alignItems: "flex-start" }}
              >
                <input data-ow-field={`workStyle.${i}.title`}
                  className="admin-input"
                  style={{ width: 150, flex: "none" }}
                  value={col.title}
                  onChange={(e) => updateServiceWork(service.id, i, { title: e.target.value })}
                  placeholder={`Column ${i + 1} title`}
                />
                <textarea data-ow-field={`workStyle.${i}.text`}
                  className="admin-input"
                  rows={2}
                  value={col.text}
                  onChange={(e) => updateServiceWork(service.id, i, { text: e.target.value })}
                  placeholder="One short paragraph"
                />
                <ConfirmDeleteButton
                  onConfirm={() => removeServiceWork(service.id, i)}
                  ariaLabel={`Remove column ${col.title || i + 1}`}
                >
                  <Trash2 size={14} />
                </ConfirmDeleteButton>
              </div>
            ))}
            <div>
              <button type="button" className="admin-btn" onClick={() => addServiceWork(service.id)}>
                <Plus size={14} /> Add column
              </button>
            </div>
            <div data-ow-field="workImage" className="admin-field">
              <label>Section photo</label>
              <ImageField
                compact
                value={service.workImage ?? ""}
                onChange={(path) => updateService(service.id, { workImage: path })}
                emptyText="No photo"
                onError={imageError}
              />
            </div>
          </>
        )}
      </div>
    );
  }

  function renderServices() {
    const selected =
      servicesDraft.find((s) => s.id === selectedServiceId) ?? servicesDraft[0];
    return (
      <div className="admin-card admin-visual-card">
        <div className="admin-card-head">
          <h2>Services</h2>
          <span className="admin-hint" style={{ margin: 0 }}>
            What you see is the real service page, with your unsaved changes.
          </span>
        </div>
        <div className="admin-form">
          {renderSectionToggle("services", "Services", "It also stays hidden while there are no services in the database.")}
        </div>

        <div className="admin-visual-toolbar">
          <span className="admin-hint" style={{ margin: 0 }}>
            Pick a service on the right — the preview follows it.
          </span>
          <div className="admin-visual-tools">
            {renderLangToggle(previewLang, setPreviewLang, "Preview language")}
            {renderDeviceSeg()}
          </div>
        </div>

        {renderPaneSwitch()}

        <div className={`admin-visual-split admin-visual-split--wide pane-${mobilePane}`}>
          {renderPreviewStage(selected ? selected.label || "Service" : "Service")}
          <div className="admin-visual-inspector">
            <div className="admin-insp-records">
              <div className="admin-md-list">
                {servicesDraft.length === 0 ? (
                  <p className="empty-state">No services yet. Add your first one.</p>
                ) : (
                  servicesDraft.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`admin-md-item${selected?.id === s.id ? " active" : ""}`}
                      onClick={() => setSelectedServiceId(s.id)}
                    >
                      <strong>{s.label || "Untitled service"}</strong>
                      <span>{s.slug ? `/${s.slug}` : "no page link yet"}</span>
                    </button>
                  ))
                )}
              </div>
              <button
                type="button"
                className="admin-btn admin-btn-primary"
                style={{ marginTop: 10 }}
                onClick={addService}
              >
                <Plus size={14} /> Add service
              </button>
            </div>
            {selected ? (
              renderServiceDetail(selected)
            ) : (
              <p className="empty-state">
                Add a service to start editing.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  /** The detail pane for one project (the old stacked work form, one item). */
  function renderWorkDetail(work: WorkItem) {
    return (
      <div style={{ display: "grid", gap: 14 }}>
        <div className="admin-md-detail-head">
          <strong>{work.title || "Untitled project"}</strong>
          <ConfirmDeleteButton
            onConfirm={() => removeWork(work.id)}
            ariaLabel={`Remove work ${work.title || ""}`}
          >
            <Trash2 size={14} /> Delete project
          </ConfirmDeleteButton>
        </div>
        {renderInspGroup(
          "Content",
          <>
            <div className="admin-field" data-ow-field="title">
              <label>Project title</label>
              <input
                className="admin-input"
                value={work.title}
                onChange={(e) => updateWork(work.id, { title: e.target.value })}
                placeholder="Project title"
              />
            </div>
            <div className="admin-field" data-ow-field="text">
              <label>Card text</label>
              <textarea
                className="admin-input"
                rows={2}
                value={work.text}
                onChange={(e) => updateWork(work.id, { text: e.target.value })}
                placeholder="Short description shown on the project card"
              />
            </div>
            <div className="admin-field" data-ow-field="tags">
              <label>Tags</label>
              <input
                className="admin-input"
                value={work.tags.join(", ")}
                onChange={(e) =>
                  updateWork(work.id, {
                    tags: e.target.value.split(",").map((t) => t.trim()),
                  })
                }
                placeholder="Comma-separated (e.g. Branding, Strategy, Creative)"
              />
              <p className="admin-hint">
                Tags show as small labels on the project card and on its case page.
              </p>
            </div>
            <div className="admin-field" data-ow-field="slug">
              <label>Case page link</label>
              <input
                className="admin-input"
                value={work.slug ?? ""}
                onChange={(e) => updateWork(work.id, { slug: e.target.value })}
                placeholder="e.g. organoeste"
              />
              <p className="admin-hint">
                Derived from the title when empty.
              </p>
            </div>
            <div className="admin-field" data-ow-field="caseProblem">
              <label>The problem</label>
              <textarea
                className="admin-input"
                rows={3}
                value={work.caseProblem ?? ""}
                onChange={(e) => updateWork(work.id, { caseProblem: e.target.value })}
                placeholder="The challenge this project solved"
              />
            </div>
            <div className="admin-field" data-ow-field="caseSolution">
              <label>What we built</label>
              <textarea
                className="admin-input"
                rows={3}
                value={work.caseSolution ?? ""}
                onChange={(e) => updateWork(work.id, { caseSolution: e.target.value })}
                placeholder="The solution, in a paragraph"
              />
            </div>
            <div className="admin-field" data-ow-field="caseResults">
              <label>Results</label>
              <textarea
                className="admin-input"
                rows={2}
                value={work.caseResults ?? ""}
                onChange={(e) => updateWork(work.id, { caseResults: e.target.value })}
                placeholder="What changed for the client"
              />
              <p className="admin-hint">
                Optional — leave empty when there are no real figures.
              </p>
            </div>
          </>
        )}
        {renderInspGroup(
          "Media",
          <>
            <div className="admin-field" data-ow-field="image">
              <label>Main image</label>
              <ImageField
                value={work.image}
                onChange={(path) => updateWork(work.id, { image: path })}
                onError={imageError}
              />
            </div>
            <div className="admin-field" data-ow-field="gallery">
              <label>Gallery images</label>
              <ImageGalleryField
                values={work.gallery ?? []}
                onChange={(paths) => updateWork(work.id, { gallery: paths })}
                onError={imageError}
              />
            </div>
            <div className="admin-field" data-ow-field="caseBreakImage">
              <label>Break photo</label>
              <ImageField
                value={work.caseBreakImage ?? ""}
                onChange={(path) => updateWork(work.id, { caseBreakImage: path })}
                onError={imageError}
              />
              <p className="admin-hint">
                Full-width, after “The client” on the case page.
              </p>
            </div>
          </>
        )}
        {renderInspGroup(
          "Style & extras",
          <>
            <p className="admin-hint" style={{ marginTop: 0 }}>
              Extended case layout — the case page grows these sections
              only when they carry content.
            </p>
            <div className="admin-field" data-ow-field="serviceSlugs">
              <label>Services used</label>
              <input
                className="admin-input"
                value={(work.serviceSlugs ?? []).join(", ")}
                onChange={(e) =>
                  updateWork(work.id, {
                    serviceSlugs: e.target.value.split(",").map((t) => t.trim()),
                  })
                }
                placeholder="Comma-separated (e.g. websites, chatbots)"
              />
              <p className="admin-hint">
                Shown in the facts card on the case page.
              </p>
            </div>
            <div className="admin-field" data-ow-field="caseClient">
              <label>“The client” paragraphs</label>
              <textarea
                className="admin-input"
                rows={4}
                value={(work.caseClient ?? []).join("\n\n")}
                onChange={(e) =>
                  updateWork(work.id, {
                    caseClient: e.target.value.split(/\n\s*\n/),
                  })
                }
                placeholder="Blank line between paragraphs"
              />
            </div>
            <div className="admin-field">
              <label>Client figures</label>
              <p className="admin-hint" style={{ marginTop: 0 }}>
                The client&apos;s own published numbers.
              </p>
              {(work.caseStats ?? []).map((stat, si) => (
                <div
                  key={si}
                  data-ow-field={`caseStats.${si}`}
                  style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6 }}
                >
                  <input
                    className="admin-input"
                    style={{ width: 130, flex: "none" }}
                    value={stat.value}
                    onChange={(e) =>
                      updateWorkStat(work.id, si, { value: e.target.value })
                    }
                    placeholder="Figure (e.g. 40 kg)"
                  />
                  <input
                    className="admin-input"
                    value={stat.label}
                    onChange={(e) =>
                      updateWorkStat(work.id, si, { label: e.target.value })
                    }
                    placeholder="What the figure means"
                  />
                  <ConfirmDeleteButton
                    onConfirm={() => removeWorkStat(work.id, si)}
                    ariaLabel={`Remove figure ${stat.value || si + 1}`}
                  >
                    <Trash2 size={14} />
                  </ConfirmDeleteButton>
                </div>
              ))}
              <button
                type="button"
                className="admin-btn"
                onClick={() => addWorkStat(work.id)}
              >
                <Plus size={14} /> Add figure
              </button>
            </div>
            <div className="admin-field" data-ow-field="caseStatsCaption">
              <label>Figures caption</label>
              <input
                className="admin-input"
                value={work.caseStatsCaption ?? ""}
                onChange={(e) =>
                  updateWork(work.id, { caseStatsCaption: e.target.value })
                }
                placeholder="Optional caption under the figures"
              />
            </div>
            <div className="admin-field" data-ow-field="caseDeliverables">
              <label>Deliverables</label>
              <textarea
                className="admin-input"
                rows={3}
                value={(work.caseDeliverables ?? []).join("\n")}
                onChange={(e) =>
                  updateWork(work.id, {
                    caseDeliverables: e.target.value.split("\n"),
                  })
                }
                placeholder="“What we did” — one per line"
              />
            </div>
          </>
        )}
      </div>
    );
  }

  function renderWork() {
    const selected =
      worksDraft.find((w) => w.id === selectedWorkId) ?? worksDraft[0];
    return (
      <div className="admin-card admin-visual-card">
        <div className="admin-card-head">
          <h2>Projects</h2>
          <span className="admin-hint" style={{ margin: 0 }}>
            What you see is the real project card and case page, with your
            unsaved changes.
          </span>
        </div>

        <div className="admin-visual-toolbar">
          <span className="admin-hint" style={{ margin: 0 }}>
            Pick a project on the right — the preview follows it.
          </span>
          <div className="admin-visual-tools">
            {renderLangToggle(previewLang, setPreviewLang, "Preview language")}
            {renderDeviceSeg()}
          </div>
        </div>

        {renderPaneSwitch()}

        <div className={`admin-visual-split admin-visual-split--wide pane-${mobilePane}`}>
          {renderPreviewStage(selected ? selected.title || "Project" : "Project")}
          <div className="admin-visual-inspector">
            <div className="admin-insp-records">
              <div className="admin-md-list">
                {worksDraft.length === 0 ? (
                  <p className="empty-state">No projects yet. Add your first one.</p>
                ) : (
                  worksDraft.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      className={`admin-md-item${selected?.id === w.id ? " active" : ""}`}
                      onClick={() => {
                        setSelectedWorkId(w.id);
                        postPreviewFocus("case");
                      }}
                    >
                      <strong>{w.title || "Untitled project"}</strong>
                      <span>
                        {w.slug ? `/${w.slug}` : "no page link yet"}
                        {w.tags.length > 0 ? ` · ${w.tags.join(", ")}` : ""}
                      </span>
                    </button>
                  ))
                )}
              </div>
              <button
                type="button"
                className="admin-btn admin-btn-primary"
                style={{ marginTop: 10 }}
                onClick={addWork}
              >
                <Plus size={14} /> Add project
              </button>
            </div>
            {selected ? (
              renderWorkDetail(selected)
            ) : (
              <p className="empty-state">Add a project to start editing.</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  /** The detail pane for one pricing package: names + its plans. */
  function renderPricingPackageDetail(pkg: PricingPackage) {
    return (
      <div>
        <div className="admin-md-detail-head">
          <strong>{pkg.name || "Untitled package"}</strong>
          <ConfirmDeleteButton
            onConfirm={() => removePricingPackage(pkg.id)}
            ariaLabel={`Remove package ${pkg.name || ""}`}
          >
            <Trash2 size={14} /> Delete package
          </ConfirmDeleteButton>
        </div>
        <div style={{ display: "flex", gap: 8, marginBottom: 12, alignItems: "flex-end" }}>
          <div className="admin-field" style={{ flex: 1 }} data-ow-field="name">
            <label>Package name</label>
            <input
              className="admin-input"
              value={
                writingLang === "en"
                  ? pkg.name !== ""
                    ? pkg.name
                    : (pkg.translations?.pt?.name ?? "")
                  : (pkg.translations?.pt?.name ?? "") !== ""
                    ? (pkg.translations?.pt?.name ?? "")
                    : pkg.name
              }
              onChange={(e) =>
                writingLang === "en"
                  ? updatePricingPackage(pkg.id, { name: e.target.value })
                  : updatePricingPackage(pkg.id, {
                      translations: {
                        ...(pkg.translations ?? {}),
                        pt: { name: e.target.value },
                      },
                    })
              }
              placeholder="e.g. BUSINESS PACKAGE"
              style={{ fontWeight: 700, textTransform: "uppercase" }}
            />
          </div>
          <span className="admin-hint" style={{ flex: "none", margin: 0 }}>
            {pkg.plans.length} plans
          </span>
        </div>
        {pkg.plans.map((plan, planIndex) => (
          <div
            key={planIndex}
            style={{
              border: "1px solid #eef1ef",
              borderRadius: 8,
              padding: 12,
              marginBottom: 12,
              background: "#fdfdfd",
            }}
          >
            <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
              <div className="admin-field" style={{ width: 170 }} data-ow-field={`plans.${planIndex}.name`}>
                <label>Plan name</label>
                <input
                  className="admin-input"
                  style={{ fontWeight: 600 }}
                  value={
                    writingLang === "en"
                      ? plan.name !== ""
                        ? plan.name
                        : (plan.translations?.pt?.name ?? "")
                      : (plan.translations?.pt?.name ?? "") !== ""
                        ? (plan.translations?.pt?.name ?? "")
                        : plan.name
                  }
                  onChange={(e) =>
                    writingLang === "en"
                      ? updatePricingPlan(pkg.id, planIndex, { name: e.target.value })
                      : updatePricingPlan(pkg.id, planIndex, {
                          translations: {
                            ...(plan.translations ?? {}),
                            pt: { name: e.target.value },
                          },
                        })
                  }
                  placeholder="e.g. ECONOMIC"
                />
              </div>
              <div className="admin-field" style={{ flex: 1 }} data-ow-field={`plans.${planIndex}.price`}>
                <label>Price</label>
                <input
                  className="admin-input"
                  value={plan.price}
                  onChange={(e) =>
                    updatePricingPlan(pkg.id, planIndex, { price: e.target.value })
                  }
                  placeholder="e.g. Rs. 40,000"
                />
              </div>
            </div>

            <div style={{ display: "grid", gap: 6 }}>
              {plan.features.map((feature, fi) => {
                // The site renders the exact stored tokens ✅ / ❌ as a
                // tick / cross and anything else as literal text, so the
                // value is edited through a three-way dropdown; any
                // other string (including empty) is a custom value.
                const valueMode =
                  feature.value.trim() === "✅"
                    ? "included"
                    : feature.value.trim() === "❌"
                      ? "excluded"
                      : "custom";
                return (
                <div key={fi} style={{ display: "grid", gap: 6 }}>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "minmax(0, 1fr) 148px auto",
                      gap: 6,
                      alignItems: "center",
                    }}
                  >
                    <input
                      className="admin-input"
                      data-ow-field={`plans.${planIndex}.features.${fi}.label`}
                      value={feature.label}
                      onChange={(e) =>
                        updatePricingFeature(pkg.id, planIndex, fi, {
                          label: e.target.value,
                        })
                      }
                      placeholder="Feature (e.g. Hosting)"
                      aria-label="Feature name"
                    />
                    <select
                      className="admin-input"
                      data-ow-field={`plans.${planIndex}.features.${fi}.value`}
                      value={valueMode}
                      onChange={(e) => {
                        const mode = e.target.value;
                        if (mode === "included") {
                          updatePricingFeature(pkg.id, planIndex, fi, {
                            value: "✅",
                          });
                        } else if (mode === "excluded") {
                          updatePricingFeature(pkg.id, planIndex, fi, {
                            value: "❌",
                          });
                        } else if (valueMode !== "custom") {
                          updatePricingFeature(pkg.id, planIndex, fi, {
                            value: "",
                          });
                        }
                      }}
                      aria-label="Feature value type"
                    >
                      <option value="included">✓ Included</option>
                      <option value="excluded">✗ Not included</option>
                      <option value="custom">Custom value…</option>
                    </select>
                    <ConfirmDeleteButton
                      onConfirm={() => removePricingFeature(pkg.id, planIndex, fi)}
                      ariaLabel={`Remove ${feature.label || "feature"}`}
                    >
                      <Trash2 size={13} />
                    </ConfirmDeleteButton>
                  </div>
                  {valueMode === "custom" && (
                    <input
                      className="admin-input"
                      value={feature.value}
                      onChange={(e) =>
                        updatePricingFeature(pkg.id, planIndex, fi, {
                          value: e.target.value,
                        })
                      }
                      placeholder="Custom value (e.g. 5, 1 GB)"
                      aria-label="Feature value"
                    />
                  )}
                </div>
                );
              })}
            </div>

            <button
              type="button"
              className="admin-btn"
              style={{ marginTop: 10 }}
              onClick={() => addPricingFeature(pkg.id, planIndex)}
            >
              <Plus size={13} /> Add feature
            </button>
          </div>
        ))}

        <p className="admin-hint" style={{ marginTop: 0 }}>
          Left box = feature name · right box = ✓ Included, ✗ Not
          included, or a custom value such as &quot;4 GB&quot;.
        </p>
      </div>
    );
  }

  /** The shared vocabulary for pricing tables, in a disclosure.
   *  Phase 3: one field per row, in the writing language. The grey
   *  text is the exact wording used in the plans — the site matches
   *  each feature to its translation with it. */
  function renderPricingFeatureTexts() {
    // The original-case wording a dictionary key belongs to, found in
    // the plans (the key is its lower-cased form).
    const sourceDisplay = (kind: "label" | "value", key: string): string => {
      for (const pkg of pricingDraft) {
        for (const plan of pkg.plans) {
          for (const f of plan.features) {
            const candidate = kind === "label" ? f.label : f.value;
            if ((candidate ?? "").trim().toLowerCase() === key) return candidate;
          }
        }
      }
      return key;
    };
    return (
      <>
        <p className="admin-hint" style={{ marginTop: 0 }}>
          Every feature name and value is written once, in your writing
          language. The grey text is the exact wording used in the plans
          above — the site matches each feature to its translation with
          it. Add a row whenever a plan starts using a new wording.
        </p>
        {(Object.keys(pricingFeatureTextsDraft).length === 0
          ? ["pt"]
          : Object.keys(pricingFeatureTextsDraft)
        ).map((locale) =>
          (["label", "value"] as const).map((kind) => {
            const entries = Object.entries(
              pricingFeatureTextsDraft[locale]?.[kind] ?? {}
            ).sort(([a], [b]) => a.localeCompare(b));
            const slot = `${locale}:${kind}`;
            return (
              <div key={slot} style={{ marginBottom: 12 }}>
                <label
                  className="admin-hint"
                  style={{ display: "block", marginBottom: 6 }}
                >
                  {kind === "label" ? "Feature names" : "Feature values"} (
                  {entries.length})
                </label>
                {entries.map(([sourceKey, text]) => (
                  <div
                    key={sourceKey}
                    data-ow-field={`featureText:${kind}:${sourceKey}`}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr) auto",
                      gap: 6,
                      alignItems: "center",
                      marginBottom: 6,
                    }}
                  >
                    <span
                      className="admin-hint"
                      style={{ margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                      title={sourceKey}
                    >
                      {sourceDisplay(kind, sourceKey)}
                    </span>
                    {writingLang === "en" && locale === "pt" ? (
                      <input
                        key={sourceKey}
                        className="admin-input"
                        defaultValue={sourceDisplay(kind, sourceKey)}
                        onBlur={(e) => {
                          const nv = e.target.value.trim();
                          if (nv && nv.toLowerCase() !== sourceKey) {
                            removeFeatureText(locale, kind, sourceKey);
                            updateFeatureText(locale, kind, nv.toLowerCase(), text);
                          }
                        }}
                        placeholder="Feature text"
                        aria-label={`Feature text matching ${sourceKey}`}
                      />
                    ) : (
                      <input
                        className="admin-input"
                        value={text}
                        onChange={(e) =>
                          updateFeatureText(locale, kind, sourceKey, e.target.value)
                        }
                        placeholder="Feature text"
                        aria-label={`Feature text for ${sourceKey}`}
                      />
                    )}
                    <ConfirmDeleteButton
                      onConfirm={() => removeFeatureText(locale, kind, sourceKey)}
                      ariaLabel={`Remove feature text ${sourceKey}`}
                    >
                      <Trash2 size={13} />
                    </ConfirmDeleteButton>
                  </div>
                ))}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "minmax(0, 1fr) auto",
                    gap: 6,
                    alignItems: "center",
                  }}
                >
                  <input
                    className="admin-input"
                    value={featureTextNew[slot]?.text ?? ""}
                    onChange={(e) =>
                      setFeatureTextNew((prev) => ({
                        ...prev,
                        [slot]: {
                          key: prev[slot]?.key ?? "",
                          text: e.target.value,
                        },
                      }))
                    }
                    placeholder="New feature text"
                    aria-label="New feature text"
                  />
                  <button
                    type="button"
                    className="admin-btn"
                    onClick={() => addFeatureText(locale, kind)}
                  >
                    <Plus size={13} /> Add
                  </button>
                </div>
              </div>
            );
          })
        )}
      </>
    );
  }

  /** Runs the server-side pricing "?" repair, then reloads the store so
   *  the pricing rows and the preview immediately show the repaired
   *  Included / Not included values. The pricing slice's snapshot entry
   *  is refreshed to the reloaded packages — they are the saved state
   *  again — while every other slice keeps its dirty state. */
  async function runPricingRepair() {
    setPricingRepairBusy(true);
    setPricingRepairNote(null);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/admin/repair-pricing`,
        { method: "POST" }
      );
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        fixedSymbols?: number;
        fixedPlans?: number;
        skippedPlans?: number[];
      } | null;
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Repair failed");
      }

      const freshRes = await fetch(
        `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/content`
      );
      if (!freshRes.ok) throw new Error("Could not reload content");
      const fresh = (await freshRes.json()) as SiteContent;
      const freshDraft = toPricingDraft(fresh.pricingPackages);
      setPricingDraft(freshDraft);
      if (Array.isArray(fresh.pricingPackages)) {
        setContent((prev) => ({
          ...prev,
          pricingPackages: fresh.pricingPackages,
        }));
      }
      const snap = snapshotData.current;
      if (snap) {
        const nextBundle: DraftsBundle = {
          ...snap,
          pricing: {
            ...snap.pricing,
            packages: JSON.parse(JSON.stringify(freshDraft)) as PricingPackage[],
          },
        };
        snapshotData.current = nextBundle;
        setSnapshotJson(stableStringify(nextBundle));
      }

      const fixed = data.fixedSymbols ?? 0;
      const plans = data.fixedPlans ?? 0;
      const skipped = Array.isArray(data.skippedPlans)
        ? data.skippedPlans.length
        : 0;
      const skippedNote =
        skipped > 0
          ? ` ${skipped} plan${skipped === 1 ? "" : "s"} skipped — edited since the original data.`
          : "";
      setPricingRepairNote(
        fixed > 0
          ? `Fixed ${fixed} value${fixed === 1 ? "" : "s"} in ${plans} plan${plans === 1 ? "" : "s"}.${skippedNote}`
          : `Nothing to fix.${skippedNote}`
      );
    } catch (error) {
      setPricingRepairNote(
        error instanceof Error ? error.message : "Repair failed."
      );
    } finally {
      setPricingRepairBusy(false);
      setPricingRepairArmed(false);
    }
  }

  function renderPricing() {
    const selected =
      pricingDraft.find((p) => p.id === expandedPackage) ?? pricingDraft[0];
    return (
      <div className="admin-card admin-visual-card">
        <div className="admin-card-head">
          <h2>Pricing</h2>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <span className="admin-hint" style={{ margin: 0 }}>
              What you see is the real pricing page, with your unsaved changes.
            </span>
            {pricingRepairArmed ? (
              <span className="admin-confirm-delete" role="group" aria-label="Repair ? values">
                <span className="admin-confirm-delete-prompt">Repair?</span>
                <button
                  type="button"
                  className="admin-btn admin-btn-primary"
                  disabled={pricingRepairBusy}
                  onClick={runPricingRepair}
                >
                  {pricingRepairBusy ? "Repairing…" : "Yes"}
                </button>
                <button
                  type="button"
                  className="admin-btn"
                  disabled={pricingRepairBusy}
                  onClick={() => setPricingRepairArmed(false)}
                >
                  Cancel
                </button>
              </span>
            ) : (
              <button
                type="button"
                className="admin-btn"
                onClick={() => {
                  setPricingRepairNote(null);
                  setPricingRepairArmed(true);
                }}
              >
                Repair ? values
              </button>
            )}
          </div>
        </div>

        {pricingRepairNote && (
          <p className="admin-hint" style={{ margin: "-6px 0 16px" }} role="status">
            {pricingRepairNote}
          </p>
        )}

        <div className="admin-visual-toolbar">
          <span className="admin-hint" style={{ margin: 0 }}>
            Pick a package on the right — the preview follows it.
          </span>
          <div className="admin-visual-tools">
            {renderLangToggle(previewLang, setPreviewLang, "Preview language")}
            {renderDeviceSeg()}
          </div>
        </div>

        {renderPaneSwitch()}

        <div className={`admin-visual-split admin-visual-split--wide pane-${mobilePane}`}>
          {renderPreviewStage("Pricing page")}
          <div className="admin-visual-inspector">
            <p className="admin-hint" style={{ margin: 0 }}>
              Pick a package below to edit its plans.
            </p>

            <div>
              <button
                type="button"
                className="admin-btn"
                onClick={() => setPricingSettingsOpen((v) => !v)}
                style={{ justifyContent: "flex-start" }}
              >
                <ChevronDown
                  size={14}
                  style={{ transform: pricingSettingsOpen ? "rotate(180deg)" : "none" }}
                />
                {pricingSettingsOpen ? "Hide" : "Edit"} page banner &amp; footer text
              </button>

              {pricingSettingsOpen && (
                <div style={{ display: "grid", gap: 16, marginTop: 14 }}>
                  <div className="admin-field" data-ow-field="pricingHero">
                    <label>Top banner image</label>
                    <ImageField
                      focal={false}
                      value={pricingHeroDraft}
                      onChange={setPricingHeroDraft}
                      hint="Optional, full-width. Leave empty to hide the banner completely. A wide image (1920×600 or similar) looks best."
                      onError={imageError}
                    />
                  </div>

                  <div className="admin-field" data-ow-field="pricingNoteHeading">
                    <label>&quot;Every project includes&quot; heading</label>
                    <input
                      className="admin-input"
                      value={pricingNoteHeadingDraft}
                      onChange={(e) => setPricingNoteHeadingDraft(e.target.value)}
                      placeholder="Every project includes"
                    />
                  </div>
                  <div className="admin-field" data-ow-field="pricingNoteText">
                    <label>&quot;Every project includes&quot; text</label>
                    <textarea
                      className="admin-input"
                      rows={3}
                      value={pricingNoteTextDraft}
                      onChange={(e) => setPricingNoteTextDraft(e.target.value)}
                    />
                  </div>
                  <div className="admin-field" data-ow-field="pricingNoteContact">
                    <label>Contact email</label>
                    <input
                      className="admin-input"
                      type="email"
                      value={pricingNoteContactDraft}
                      onChange={(e) => setPricingNoteContactDraft(e.target.value)}
                      placeholder="info@onewaynepal.com"
                    />
                    <p className="admin-hint">Shown at the bottom of the page.</p>
                  </div>
                </div>
              )}
            </div>

            <div className="admin-insp-records">
              <div className="admin-md-list">
                {pricingDraft.length === 0 ? (
                  <p className="empty-state">No packages yet. Add your first one.</p>
                ) : (
                  pricingDraft.map((pkg) => {
                    const pricedPlans = pkg.plans.filter(
                      (pl) => pl.price && pl.price.trim()
                    );
                    // Compare on digits only ("Rs. 40,000" -> 40000) so the
                    // lowest stored price wins regardless of currency text.
                    const priceNumber = (s: string) =>
                      Number(s.replace(/[^0-9]/g, ""));
                    const startPrice = pricedPlans.length
                      ? pricedPlans.reduce((best, pl) =>
                          priceNumber(pl.price) < priceNumber(best.price)
                            ? pl
                            : best
                        ).price
                      : "";
                    return (
                    <button
                      key={pkg.id}
                      type="button"
                      className={`admin-md-item${selected?.id === pkg.id ? " active" : ""}`}
                      onClick={() => setExpandedPackage(pkg.id)}
                    >
                      <strong>{pkg.name || "Untitled package"}</strong>
                      <span>
                        {pkg.plans.length} plan{pkg.plans.length === 1 ? "" : "s"}
                        {startPrice ? ` · from ${startPrice}` : ""}
                      </span>
                    </button>
                    );
                  })
                )}
              </div>
              <button
                type="button"
                className="admin-btn admin-btn-primary"
                style={{ marginTop: 10 }}
                onClick={addPricingPackage}
              >
                <Plus size={14} /> Add package
              </button>
            </div>

            {selected ? (
              renderPricingPackageDetail(selected)
            ) : (
              <p className="empty-state">Add a package to start editing.</p>
            )}

            {renderDisclosure(
              "pricing-vocab",
              "Portuguese wording for pricing tables",
              renderPricingFeatureTexts()
            )}
          </div>
        </div>
      </div>
    );
  }

  /**
   * One img_* media slot in the Branding tab's site-settings section,
   * bound to siteSettingsDraft[key] and edited through the shared
   * image picker like every other image field in this panel.
   */
  function renderSiteImageSlot(key: string, label: string) {
    const value = siteSettingsDraft[key] ?? "";
    return (
      <div className="admin-field" key={key} data-ow-field={`settings:${key}`}>
        <label>{label}</label>
        <ImageField
          focal={!/logo|compass/.test(key)}
          value={value}
          onChange={(path) => updateSiteSetting(key, path)}
          emptyText="Not set — the built-in image is used"
          onError={imageError}
        />
      </div>
    );
  }

  function renderBranding() {
    const logoBlock = (
      <div style={{ display: "grid", gap: 16 }}>
        {renderSiteImageSlot("img_hero_desktop", "Hero photo (desktop)")}
        {renderSiteImageSlot("img_hero_mobile", "Hero photo (mobile)")}
        {renderSiteImageSlot("img_logo_light", "Header logo (light, on dark header)")}
        {renderSiteImageSlot("img_logo_teal", "Header logo (teal)")}
        {renderSiteImageSlot("img_footer_compass", "Footer compass artwork")}
        {renderSiteImageSlot("img_about_main", "About page main photo")}
      </div>
    );

    const contactBlock = (
      <div style={{ display: "grid", gap: 16 }}>
        <div className="admin-field">
          <label>Footer address</label>
          <input
            className="admin-input"
            value={contactAddressDraft}
            onChange={(e) => setContactAddressDraft(e.target.value)}
            placeholder=""
          />
          <p className="admin-hint">
            Shown in the footer. Leave empty to show nothing there.
          </p>
        </div>
        <div className="admin-field">
          <label>Footer phone</label>
          <input
            className="admin-input"
            value={contactPhoneDraft}
            onChange={(e) => setContactPhoneDraft(e.target.value)}
            placeholder=""
          />
          <p className="admin-hint">
            Shown in the footer and tapped-to-call on mobile. Leave empty to show
            nothing there.
          </p>
        </div>
        <div className="admin-field">
          <label>Footer email</label>
          <input
            className="admin-input"
            value={contactEmailDraft}
            onChange={(e) => setContactEmailDraft(e.target.value)}
            placeholder=""
          />
          <p className="admin-hint">
            Shown in the footer. Leave empty to show nothing there.
          </p>
        </div>
        <div className="admin-field">
          <label>Facebook link</label>
          <input
            className="admin-input"
            value={socialFacebookDraft}
            onChange={(e) => setSocialFacebookDraft(e.target.value)}
            placeholder="https://www.facebook.com/yourpage"
          />
          <p className="admin-hint">
            Full link to your Facebook page. Leave empty and the footer icon stays unlinked.
          </p>
          {renderSocialToggle("facebook", "Facebook")}
        </div>
        <div className="admin-field">
          <label>Instagram link</label>
          <input
            className="admin-input"
            value={socialInstagramDraft}
            onChange={(e) => setSocialInstagramDraft(e.target.value)}
            placeholder="https://www.instagram.com/yourpage"
          />
          <p className="admin-hint">
            Full link to your Instagram profile. Leave empty and the footer icon stays unlinked.
          </p>
          {renderSocialToggle("instagram", "Instagram")}
        </div>
        <div className="admin-field">
          <label>TikTok link</label>
          <input
            className="admin-input"
            value={socialTiktokDraft}
            onChange={(e) => setSocialTiktokDraft(e.target.value)}
            placeholder="https://www.tiktok.com/@yourpage"
          />
          <p className="admin-hint">
            Full link to your TikTok profile. Leave empty and the footer icon stays unlinked.
          </p>
          {renderSocialToggle("tiktok", "TikTok")}
        </div>
      </div>
    );

    const identityBlock = (
      <div style={{ display: "grid", gap: 16 }}>
        <p className="admin-hint" style={{ marginTop: 0 }}>
          These values are read by the whole site — the header and footer
          brand, and the chat widget on every page.
        </p>
        <div className="admin-form-row">
          <div className="admin-field">
            <label>Site name</label>
            <input
              className="admin-input"
              value={siteSettingsDraft.site_name ?? ""}
              onChange={(e) => updateSiteSetting("site_name", e.target.value)}
              placeholder="One Way Nepal"
            />
          </div>
        </div>
        <div className="admin-form-row">
          <div className="admin-field">
            <label>Brand wordmark</label>
            <input
              className="admin-input"
              value={siteSettingsDraft.brand_wordmark ?? ""}
              onChange={(e) => updateSiteSetting("brand_wordmark", e.target.value)}
              placeholder="ONE WAY"
            />
          </div>
          <div className="admin-field">
            <label>Brand sub-line</label>
            <input
              className="admin-input"
              value={siteSettingsDraft.brand_sub ?? ""}
              onChange={(e) => updateSiteSetting("brand_sub", e.target.value)}
              placeholder="NEPAL"
            />
          </div>
        </div>
        <div className="admin-field">
          <label>Brand strapline</label>
          <input
            className="admin-input"
            value={siteSettingsDraft.brand_strapline ?? ""}
            onChange={(e) => updateSiteSetting("brand_strapline", e.target.value)}
            placeholder="Move Forward"
          />
        </div>
        <div className="admin-field">
          <label>Legal company name (footer copyright)</label>
          <input
            className="admin-input"
            value={siteSettingsDraft.company_legal_name ?? ""}
            onChange={(e) => updateSiteSetting("company_legal_name", e.target.value)}
            placeholder="One Way Technology Pvt. Ltd."
          />
        </div>
        <div className="admin-form-row">
          <div className="admin-field">
            <label>Chat widget script URL</label>
            <input
              className="admin-input"
              value={siteSettingsDraft.chat_widget_src ?? ""}
              onChange={(e) => updateSiteSetting("chat_widget_src", e.target.value)}
              placeholder="https://…/widget.js"
            />
          </div>
          <div className="admin-field">
            <label>Chat widget organisation ID</label>
            <input
              className="admin-input"
              value={siteSettingsDraft.chat_widget_org ?? ""}
              onChange={(e) => updateSiteSetting("chat_widget_org", e.target.value)}
              placeholder="Organisation UUID"
            />
          </div>
        </div>
        <p className="admin-hint">
          The chat widget loads on every page with these two values. Change
          the organisation ID when the chat account changes; leave both as
          they are otherwise.
        </p>
      </div>
    );

    const slotsBlock = (
      <div style={{ display: "grid", gap: 16 }}>
        <p className="admin-hint" style={{ marginTop: 0 }}>
          One photo slot per service and project. Leave a slot empty to keep
          the built-in image.
        </p>
        {content.services.map((s) => {
          const slug = (s.slug ?? "").trim() || slugify(s.label);
          if (!slug) return null;
          return (
            <div key={`svc-img-${slug}`}>
              {renderSiteImageSlot(`img_service_${slug}`, `Service photo — ${s.label}`)}
              {renderSiteImageSlot(`img_service_menu_${slug}`, `Menu photo — ${s.label}`)}
              {renderSiteImageSlot(`img_service_audience_${slug}`, `Audience photo — ${s.label}`)}
            </div>
          );
        })}
        {content.works.map((w) => {
          const slug = (w.slug ?? "").trim() || slugify(w.title);
          if (!slug) return null;
          return (
            <div key={`case-img-${slug}`}>
              {renderSiteImageSlot(`img_case_${slug}`, `Case photo — ${w.title}`)}
            </div>
          );
        })}
      </div>
    );

    const sectionsBlock = (
      <div className="admin-field">
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {(
            [
              ["services", "Our Services"],
              ["process", "Process (How We Work)"],
              ["testimonials", "Testimonials (Client Reviews)"],
              ["faqs", "FAQs"],
            ] as Array<[keyof SectionVisibility, string]>
          ).map(([key, label]) => (
            <label
              key={key}
              style={{ display: "flex", alignItems: "center", gap: 10, fontWeight: 400, cursor: "pointer" }}
            >
              <input
                type="checkbox"
                checked={sectionVisibilityDraft[key]}
                onChange={(e) => toggleSectionVisibility(key, e.target.checked)}
              />
              {label}
            </label>
          ))}
        </div>
        <p className="admin-hint">
          Turn a section off to hide it on the homepage, then press Save
          changes. The same switch also appears in each section&apos;s own
          page. Services, Projects, Reviews and Questions also stay hidden
          automatically while they have no content. Process is controlled
          only from here.
        </p>
      </div>
    );

    return (
      <div className="admin-card">
        <div className="admin-card-head">
          <h2>Logo, images &amp; social</h2>
        </div>
        <p className="admin-hint" style={{ marginBottom: 16 }}>
          Your logo, the main photos, and the contact and social links shown
          across the site. Open a block to change it. Everything is saved
          with the Save changes bar, just like everywhere else.
        </p>
        {renderDisclosure("branding-logo", "Logo & hero images", logoBlock, true)}
        {renderDisclosure("branding-contact", "Contact & social links", contactBlock)}
        {renderDisclosure("branding-identity", "Site identity & chat widget", identityBlock)}
        {renderDisclosure("branding-slots", "Image slots", slotsBlock)}
        {renderDisclosure("branding-sections", "Homepage sections on/off", sectionsBlock)}
      </div>
    );
  }
/* ---------------- Render: Clients ---------------- */

  function renderClientList() {
    return (
      <div className="admin-card">
        <div className="admin-card-head">
          <h2>Clients ({content.clients.length})</h2>
        </div>
        <div className="admin-md">
          <div className="admin-md-side">
            <div className="admin-md-list">
              {content.clients.length === 0 ? (
                <p className="empty-state">No clients yet. Add your first one.</p>
              ) : (
                content.clients.map((c) => (
                  <div key={c.id} className="admin-md-row">
                    <button
                      type="button"
                      className={`admin-md-item${draftClient?.id === c.id ? " active" : ""}`}
                      onClick={() =>
                        openRecord(
                          "client",
                          { ...c, url: c.url ?? "", caseSlug: c.caseSlug ?? "" },
                          setDraftClient
                        )
                      }
                    >
                      <strong>{c.name}</strong>
                      <span>
                        {c.caseSlug ? `case: /trabalhos/${c.caseSlug}` : "no case page"}
                        {c.url ? ` · ${c.url}` : ""}
                      </span>
                    </button>
                    <ConfirmDeleteButton
                      onConfirm={() => deleteClient(c.id)}
                      ariaLabel={`Delete client ${c.name}`}
                    >
                      <Trash2 size={14} />
                    </ConfirmDeleteButton>
                  </div>
                ))
              )}
            </div>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              style={{ marginTop: 10 }}
              onClick={() =>
                startRecord("client", draftClient, blankClient(), setDraftClient, "client")
              }
            >
              <Plus size={14} /> New client
            </button>
          </div>
          <div className="admin-md-detail">
            {draftClient ? (
              <>
                <div className="admin-card-head">
                  <h2>{draftClient.id ? "Edit client" : "New client"}</h2>
                  <button
                    type="button"
                    className="admin-btn"
                    onClick={() => closeRecord("client", draftClient, setDraftClient, "client")}
                  >
                    <X size={14} /> Close
                  </button>
                </div>
                <div className="admin-form">
                  <div className="admin-field" data-ow-field="name">
                    <label>Client name *</label>
                    <input
                      className="admin-input"
                      value={draftClient.name}
                      onChange={(e) => setDraftClient({ ...draftClient, name: e.target.value })}
                      placeholder="e.g. Organoeste"
                    />
                  </div>
                  <div className="admin-field" data-ow-field="logo">
                    <label>Logo</label>
                    <ImageField
                      value={draftClient.logo}
                      onChange={(path) => setDraftClient({ ...draftClient, logo: path })}
                      thumb="contain"
                      hint="Leave empty to show the client name as text in the logo strip."
                      onError={imageError}
                    />
                  </div>
                  <div className="admin-form-row">
                    <div className="admin-field" data-ow-field="url">
                      <label>Website URL (optional)</label>
                      <input
                        className="admin-input"
                        value={draftClient.url ?? ""}
                        onChange={(e) => setDraftClient({ ...draftClient, url: e.target.value })}
                        placeholder="https://www.client.com"
                      />
                    </div>
                    <div className="admin-field" data-ow-field="caseSlug">
                      <label>Case slug (optional)</label>
                      <input
                        className="admin-input"
                        value={draftClient.caseSlug ?? ""}
                        onChange={(e) => setDraftClient({ ...draftClient, caseSlug: e.target.value })}
                        placeholder="e.g. organoeste"
                      />
                    </div>
                  </div>
                  <p className="admin-hint">
                    The case slug must match a project&apos;s slug. With a case, the logo links to
                    the case page; without one, the logo is shown unlinked.
                  </p>
                  <p className="admin-hint">
                    Press <strong>Save changes</strong> in the bar at the bottom
                    to put this client on the website.
                  </p>
                </div>
              </>
            ) : (
              <p className="empty-state">
                Pick a client on the left to edit it, or add a new one.
              </p>
            )}
          </div>
        </div>
        {renderCompactStage("Preview — client strip on the homepage")}
      </div>
    );
  }

/* ---------------- Render: About ---------------- */

  function renderAboutInspector() {
    switch (aboutSection) {
      case "who":
        return (
          <>
            {renderInspGroup(
              "Content",
              <div className="admin-field" data-ow-field="whoWeAre">
                <label>Who we are</label>
                <textarea
                  className="admin-input"
                  rows={5}
                  value={aboutDraft.whoWeAre}
                  onChange={(e) => setAboutDraft({ ...aboutDraft, whoWeAre: e.target.value })}
                  placeholder="Dois parágrafos sobre o estúdio, separados por uma linha em branco…"
                />
                <p className="admin-hint">
                  Top of the About page. Leave a blank line between paragraphs.
                </p>
              </div>
            )}
            {renderInspGroup(
              "Name meaning",
              <>
                <div className="admin-field" data-ow-field="nameTitle">
                  <label>Title</label>
                  <input
                    className="admin-input"
                    value={aboutDraft.nameTitle}
                    onChange={(e) => setAboutDraft({ ...aboutDraft, nameTitle: e.target.value })}
                    placeholder="One Way"
                  />
                </div>
                <div className="admin-field" data-ow-field="nameText">
                  <label>Text</label>
                  <textarea
                    className="admin-input"
                    rows={5}
                    value={aboutDraft.nameText}
                    onChange={(e) => setAboutDraft({ ...aboutDraft, nameText: e.target.value })}
                    placeholder="one way · inglês — caminho único, uma só direção…"
                  />
                  <p className="admin-hint">
                    This pair appears on the homepage, not on this page.
                  </p>
                </div>
              </>
            )}
          </>
        );
      case "founder":
        return (
          <>
            {renderInspGroup(
              "Content",
              <>
                <div className="admin-field" data-ow-field="founderGreeting">
                  <label>Founder greeting</label>
                  <input
                    className="admin-input"
                    value={aboutDraft.founderGreeting}
                    onChange={(e) => setAboutDraft({ ...aboutDraft, founderGreeting: e.target.value })}
                    placeholder="Olá, eu sou o Matheus"
                  />
                </div>
                <div className="admin-field" data-ow-field="founderRole">
                  <label>Founder role line</label>
                  <input
                    className="admin-input"
                    value={aboutDraft.founderRole}
                    onChange={(e) => setAboutDraft({ ...aboutDraft, founderRole: e.target.value })}
                    placeholder="Fundador da One Way"
                  />
                </div>
                <div className="admin-field" data-ow-field="founderHelp">
                  <label>Founder “I help…” line</label>
                  <textarea
                    className="admin-input"
                    rows={2}
                    value={aboutDraft.founderHelp}
                    onChange={(e) => setAboutDraft({ ...aboutDraft, founderHelp: e.target.value })}
                    placeholder="Ajudo pequenas e médias empresas a…"
                  />
                </div>
                <div className="admin-field" data-ow-field="founderHighlight">
                  <label>Highlight phrase</label>
                  <input
                    className="admin-input"
                    value={aboutDraft.founderHighlight}
                    onChange={(e) => setAboutDraft({ ...aboutDraft, founderHighlight: e.target.value })}
                    placeholder="Exact words from the line above"
                  />
                  <p className="admin-hint">
                    Optional — a gold underline in the “I help…” line. Leave
                    empty for no underline. The phrase must match the line
                    word for word.
                  </p>
                </div>
                <div className="admin-field" data-ow-field="founderBridge">
                  <label>Founder bridge line</label>
                  <textarea
                    className="admin-input"
                    rows={2}
                    value={aboutDraft.founderBridge}
                    onChange={(e) => setAboutDraft({ ...aboutDraft, founderBridge: e.target.value })}
                    placeholder="Uma frase que liga o teaser à página Sobre…"
                  />
                  <p className="admin-hint">Leads from the teaser to the About page.</p>
                </div>
                <div className="admin-field" data-ow-field="founderStory">
                  <label>Founder story</label>
                  <textarea
                    className="admin-input"
                    rows={8}
                    value={aboutDraft.founderStory}
                    onChange={(e) => setAboutDraft({ ...aboutDraft, founderStory: e.target.value })}
                    placeholder="A história do fundador, em primeira pessoa…"
                  />
                  <p className="admin-hint">The full text on the About page.</p>
                </div>
              </>
            )}
            {renderInspGroup(
              "Media",
              <div className="admin-field" data-ow-field="founderPhoto">
                <label>Founder photo</label>
                <ImageField
                  value={aboutDraft.founderPhoto}
                  onChange={(path) => setAboutDraft({ ...aboutDraft, founderPhoto: path })}
                  hint="Black & white looks best. The founder section stays hidden on the site until the photo and the texts exist."
                  onError={imageError}
                />
              </div>
            )}
          </>
        );
      case "bridge":
        return renderInspGroup(
          "Content",
          <div className="admin-field" data-ow-field="bridgeText">
            <label>Brazil &amp; Nepal</label>
            <textarea
              className="admin-input"
              rows={3}
              value={aboutDraft.bridgeText}
              onChange={(e) => setAboutDraft({ ...aboutDraft, bridgeText: e.target.value })}
              placeholder="Matheus trabalha do Brasil e a equipe trabalha no Nepal…"
            />
            <p className="admin-hint">
              The paragraph after the founder block, on the About page.
            </p>
          </div>
        );
      case "values":
        return renderInspGroup(
          "Content",
          <div className="admin-field">
            <label>Values</label>
            {aboutDraft.values.length === 0 && (
              <p className="admin-hint">No values yet — add one below.</p>
            )}
            {aboutDraft.values.map((v, i) => (
              <div
                key={i}
                style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 8 }}
              >
                <input
                  className="admin-input"
                  data-ow-field={`values.${i}.title`}
                  style={{ width: 150, flex: "none" }}
                  value={v.title}
                  onChange={(e) => updateAboutValue(i, { title: e.target.value })}
                  placeholder="Value title"
                />
                <textarea
                  className="admin-input"
                  data-ow-field={`values.${i}.text`}
                  rows={2}
                  value={v.text}
                  onChange={(e) => updateAboutValue(i, { text: e.target.value })}
                  placeholder="One line about this value"
                />
                <ConfirmDeleteButton
                  onConfirm={() => removeAboutValue(i)}
                  ariaLabel={`Remove value ${v.title || i + 1}`}
                >
                  <Trash2 size={14} />
                </ConfirmDeleteButton>
              </div>
            ))}
            <button className="admin-btn" onClick={addAboutValue}>
              <Plus size={14} /> Add value
            </button>
          </div>
        );
    }
  }

  function renderAbout() {
    const sectionLabel =
      ABOUT_SECTIONS.find((s) => s.key === aboutSection)?.label ?? "";
    return (
      <div className="admin-card admin-visual-card">
        <div className="admin-card-head">
          <h2>About us</h2>
          <span className="admin-hint" style={{ margin: 0 }}>
            What you see is the real About page, with your unsaved changes.
          </span>
        </div>

        <div className="admin-visual-toolbar">
          <nav className="admin-visual-nav" aria-label="About page blocks">
            {ABOUT_SECTIONS.map((s) => (
              <button
                key={s.key}
                type="button"
                className={`admin-visual-nav-item${aboutSection === s.key ? " active" : ""}`}
                aria-current={aboutSection === s.key ? "true" : undefined}
                onClick={() => selectAboutSection(s.key)}
              >
                {s.label}
              </button>
            ))}
          </nav>
          <div className="admin-visual-tools">
            {renderLangToggle(previewLang, setPreviewLang, "Preview language")}
            {renderDeviceSeg()}
          </div>
        </div>

        {renderPaneSwitch()}

        <div className={`admin-visual-split pane-${mobilePane}`}>
          {renderPreviewStage(sectionLabel)}
          <div className="admin-visual-inspector">{renderAboutInspector()}</div>
        </div>
      </div>
    );
  }

/* ---------------- Render: Legal pages ---------------- */

  /* ---------------- Render: UI Text (ui_strings) ---------------- */

  function renderUiText() {
    const locales = Object.keys(uiDraft).sort((a, b) =>
      a === "pt" ? -1 : b === "pt" ? 1 : a.localeCompare(b)
    );
    const allKeys = new Set<string>();
    for (const dict of Object.values(uiDraft)) {
      for (const key of Object.keys(dict)) allKeys.add(key);
    }
    const groupOf = (key: string) =>
      uiGroupsDraft[key] || key.split(".")[0] || "other";
    const query = uiSearch.trim().toLowerCase();
    const matches = (key: string) => {
      if (!query) return true;
      if (key.toLowerCase().includes(query)) return true;
      if (uiFriendlyName(key, groupOf(key)).toLowerCase().includes(query)) return true;
      return locales.some((locale) =>
        (uiDraft[locale]?.[key] ?? "").toLowerCase().includes(query)
      );
    };
    const byGroup = new Map<string, string[]>();
    for (const key of allKeys) {
      if (HIDDEN_UI_KEYS.has(key)) continue;
      if (!matches(key)) continue;
      const group = groupOf(key);
      const list = byGroup.get(group) ?? [];
      list.push(key);
      byGroup.set(group, list);
    }
    const visibleTotal = [...allKeys].filter(
      (key) => !HIDDEN_UI_KEYS.has(key)
    ).length;
    const GROUP_ORDER = [
      "nav", "header", "home", "hero", "services", "work", "cases",
      "pricing", "about", "blog", "careers", "contact", "chat",
      "whatsapp", "footer", "cta", "language", "common",
    ];
    const groups = [...byGroup.keys()].sort((a, b) => {
      const ia = GROUP_ORDER.indexOf(a);
      const ib = GROUP_ORDER.indexOf(b);
      if (ia !== -1 || ib !== -1) {
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      }
      return a.localeCompare(b);
    });
    const visibleCount = groups.reduce(
      (n, g) => n + (byGroup.get(g)?.length ?? 0),
      0
    );

    return (
      <div className="admin-card">
        <div className="admin-card-head">
          <h2>Website wording ({visibleTotal} texts)</h2>
        </div>
        <div className="admin-form">
          <p className="admin-hint">
            Every fixed label, heading and button text on the site: the
            menu, the footer, section headings, the contact form, the chat
            and WhatsApp texts. You never
            need the technical code names — if support ever asks for one,
            tick the box below to reveal them.
          </p>
          <div className="admin-field">
            <label>Search</label>
            <input
              className="admin-input"
              value={uiSearch}
              onChange={(e) => setUiSearch(e.target.value)}
              placeholder="Filter by name or text (e.g. Home, WhatsApp, pricing)…"
            />
            {query && (
              <p className="admin-hint">
                {visibleCount} of {visibleTotal} texts match.
              </p>
            )}
            <label
              style={{ display: "flex", alignItems: "center", gap: 10, fontWeight: 400, cursor: "pointer", marginTop: 10 }}
            >
              <input
                type="checkbox"
                checked={uiShowKeys}
                onChange={(e) => setUiShowKeys(e.target.checked)}
              />
              Show technical names
            </label>
          </div>
          {groups.length === 0 && (
            <p className="empty-state">
              {allKeys.size === 0
                ? "No wording loaded — the database table is empty until the seed has run."
                : "No texts match the search."}
            </p>
          )}
          {groups.map((group, gi) => {
            const gid = `uitext-${group}`;
            // While searching, every group with matches opens so nothing
            // hides behind a collapsed header; otherwise the first group
            // starts open and the rest follow the toggle state.
            const open = query
              ? true
              : (openBlocks[gid] ?? gi === 0);
            return (
              <div key={group} className="admin-disclosure" style={{ marginBottom: 10 }}>
                <button
                  type="button"
                  className="admin-disclosure-head"
                  aria-expanded={open}
                  onClick={() =>
                    setOpenBlocks((prev) => ({ ...prev, [gid]: !open }))
                  }
                >
                  <span>
                    {UI_GROUP_LABELS[group] ?? humanizeUiPart(group)} ({byGroup.get(group)?.length ?? 0})
                  </span>
                  <ChevronDown
                    size={16}
                    style={{ transform: open ? "rotate(180deg)" : "none", flex: "none" }}
                  />
                </button>
                {open && (
                  <div className="admin-disclosure-body">
              {(byGroup.get(group) ?? [])
                .slice()
                .sort()
                .map((key) => (
                  <div
                    key={key}
                    data-ow-field={`ui:${key}`}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "200px minmax(0, 1fr)",
                      gap: 8,
                      alignItems: "start",
                      marginBottom: 8,
                    }}
                  >
                    <span style={{ paddingTop: 4 }}>
                      <span
                        style={{
                          display: "block",
                          fontSize: 13,
                          fontWeight: 650,
                          color: "#2c3632",
                        }}
                      >
                        {uiFriendlyName(key, group)}
                      </span>
                      {uiShowKeys && (
                        <span
                          className="admin-hint"
                          style={{
                            display: "block",
                            margin: 0,
                            fontFamily: "monospace",
                            fontSize: 11,
                            wordBreak: "break-all",
                          }}
                          title={key}
                        >
                          {key}
                        </span>
                      )}
                    </span>
                    {(() => {
                      // Phase 3: one input per text, bound to the
                      // writing language; the other language shows
                      // only as the fallback when the writing side is
                      // empty, and is translated on save.
                      const otherLang = writingLang === "pt" ? "en" : "pt";
                      const wValue = uiDraft[writingLang]?.[key] ?? "";
                      const value =
                        wValue !== "" ? wValue : (uiDraft[otherLang]?.[key] ?? "");
                      const long = value.length > 90;
                      return long ? (
                        <textarea
                          className="admin-input"
                          rows={3}
                          value={value}
                          onChange={(e) => updateUiString(writingLang, key, e.target.value)}
                          placeholder="Not set"
                          aria-label={`${key} in ${writingLang}`}
                        />
                      ) : (
                        <input
                          className="admin-input"
                          value={value}
                          onChange={(e) => updateUiString(writingLang, key, e.target.value)}
                          placeholder="Not set"
                          aria-label={`${key} in ${writingLang}`}
                        />
                      );
                    })()}
                  </div>
                ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  /* ---------------- Render: Page SEO (page_seo) ---------------- */

  function renderPageSeo() {
    const routeKeys = Object.keys(pageSeoDraft).sort((a, b) =>
      a === "default" ? -1 : b === "default" ? 1 : a.localeCompare(b)
    );
    /** Which SEO inputs the public site actually reads, per page and
     *  language (checked against every generateMetadata, 2026-12-09).
     *  Unread inputs are hidden only — the stored values still load
     *  and save back untouched. null hides the whole language block. */
    const seoFields = (
      routeKey: string,
      locale: "pt" | "en"
    ): { description: boolean; ogImage: boolean } | null => {
      if (
        locale === "en" &&
        (routeKey === "default" ||
          routeKey === "blogPost" ||
          routeKey === "privacy" ||
          routeKey === "terms")
      ) {
        return null;
      }
      if (
        routeKey === "blogPost" ||
        routeKey === "privacy" ||
        routeKey === "terms"
      ) {
        return { description: false, ogImage: false };
      }
      if (routeKey === "careers") {
        return { description: true, ogImage: false };
      }
      return { description: true, ogImage: true };
    };
    return (
      <div className="admin-card">
        <div className="admin-card-head">
          <h2>Google &amp; search appearance ({routeKeys.length} pages)</h2>
        </div>
        <div className="admin-form">
          <p className="admin-hint">
            The browser-tab title, search-result description and social
            share image of each page. The
            share (Open Graph) title and description reuse the title and
            description — only the share image is separate.
          </p>
          {routeKeys.length === 0 && (
            <p className="empty-state">
              No page SEO rows loaded — the database table is empty until
              the Phase 1 seed has run.
            </p>
          )}
          {routeKeys.map((routeKey) => (
            <div
              key={routeKey}
              style={{
                border: "1px solid #e2e6e2",
                borderRadius: 10,
                padding: 14,
                marginBottom: 12,
              }}
            >
              <div style={{ marginBottom: 8 }}>
                <label
                  className="admin-hint"
                  style={{ display: "block", fontWeight: 700, fontSize: 14, color: "#0d5b53" }}
                >
                  {SEO_PAGE_NAMES[routeKey] ??
                    (routeKey === "default"
                      ? "Site default (every page)"
                      : routeKey)}
                </label>
                <span
                  style={{
                    fontSize: 11,
                    color: "#8a9794",
                    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                  }}
                >
                  {routeKey}
                </span>
              </div>
              {(() => {
                // Phase 3: one block per page, in the writing language
                // (pages that exist in Portuguese only always edit the
                // Portuguese side). The other language shows only as
                // the fallback and is translated on save.
                const ptOnly = seoFields(routeKey, "en") === null;
                const locale: "pt" | "en" = ptOnly ? "pt" : writingLang;
                const fields = seoFields(routeKey, locale);
                if (!fields) return null;
                const entry: PageSeoEntry = pageSeoDraft[routeKey]?.[locale] ?? {
                  title: "",
                  description: "",
                  ogImage: "",
                };
                const other: PageSeoEntry | undefined =
                  pageSeoDraft[routeKey]?.[locale === "pt" ? "en" : "pt"];
                const fb = (v: string, ov?: string) => (v !== "" ? v : (ov ?? ""));
                return (
                  <div
                    style={{
                      border: "1px solid #eef1ef",
                      borderRadius: 8,
                      padding: 10,
                      marginBottom: 8,
                      background: "#fdfdfd",
                    }}
                  >
                    <input
                      className="admin-input"
                      value={fb(entry.title, other?.title)}
                      onChange={(e) =>
                        updatePageSeo(routeKey, locale, { title: e.target.value })
                      }
                      placeholder="Page title (browser tab + search results)"
                      style={{ marginBottom: 6 }}
                    />
                    {fields.description && (
                      <textarea
                        className="admin-input"
                        rows={2}
                        value={fb(entry.description, other?.description)}
                        onChange={(e) =>
                          updatePageSeo(routeKey, locale, { description: e.target.value })
                        }
                        placeholder="Meta description (search results + shares)"
                        style={{ marginBottom: 6 }}
                      />
                    )}
                    {fields.ogImage && (
                      <div className="admin-field" style={{ marginTop: 6 }}>
                        <label>Share image (optional)</label>
                        <ImageField
                          compact
                          focal={false}
                          value={entry.ogImage}
                          onChange={(path) =>
                            updatePageSeo(routeKey, locale, { ogImage: path })
                          }
                          emptyText="No share image"
                          onError={imageError}
                        />
                      </div>
                    )}
                  </div>
                );
              })()}
              {seoFields(routeKey, "en") === null &&
                SEO_PT_ONLY_NOTES[routeKey] && (
                  <p className="admin-hint" style={{ margin: "4px 0 0" }}>
                    {SEO_PT_ONLY_NOTES[routeKey]}
                  </p>
                )}
            </div>
          ))}

        </div>
      </div>
    );
  }

  function renderLegal(
    key: "privacy" | "terms",
    title: string,
    draft: { title: string; content: string },
    setDraft: (d: { title: string; content: string }) => void
  ) {
    return (
      <div className="admin-card">
        <div className="admin-card-head">
          <h2>{title}</h2>
        </div>
        <div className="admin-form">
          <div className="admin-field">
            <label>Page title</label>
            <input
              className="admin-input"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label>Content</label>
            <MarkdownEditor
              value={draft.content}
              onChange={(v) => setDraft({ ...draft, content: v })}
              rows={16}
              placeholder="Write the page content here…"
            />
          </div>

        </div>
      </div>
    );
  }
/* ---------------- Main return ---------------- */

  // Honest dirty state: live drafts vs the snapshot from load / last save.
  const bundleNow = draftsBundle();
  const sectionsDirty =
    snapshotJson !== null && stableStringify(bundleNow) !== snapshotJson;
  const dirty = sectionsDirty || anyRecordDirty();

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  /* ---------------- WS2: click-to-field resolver -------------------
   * A preview click arrives as a validated descriptor (see
   * PreviewNavTarget in AdminPreview). Resolution is deterministic:
   * guard any open record editor of the destination kind, switch tab
   * through the dirty guard (never lose unsaved edits silently),
   * select the record / open the section, then scroll the anchored
   * field into view, focus it and flash it. The message effect below
   * is registered once, so it reaches this resolver (and the current
   * tab) through refs refreshed on every render. */
  const previewNavRef = useRef<((raw: unknown) => void) | null>(null);
  const tabRef = useRef(tab);
  tabRef.current = tab;

  function flashField(field: string) {
    let tries = 0;
    const attempt = () => {
      const el = document.querySelector(
        `[data-ow-field="${CSS.escape(field)}"]`
      ) as HTMLElement | null;
      if (el) {
        el.scrollIntoView({ block: "center", behavior: "smooth" });
        el.classList.add("ow-field-flash");
        window.setTimeout(() => el.classList.remove("ow-field-flash"), 1900);
        const control = el.matches("input, textarea, select")
          ? el
          : el.querySelector("input, textarea, select");
        (control as HTMLElement | null)?.focus({ preventScroll: true });
        return;
      }
      // The destination editor may need a render (tab switch, record
      // open, accordion expand) before the anchor exists — retry for
      // about two and a half seconds, then give up quietly.
      if (tries++ < 150) requestAnimationFrame(attempt);
    };
    requestAnimationFrame(attempt);
  }

  function resolvePreviewNav(raw: unknown) {
    if (!raw || typeof raw !== "object") return;
    const t = raw as Record<string, unknown>;
    const dest = typeof t.tab === "string" ? (t.tab as Tab) : null;
    const VALID: Tab[] = [
      "dashboard", "blogs", "privacy", "terms", "careers", "testimonials",
      "faqs", "branding", "intro", "services", "work", "clients", "about",
      "pricing", "uitext", "seo",
    ];
    if (!dest || !VALID.includes(dest)) return;
    const field = typeof t.field === "string" ? t.field : undefined;
    const recordId = typeof t.recordId === "string" ? t.recordId : undefined;
    const uiKey = typeof t.uiKey === "string" ? t.uiKey : undefined;
    const block = typeof t.block === "string" ? t.block : undefined;
    const section = typeof t.section === "string" ? t.section : undefined;
    const index = typeof t.index === "number" ? t.index : undefined;

    /* Compact record editors: opening a DIFFERENT record while the
     * open one has unsaved edits needs the same confirm the record
     * buttons' flows imply — never swap silently. */
    const recordGuard = (
      kind: string,
      open: { id: string } | null,
      itemName: string
    ): boolean => {
      if (!recordId || !open || open.id === recordId) return true;
      if (!isRecordDirty(kind, open)) return true;
      return window.confirm(
        `You haven't saved the ${itemName} you're editing. Open the clicked one and lose those changes?`
      );
    };
    if (dest === "blogs" && !recordGuard("blog", draftBlog, "article")) return;
    if (dest === "careers" && !recordGuard("career", draftCareer, "opening")) return;
    if (dest === "testimonials" && !recordGuard("testimonial", draftTestimonial, "review")) return;
    if (dest === "faqs" && !recordGuard("faq", draftFaq, "question")) return;
    if (dest === "clients" && !recordGuard("client", draftClient, "client")) return;

    if (dest !== tab && !goTab(dest)) return;

    switch (dest) {
      case "intro":
        if (section && HOME_SECTIONS.some((s) => s.key === section)) {
          setHomeSection(section as HomeSectionKey);
        }
        if (index !== undefined) setExpandedStep(index);
        break;
      case "about":
        if (section && ABOUT_SECTIONS.some((s) => s.key === section)) {
          setAboutSection(section as AboutSectionKey);
        }
        break;
      case "services":
        if (recordId && servicesDraft.some((s) => s.id === recordId)) {
          setSelectedServiceId(recordId);
        }
        break;
      case "work":
        if (recordId && worksDraft.some((w) => w.id === recordId)) {
          setSelectedWorkId(recordId);
        }
        break;
      case "pricing":
        if (recordId) setExpandedPackage(recordId);
        if (
          field &&
          (field === "pricingHero" || field.startsWith("pricingNote"))
        ) {
          setPricingSettingsOpen(true);
        }
        if (field && field.startsWith("featureText:")) {
          setOpenBlocks((prev) => ({ ...prev, "pricing-vocab": true }));
        }
        break;
      case "blogs": {
        const post = recordId
          ? content.blogs.find((b) => b.id === recordId)
          : undefined;
        if (post) openRecord("blog", { ...post }, setDraftBlog);
        break;
      }
      case "careers": {
        const job = recordId
          ? content.careers.find((c) => c.id === recordId)
          : undefined;
        if (job) openRecord("career", { ...job }, setDraftCareer);
        break;
      }
      case "testimonials": {
        const item = recordId
          ? content.testimonials.find((x) => x.id === recordId)
          : undefined;
        if (item) {
          openRecord(
            "testimonial",
            { ...item, image: item.image ?? "" },
            setDraftTestimonial
          );
        }
        break;
      }
      case "faqs": {
        const item = recordId
          ? content.faqs.find((f) => f.id === recordId)
          : undefined;
        if (item) openRecord("faq", { ...item }, setDraftFaq);
        break;
      }
      case "clients": {
        const item = recordId
          ? content.clients.find((c) => c.id === recordId)
          : undefined;
        if (item) {
          openRecord(
            "client",
            { ...item, url: item.url ?? "", caseSlug: item.caseSlug ?? "" },
            setDraftClient
          );
        }
        break;
      }
      case "uitext":
        if (uiKey) setUiSearch(uiKey);
        break;
      case "branding":
        if (block) {
          setOpenBlocks((prev) => ({ ...prev, [block]: true }));
        }
        break;
      default:
        break;
    }
    setMobilePane("edit");
    // Wording targets carry no field anchor of their own — the row
    // for the clicked key is the landing spot once the search filter
    // renders it.
    const flashTarget =
      field ?? (dest === "uitext" && uiKey ? `ui:${uiKey}` : undefined);
    if (flashTarget) flashField(flashTarget);
  }
  previewNavRef.current = resolvePreviewNav;

  /* ---------------- Live preview channel (visual tabs) -------------
   * The preview iframe announces itself ("ow-preview-ready"), reports
   * section clicks ("ow-preview-select"), echoes the locale it
   * actually applied ("ow-preview-applied") and reports its count of
   * Portuguese-fallback fields ("ow-preview-fallbacks"); the panel
   * answers with the folded draft store, debounced, on every render
   * while a visual tab is open. Origin-checked on both sides — the
   * draft is unpublished content. */
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      const d = e.data as {
        type?: string;
        section?: string;
        target?: unknown;
        locale?: string;
        count?: unknown;
      } | null;
      if (!d || typeof d !== "object") return;
      if (d.type === "ow-preview-ready") setPreviewReady(true);
      if (
        d.type === "ow-preview-applied" &&
        (d.locale === "pt" || d.locale === "en")
      ) {
        setAppliedLocale(d.locale);
      }
      if (d.type === "ow-preview-fallbacks" && typeof d.count === "number") {
        setFallbackCount(d.count);
      }
      if (d.type === "ow-preview-select") {
        // WS2 field-precise descriptor first; the legacy section-only
        // message keeps working for unstamped preview areas.
        if (d.target && typeof d.target === "object") {
          previewNavRef.current?.(d.target);
          return;
        }
        if (typeof d.section === "string") {
          if (
            tabRef.current === "intro" &&
            HOME_SECTIONS.some((s) => s.key === d.section)
          ) {
            setHomeSection(d.section as HomeSectionKey);
          }
          if (
            tabRef.current === "about" &&
            ABOUT_SECTIONS.some((s) => s.key === d.section)
          ) {
            setAboutSection(d.section as AboutSectionKey);
          }
        }
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    const desc = previewDescriptor();
    if (!desc || !previewReady || loading) return;
    if (previewTimer.current) window.clearTimeout(previewTimer.current);
    previewTimer.current = window.setTimeout(() => {
      const frame = previewFrameRef.current;
      if (!frame?.contentWindow) return;
      frame.contentWindow.postMessage(
        {
          type: "ow-preview-store",
          content: buildDraftStore(),
          locale: desc.locale,
          target: desc.target,
          markers: showFallbackMarkers,
        },
        window.location.origin
      );
    }, 250);
  });

  // Measure the preview stage so the device frame can be scaled to fit.
  useEffect(() => {
    if (!previewDescriptor()) return;
    const el = previewStageRef.current;
    if (!el) return;
    const measure = () => setStageWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [tab, mobilePane]);

  /** Ask the preview to scroll an anchor into view (draft updates
   *  alone never scroll). */
  function postPreviewFocus(anchor: string) {
    const frame = previewFrameRef.current;
    if (frame?.contentWindow) {
      frame.contentWindow.postMessage(
        { type: "ow-preview-focus", anchor },
        window.location.origin
      );
    }
  }

  /** Navigator click: select the section and ask the preview to
   *  scroll it into view. */
  function selectHomeSection(key: HomeSectionKey) {
    setHomeSection(key);
    postPreviewFocus(key);
  }

  function selectAboutSection(key: AboutSectionKey) {
    setAboutSection(key);
    postPreviewFocus(key);
  }

  /** What the preview iframe should show for the current tab: the
   *  target record/section plus the ONE shared preview language.
   *  Null on tabs with no preview (dashboard, legal, branding…). */
  function previewDescriptor(): { target: PreviewTarget; locale: "pt" | "en" } | null {
    switch (tab) {
      case "intro":
        return { target: { kind: "home", section: homeSection }, locale: previewLang };
      case "services": {
        const sel =
          servicesDraft.find((s) => s.id === selectedServiceId) ?? servicesDraft[0];
        return { target: { kind: "service", id: sel?.id ?? "" }, locale: previewLang };
      }
      case "work": {
        const sel = worksDraft.find((w) => w.id === selectedWorkId) ?? worksDraft[0];
        return { target: { kind: "work", id: sel?.id ?? "" }, locale: previewLang };
      }
      case "about":
        return { target: { kind: "about", section: aboutSection }, locale: previewLang };
      case "pricing":
        return { target: { kind: "pricing" }, locale: previewLang };
      case "blogs":
        // The shared preview language steers the index chrome; the
        // article body always renders the post's own stored language.
        return {
          target: { kind: "blog", id: draftBlog?.id ?? "", slug: draftBlog?.slug ?? "" },
          locale: previewLang,
        };
      case "testimonials":
        return { target: { kind: "testimonial", id: draftTestimonial?.id ?? "" }, locale: previewLang };
      case "clients":
        return { target: { kind: "client", id: draftClient?.id ?? "" }, locale: previewLang };
      case "faqs":
        return { target: { kind: "faq", id: draftFaq?.id ?? "" }, locale: previewLang };
      case "careers":
        return { target: { kind: "career", id: draftCareer?.id ?? "" }, locale: previewLang };
      default:
        return null;
    }
  }

  const showSaveBar = !loading && (dirty || saveBarState === "saved");
  const saveBarText = saving
    ? "Saving…"
    : dirty
      ? saveBarState === "error"
        ? "Couldn't save — your changes are still here."
        : "You have unsaved changes"
      : saveNote || "All changes saved";

  return (
    <ImageFocalContext.Provider
      value={{ focal: imageFocalDraft, setFocal: setFocalPoint }}
    >
    <div className="admin-page">
      <header className="admin-header">
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            type="button"
            className="admin-btn admin-menu-btn"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={16} />
          </button>
          <div className="admin-logo">
            <Image src="/icon.png" alt="One Way Nepal" width={34} height={34} />
            <div>
              Admin <span>· One Way Nepal</span>
            </div>
          </div>
        </div>
        <div className="admin-header-right">
          <div
            className="admin-lang-toggle"
            role="tablist"
            aria-label="Writing language"
            title="The language you write in."
            style={{ alignItems: "center", gap: 8 }}
          >
            <span style={{ fontSize: 12, color: "var(--ink-2, #5c6672)", whiteSpace: "nowrap" }}>
              Writing language:
            </span>
            <button
              type="button"
              role="tab"
              aria-selected={writingLang === "pt"}
              className={writingLang === "pt" ? "active" : ""}
              onClick={() => setWritingLang("pt")}
            >
              Português
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={writingLang === "en"}
              className={writingLang === "en" ? "active" : ""}
              onClick={() => setWritingLang("en")}
            >
              English
            </button>
          </div>
          {translationPending > 0 && (
            <span
              className="admin-backend admin-backend-json"
              title="These texts are waiting for their automatic translation. They are retried on the next save."
            >
              ● {translationPending} translation{translationPending === 1 ? "" : "s"} pending
            </span>
          )}
          {backend === "mysql" ? (
            <span className="admin-backend admin-backend-mysql">
              ● Website data connected
            </span>
          ) : (
            <span className="admin-backend admin-backend-json" title="No DATABASE_* env vars set — the database is not configured">
              ● Website data not connected
            </span>
          )}
          <Link className="admin-btn" href="/">
            View site
          </Link>
          <button type="button" className="admin-btn admin-btn-danger" onClick={logout}>
            Log out
          </button>
        </div>
      </header>

      <div className="admin-shell">
        {drawerOpen && (
          <div
            className="admin-scrim"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
        )}
        <aside className={`admin-sidebar${drawerOpen ? " open" : ""}`}>
          <nav aria-label="Admin sections">
            {NAV_GROUPS.map((group) => (
              <div key={group.heading ?? "top"} className="admin-nav-group">
                {group.heading && (
                  <div className="admin-nav-heading">{group.heading}</div>
                )}
                {group.items.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    className={`admin-nav-item${tab === item.key ? " active" : ""}`}
                    aria-current={tab === item.key ? "page" : undefined}
                    onClick={() => goTab(item.key)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            ))}
          </nav>
        </aside>

        <main className="admin-main">
          {status && (
            <div className={`admin-status ${status.kind}`} role="status">
              {status.message}
            </div>
          )}

          {loading ? (
            <div className="admin-loading">Loading content…</div>
          ) : (
            <>
              {tab === "dashboard" && renderDashboard()}
              {tab === "blogs" && renderBlogList()}
              {tab === "privacy" &&
                renderLegal("privacy", "Privacy Policy", privacyDraft, setPrivacyDraft)}
              {tab === "terms" &&
                renderLegal("terms", "Terms & Conditions", termsDraft, setTermsDraft)}
              {tab === "careers" && renderCareerList()}
              {tab === "testimonials" && renderTestimonialList()}
              {tab === "faqs" && renderFaqList()}
              {tab === "intro" && renderIntro()}
              {tab === "services" && renderServices()}
              {tab === "work" && renderWork()}
              {tab === "clients" && renderClientList()}
              {tab === "about" && renderAbout()}
              {tab === "pricing" && renderPricing()}
              {tab === "uitext" && renderUiText()}
              {tab === "seo" && renderPageSeo()}
              {tab === "branding" && renderBranding()}
            </>
          )}
        </main>
      </div>

      {showSaveBar && (
        <div className="admin-savebar" role="status">
          <span className="admin-savebar-text">{saveBarText}</span>
          {dirty && (
            <span className="admin-savebar-actions">
              <button
                type="button"
                className="admin-btn admin-btn-ghostbar"
                onClick={discardAll}
                disabled={saving}
              >
                Discard
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-primary"
                onClick={saveAll}
                disabled={saving}
              >
                <Save size={14} /> {saving ? "Saving…" : "Save changes"}
              </button>
            </span>
          )}
        </div>
      )}
    </div>
    </ImageFocalContext.Provider>
  );
}
