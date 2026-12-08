"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Pencil, Plus, Save, Trash2, X, Upload, ChevronDown } from "lucide-react";
import MarkdownEditor from "@/components/MarkdownEditor";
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
import { SERVICE_ICONS } from "@/lib/sections";
import type { PricingPackage } from "@/lib/pricing";
import {
  DEFAULT_CONTACT_ADDRESS,
  DEFAULT_CONTACT_EMAIL,
  DEFAULT_CONTACT_PHONE,
  DEFAULT_SECTION_VISIBILITY,
  DEFAULT_SOCIAL_VISIBILITY,
  normalizeSectionVisibility,
  normalizeSocialVisibility,
  type SectionVisibility,
  type SocialVisibility,
} from "@/lib/site";

type Tab = "blogs" | "privacy" | "terms" | "careers" | "testimonials" | "faqs" | "branding" | "intro" | "services" | "work" | "clients" | "about" | "pricing" | "uitext" | "seo";
type Status = { kind: "success" | "error"; message: string } | null;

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
  contentVersion: 0,
};

const TABS: Array<{ key: Tab; label: string }> = [
  { key: "blogs", label: "Blogs" },
  { key: "privacy", label: "Privacy Policy" },
  { key: "terms", label: "Terms & Conditions" },
  { key: "careers", label: "Careers" },
  { key: "testimonials", label: "Testimonials" },
  { key: "faqs", label: "FAQs" },
  { key: "intro", label: "Intro" },
  { key: "services", label: "Services" },
  { key: "work", label: "Work" },
  { key: "clients", label: "Clients" },
  { key: "about", label: "About" },
  { key: "pricing", label: "Pricing" },
  { key: "uitext", label: "UI Text" },
  { key: "seo", label: "Page SEO" },
  { key: "branding", label: "Branding" },
];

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

/** An empty per-locale service copy (the English fieldset starts here). */
const blankServiceTranslation = (): ServiceTranslation => ({
  slug: "",
  label: "",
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

export default function AdminPanel() {
  const [tab, setTab] = useState<Tab>("blogs");
  const [content, setContent] = useState<SiteContent>(EMPTY_CONTENT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const [backend, setBackend] = useState<"mysql" | "json">("json");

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
  const [uploading, setUploading] = useState(false);
  const [privacyDraft, setPrivacyDraft] = useState({ title: "", content: "" });
  const [termsDraft, setTermsDraft] = useState({ title: "", content: "" });
  /* CMS conversion Phase 4: drafts for the database structures the older
     tabs never edited — UI strings, page SEO, the extra site settings
     (media slots / chat widget / identity) and pricing feature texts. */
  const [uiDraft, setUiDraft] = useState<SiteContent["ui"]>({});
  const [uiGroupsDraft, setUiGroupsDraft] = useState<Record<string, string>>({});
  const [uiSearch, setUiSearch] = useState("");
  const [pageSeoDraft, setPageSeoDraft] = useState<SiteContent["pageSeo"]>({});
  const [siteSettingsDraft, setSiteSettingsDraft] = useState<Record<string, string>>({});
  const [pricingFeatureTextsDraft, setPricingFeatureTextsDraft] =
    useState<SiteContent["pricingFeatureTexts"]>({});
  const [featureTextNew, setFeatureTextNew] = useState<
    Record<string, { key: string; text: string }>
  >({});

  useEffect(() => {
    let active = true;
    fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/content`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load content");
        return res.json() as Promise<SiteContent>;
      })
      .then((data) => {
        if (!active) return;
        const d = data as SiteContent & { _backend?: { backend: "mysql" | "json" } };
        const { _backend, ...clean } = d;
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
        setPricingDraft(
          Array.isArray(clean.pricingPackages)
            ? clean.pricingPackages.map((p, i) => ({
                id: typeof p.id === "string" ? p.id : `pkg${i + 1}`,
                name: String(p.name ?? ""),
                translations:
                  p.translations && typeof p.translations === "object"
                    ? Object.fromEntries(
                        Object.entries(p.translations).map(([loc, tr]) => [
                          loc,
                          { name: String((tr as { name?: unknown })?.name ?? "") },
                        ])
                      )
                    : undefined,
                plans: Array.isArray(p.plans)
                  ? p.plans.map((pl) => ({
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
              }))
            : []
        );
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

  async function persist(next: SiteContent) {
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/content`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "Server rejected the update");
      }
      setContent(next);
      setStatus({ kind: "success", message: "Saved successfully." });
    } catch (error) {
      setStatus({
        kind: "error",
        message: error instanceof Error ? error.message : "Failed to save changes.",
      });
    } finally {
      setSaving(false);
    }
  }

  /**
   * Sends one visibility object to the dedicated visibility endpoint, which
   * merges it into the freshly stored content server-side — so a toggle can
   * never overwrite other content with a stale snapshot. Resolves with the
   * server's canonical visibility state; throws on failure so the caller can
   * roll its switch back.
   */
  async function putVisibility(payload: {
    sectionVisibility?: SectionVisibility;
    socialVisibility?: SocialVisibility;
  }): Promise<{ sectionVisibility: SectionVisibility; socialVisibility: SocialVisibility }> {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/content/visibility`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      error?: string;
      sectionVisibility?: unknown;
      socialVisibility?: unknown;
    } | null;
    if (!res.ok || !data?.ok) {
      throw new Error(data?.error || "Server rejected the update");
    }
    return {
      sectionVisibility: normalizeSectionVisibility(data.sectionVisibility),
      socialVisibility: normalizeSocialVisibility(data.socialVisibility),
    };
  }

  /** Flips one homepage section's visibility; rolls the switch back on failure. */
  async function toggleSectionVisibility(key: keyof SectionVisibility, checked: boolean) {
    if (saving) return;
    const previous = sectionVisibilityDraft;
    const next = { ...previous, [key]: checked };
    setSectionVisibilityDraft(next);
    setSaving(true);
    setStatus(null);
    try {
      const saved = await putVisibility({ sectionVisibility: next });
      setSectionVisibilityDraft(saved.sectionVisibility);
      setContent({ ...content, sectionVisibility: saved.sectionVisibility });
      setStatus({ kind: "success", message: "Saved successfully." });
    } catch (error) {
      setSectionVisibilityDraft(previous);
      setStatus({
        kind: "error",
        message: error instanceof Error ? error.message : "Failed to save changes.",
      });
    } finally {
      setSaving(false);
    }
  }

  /** Flips one footer social icon's visibility; rolls the switch back on failure. */
  async function toggleSocialVisibility(key: keyof SocialVisibility, checked: boolean) {
    if (saving) return;
    const previous = socialVisibilityDraft;
    const next = { ...previous, [key]: checked };
    setSocialVisibilityDraft(next);
    setSaving(true);
    setStatus(null);
    try {
      const saved = await putVisibility({ socialVisibility: next });
      setSocialVisibilityDraft(saved.socialVisibility);
      setContent({ ...content, socialVisibility: saved.socialVisibility });
      setStatus({ kind: "success", message: "Saved successfully." });
    } catch (error) {
      setSocialVisibilityDraft(previous);
      setStatus({
        kind: "error",
        message: error instanceof Error ? error.message : "Failed to save changes.",
      });
    } finally {
      setSaving(false);
    }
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
            disabled={saving}
            onChange={(e) => toggleSocialVisibility(key, e.target.checked)}
          />
          Show the {networkName} icon in the footer
        </label>
        <p className="admin-hint">
          Saves immediately when you flip it. The link above is saved with the Save
          branding button.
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
            disabled={saving}
            onChange={(e) => toggleSectionVisibility(key, e.target.checked)}
          />
          Show the {sectionName} section on the homepage
        </label>
        <p className="admin-hint">
          Saves immediately when you flip it.{emptyNote ? ` ${emptyNote}` : ""}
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

  /* ---------------- Blogs ---------------- */

  function saveBlog() {
    if (!draftBlog) return;
    if (!draftBlog.title.trim()) {
      setStatus({ kind: "error", message: "Blog title is required." });
      return;
    }
    const final: BlogPost = {
      ...draftBlog,
      slug: draftBlog.slug.trim() || slugify(draftBlog.title),
      id: draftBlog.id || `blog-${Date.now()}`,
    };
    const exists = content.blogs.some((b) => b.id === final.id);
    const blogs = exists
      ? content.blogs.map((b) => (b.id === final.id ? final : b))
      : [...content.blogs, final];
    persist({ ...content, blogs });
    setDraftBlog(null);
  }

  function deleteBlog(id: string) {
    if (!window.confirm("Delete this blog post?")) return;
    persist({ ...content, blogs: content.blogs.filter((b) => b.id !== id) });
  }

  /* ---------------- Careers ---------------- */

  function saveCareer() {
    if (!draftCareer) return;
    if (!draftCareer.title.trim()) {
      setStatus({ kind: "error", message: "Job title is required." });
      return;
    }
    const final: Career = {
      ...draftCareer,
      id: draftCareer.id || `career-${Date.now()}`,
    };
    const exists = content.careers.some((c) => c.id === final.id);
    const careers = exists
      ? content.careers.map((c) => (c.id === final.id ? final : c))
      : [...content.careers, final];
    persist({ ...content, careers });
    setDraftCareer(null);
  }

  function deleteCareer(id: string) {
    if (!window.confirm("Delete this job posting?")) return;
    persist({ ...content, careers: content.careers.filter((c) => c.id !== id) });
  }

  /* ---------------- Testimonials ---------------- */

  function saveTestimonial() {
    if (!draftTestimonial) return;
    if (!draftTestimonial.name.trim() || !draftTestimonial.quote.trim()) {
      setStatus({ kind: "error", message: "Name and review text are required." });
      return;
    }
    const final: Testimonial = {
      ...draftTestimonial,
      id: draftTestimonial.id || `testimonial-${Date.now()}`,
    };
    const exists = (content.testimonials ?? []).some((t) => t.id === final.id);
    const testimonials = exists
      ? content.testimonials.map((t) => (t.id === final.id ? final : t))
      : [...content.testimonials, final];
    persist({ ...content, testimonials });
    setDraftTestimonial(null);
  }

  function deleteTestimonial(id: string) {
    if (!window.confirm("Delete this testimonial?")) return;
    persist({ ...content, testimonials: content.testimonials.filter((t) => t.id !== id) });
  }

  async function handleTestimonialImage(file: File) {
    if (!draftTestimonial) return;
    setUploading(true);
    setStatus(null);
    try {
      const url = await uploadImage(file);
      setDraftTestimonial({ ...draftTestimonial, image: url });
    } catch (error) {
      setStatus({
        kind: "error",
        message: error instanceof Error ? error.message : "Upload failed.",
      });
    } finally {
      setUploading(false);
    }
  }

  /* ---------------- FAQs ---------------- */

  function saveFaq() {
    if (!draftFaq) return;
    if (!draftFaq.question.trim() || !draftFaq.answer.trim()) {
      setStatus({ kind: "error", message: "Question and answer are required." });
      return;
    }
    const final: Faq = {
      ...draftFaq,
      id: draftFaq.id || `faq-${Date.now()}`,
    };
    const exists = (content.faqs ?? []).some((f) => f.id === final.id);
    const faqs = exists
      ? content.faqs.map((f) => (f.id === final.id ? final : f))
      : [...content.faqs, final];
    persist({ ...content, faqs });
    setDraftFaq(null);
  }

  function deleteFaq(id: string) {
    if (!window.confirm("Delete this FAQ?")) return;
    persist({ ...content, faqs: content.faqs.filter((f) => f.id !== id) });
  }

  /* ---------------- Branding (hero logo) ---------------- */

  async function handleHeroLogoUpload(file: File) {
    setUploading(true);
    setStatus(null);
    try {
      const url = await uploadImage(file);
      setHeroLogoDraft(url);
    } catch (error) {
      setStatus({
        kind: "error",
        message: error instanceof Error ? error.message : "Upload failed.",
      });
    } finally {
      setUploading(false);
    }
  }

  async function handleHeroImageUpload(file: File) {
    setUploading(true);
    setStatus(null);
    try {
      const url = await uploadImage(file);
      setHeroImageDraft(url);
    } catch (error) {
      setStatus({
        kind: "error",
        message: error instanceof Error ? error.message : "Upload failed.",
      });
    } finally {
      setUploading(false);
    }
  }

  function saveBranding() {
    persist({
      ...content,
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
    });
  }

  /* -------- Site settings (Branding tab, Phase 4) -------- */

  function updateSiteSetting(key: string, value: string) {
    setSiteSettingsDraft((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSiteImageUpload(key: string, file: File) {
    setUploading(true);
    setStatus(null);
    try {
      const url = await uploadImage(file);
      updateSiteSetting(key, url);
    } catch (error) {
      setStatus({
        kind: "error",
        message: error instanceof Error ? error.message : "Upload failed.",
      });
    } finally {
      setUploading(false);
    }
  }

  /* ---------------- UI Text (ui_strings) ---------------- */

  function updateUiString(locale: string, key: string, value: string) {
    setUiDraft((prev) => ({
      ...prev,
      [locale]: { ...(prev[locale] ?? {}), [key]: value },
    }));
  }

  function saveUiText() {
    persist({ ...content, ui: uiDraft, uiGroups: uiGroupsDraft });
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

  async function handlePageSeoImageUpload(
    routeKey: string,
    locale: "pt" | "en",
    file: File
  ) {
    setUploading(true);
    setStatus(null);
    try {
      const url = await uploadImage(file);
      updatePageSeo(routeKey, locale, { ogImage: url });
    } catch (error) {
      setStatus({
        kind: "error",
        message: error instanceof Error ? error.message : "Upload failed.",
      });
    } finally {
      setUploading(false);
    }
  }

  function savePageSeo() {
    persist({ ...content, pageSeo: pageSeoDraft });
  }

  function saveIntro() {
    // Merge the EN hero strings into the site translations map, keeping
    // any other translated keys (name meaning, home process) untouched.
    const en: Record<string, string> = { ...(content.translations?.en ?? {}) };
    for (const key of ["heroKicker", "heroHeading", "heroOutcome"] as const) {
      const value = heroEnDraft[key].trim();
      if (value) en[key] = value;
      else delete en[key];
    }
    persist({
      ...content,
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
    });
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

  function saveServices() {
    persist({
      ...content,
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
    });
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
    setServicesDraft((prev) => [
      ...prev,
      {
        id: `srv${Date.now()}`,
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
        const current = s.translations?.[locale] ?? blankServiceTranslation();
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

  function removeServiceTranslation(id: string, locale: string) {
    setServicesDraft((prev) =>
      prev.map((s) => {
        if (s.id !== id || !s.translations) return s;
        const next = { ...s.translations };
        delete next[locale];
        // An empty record is kept on purpose: the save path reads it as
        // "no translations" (an explicit removal), while a missing field
        // would preserve the stored rows.
        return { ...s, translations: next };
      })
    );
  }

  /** Copies the Portuguese base fields into the locale's translation as
   *  a starting point (the admin then translates them in place). */
  function copyServiceTranslationFromBase(id: string, locale: string) {
    setServicesDraft((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        return {
          ...s,
          translations: {
            ...(s.translations ?? {}),
            [locale]: {
              slug: s.slug ?? "",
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
            },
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
        const current = s.translations?.[locale] ?? blankServiceTranslation();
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
        const current = s.translations?.[locale] ?? blankServiceTranslation();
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
        const current = s.translations?.[locale] ?? blankServiceTranslation();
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
        const current = s.translations?.[locale] ?? blankServiceTranslation();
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
        const current = s.translations?.[locale] ?? blankServiceTranslation();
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
        const current = s.translations?.[locale] ?? blankServiceTranslation();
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
        const current = s.translations?.[locale] ?? blankServiceTranslation();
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
        const current = s.translations?.[locale] ?? blankServiceTranslation();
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
        const current = s.translations?.[locale] ?? blankServiceTranslation();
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

  function saveWork() {
    persist({
      ...content,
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
    });
  }

  function updateWork(id: string, patch: Partial<WorkItem>) {
    setWorksDraft((prev) => prev.map((w) => (w.id === id ? { ...w, ...patch } : w)));
  }

  function addWork() {
    setWorksDraft((prev) => [
      ...prev,
      {
        id: `w${Date.now()}`,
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

  async function handleWorkBreakImageUpload(id: string, file: File) {
    setUploading(true);
    setStatus(null);
    try {
      const url = await uploadImage(file);
      updateWork(id, { caseBreakImage: url });
    } catch (error) {
      setStatus({
        kind: "error",
        message: error instanceof Error ? error.message : "Upload failed.",
      });
    } finally {
      setUploading(false);
    }
  }

  function removeWork(id: string) {
    setWorksDraft((prev) => prev.filter((w) => w.id !== id));
  }

  async function handleWorkImageUpload(id: string, file: File) {
    setUploading(true);
    setStatus(null);
    try {
      const url = await uploadImage(file);
      updateWork(id, { image: url });
    } catch (error) {
      setStatus({
        kind: "error",
        message: error instanceof Error ? error.message : "Upload failed.",
      });
    } finally {
      setUploading(false);
    }
  }

  /* ---------------- Clients ---------------- */

  function saveClient() {
    if (!draftClient) return;
    if (!draftClient.name.trim()) {
      setStatus({ kind: "error", message: "Client name is required." });
      return;
    }
    const final: ClientItem = {
      ...draftClient,
      id: draftClient.id || `client-${Date.now()}`,
      name: draftClient.name.trim(),
      logo: draftClient.logo.trim(),
      url: draftClient.url?.trim() || undefined,
      caseSlug: draftClient.caseSlug?.trim() || undefined,
    };
    const exists = (content.clients ?? []).some((c) => c.id === final.id);
    const clients = exists
      ? content.clients.map((c) => (c.id === final.id ? final : c))
      : [...content.clients, final];
    persist({ ...content, clients });
    setDraftClient(null);
  }

  function deleteClient(id: string) {
    if (!window.confirm("Delete this client?")) return;
    persist({ ...content, clients: content.clients.filter((c) => c.id !== id) });
  }

  async function handleClientLogoUpload(file: File) {
    if (!draftClient) return;
    setUploading(true);
    setStatus(null);
    try {
      const url = await uploadImage(file);
      setDraftClient({ ...draftClient, logo: url });
    } catch (error) {
      setStatus({
        kind: "error",
        message: error instanceof Error ? error.message : "Upload failed.",
      });
    } finally {
      setUploading(false);
    }
  }

  /* ---------------- About ---------------- */

  function saveAbout() {
    persist({
      ...content,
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
    });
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

  async function handleFounderPhotoUpload(file: File) {
    setUploading(true);
    setStatus(null);
    try {
      const url = await uploadImage(file);
      setAboutDraft((prev) => ({ ...prev, founderPhoto: url }));
    } catch (error) {
      setStatus({
        kind: "error",
        message: error instanceof Error ? error.message : "Upload failed.",
      });
    } finally {
      setUploading(false);
    }
  }

  /* ---------------- Pricing ---------------- */

  function savePricing() {
    persist({
      ...content,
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
    });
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
    const key = (draft?.key ?? "").trim().toLowerCase();
    if (!key) {
      setStatus({
        kind: "error",
        message: "Type the stored (English) text first — it is the lookup key.",
      });
      return;
    }
    updateFeatureText(locale, kind, key, (draft?.text ?? "").trim());
    setFeatureTextNew((prev) => ({ ...prev, [slot]: { key: "", text: "" } }));
  }

  async function handlePricingHeroUpload(file: File) {
    setUploading(true);
    setStatus(null);
    try {
      const url = await uploadImage(file);
      setPricingHeroDraft(url);
    } catch (error) {
      setStatus({
        kind: "error",
        message: error instanceof Error ? error.message : "Upload failed.",
      });
    } finally {
      setUploading(false);
    }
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

  function saveLegal(section: "privacy" | "terms") {
    persist(
      section === "privacy"
        ? { ...content, privacyPolicy: privacyDraft }
        : { ...content, terms: termsDraft }
    );
  }

  /* ---------------- Render: Blogs ---------------- */

  function renderBlogList() {
    if (draftBlog) {
      return (
        <div className="admin-card">
          <div className="admin-card-head">
            <h2>{draftBlog.id ? "Edit blog post" : "New blog post"}</h2>
            <button className="admin-btn" onClick={() => setDraftBlog(null)}>
              <X size={14} /> Cancel
            </button>
          </div>
          <div className="admin-form">
            <div className="admin-field">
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
              <div className="admin-field">
                <label>Slug (URL)</label>
                <input
                  className="admin-input"
                  value={draftBlog.slug}
                  onChange={(e) => setDraftBlog({ ...draftBlog, slug: e.target.value })}
                  placeholder="auto-from-title"
                />
              </div>
              <div className="admin-field">
                <label>Date</label>
                <input
                  className="admin-input"
                  type="date"
                  value={draftBlog.date}
                  onChange={(e) => setDraftBlog({ ...draftBlog, date: e.target.value })}
                />
              </div>
              <div className="admin-field">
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
                  The language this post is written in — stored with the post
                  and used wherever the site labels a post by language.
                </p>
              </div>
            </div>
            <div className="admin-field">
              <label>Excerpt</label>
              <textarea
                className="admin-textarea"
                rows={2}
                value={draftBlog.excerpt}
                onChange={(e) => setDraftBlog({ ...draftBlog, excerpt: e.target.value })}
                placeholder="Short summary shown on the blog list"
              />
            </div>
                        <div className="admin-field">
              <label>Image URL (optional)</label>
              <input
                className="admin-input"
                value={draftBlog.image ?? ""}
                onChange={(e) => setDraftBlog({ ...draftBlog, image: e.target.value || undefined })}
                placeholder="/images/blog-preview.png"
              />
              <p className="admin-hint">
                e.g. /images/my-post.png. Leave blank for no image.
              </p>
            </div>
            <div className="admin-field">
              <label>Content</label>
              <MarkdownEditor
                value={draftBlog.content}
                onChange={(v) => setDraftBlog({ ...draftBlog, content: v })}
                rows={12}
                placeholder="Write your post here…"
              />
             
            </div>
            <div className="admin-form-actions">
              <button className="admin-btn admin-btn-primary" onClick={saveBlog} disabled={saving}>
                <Save size={14} /> {saving ? "Saving…" : "Save blog"}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="admin-card">
        <div className="admin-card-head">
          <h2>Blog posts ({content.blogs.length})</h2>
          <button className="admin-btn admin-btn-primary" onClick={() => setDraftBlog(blankBlog())}>
            <Plus size={14} /> New blog
          </button>
        </div>
        {content.blogs.length === 0 ? (
          <p className="empty-state">No blog posts yet. Click “New blog” to create one.</p>
        ) : (
          <div className="admin-list">
            {content.blogs.map((blog) => (
              <div className="admin-item" key={blog.id}>
                <div className="admin-item-title">
                  <strong>{blog.title}</strong>
                  <span>
                    /{blog.slug} · {blog.date} · {blog.lang === "pt" ? "PT" : "EN"}
                  </span>
                </div>
                <div className="admin-item-actions">
                  <button className="admin-btn" onClick={() => setDraftBlog({ ...blog })}>
                    <Pencil size={14} /> Edit
                  </button>
                  <button className="admin-btn admin-btn-danger" onClick={() => deleteBlog(blog.id)}>
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }
/* ---------------- Render: Careers ---------------- */

  function renderCareerList() {
    if (draftCareer) {
      return (
        <div className="admin-card">
          <div className="admin-card-head">
            <h2>{draftCareer.id ? "Edit job posting" : "New job posting"}</h2>
            <button className="admin-btn" onClick={() => setDraftCareer(null)}>
              <X size={14} /> Cancel
            </button>
          </div>
          <div className="admin-form">
            <div className="admin-field">
              <label>Job title *</label>
              <input
                className="admin-input"
                value={draftCareer.title}
                onChange={(e) => setDraftCareer({ ...draftCareer, title: e.target.value })}
                placeholder="e.g. Senior Product Designer"
              />
            </div>
            <div className="admin-form-row">
              <div className="admin-field">
                <label>Location</label>
                <input
                  className="admin-input"
                  value={draftCareer.location}
                  onChange={(e) => setDraftCareer({ ...draftCareer, location: e.target.value })}
                  placeholder="Kathmandu (Hybrid)"
                />
              </div>
              <div className="admin-field">
                <label>Type</label>
                <input
                  className="admin-input"
                  value={draftCareer.type}
                  onChange={(e) => setDraftCareer({ ...draftCareer, type: e.target.value })}
                  placeholder="Full-time"
                />
              </div>
            </div>
            <div className="admin-field">
              <label>Description</label>
              <MarkdownEditor
                value={draftCareer.description}
                onChange={(v) => setDraftCareer({ ...draftCareer, description: v })}
                rows={5}
                placeholder="Describe the role…"
              />
              
            </div>
            <div className="admin-form-actions">
              <button className="admin-btn admin-btn-primary" onClick={saveCareer} disabled={saving}>
                <Save size={14} /> {saving ? "Saving…" : "Save job"}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="admin-card">
        <div className="admin-card-head">
          <h2>Careers ({content.careers.length})</h2>
          <button className="admin-btn admin-btn-primary" onClick={() => setDraftCareer(blankCareer())}>
            <Plus size={14} /> New job
          </button>
        </div>
        {content.careers.length === 0 ? (
          <p className="empty-state">No job postings yet. Click “New job” to create one.</p>
        ) : (
          <div className="admin-list">
            {content.careers.map((job) => (
              <div className="admin-item" key={job.id}>
                <div className="admin-item-title">
                  <strong>{job.title}</strong>
                  <span>{job.type} · {job.location}</span>
                </div>
                <div className="admin-item-actions">
                  <button className="admin-btn" onClick={() => setDraftCareer({ ...job })}>
                    <Pencil size={14} /> Edit
                  </button>
                  <button className="admin-btn admin-btn-danger" onClick={() => deleteCareer(job.id)}>
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }
/* ---------------- Render: Testimonials ---------------- */

  function renderTestimonialList() {
    if (draftTestimonial) {
      return (
        <div className="admin-card">
          <div className="admin-card-head">
            <h2>{draftTestimonial.id ? "Edit testimonial" : "New testimonial"}</h2>
            <button className="admin-btn" onClick={() => setDraftTestimonial(null)}>
              <X size={14} /> Cancel
            </button>
          </div>
          <div className="admin-form">
            {renderSectionToggle("testimonials", "Testimonials", "It also stays hidden while there are no testimonials.")}
            <div className="admin-field">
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
              <div className="admin-field">
                <label>Name *</label>
                <input
                  className="admin-input"
                  value={draftTestimonial.name}
                  onChange={(e) => setDraftTestimonial({ ...draftTestimonial, name: e.target.value })}
                  placeholder="e.g. Ram Sherpa"
                />
              </div>
              <div className="admin-field">
                <label>Designation</label>
                <input
                  className="admin-input"
                  value={draftTestimonial.role}
                  onChange={(e) => setDraftTestimonial({ ...draftTestimonial, role: e.target.value })}
                  placeholder="e.g. Founder of XYZ Pvt. Ltd."
                />
              </div>
            </div>
            <div className="admin-field">
              <label>Company</label>
              <input
                className="admin-input"
                value={draftTestimonial.company}
                onChange={(e) => setDraftTestimonial({ ...draftTestimonial, company: e.target.value })}
                placeholder="e.g. XYZ Pvt. Ltd."
              />
            </div>
            <div className="admin-field">
              <label>Photo</label>
              <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                {draftTestimonial.image && (
                  <Image
                    src={draftTestimonial.image}
                    alt="Preview"
                    width={56}
                    height={56}
                    unoptimized
                    style={{ borderRadius: "50%", objectFit: "cover" }}
                  />
                )}
                <label className="admin-btn" style={{ cursor: "pointer" }}>
                  <Upload size={14} /> {uploading ? "Uploading…" : "Upload photo"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/avif,image/gif"
                    style={{ display: "none" }}
                    disabled={uploading}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleTestimonialImage(file);
                      e.target.value = "";
                    }}
                  />
                </label>
                {draftTestimonial.image && (
                  <button
                    className="admin-btn admin-btn-danger"
                    onClick={() => setDraftTestimonial({ ...draftTestimonial, image: "" })}
                  >
                    Remove
                  </button>
                )}
              </div>
              <input
                className="admin-input"
                style={{ marginTop: 10 }}
                value={draftTestimonial.image ?? ""}
                onChange={(e) => setDraftTestimonial({ ...draftTestimonial, image: e.target.value || "" })}
                placeholder="…or paste an image URL (/uploads/photo.webp or https://…)"
              />
              <p className="admin-hint">Upload a square image, up to 4 MB. JPG, PNG, WebP, AVIF or GIF.</p>
            </div>
            <div className="admin-form-actions">
              <button className="admin-btn admin-btn-primary" onClick={saveTestimonial} disabled={saving}>
                <Save size={14} /> {saving ? "Saving…" : "Save testimonial"}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="admin-card">
        <div className="admin-card-head">
          <h2>Testimonials ({content.testimonials.length})</h2>
          <button className="admin-btn admin-btn-primary" onClick={() => setDraftTestimonial(blankTestimonial())}>
            <Plus size={14} /> New testimonial
          </button>
        </div>
        {renderSectionToggle("testimonials", "Testimonials", "It also stays hidden while there are no testimonials.")}
        {content.testimonials.length === 0 ? (
          <p className="empty-state">No testimonials yet. Click “New testimonial” to add one.</p>
        ) : (
          <div className="admin-list">
            {content.testimonials.map((t) => (
              <div className="admin-item" key={t.id}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  {t.image && (
                    <Image
                      src={t.image}
                      alt={t.name}
                      width={40}
                      height={40}
                      unoptimized
                      style={{ borderRadius: "50%", objectFit: "cover" }}
                    />
                  )}
                  <div className="admin-item-title">
                    <strong>{t.name}</strong>
                    <span>{t.role}{t.company ? ` · ${t.company}` : ""} — “{t.quote.slice(0, 60)}{t.quote.length > 60 ? "…" : ""}”</span>
                  </div>
                </div>
                <div className="admin-item-actions">
                  <button className="admin-btn" onClick={() => setDraftTestimonial({ ...t, image: t.image ?? "" })}>
                    <Pencil size={14} /> Edit
                  </button>
                  <button className="admin-btn admin-btn-danger" onClick={() => deleteTestimonial(t.id)}>
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }
/* ---------------- Render: FAQs ---------------- */

  function renderFaqList() {
    if (draftFaq) {
      return (
        <div className="admin-card">
          <div className="admin-card-head">
            <h2>{draftFaq.id ? "Edit FAQ" : "New FAQ"}</h2>
            <button className="admin-btn" onClick={() => setDraftFaq(null)}>
              <X size={14} /> Cancel
            </button>
          </div>
          <div className="admin-form">
            {renderSectionToggle("faqs", "FAQs", "It also stays hidden while there are no FAQs.")}
            <div className="admin-field">
              <label>Question *</label>
              <input
                className="admin-input"
                value={draftFaq.question}
                onChange={(e) => setDraftFaq({ ...draftFaq, question: e.target.value })}
                placeholder="e.g. How long does a project take?"
              />
            </div>
            <div className="admin-field">
              <label>Answer *</label>
              <textarea
                className="admin-textarea"
                rows={5}
                value={draftFaq.answer}
                onChange={(e) => setDraftFaq({ ...draftFaq, answer: e.target.value })}
                placeholder="Write the answer here…"
              />
            </div>
            <div className="admin-form-actions">
              <button className="admin-btn admin-btn-primary" onClick={saveFaq} disabled={saving}>
                <Save size={14} /> {saving ? "Saving…" : "Save FAQ"}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="admin-card">
        <div className="admin-card-head">
          <h2>FAQs ({content.faqs.length})</h2>
          <button className="admin-btn admin-btn-primary" onClick={() => setDraftFaq(blankFaq())}>
            <Plus size={14} /> New FAQ
          </button>
        </div>
        {renderSectionToggle("faqs", "FAQs", "It also stays hidden while there are no FAQs.")}
        {content.faqs.length === 0 ? (
          <p className="empty-state">No FAQs yet. Click “New FAQ” to add one.</p>
        ) : (
          <div className="admin-list">
            {content.faqs.map((f) => (
              <div className="admin-item" key={f.id}>
                <div className="admin-item-title">
                  <strong>{f.question}</strong>
                  <span>{f.answer.slice(0, 80)}{f.answer.length > 80 ? "…" : ""}</span>
                </div>
                <div className="admin-item-actions">
                  <button className="admin-btn" onClick={() => setDraftFaq({ ...f })}>
                    <Pencil size={14} /> Edit
                  </button>
                  <button className="admin-btn admin-btn-danger" onClick={() => deleteFaq(f.id)}>
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }
/* ---------------- Render: Branding ---------------- */

  function renderIntro() {
    return (
      <div className="admin-card">
        <div className="admin-card-head">
          <h2>Intro section (We are…)</h2>
        </div>
        <div className="admin-form">
          {renderSectionToggle("intro", "Intro")}
          <div className="admin-field">
            <label>Hero kicker (small text above the homepage headline)</label>
            <input
              className="admin-input"
              value={heroKickerDraft}
              onChange={(e) => setHeroKickerDraft(e.target.value)}
              placeholder="estúdio digital — brasil + nepal"
            />
          </div>
          <div className="admin-field">
            <label>Hero heading (use *word* for the italic accent)</label>
            <textarea
              className="admin-input"
              rows={2}
              value={heroHeadingDraft}
              onChange={(e) => setHeroHeadingDraft(e.target.value)}
              placeholder="Websites, *chatbots* e presença digital para *pequenas e médias empresas*"
            />
          </div>
          <div className="admin-field">
            <label>Hero outcome line (below the heading)</label>
            <textarea
              className="admin-input"
              rows={2}
              value={heroOutcomeDraft}
              onChange={(e) => setHeroOutcomeDraft(e.target.value)}
              placeholder="Transformamos visitantes em clientes no WhatsApp…"
            />
          </div>
          <div className="admin-field">
            <label>Hero — English (optional, used on /en)</label>
            <input
              className="admin-input"
              value={heroEnDraft.heroKicker}
              onChange={(e) => setHeroEnDraft({ ...heroEnDraft, heroKicker: e.target.value })}
              placeholder="EN kicker — digital studio — brazil + nepal"
              style={{ marginBottom: 8 }}
            />
            <input
              className="admin-input"
              value={heroEnDraft.heroHeading}
              onChange={(e) => setHeroEnDraft({ ...heroEnDraft, heroHeading: e.target.value })}
              placeholder="EN heading — Websites, *chatbots* and digital presence…"
              style={{ marginBottom: 8 }}
            />
            <input
              className="admin-input"
              value={heroEnDraft.heroOutcome}
              onChange={(e) => setHeroEnDraft({ ...heroEnDraft, heroOutcome: e.target.value })}
              placeholder="EN outcome — We turn visitors into WhatsApp customers…"
            />
            <p className="admin-hint">
              Stored in the site translations map. Leave a field empty to fall back to the
              Portuguese text on the English site.
            </p>
          </div>
          <div className="admin-field">
            <label>Kicker (small text above the heading)</label>
            <input
              className="admin-input"
              value={introKickerDraft}
              onChange={(e) => setIntroKickerDraft(e.target.value)}
              placeholder="We are…"
            />
          </div>
          <div className="admin-field">
            <label>Heading (the conviction statement)</label>
            <textarea
              className="admin-input"
              rows={5}
              value={introHeadingDraft}
              onChange={(e) => setIntroHeadingDraft(e.target.value)}
              placeholder="A company with a simple conviction…"
            />
          </div>

          <div className="admin-field">
            <label>Stats (counters)</label>
            {introStatsDraft.length === 0 && (
              <p className="admin-hint">No stats yet — add one below.</p>
            )}
            {introStatsDraft.map((stat) => (
              <div
                key={stat.id}
                style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}
              >
                <input
                  className="admin-input"
                  type="number"
                  min={0}
                  style={{ width: 110 }}
                  value={stat.value}
                  onChange={(e) => updateIntroStat(stat.id, { value: Number(e.target.value) })}
                  aria-label="Stat value"
                />
                <input
                  className="admin-input"
                  value={stat.label}
                  onChange={(e) => updateIntroStat(stat.id, { label: e.target.value })}
                  placeholder="Label (e.g. Digital Ideas)"
                />
                <button
                  className="admin-btn admin-btn-danger"
                  onClick={() => removeIntroStat(stat.id)}
                  aria-label={`Remove stat ${stat.label || ""}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
            <button className="admin-btn" onClick={addIntroStat}>
              <Plus size={14} /> Add stat
            </button>
          </div>

          <div className="admin-field">
            <label>Home process steps (shown on the homepage, in order)</label>
            {homeProcessDraft.length === 0 && (
              <p className="admin-hint">No steps yet — the process section stays hidden while empty.</p>
            )}
            {homeProcessDraft.map((step, i) => (
              <div key={i} style={{ marginBottom: 10 }}>
                <div
                  style={{ display: "flex", gap: 8, alignItems: "flex-start" }}
                >
                  <input
                    className="admin-input"
                    style={{ width: 220, flex: "none" }}
                    value={step.title}
                    onChange={(e) => updateHomeProcessStep(i, { title: e.target.value })}
                    placeholder={`Step ${i + 1} title`}
                  />
                  <textarea
                    className="admin-input"
                    rows={2}
                    value={step.text}
                    onChange={(e) => updateHomeProcessStep(i, { text: e.target.value })}
                    placeholder="One line about this step"
                  />
                  <button
                    className="admin-btn admin-btn-danger"
                    onClick={() => removeHomeProcessStep(i)}
                    aria-label={`Remove step ${step.title || i + 1}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                  <input
                    className="admin-input"
                    value={step.image ?? ""}
                    onChange={(e) => updateHomeProcessStep(i, { image: e.target.value })}
                    placeholder="Step photo path (optional, e.g. /images/site/process-1.jpg)"
                  />
                  <input
                    className="admin-input"
                    style={{ width: 180, flex: "none" }}
                    value={step.tint ?? ""}
                    onChange={(e) => updateHomeProcessStep(i, { tint: e.target.value })}
                    placeholder="Card tint (optional)"
                  />
                </div>
              </div>
            ))}
            <button className="admin-btn" onClick={addHomeProcessStep}>
              <Plus size={14} /> Add step
            </button>
          </div>

          <div className="admin-form-actions">
            <button
              className="admin-btn admin-btn-primary"
              onClick={saveIntro}
              disabled={saving}
            >
              <Save size={14} /> {saving ? "Saving…" : "Save intro"}
            </button>
          </div>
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
    if (!tr) {
      return (
        <div style={boxStyle}>
          <label className="admin-hint" style={{ display: "block", marginBottom: 8 }}>
            English version — this service has no English copy yet, so the
            English site falls back to the code dictionary.
          </label>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              className="admin-btn"
              onClick={() => updateServiceTranslation(service.id, locale, {})}
            >
              <Plus size={14} /> Start blank
            </button>
            <button
              className="admin-btn"
              onClick={() => copyServiceTranslationFromBase(service.id, locale)}
            >
              Copy from Portuguese, then translate
            </button>
          </div>
        </div>
      );
    }
    const upd = (patch: Partial<ServiceTranslation>) =>
      updateServiceTranslation(service.id, locale, patch);
    return (
      <div style={boxStyle}>
        <div
          style={{
            display: "flex",
            gap: 8,
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 8,
          }}
        >
          <label className="admin-hint" style={{ margin: 0, fontWeight: 600 }}>
            English version (shown on /en)
          </label>
          <button
            className="admin-btn admin-btn-danger"
            onClick={() => removeServiceTranslation(service.id, locale)}
          >
            <Trash2 size={14} /> Remove English version
          </button>
        </div>
        <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
          <input
            className="admin-input"
            value={tr.label}
            onChange={(e) => upd({ label: e.target.value })}
            placeholder="Service name in English (e.g. Websites)"
          />
          <input
            className="admin-input"
            style={{ width: 220, flex: "none" }}
            value={tr.slug}
            onChange={(e) => upd({ slug: e.target.value })}
            placeholder="EN slug (e.g. design)"
          />
        </div>
        <input
          className="admin-input"
          value={tr.pageTitle}
          onChange={(e) => upd({ pageTitle: e.target.value })}
          placeholder="Page heading in English"
          style={{ marginBottom: 8 }}
        />
        <textarea
          className="admin-input"
          rows={2}
          value={tr.summary}
          onChange={(e) => upd({ summary: e.target.value })}
          placeholder="One-line summary in English (cards + menu panel)"
          style={{ marginBottom: 8 }}
        />
        <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
          <input
            className="admin-input"
            value={tr.includesTitle}
            onChange={(e) => upd({ includesTitle: e.target.value })}
            placeholder="Includes heading override in English (optional)"
          />
          <input
            className="admin-input"
            value={tr.fitLine}
            onChange={(e) => upd({ fitLine: e.target.value })}
            placeholder="Situation line for /en/services"
          />
        </div>
        <textarea
          className="admin-input"
          rows={4}
          value={tr.includes.join("\n")}
          onChange={(e) => upd({ includes: e.target.value.split("\n") })}
          placeholder={"What's included in English — one item per line"}
          style={{ marginBottom: 8 }}
        />
        <input
          className="admin-input"
          value={tr.audienceTitle}
          onChange={(e) => upd({ audienceTitle: e.target.value })}
          placeholder="“Who this is for” heading in English"
          style={{ marginBottom: 8 }}
        />
        <textarea
          className="admin-input"
          rows={4}
          value={tr.audience.join("\n")}
          onChange={(e) => upd({ audience: e.target.value.split("\n") })}
          placeholder={"Situation cards in English — one line per line"}
          style={{ marginBottom: 8 }}
        />
        <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
          <input
            className="admin-input"
            value={tr.audienceNote}
            onChange={(e) => upd({ audienceNote: e.target.value })}
            placeholder="Honest line under the cards in English (optional)"
          />
          <input
            className="admin-input"
            style={{ width: 260, flex: "none" }}
            value={tr.audienceImage}
            onChange={(e) => upd({ audienceImage: e.target.value })}
            placeholder="Audience photo path"
          />
        </div>
        <label className="admin-hint" style={{ display: "block", marginBottom: 6 }}>
          Process steps in English
        </label>
        {tr.processSteps.map((step, i) => (
          <div
            key={i}
            style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 6 }}
          >
            <input
              className="admin-input"
              style={{ width: 200, flex: "none" }}
              value={step.title}
              onChange={(e) =>
                updateServiceTranslationStep(service.id, locale, "processSteps", i, {
                  title: e.target.value,
                })
              }
              placeholder={`Step ${i + 1} title`}
            />
            <textarea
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
            <button
              className="admin-btn admin-btn-danger"
              onClick={() =>
                removeServiceTranslationStep(service.id, locale, "processSteps", i)
              }
              aria-label={`Remove English step ${step.title || i + 1}`}
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        <button
          className="admin-btn"
          onClick={() => addServiceTranslationStep(service.id, locale, "processSteps")}
        >
          <Plus size={14} /> Add step
        </button>
        <label className="admin-hint" style={{ display: "block", margin: "12px 0 6px" }}>
          Extra sections in English
        </label>
        {tr.extras.map((extra, xi) => (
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
              <input
                className="admin-input"
                value={extra.heading}
                onChange={(e) =>
                  updateServiceTranslationExtra(service.id, locale, xi, {
                    heading: e.target.value,
                  })
                }
                placeholder={`Extra section ${xi + 1} heading`}
              />
              <button
                className="admin-btn admin-btn-danger"
                onClick={() => removeServiceTranslationExtra(service.id, locale, xi)}
                aria-label={`Remove English extra section ${extra.heading || xi + 1}`}
              >
                <Trash2 size={14} />
              </button>
            </div>
            <textarea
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
                <input
                  className="admin-input"
                  style={{ width: 200, flex: "none" }}
                  value={item.title}
                  onChange={(e) =>
                    updateServiceTranslationExtraItem(service.id, locale, xi, ii, {
                      title: e.target.value,
                    })
                  }
                  placeholder={`Item ${ii + 1} title`}
                />
                <textarea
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
                <button
                  className="admin-btn admin-btn-danger"
                  onClick={() =>
                    removeServiceTranslationExtraItem(service.id, locale, xi, ii)
                  }
                  aria-label={`Remove English item ${item.title || ii + 1}`}
                >
                  <Trash2 size={14} />
                </button>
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
              <input
                className="admin-input"
                value={extra.note}
                onChange={(e) =>
                  updateServiceTranslationExtra(service.id, locale, xi, {
                    note: e.target.value,
                  })
                }
                placeholder="Closing line (optional)"
              />
              <input
                className="admin-input"
                style={{ width: 220, flex: "none" }}
                value={extra.image}
                onChange={(e) =>
                  updateServiceTranslationExtra(service.id, locale, xi, {
                    image: e.target.value,
                  })
                }
                placeholder="Photo path (optional)"
              />
              <input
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
          </div>
        ))}
        <button
          className="admin-btn"
          onClick={() => addServiceTranslationExtra(service.id, locale)}
        >
          <Plus size={14} /> Add extra section
        </button>
        <label className="admin-hint" style={{ display: "block", margin: "12px 0 6px" }}>
          “Working with us” columns in English
        </label>
        {tr.workStyle.map((col, i) => (
          <div
            key={i}
            style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 6 }}
          >
            <input
              className="admin-input"
              style={{ width: 200, flex: "none" }}
              value={col.title}
              onChange={(e) =>
                updateServiceTranslationStep(service.id, locale, "workStyle", i, {
                  title: e.target.value,
                })
              }
              placeholder={`Column ${i + 1} title`}
            />
            <textarea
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
            <button
              className="admin-btn admin-btn-danger"
              onClick={() =>
                removeServiceTranslationStep(service.id, locale, "workStyle", i)
              }
              aria-label={`Remove English column ${col.title || i + 1}`}
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button
            className="admin-btn"
            onClick={() => addServiceTranslationStep(service.id, locale, "workStyle")}
          >
            <Plus size={14} /> Add column
          </button>
          <input
            className="admin-input"
            style={{ width: 260 }}
            value={tr.workImage}
            onChange={(e) => upd({ workImage: e.target.value })}
            placeholder="Working-with-us photo path"
          />
        </div>
      </div>
    );
  }

  function renderServices() {
    return (
      <div className="admin-card">
        <div className="admin-card-head">
          <h2>Services section</h2>
        </div>
        <div className="admin-form">
          {renderSectionToggle("services", "Services", "It also stays hidden while there are no services in the database.")}
          <div className="admin-field">
            <label>Kicker (small text)</label>
            <input
              className="admin-input"
              value={servicesKickerDraft}
              onChange={(e) => setServicesKickerDraft(e.target.value)}
              placeholder="Our Services"
            />
          </div>
          <div className="admin-field">
            <label>Heading</label>
            <input
              className="admin-input"
              value={servicesHeadingDraft}
              onChange={(e) => setServicesHeadingDraft(e.target.value)}
              placeholder="We aim to provide solutions…"
            />
          </div>

          <div className="admin-field">
            <label>Service items</label>
            {servicesDraft.map((service) => (
              <div
                key={service.id}
                style={{
                  border: "1px solid #e2e6e2",
                  borderRadius: 10,
                  padding: 14,
                  marginBottom: 12,
                }}
              >
                <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
                  <select
                    className="admin-input"
                    style={{ width: 150, flex: "none" }}
                    value={service.icon}
                    onChange={(e) => updateService(service.id, { icon: e.target.value })}
                    aria-label="Icon"
                  >
                    {SERVICE_ICONS.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                  <input
                    className="admin-input"
                    value={service.label}
                    onChange={(e) => updateService(service.id, { label: e.target.value })}
                    placeholder="Service name (e.g. Websites)"
                  />
                  <button
                    className="admin-btn admin-btn-danger"
                    onClick={() => removeService(service.id)}
                    aria-label={`Remove service ${service.label || ""}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                  <input
                    className="admin-input"
                    style={{ width: 220, flex: "none" }}
                    value={service.slug ?? ""}
                    onChange={(e) => updateService(service.id, { slug: e.target.value })}
                    placeholder="Slug (e.g. websites)"
                  />
                  <input
                    className="admin-input"
                    value={service.pageTitle ?? ""}
                    onChange={(e) => updateService(service.id, { pageTitle: e.target.value })}
                    placeholder="Page heading (on the service's own page)"
                  />
                </div>
                <textarea
                  className="admin-input"
                  rows={2}
                  value={service.summary ?? ""}
                  onChange={(e) => updateService(service.id, { summary: e.target.value })}
                  placeholder="One-line summary (cards + menu panel)"
                  style={{ marginBottom: 8 }}
                />
                <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                  <input
                    className="admin-input"
                    value={service.includesTitle ?? ""}
                    onChange={(e) => updateService(service.id, { includesTitle: e.target.value })}
                    placeholder="Includes heading override (optional)"
                  />
                  <input
                    className="admin-input"
                    value={service.fitLine ?? ""}
                    onChange={(e) => updateService(service.id, { fitLine: e.target.value })}
                    placeholder="Situation line for /servicos (e.g. My business only shows up on Instagram.)"
                  />
                </div>
                <textarea
                  className="admin-input"
                  rows={4}
                  value={(service.includes ?? []).join("\n")}
                  onChange={(e) =>
                    updateService(service.id, {
                      includes: e.target.value.split("\n"),
                    })
                  }
                  placeholder={"What's included — one item per line"}
                  style={{ marginBottom: 8 }}
                />
                <input
                  className="admin-input"
                  value={service.audienceTitle ?? ""}
                  onChange={(e) => updateService(service.id, { audienceTitle: e.target.value })}
                  placeholder="“Who this is for” heading (service page)"
                  style={{ marginBottom: 8 }}
                />
                <textarea
                  className="admin-input"
                  rows={4}
                  value={(service.audience ?? []).join("\n")}
                  onChange={(e) =>
                    updateService(service.id, {
                      audience: e.target.value.split("\n"),
                    })
                  }
                  placeholder={"Situation cards — one first-person line per line"}
                  style={{ marginBottom: 8 }}
                />
                <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                  <input
                    className="admin-input"
                    value={service.audienceNote ?? ""}
                    onChange={(e) => updateService(service.id, { audienceNote: e.target.value })}
                    placeholder="Honest line under the cards (optional)"
                  />
                  <input
                    className="admin-input"
                    style={{ width: 260, flex: "none" }}
                    value={service.audienceImage ?? ""}
                    onChange={(e) => updateService(service.id, { audienceImage: e.target.value })}
                    placeholder="Audience photo path"
                  />
                </div>
                <label className="admin-hint" style={{ display: "block", marginBottom: 6 }}>
                  Process steps on the service page
                </label>
                {(service.processSteps ?? []).map((step, i) => (
                  <div
                    key={i}
                    style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 6 }}
                  >
                    <input
                      className="admin-input"
                      style={{ width: 200, flex: "none" }}
                      value={step.title}
                      onChange={(e) => updateServiceStep(service.id, i, { title: e.target.value })}
                      placeholder={`Step ${i + 1} title`}
                    />
                    <textarea
                      className="admin-input"
                      rows={2}
                      value={step.text}
                      onChange={(e) => updateServiceStep(service.id, i, { text: e.target.value })}
                      placeholder="One line about this step"
                    />
                    <button
                      className="admin-btn admin-btn-danger"
                      onClick={() => removeServiceStep(service.id, i)}
                      aria-label={`Remove step ${step.title || i + 1}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                <button className="admin-btn" onClick={() => addServiceStep(service.id)}>
                  <Plus size={14} /> Add step
                </button>
                <label className="admin-hint" style={{ display: "block", margin: "12px 0 6px" }}>
                  Extra sections on the service page
                </label>
                {(service.extras ?? []).map((extra, xi) => (
                  <div
                    key={xi}
                    style={{
                      border: "1px solid #e2e6e2",
                      borderRadius: 8,
                      padding: 10,
                      marginBottom: 8,
                    }}
                  >
                    <div style={{ display: "flex", gap: 8, marginBottom: 6 }}>
                      <input
                        className="admin-input"
                        value={extra.heading}
                        onChange={(e) =>
                          updateServiceExtra(service.id, xi, { heading: e.target.value })
                        }
                        placeholder={`Extra section ${xi + 1} heading`}
                      />
                      <button
                        className="admin-btn admin-btn-danger"
                        onClick={() => removeServiceExtra(service.id, xi)}
                        aria-label={`Remove extra section ${extra.heading || xi + 1}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <textarea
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
                        <input
                          className="admin-input"
                          style={{ width: 200, flex: "none" }}
                          value={item.title}
                          onChange={(e) =>
                            updateServiceExtraItem(service.id, xi, ii, { title: e.target.value })
                          }
                          placeholder={`Item ${ii + 1} title`}
                        />
                        <textarea
                          className="admin-input"
                          rows={2}
                          value={item.text}
                          onChange={(e) =>
                            updateServiceExtraItem(service.id, xi, ii, { text: e.target.value })
                          }
                          placeholder="One line about this item"
                        />
                        <button
                          className="admin-btn admin-btn-danger"
                          onClick={() => removeServiceExtraItem(service.id, xi, ii)}
                          aria-label={`Remove item ${item.title || ii + 1}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                    <button
                      className="admin-btn"
                      onClick={() => addServiceExtraItem(service.id, xi)}
                      style={{ marginBottom: 6 }}
                    >
                      <Plus size={14} /> Add item
                    </button>
                    <div style={{ display: "flex", gap: 8 }}>
                      <input
                        className="admin-input"
                        value={extra.note}
                        onChange={(e) =>
                          updateServiceExtra(service.id, xi, { note: e.target.value })
                        }
                        placeholder="Closing line (optional)"
                      />
                      <input
                        className="admin-input"
                        style={{ width: 220, flex: "none" }}
                        value={extra.image}
                        onChange={(e) =>
                          updateServiceExtra(service.id, xi, { image: e.target.value })
                        }
                        placeholder="Photo path (optional)"
                      />
                      <input
                        className="admin-input"
                        style={{ width: 130, flex: "none" }}
                        value={extra.visual}
                        onChange={(e) =>
                          updateServiceExtra(service.id, xi, { visual: e.target.value })
                        }
                        placeholder="Visual (chat)"
                      />
                    </div>
                  </div>
                ))}
                <button className="admin-btn" onClick={() => addServiceExtra(service.id)}>
                  <Plus size={14} /> Add extra section
                </button>
                <label className="admin-hint" style={{ display: "block", margin: "12px 0 6px" }}>
                  “Working with us” columns on the service page
                </label>
                {(service.workStyle ?? []).map((col, i) => (
                  <div
                    key={i}
                    style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 6 }}
                  >
                    <input
                      className="admin-input"
                      style={{ width: 200, flex: "none" }}
                      value={col.title}
                      onChange={(e) => updateServiceWork(service.id, i, { title: e.target.value })}
                      placeholder={`Column ${i + 1} title`}
                    />
                    <textarea
                      className="admin-input"
                      rows={2}
                      value={col.text}
                      onChange={(e) => updateServiceWork(service.id, i, { text: e.target.value })}
                      placeholder="One short paragraph"
                    />
                    <button
                      className="admin-btn admin-btn-danger"
                      onClick={() => removeServiceWork(service.id, i)}
                      aria-label={`Remove column ${col.title || i + 1}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <button className="admin-btn" onClick={() => addServiceWork(service.id)}>
                    <Plus size={14} /> Add column
                  </button>
                  <input
                    className="admin-input"
                    style={{ width: 260 }}
                    value={service.workImage ?? ""}
                    onChange={(e) => updateService(service.id, { workImage: e.target.value })}
                    placeholder="Working-with-us photo path"
                  />
                </div>
                {renderServiceTranslation(service, "en")}
              </div>
            ))}
            <button className="admin-btn" onClick={addService}>
              <Plus size={14} /> Add service
            </button>
          </div>

          <div className="admin-field">
            <label>"+N More" card</label>
            <input
              className="admin-input"
              type="number"
              min={0}
              style={{ width: 110 }}
              value={servicesMoreDraft}
              onChange={(e) => setServicesMoreDraft(Number(e.target.value))}
            />
            <p className="admin-hint">Set 0 to hide the "+N More" card.</p>
          </div>

          <div className="admin-form-actions">
            <button
              className="admin-btn admin-btn-primary"
              onClick={saveServices}
              disabled={saving}
            >
              <Save size={14} /> {saving ? "Saving…" : "Save services"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  function renderWork() {
    return (
      <div className="admin-card">
        <div className="admin-card-head">
          <h2>Selected work gallery</h2>
        </div>
        <div className="admin-form">
          {renderSectionToggle("work", "Selected Work", "It also stays hidden while there is no work in the database.")}
          <div className="admin-field">
            <label>Heading</label>
            <input
              className="admin-input"
              value={workHeadingDraft}
              onChange={(e) => setWorkHeadingDraft(e.target.value)}
              placeholder="Selected work!"
            />
          </div>
          <div className="admin-field">
            <label>Subtext (below the heading)</label>
            <textarea
              className="admin-input"
              rows={2}
              value={workSubtextDraft}
              onChange={(e) => setWorkSubtextDraft(e.target.value)}
              placeholder="A selection of work…"
            />
          </div>

          <div className="admin-field">
            <label>Work items (filters build from tags automatically)</label>
            {worksDraft.map((work) => (
              <div
                key={work.id}
                style={{
                  border: "1px solid #e2e6e2",
                  borderRadius: 10,
                  padding: 14,
                  marginBottom: 12,
                }}
              >
                <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
                  <input
                    className="admin-input"
                    value={work.title}
                    onChange={(e) => updateWork(work.id, { title: e.target.value })}
                    placeholder="Project title"
                  />
                  <button
                    className="admin-btn admin-btn-danger"
                    onClick={() => removeWork(work.id)}
                    aria-label={`Remove work ${work.title || ""}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <textarea
                  className="admin-input"
                  rows={2}
                  value={work.text}
                  onChange={(e) => updateWork(work.id, { text: e.target.value })}
                  placeholder="Short description shown on hover"
                  style={{ marginBottom: 8 }}
                />
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
                  {work.image && (
                    <Image
                      src={work.image}
                      alt={work.title || "Work preview"}
                      width={72}
                      height={48}
                      unoptimized
                      style={{ objectFit: "cover", borderRadius: 6 }}
                    />
                  )}
                  <label className="admin-btn" style={{ cursor: "pointer" }}>
                    <Upload size={14} /> {uploading ? "Uploading…" : "Upload image"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/avif,image/gif"
                      style={{ display: "none" }}
                      disabled={uploading}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleWorkImageUpload(work.id, file);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
                <input
                  className="admin-input"
                  value={work.image}
                  onChange={(e) => updateWork(work.id, { image: e.target.value })}
                  placeholder="…or paste an image URL (/brand.avif or https://…)"
                  style={{ marginBottom: 8 }}
                />
                <input
                  className="admin-input"
                  value={work.tags.join(", ")}
                  onChange={(e) =>
                    updateWork(work.id, {
                      tags: e.target.value.split(",").map((t) => t.trim()),
                    })
                  }
                  placeholder="Tags, comma-separated (e.g. Branding, Strategy, Creative)"
                  style={{ marginBottom: 8 }}
                />
                <input
                  className="admin-input"
                  value={work.slug ?? ""}
                  onChange={(e) => updateWork(work.id, { slug: e.target.value })}
                  placeholder="Case slug (e.g. organoeste) — derived from the title when empty"
                  style={{ marginBottom: 8 }}
                />
                <textarea
                  className="admin-input"
                  rows={3}
                  value={work.caseProblem ?? ""}
                  onChange={(e) => updateWork(work.id, { caseProblem: e.target.value })}
                  placeholder="Case study — the problem"
                  style={{ marginBottom: 8 }}
                />
                <textarea
                  className="admin-input"
                  rows={3}
                  value={work.caseSolution ?? ""}
                  onChange={(e) => updateWork(work.id, { caseSolution: e.target.value })}
                  placeholder="Case study — what we built"
                  style={{ marginBottom: 8 }}
                />
                <textarea
                  className="admin-input"
                  rows={2}
                  value={work.caseResults ?? ""}
                  onChange={(e) => updateWork(work.id, { caseResults: e.target.value })}
                  placeholder="Case study — results (optional; leave empty when there are no real figures)"
                  style={{ marginBottom: 8 }}
                />
                <textarea
                  className="admin-input"
                  rows={2}
                  value={(work.gallery ?? []).join("\n")}
                  onChange={(e) =>
                    updateWork(work.id, { gallery: e.target.value.split("\n") })
                  }
                  placeholder="Gallery image URLs — one per line"
                  style={{ marginBottom: 8 }}
                />
                <input
                  className="admin-input"
                  value={(work.serviceSlugs ?? []).join(", ")}
                  onChange={(e) =>
                    updateWork(work.id, {
                      serviceSlugs: e.target.value.split(",").map((t) => t.trim()),
                    })
                  }
                  placeholder="Service slugs, comma-separated (e.g. websites, chatbots)"
                  style={{ marginBottom: 8 }}
                />
                <div
                  style={{
                    border: "1px dashed #b9cdc9",
                    borderRadius: 10,
                    padding: 12,
                    background: "#f7faf9",
                  }}
                >
                  <label
                    className="admin-hint"
                    style={{ display: "block", marginBottom: 8, fontWeight: 600 }}
                  >
                    Extended case layout (optional — the case page grows these
                    sections only when they carry content)
                  </label>
                  <textarea
                    className="admin-input"
                    rows={4}
                    value={(work.caseClient ?? []).join("\n\n")}
                    onChange={(e) =>
                      updateWork(work.id, {
                        caseClient: e.target.value.split(/\n\s*\n/),
                      })
                    }
                    placeholder={"“The client” paragraphs — blank line between paragraphs"}
                    style={{ marginBottom: 8 }}
                  />
                  <label className="admin-hint" style={{ display: "block", marginBottom: 6 }}>
                    Client figures (the client&apos;s own published numbers)
                  </label>
                  {(work.caseStats ?? []).map((stat, si) => (
                    <div
                      key={si}
                      style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6 }}
                    >
                      <input
                        className="admin-input"
                        style={{ width: 180, flex: "none" }}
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
                      <button
                        className="admin-btn admin-btn-danger"
                        onClick={() => removeWorkStat(work.id, si)}
                        aria-label={`Remove figure ${stat.value || si + 1}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                  <button
                    className="admin-btn"
                    onClick={() => addWorkStat(work.id)}
                    style={{ marginBottom: 8 }}
                  >
                    <Plus size={14} /> Add figure
                  </button>
                  <input
                    className="admin-input"
                    value={work.caseStatsCaption ?? ""}
                    onChange={(e) =>
                      updateWork(work.id, { caseStatsCaption: e.target.value })
                    }
                    placeholder="Caption under the figures (optional)"
                    style={{ marginBottom: 8 }}
                  />
                  <div
                    style={{
                      display: "flex",
                      gap: 8,
                      alignItems: "center",
                      flexWrap: "wrap",
                      marginBottom: 8,
                    }}
                  >
                    {work.caseBreakImage && (
                      <Image
                        src={work.caseBreakImage}
                        alt="Case break preview"
                        width={72}
                        height={48}
                        unoptimized
                        style={{ objectFit: "cover", borderRadius: 6 }}
                      />
                    )}
                    <label className="admin-btn" style={{ cursor: "pointer" }}>
                      <Upload size={14} /> {uploading ? "Uploading…" : "Upload break photo"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/avif,image/gif"
                        style={{ display: "none" }}
                        disabled={uploading}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleWorkBreakImageUpload(work.id, file);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                  <input
                    className="admin-input"
                    value={work.caseBreakImage ?? ""}
                    onChange={(e) =>
                      updateWork(work.id, { caseBreakImage: e.target.value })
                    }
                    placeholder="…or paste the full-width break photo URL (shown after “The client”)"
                    style={{ marginBottom: 8 }}
                  />
                  <textarea
                    className="admin-input"
                    rows={3}
                    value={(work.caseDeliverables ?? []).join("\n")}
                    onChange={(e) =>
                      updateWork(work.id, {
                        caseDeliverables: e.target.value.split("\n"),
                      })
                    }
                    placeholder={"Deliverables (“what we did”) — one per line"}
                  />
                </div>
              </div>
            ))}
            <button className="admin-btn" onClick={addWork}>
              <Plus size={14} /> Add work
            </button>
          </div>

          <div className="admin-form-actions">
            <button
              className="admin-btn admin-btn-primary"
              onClick={saveWork}
              disabled={saving}
            >
              <Save size={14} /> {saving ? "Saving…" : "Save work"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  function renderPricing() {
    return (
      <div className="admin-card">
        <div className="admin-card-head">
          <h2>Pricing packages (interactive selector)</h2>
        </div>
        <div className="admin-form">
          <p className="admin-hint">
             Click a package to edit it. Tip: use ✅ and
            ❌ as feature values to show ticks and crosses on the site.
          </p>

          <button
            type="button"
            className="admin-btn"
            onClick={() => setPricingSettingsOpen((v) => !v)}
            style={{ marginBottom: 14, justifyContent: "flex-start" }}
          >
            <ChevronDown
              size={14}
              style={{ transform: pricingSettingsOpen ? "rotate(180deg)" : "none" }}
            />
            {pricingSettingsOpen ? "Hide" : "Edit"} page banner & footer text
          </button>

          {pricingSettingsOpen && (
            <>
          <div className="admin-field">
            <label>Top banner image (optional, full-width, 30% of screen height)</label>
            <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              {pricingHeroDraft && (
                <Image
                  src={pricingHeroDraft}
                  alt="Pricing banner preview"
                  width={120}
                  height={56}
                  unoptimized
                  style={{ objectFit: "cover", borderRadius: 8 }}
                />
              )}
              <label className="admin-btn" style={{ cursor: "pointer" }}>
                <Upload size={14} /> {uploading ? "Uploading…" : "Upload image"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/avif,image/gif"
                  style={{ display: "none" }}
                  disabled={uploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handlePricingHeroUpload(file);
                    e.target.value = "";
                  }}
                />
              </label>
              {pricingHeroDraft && (
                <button
                  className="admin-btn admin-btn-danger"
                  onClick={() => setPricingHeroDraft("")}
                >
                  Remove image
                </button>
              )}
            </div>
            <input
              className="admin-input"
              style={{ marginTop: 10 }}
              value={pricingHeroDraft}
              onChange={(e) => setPricingHeroDraft(e.target.value)}
              placeholder="…or paste an image URL (/uploads/banner.jpg or https://…)"
            />
            <p className="admin-hint">
              Leave empty to hide the banner completely. A wide image (1920×600 or
              similar) looks best.
            </p>
          </div>

          <div className="admin-field">
            <label>"Every project includes" heading</label>
            <input
              className="admin-input"
              value={pricingNoteHeadingDraft}
              onChange={(e) => setPricingNoteHeadingDraft(e.target.value)}
              placeholder="Every project includes"
            />
          </div>
          <div className="admin-field">
            <label>"Every project includes" text</label>
            <textarea
              className="admin-input"
              rows={3}
              value={pricingNoteTextDraft}
              onChange={(e) => setPricingNoteTextDraft(e.target.value)}
            />
          </div>
          <div className="admin-field">
            <label>Contact email (shown at the bottom)</label>
            <input
              className="admin-input"
              type="email"
              value={pricingNoteContactDraft}
              onChange={(e) => setPricingNoteContactDraft(e.target.value)}
              placeholder="info@onewaynepal.com"
            />
          </div>
            </>
          )}

          <label className="admin-hint" style={{ display: "block", marginBottom: 8 }}>
            {pricingDraft.length} package{pricingDraft.length === 1 ? "" : "s"}
          </label>

          {pricingDraft.map((pkg) => {
            const open = expandedPackage === pkg.id;
            return (
              <div
                key={pkg.id}
                style={{
                  border: `1px solid ${open ? "#0d5b53" : "#e2e6e2"}`,
                  borderRadius: 10,
                  marginBottom: 10,
                  overflow: "hidden",
                }}
              >
                {/* Collapsed row — click Edit to open this package */}
                <div
                  style={{
                    display: "flex",
                    gap: 8,
                    alignItems: "center",
                    padding: 10,
                    background: open ? "#f3f8f7" : "#ffffff",
                  }}
                >
                  <button
                    type="button"
                    className="admin-btn"
                    onClick={() => setExpandedPackage(open ? null : pkg.id)}
                    aria-expanded={open}
                    style={{ flex: "none" }}
                  >
                    <ChevronDown
                      size={14}
                      style={{ transform: open ? "rotate(180deg)" : "none" }}
                    />
                    {open ? "Close" : "Edit"}
                  </button>
                  <input
                    className="admin-input"
                    value={pkg.name}
                    onChange={(e) => updatePricingPackage(pkg.id, { name: e.target.value })}
                    placeholder="Package name (e.g. BUSINESS PACKAGE)"
                    style={{ fontWeight: 700, textTransform: "uppercase" }}
                  />
                  <span className="admin-hint" style={{ flex: "none", margin: 0 }}>
                    {pkg.plans.length} plans
                  </span>
                  <button
                    className="admin-btn admin-btn-danger"
                    onClick={() => removePricingPackage(pkg.id)}
                    aria-label={`Remove package ${pkg.name || ""}`}
                    style={{ flex: "none" }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                {open && (
                  <div style={{ padding: "12px 12px 4px" }}>
                    <div style={{ display: "flex", gap: 8, marginBottom: 12, alignItems: "center" }}>
                      <input
                        className="admin-input"
                        value={pkg.translations?.pt?.name ?? ""}
                        onChange={(e) =>
                          updatePricingPackage(pkg.id, {
                            translations: {
                              ...(pkg.translations ?? {}),
                              pt: { name: e.target.value },
                            },
                          })
                        }
                        placeholder="Package name in Portuguese (shown on /precos)"
                        style={{ fontWeight: 700, textTransform: "uppercase" }}
                      />
                      <span className="admin-hint" style={{ flex: "none", margin: 0 }}>
                        PT name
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
                          <input
                            className="admin-input"
                            style={{ width: 150, fontWeight: 600 }}
                            value={plan.name}
                            onChange={(e) =>
                              updatePricingPlan(pkg.id, planIndex, { name: e.target.value })
                            }
                            placeholder="Plan name (e.g. ECONOMIC)"
                          />
                          <input
                            className="admin-input"
                            style={{ width: 170 }}
                            value={plan.translations?.pt?.name ?? ""}
                            onChange={(e) =>
                              updatePricingPlan(pkg.id, planIndex, {
                                translations: {
                                  ...(plan.translations ?? {}),
                                  pt: { name: e.target.value },
                                },
                              })
                            }
                            placeholder="PT name (e.g. Económico)"
                          />
                          <input
                            className="admin-input"
                            value={plan.price}
                            onChange={(e) =>
                              updatePricingPlan(pkg.id, planIndex, { price: e.target.value })
                            }
                            placeholder="Price (e.g. Rs. 40,000)"
                          />
                        </div>

                  <div style={{ display: "grid", gap: 6 }}>
                          {plan.features.map((feature, fi) => (
                            <div
                              key={fi}
                              style={{
                                display: "grid",
                                gridTemplateColumns: "minmax(0, 1fr) 120px auto",
                                gap: 6,
                                alignItems: "center",
                              }}
                            >
                              <input
                                className="admin-input"
                                value={feature.label}
                                onChange={(e) =>
                                  updatePricingFeature(pkg.id, planIndex, fi, {
                                    label: e.target.value,
                                  })
                                }
                                placeholder="Feature (e.g. Hosting)"
                              />
                              <input
                                className="admin-input"
                                value={feature.value}
                                onChange={(e) =>
                                  updatePricingFeature(pkg.id, planIndex, fi, {
                                    value: e.target.value,
                                  })
                                }
                                placeholder="✅ / ❌ / value"
                              />
                              <button
                                className="admin-btn admin-btn-danger"
                                onClick={() => removePricingFeature(pkg.id, planIndex, fi)}
                                aria-label={`Remove ${feature.label || "feature"}`}
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          ))}
                        </div>

                        <button
                          className="admin-btn"
                          style={{ marginTop: 10 }}
                          onClick={() => addPricingFeature(pkg.id, planIndex)}
                        >
                          <Plus size={13} /> Add feature
                        </button>
                      </div>
                    ))}

                    <p className="admin-hint" style={{ marginTop: 0 }}>
                      Left box = feature name · right box = value (✅ / ❌ or text such as
                      &quot;4 GB&quot;).
                    </p>
                  </div>
                )}
              </div>
            );
          })}

          <div
            style={{
              border: "1px dashed #b9cdc9",
              borderRadius: 10,
              padding: 12,
              marginBottom: 12,
              background: "#f7faf9",
            }}
          >
            <label className="admin-hint" style={{ display: "block", marginBottom: 4, fontWeight: 600 }}>
              Feature texts in Portuguese (shared vocabulary)
            </label>
            <p className="admin-hint" style={{ marginTop: 0 }}>
              The /precos page translates feature names and values through this
              shared list, matched by the stored English text (shown on the
              left, lowercased). Edit the Portuguese on the right; add a row
              when a new feature wording appears in a plan above.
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
                      {kind === "label" ? "Feature names" : "Feature values"} ·{" "}
                      {locale.toUpperCase()} ({entries.length})
                    </label>
                    {entries.map(([sourceKey, text]) => (
                      <div
                        key={sourceKey}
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
                          {sourceKey}
                        </span>
                        <input
                          className="admin-input"
                          value={text}
                          onChange={(e) =>
                            updateFeatureText(locale, kind, sourceKey, e.target.value)
                          }
                          placeholder="Portuguese text"
                        />
                        <button
                          className="admin-btn admin-btn-danger"
                          onClick={() => removeFeatureText(locale, kind, sourceKey)}
                          aria-label={`Remove feature text ${sourceKey}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr) auto",
                        gap: 6,
                        alignItems: "center",
                      }}
                    >
                      <input
                        className="admin-input"
                        value={featureTextNew[slot]?.key ?? ""}
                        onChange={(e) =>
                          setFeatureTextNew((prev) => ({
                            ...prev,
                            [slot]: {
                              key: e.target.value,
                              text: prev[slot]?.text ?? "",
                            },
                          }))
                        }
                        placeholder="Stored English text (lookup key)"
                      />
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
                        placeholder="Portuguese text"
                      />
                      <button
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
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
            <button className="admin-btn" onClick={addPricingPackage}>
              <Plus size={14} /> Add package
            </button>
          </div>

          <div className="admin-form-actions">
            <button
              className="admin-btn admin-btn-primary"
              onClick={savePricing}
              disabled={saving}
            >
              <Save size={14} /> {saving ? "Saving…" : "Save pricing"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  /**
   * One img_* media slot in the Branding tab's site-settings section:
   * preview, upload button and a URL/path input, all bound to
   * siteSettingsDraft[key] — the same upload/pick pattern as the other
   * image fields in this panel.
   */
  function renderSiteImageSlot(key: string, label: string) {
    const value = siteSettingsDraft[key] ?? "";
    return (
      <div className="admin-field" key={key}>
        <label>{label}</label>
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          {value ? (
            <Image
              src={value}
              alt={`${label} preview`}
              width={96}
              height={56}
              unoptimized
              style={{ objectFit: "cover", background: "#fff", borderRadius: 8 }}
            />
          ) : (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                height: 56,
                padding: "0 12px",
                border: "1px dashed #cbd5d0",
                borderRadius: 8,
                color: "#6b736f",
                fontSize: 13,
              }}
            >
              Not set — the built-in image is used
            </span>
          )}
          <label className="admin-btn" style={{ cursor: "pointer" }}>
            <Upload size={14} /> {uploading ? "Uploading…" : "Upload image"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/avif,image/gif"
              style={{ display: "none" }}
              disabled={uploading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleSiteImageUpload(key, file);
                e.target.value = "";
              }}
            />
          </label>
          {value && (
            <button
              className="admin-btn admin-btn-danger"
              onClick={() => updateSiteSetting(key, "")}
            >
              Clear
            </button>
          )}
        </div>
        <input
          className="admin-input"
          style={{ marginTop: 10 }}
          value={value}
          onChange={(e) => updateSiteSetting(key, e.target.value)}
          placeholder="…or paste an image URL (/images/site/… or https://…)"
        />
      </div>
    );
  }

  function renderBranding() {
    return (
      <div className="admin-card">
        <div className="admin-card-head">
          <h2>Branding</h2>
        </div>
        <div className="admin-form">
          <div className="admin-field">
            <label>Navbar logo (hero logo)</label>
            <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              <Image
                src={heroLogoDraft || "/logo-transparent.png"}
                alt="Logo preview"
                width={56}
                height={56}
                unoptimized
                style={{ objectFit: "contain", background: "#fff", borderRadius: 8, padding: 4 }}
              />
              <label className="admin-btn" style={{ cursor: "pointer" }}>
                <Upload size={14} /> {uploading ? "Uploading…" : "Upload logo"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/avif,image/gif,image/svg+xml"
                  style={{ display: "none" }}
                  disabled={uploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleHeroLogoUpload(file);
                    e.target.value = "";
                  }}
                />
              </label>
              {heroLogoDraft && (
                <button
                  className="admin-btn admin-btn-danger"
                  onClick={() => setHeroLogoDraft("")}
                >
                  Reset to default
                </button>
              )}
            </div>
            <input
              className="admin-input"
              style={{ marginTop: 10 }}
              value={heroLogoDraft}
              onChange={(e) => setHeroLogoDraft(e.target.value)}
              placeholder="…or paste an image URL (/uploads/logo.webp or https://…)"
            />
            <p className="admin-hint">
              Leave empty to use the default logo (/logo-transparent.png). A transparent PNG/WebP around
              132×44 px looks best. Shown in the navbar at the top of every page.
            </p>
          </div>
          <div className="admin-field">
            <label>Hero image (building)</label>
            <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              {heroImageDraft ? (
                <Image
                  src={heroImageDraft}
                  alt="Hero image preview"
                  width={120}
                  height={80}
                  unoptimized
                  style={{ objectFit: "cover", background: "#fff", borderRadius: 8 }}
                />
              ) : (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    height: 80,
                    padding: "0 14px",
                    border: "1px dashed #cbd5d0",
                    borderRadius: 8,
                    color: "#6b736f",
                    fontSize: 13,
                  }}
                >
                  No image — hero image hidden
                </span>
              )}
              <label className="admin-btn" style={{ cursor: "pointer" }}>
                <Upload size={14} /> {uploading ? "Uploading…" : "Upload image"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/avif,image/gif"
                  style={{ display: "none" }}
                  disabled={uploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleHeroImageUpload(file);
                    e.target.value = "";
                  }}
                />
              </label>
              {heroImageDraft && (
                <button
                  className="admin-btn admin-btn-danger"
                  onClick={() => setHeroImageDraft("")}
                >
                  Reset to default
                </button>
              )}
            </div>
            <input
              className="admin-input"
              style={{ marginTop: 10 }}
              value={heroImageDraft}
              onChange={(e) => setHeroImageDraft(e.target.value)}
              placeholder="…or paste an image URL (/uploads/hero.webp or https://…)"
            />
            <p className="admin-hint">
              Leave empty to hide the hero image completely — only your uploaded
              image is shown. A wide image (roughly 4:3 ratio) looks best.
            </p>
          </div>
          <div className="admin-field">
            <label>Footer address</label>
            <input
              className="admin-input"
              value={contactAddressDraft}
              onChange={(e) => setContactAddressDraft(e.target.value)}
              placeholder={DEFAULT_CONTACT_ADDRESS}
            />
            <p className="admin-hint">
              Shown in the footer. Leave empty to use the default ({DEFAULT_CONTACT_ADDRESS}).
            </p>
          </div>
          <div className="admin-field">
            <label>Footer phone</label>
            <input
              className="admin-input"
              value={contactPhoneDraft}
              onChange={(e) => setContactPhoneDraft(e.target.value)}
              placeholder={DEFAULT_CONTACT_PHONE}
            />
            <p className="admin-hint">
              Shown in the footer and tapped-to-call on mobile. Leave empty to use the
              default ({DEFAULT_CONTACT_PHONE}).
            </p>
          </div>
          <div className="admin-field">
            <label>Footer email</label>
            <input
              className="admin-input"
              value={contactEmailDraft}
              onChange={(e) => setContactEmailDraft(e.target.value)}
              placeholder={DEFAULT_CONTACT_EMAIL}
            />
            <p className="admin-hint">
              Shown in the footer. Leave empty to use the default ({DEFAULT_CONTACT_EMAIL}).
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
          <div className="admin-field">
            <label>Homepage sections</label>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {(
                [
                  ["intro", "Intro (About)"],
                  ["services", "Our Services"],
                  ["work", "Selected Work"],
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
                    disabled={saving}
                    onChange={(e) => toggleSectionVisibility(key, e.target.checked)}
                  />
                  {label}
                </label>
              ))}
            </div>
            <p className="admin-hint">
              Switches save immediately when flipped. Turn a section off to hide it on the
              homepage — the same switch also appears in each section&apos;s own tab. Services,
              Work, Testimonials and FAQs also stay hidden automatically while they have no
              content in the database. Process is controlled only from here.
            </p>
          </div>
          <div
            style={{
              border: "1px dashed #b9cdc9",
              borderRadius: 10,
              padding: 14,
              background: "#f7faf9",
            }}
          >
            <label
              className="admin-hint"
              style={{ display: "block", marginBottom: 4, fontWeight: 600 }}
            >
              Site identity, chat widget & media slots
            </label>
            <p className="admin-hint" style={{ marginTop: 0 }}>
              These values live in the site settings and are read by the whole
              site — the header and footer brand, the chat widget on every
              page, and the photos the pages fall back to. Leave a photo slot
              empty to keep the built-in image.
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
              <div className="admin-field">
                <label>Site URL</label>
                <input
                  className="admin-input"
                  value={siteSettingsDraft.site_url ?? ""}
                  onChange={(e) => updateSiteSetting("site_url", e.target.value)}
                  placeholder="https://onewaynepal.com"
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
            {renderSiteImageSlot("img_hero_desktop", "Hero photo (desktop)")}
            {renderSiteImageSlot("img_hero_mobile", "Hero photo (mobile)")}
            {renderSiteImageSlot("img_logo_light", "Header logo (light, on dark header)")}
            {renderSiteImageSlot("img_logo_teal", "Header logo (teal)")}
            {renderSiteImageSlot("img_footer_compass", "Footer compass artwork")}
            {renderSiteImageSlot("img_about_main", "About page main photo")}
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
          <div className="admin-form-actions">
            <button className="admin-btn admin-btn-primary" onClick={saveBranding} disabled={saving}>
              <Save size={14} /> {saving ? "Saving…" : "Save branding"}
            </button>
          </div>
        </div>
      </div>
    );
  }
/* ---------------- Render: Clients ---------------- */

  function renderClientList() {
    if (draftClient) {
      return (
        <div className="admin-card">
          <div className="admin-card-head">
            <h2>{draftClient.id ? "Edit client" : "New client"}</h2>
            <button className="admin-btn" onClick={() => setDraftClient(null)}>
              <X size={14} /> Cancel
            </button>
          </div>
          <div className="admin-form">
            <div className="admin-field">
              <label>Client name *</label>
              <input
                className="admin-input"
                value={draftClient.name}
                onChange={(e) => setDraftClient({ ...draftClient, name: e.target.value })}
                placeholder="e.g. Organoeste"
              />
            </div>
            <div className="admin-field">
              <label>Logo</label>
              <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                {draftClient.logo && (
                  <Image
                    src={draftClient.logo}
                    alt="Logo preview"
                    width={96}
                    height={48}
                    unoptimized
                    style={{ objectFit: "contain" }}
                  />
                )}
                <label className="admin-btn" style={{ cursor: "pointer" }}>
                  <Upload size={14} /> {uploading ? "Uploading…" : "Upload logo"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/avif,image/gif,image/svg+xml"
                    style={{ display: "none" }}
                    disabled={uploading}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleClientLogoUpload(file);
                      e.target.value = "";
                    }}
                  />
                </label>
                {draftClient.logo && (
                  <button
                    className="admin-btn admin-btn-danger"
                    onClick={() => setDraftClient({ ...draftClient, logo: "" })}
                  >
                    Remove
                  </button>
                )}
              </div>
              <input
                className="admin-input"
                style={{ marginTop: 10 }}
                value={draftClient.logo}
                onChange={(e) => setDraftClient({ ...draftClient, logo: e.target.value })}
                placeholder="…or paste a logo URL (/uploads/logo.webp or https://…)"
              />
              <p className="admin-hint">
                Leave empty to show the client name as text in the logo strip.
              </p>
            </div>
            <div className="admin-form-row">
              <div className="admin-field">
                <label>Website URL (optional)</label>
                <input
                  className="admin-input"
                  value={draftClient.url ?? ""}
                  onChange={(e) => setDraftClient({ ...draftClient, url: e.target.value })}
                  placeholder="https://www.client.com"
                />
              </div>
              <div className="admin-field">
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
              The case slug must match a Work item&apos;s slug. With a case, the logo links to
              the case page; without one, the logo is shown unlinked.
            </p>
            <div className="admin-form-actions">
              <button className="admin-btn admin-btn-primary" onClick={saveClient} disabled={saving}>
                <Save size={14} /> {saving ? "Saving…" : "Save client"}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="admin-card">
        <div className="admin-card-head">
          <h2>Clients ({content.clients.length})</h2>
          <button className="admin-btn admin-btn-primary" onClick={() => setDraftClient(blankClient())}>
            <Plus size={14} /> New client
          </button>
        </div>
        {content.clients.length === 0 ? (
          <p className="empty-state">No clients yet. Click “New client” to add one.</p>
        ) : (
          <div className="admin-list">
            {content.clients.map((c) => (
              <div className="admin-item" key={c.id}>
                <div className="admin-item-title">
                  <strong>{c.name}</strong>
                  <span>
                    {c.caseSlug ? `case: /trabalhos/${c.caseSlug}` : "no case page"}
                    {c.url ? ` · ${c.url}` : ""}
                  </span>
                </div>
                <div className="admin-item-actions">
                  <button className="admin-btn" onClick={() => setDraftClient({ ...c, url: c.url ?? "", caseSlug: c.caseSlug ?? "" })}>
                    <Pencil size={14} /> Edit
                  </button>
                  <button className="admin-btn admin-btn-danger" onClick={() => deleteClient(c.id)}>
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

/* ---------------- Render: About ---------------- */

  function renderAbout() {
    return (
      <div className="admin-card">
        <div className="admin-card-head">
          <h2>About page (founder + name meaning)</h2>
        </div>
        <div className="admin-form">
          <div className="admin-field">
            <label>Who we are (top of the About page)</label>
            <textarea
              className="admin-input"
              rows={5}
              value={aboutDraft.whoWeAre}
              onChange={(e) => setAboutDraft({ ...aboutDraft, whoWeAre: e.target.value })}
              placeholder="Dois parágrafos sobre o estúdio, separados por uma linha em branco…"
            />
          </div>
          <div className="admin-field">
            <label>Founder photo (black &amp; white looks best)</label>
            <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              {aboutDraft.founderPhoto && (
                <Image
                  src={aboutDraft.founderPhoto}
                  alt="Founder preview"
                  width={72}
                  height={72}
                  unoptimized
                  style={{ objectFit: "cover", borderRadius: 8 }}
                />
              )}
              <label className="admin-btn" style={{ cursor: "pointer" }}>
                <Upload size={14} /> {uploading ? "Uploading…" : "Upload photo"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/avif,image/gif"
                  style={{ display: "none" }}
                  disabled={uploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFounderPhotoUpload(file);
                    e.target.value = "";
                  }}
                />
              </label>
              {aboutDraft.founderPhoto && (
                <button
                  className="admin-btn admin-btn-danger"
                  onClick={() => setAboutDraft({ ...aboutDraft, founderPhoto: "" })}
                >
                  Remove
                </button>
              )}
            </div>
            <input
              className="admin-input"
              style={{ marginTop: 10 }}
              value={aboutDraft.founderPhoto}
              onChange={(e) => setAboutDraft({ ...aboutDraft, founderPhoto: e.target.value })}
              placeholder="…or paste an image URL (/uploads/founder.webp or https://…)"
            />
            <p className="admin-hint">
              The founder section stays hidden on the site until the photo and the texts
              below exist.
            </p>
          </div>
          <div className="admin-field">
            <label>Founder greeting</label>
            <input
              className="admin-input"
              value={aboutDraft.founderGreeting}
              onChange={(e) => setAboutDraft({ ...aboutDraft, founderGreeting: e.target.value })}
              placeholder="Olá, eu sou o Matheus"
            />
          </div>
          <div className="admin-field">
            <label>Founder role line</label>
            <input
              className="admin-input"
              value={aboutDraft.founderRole}
              onChange={(e) => setAboutDraft({ ...aboutDraft, founderRole: e.target.value })}
              placeholder="Fundador da One Way"
            />
          </div>
          <div className="admin-field">
            <label>Founder “I help…” line</label>
            <textarea
              className="admin-input"
              rows={2}
              value={aboutDraft.founderHelp}
              onChange={(e) => setAboutDraft({ ...aboutDraft, founderHelp: e.target.value })}
              placeholder="Ajudo pequenas e médias empresas a…"
            />
          </div>
          <div className="admin-field">
            <label>Highlight phrase (optional — gold underline in the “I help…” line)</label>
            <input
              className="admin-input"
              value={aboutDraft.founderHighlight}
              onChange={(e) => setAboutDraft({ ...aboutDraft, founderHighlight: e.target.value })}
              placeholder="Exact words from the line above, e.g. transformar visitantes em clientes"
            />
            <p className="admin-hint">
              Leave empty for no underline. The phrase must match the “I help…” text word for word.
            </p>
          </div>
          <div className="admin-field">
            <label>Founder bridge line (leads to the About page)</label>
            <textarea
              className="admin-input"
              rows={2}
              value={aboutDraft.founderBridge}
              onChange={(e) => setAboutDraft({ ...aboutDraft, founderBridge: e.target.value })}
              placeholder="Uma frase que liga o teaser à página Sobre…"
            />
          </div>
          <div className="admin-field">
            <label>Founder story (full text on the About page)</label>
            <textarea
              className="admin-input"
              rows={8}
              value={aboutDraft.founderStory}
              onChange={(e) => setAboutDraft({ ...aboutDraft, founderStory: e.target.value })}
              placeholder="A história do fundador, em primeira pessoa…"
            />
          </div>
          <div className="admin-field">
            <label>Name meaning — title</label>
            <input
              className="admin-input"
              value={aboutDraft.nameTitle}
              onChange={(e) => setAboutDraft({ ...aboutDraft, nameTitle: e.target.value })}
              placeholder="One Way"
            />
          </div>
          <div className="admin-field">
            <label>Name meaning — text</label>
            <textarea
              className="admin-input"
              rows={5}
              value={aboutDraft.nameText}
              onChange={(e) => setAboutDraft({ ...aboutDraft, nameText: e.target.value })}
              placeholder="one way · inglês — caminho único, uma só direção…"
            />
          </div>
          <div className="admin-field">
            <label>Brazil &amp; Nepal (paragraph after the name meaning)</label>
            <textarea
              className="admin-input"
              rows={3}
              value={aboutDraft.bridgeText}
              onChange={(e) => setAboutDraft({ ...aboutDraft, bridgeText: e.target.value })}
              placeholder="Matheus trabalha do Brasil e a equipe trabalha no Nepal…"
            />
          </div>
          <div className="admin-field">
            <label>How we work — steps</label>
            {aboutDraft.steps.length === 0 && (
              <p className="admin-hint">No steps yet — add one below.</p>
            )}
            {aboutDraft.steps.map((s, i) => (
              <div
                key={i}
                style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 8 }}
              >
                <input
                  className="admin-input"
                  style={{ width: 220, flex: "none" }}
                  value={s.title}
                  onChange={(e) => updateAboutStep(i, { title: e.target.value })}
                  placeholder="Step title"
                />
                <textarea
                  className="admin-input"
                  rows={2}
                  value={s.text}
                  onChange={(e) => updateAboutStep(i, { text: e.target.value })}
                  placeholder="One line about this step"
                />
                <button
                  className="admin-btn admin-btn-danger"
                  onClick={() => removeAboutStep(i)}
                  aria-label={`Remove step ${s.title || i + 1}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
            <button className="admin-btn" onClick={addAboutStep}>
              <Plus size={14} /> Add step
            </button>
          </div>
          <div className="admin-field">
            <label>Closing line (just above the final CTA band)</label>
            <input
              className="admin-input"
              value={aboutDraft.closingLine}
              onChange={(e) => setAboutDraft({ ...aboutDraft, closingLine: e.target.value })}
              placeholder="Pronto para seguir em frente? Vamos conversar pelo WhatsApp."
            />
          </div>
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
                  style={{ width: 220, flex: "none" }}
                  value={v.title}
                  onChange={(e) => updateAboutValue(i, { title: e.target.value })}
                  placeholder="Value title"
                />
                <textarea
                  className="admin-input"
                  rows={2}
                  value={v.text}
                  onChange={(e) => updateAboutValue(i, { text: e.target.value })}
                  placeholder="One line about this value"
                />
                <button
                  className="admin-btn admin-btn-danger"
                  onClick={() => removeAboutValue(i)}
                  aria-label={`Remove value ${v.title || i + 1}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
            <button className="admin-btn" onClick={addAboutValue}>
              <Plus size={14} /> Add value
            </button>
          </div>
          <div className="admin-form-actions">
            <button className="admin-btn admin-btn-primary" onClick={saveAbout} disabled={saving}>
              <Save size={14} /> {saving ? "Saving…" : "Save about"}
            </button>
          </div>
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
    const query = uiSearch.trim().toLowerCase();
    const matches = (key: string) => {
      if (!query) return true;
      if (key.toLowerCase().includes(query)) return true;
      return locales.some((locale) =>
        (uiDraft[locale]?.[key] ?? "").toLowerCase().includes(query)
      );
    };
    const groupOf = (key: string) =>
      uiGroupsDraft[key] || key.split(".")[0] || "other";
    const byGroup = new Map<string, string[]>();
    for (const key of allKeys) {
      if (!matches(key)) continue;
      const group = groupOf(key);
      const list = byGroup.get(group) ?? [];
      list.push(key);
      byGroup.set(group, list);
    }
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
          <h2>UI text ({allKeys.size} strings)</h2>
        </div>
        <div className="admin-form">
          <p className="admin-hint">
            Every fixed label, heading and button text on the site, per
            language — navigation, footer, section headings, the contact
            form, the chat and WhatsApp texts. Portuguese is on the left,
            English on the right. Changes go live on save.
          </p>
          <div className="admin-field">
            <label>Search</label>
            <input
              className="admin-input"
              value={uiSearch}
              onChange={(e) => setUiSearch(e.target.value)}
              placeholder="Filter by key or text (e.g. nav.home, WhatsApp, pricing)…"
            />
            {query && (
              <p className="admin-hint">
                {visibleCount} of {allKeys.size} strings match.
              </p>
            )}
          </div>
          {groups.length === 0 && (
            <p className="empty-state">
              {allKeys.size === 0
                ? "No UI strings loaded — the database table is empty until the Phase 1 seed has run."
                : "No strings match the search."}
            </p>
          )}
          {groups.map((group) => (
            <div key={group} style={{ marginBottom: 18 }}>
              <label
                className="admin-hint"
                style={{
                  display: "block",
                  marginBottom: 8,
                  fontWeight: 700,
                  textTransform: "capitalize",
                  fontSize: 14,
                  color: "#0d5b53",
                }}
              >
                {group} ({byGroup.get(group)?.length ?? 0})
              </label>
              {(byGroup.get(group) ?? [])
                .slice()
                .sort()
                .map((key) => (
                  <div
                    key={key}
                    style={{
                      display: "grid",
                      gridTemplateColumns: `180px repeat(${Math.max(locales.length, 1)}, minmax(0, 1fr))`,
                      gap: 8,
                      alignItems: "start",
                      marginBottom: 6,
                    }}
                  >
                    <span
                      className="admin-hint"
                      style={{
                        margin: 0,
                        paddingTop: 9,
                        fontFamily: "monospace",
                        fontSize: 12,
                        wordBreak: "break-all",
                      }}
                      title={key}
                    >
                      {key}
                    </span>
                    {locales.map((locale) => {
                      const value = uiDraft[locale]?.[key] ?? "";
                      const long = value.length > 90;
                      return long ? (
                        <textarea
                          key={locale}
                          className="admin-input"
                          rows={3}
                          value={value}
                          onChange={(e) => updateUiString(locale, key, e.target.value)}
                          placeholder={`${locale.toUpperCase()} — not set`}
                          aria-label={`${key} in ${locale}`}
                        />
                      ) : (
                        <input
                          key={locale}
                          className="admin-input"
                          value={value}
                          onChange={(e) => updateUiString(locale, key, e.target.value)}
                          placeholder={`${locale.toUpperCase()} — not set`}
                          aria-label={`${key} in ${locale}`}
                        />
                      );
                    })}
                  </div>
                ))}
            </div>
          ))}
          <div className="admin-form-actions">
            <button
              className="admin-btn admin-btn-primary"
              onClick={saveUiText}
              disabled={saving}
            >
              <Save size={14} /> {saving ? "Saving…" : "Save UI text"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ---------------- Render: Page SEO (page_seo) ---------------- */

  function renderPageSeo() {
    const routeKeys = Object.keys(pageSeoDraft).sort((a, b) =>
      a === "default" ? -1 : b === "default" ? 1 : a.localeCompare(b)
    );
    return (
      <div className="admin-card">
        <div className="admin-card-head">
          <h2>Page SEO ({routeKeys.length} pages)</h2>
        </div>
        <div className="admin-form">
          <p className="admin-hint">
            The browser-tab title, search-result description and social
            share image of each page, per language. The share (Open Graph)
            title and description reuse the title and description — only
            the share image is separate.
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
              <label
                className="admin-hint"
                style={{ display: "block", marginBottom: 8, fontWeight: 700, fontSize: 14, color: "#0d5b53" }}
              >
                {routeKey === "default" ? "Site default (every page)" : routeKey}
              </label>
              {(["pt", "en"] as const).map((locale) => {
                const entry: PageSeoEntry = pageSeoDraft[routeKey]?.[locale] ?? {
                  title: "",
                  description: "",
                  ogImage: "",
                };
                return (
                  <div
                    key={locale}
                    style={{
                      border: "1px solid #eef1ef",
                      borderRadius: 8,
                      padding: 10,
                      marginBottom: 8,
                      background: "#fdfdfd",
                    }}
                  >
                    <label className="admin-hint" style={{ display: "block", marginBottom: 6 }}>
                      {locale === "pt" ? "Português" : "English"}
                    </label>
                    <input
                      className="admin-input"
                      value={entry.title}
                      onChange={(e) =>
                        updatePageSeo(routeKey, locale, { title: e.target.value })
                      }
                      placeholder="Page title (browser tab + search results)"
                      style={{ marginBottom: 6 }}
                    />
                    <textarea
                      className="admin-input"
                      rows={2}
                      value={entry.description}
                      onChange={(e) =>
                        updatePageSeo(routeKey, locale, { description: e.target.value })
                      }
                      placeholder="Meta description (search results + shares)"
                      style={{ marginBottom: 6 }}
                    />
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                      <input
                        className="admin-input"
                        style={{ flex: 1, minWidth: 220 }}
                        value={entry.ogImage}
                        onChange={(e) =>
                          updatePageSeo(routeKey, locale, { ogImage: e.target.value })
                        }
                        placeholder="Share image URL (optional)"
                      />
                      <label className="admin-btn" style={{ cursor: "pointer" }}>
                        <Upload size={14} /> {uploading ? "Uploading…" : "Upload"}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/avif,image/gif"
                          style={{ display: "none" }}
                          disabled={uploading}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handlePageSeoImageUpload(routeKey, locale, file);
                            e.target.value = "";
                          }}
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
          <div className="admin-form-actions">
            <button
              className="admin-btn admin-btn-primary"
              onClick={savePageSeo}
              disabled={saving}
            >
              <Save size={14} /> {saving ? "Saving…" : "Save page SEO"}
            </button>
          </div>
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
          <div className="admin-form-actions">
            <button
              className="admin-btn admin-btn-primary"
              onClick={() => saveLegal(key)}
              disabled={saving}
            >
              <Save size={14} /> {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>
      </div>
    );
  }
/* ---------------- Main return ---------------- */

  return (
    <div className="admin-page">
      <header className="admin-header">
        <div className="admin-logo">
          <Image src="/icon.png" alt="One Way Nepal" width={34} height={34} />
          <div>
            Admin <span>· One Way Nepal</span>
          </div>
        </div>
        <div className="admin-header-right">
          {backend === "mysql" ? (
            <span className="admin-backend admin-backend-mysql">
              ● MySQL
            </span>
          ) : (
            <span className="admin-backend admin-backend-json" title="No DATABASE_* env vars set — using src/data/content.json">
              ● Local JSON
            </span>
          )}
          <Link className="admin-btn" href="/">
            View site
          </Link>
          <button className="admin-btn admin-btn-danger" onClick={logout}>
            Log out
          </button>
        </div>
      </header>

      <div className="admin-view">
        <div className="admin-tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={tab === t.key}
              className={`admin-tab${tab === t.key ? " active" : ""}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {status && (
          <div className={`admin-status ${status.kind}`} role="status">
            {status.message}
          </div>
        )}

        {loading ? (
          <div className="admin-loading">Loading content…</div>
        ) : (
          <>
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
      </div>
    </div>
  );
}