export interface PricingFeature {
  label: string;
  value: string;
}

export interface PricingPlan {
  name: string;
  price: string;
  features: PricingFeature[];
  /** Per-locale names from pricing_plan_translations, keyed by locale. */
  translations?: Record<string, { name: string }>;
}

export interface PricingPackage {
  id: string;
  name: string;
  plans: PricingPlan[];
  /** Per-locale names from pricing_package_translations, keyed by locale. */
  translations?: Record<string, { name: string }>;
}

/* Package names are stored in English — in the defaults below and in
 * the CMS rows alike — and the stored text renders as the package tag
 * in the selector. The PT pricing page localises the known packages
 * code-side, keyed by slug id and by the stored English name (DB rows
 * carry numeric ids, so the name key is what matches there), so no
 * database edit is needed. Unknown packages keep their stored name,
 * and EN pages always keep the stored English. */
const PACKAGE_NAME_PT: Record<string, string> = {
  "p-startup": "OFERTA ESPECIAL - STARTUP",
  "special offer - startup": "OFERTA ESPECIAL - STARTUP",
  "p-business": "PACOTE EMPRESARIAL",
  "business package": "PACOTE EMPRESARIAL",
  "p-ngo": "PACOTE ONG/OING",
  "ngo/ingo package": "PACOTE ONG/OING",
  "p-travel": "PACOTE VIAGENS/TREKKING",
  "travel/trekking package": "PACOTE VIAGENS/TREKKING",
  "p-ecommerce": "PACOTE E-COMMERCE",
  "e-commerce package": "PACOTE E-COMMERCE",
  "p-seo": "PACOTE SEO",
  "seo package": "PACOTE SEO",
  "p-hosting": "PACOTE HOSPEDAGEM",
  "hosting package": "PACOTE HOSPEDAGEM",
};

export function pricingPackageName(
  pkg: PricingPackage,
  locale: "pt" | "en"
): string {
  /* The stored translation row (pricing_package_translations) wins
   * in any locale that has one; the code dictionaries below are the
   * interim net for rows without one. */
  const fromDb = pkg.translations?.[locale]?.name;
  if (fromDb?.trim()) return fromDb;
  if (locale !== "pt") return pkg.name;
  return (
    PACKAGE_NAME_PT[pkg.id] ??
    PACKAGE_NAME_PT[pkg.name.trim().toLowerCase()] ??
    pkg.name
  );
}

/* Plan tier names are stored in English too ("ECONOMIC" / "BUDGET" /
 * "STANDARD", in the defaults below and in CMS rows alike) and render
 * in the plan cards. Same code-side treatment as the package names:
 * exact PT replacements keyed by the stored name, EN untouched. The
 * card heading is CSS-uppercased, so the PT names render in caps just
 * like the stored English ones do. */
const PLAN_NAME_PT: Record<string, string> = {
  economic: "Económico",
  budget: "Intermédio",
  standard: "Padrão",
};

export function pricingPlanName(
  plan: PricingPlan | string,
  locale: "pt" | "en"
): string {
  const name = typeof plan === "string" ? plan : plan.name;
  /* The stored translation row (pricing_plan_translations) wins in
   * any locale that has one; the dictionary is the interim net. */
  const fromDb =
    typeof plan === "string" ? undefined : plan.translations?.[locale]?.name;
  if (fromDb?.trim()) return fromDb;
  if (locale !== "pt") return name;
  return PLAN_NAME_PT[name.trim().toLowerCase()] ?? name;
}

/* Feature labels and textual feature values are likewise stored in
 * English. Exact-match PT dictionaries covering every distinct string
 * in the pricing defaults; unknown strings (e.g. new CMS rows) pass
 * through unchanged, numeric/boolean values are never keys here, and
 * EN pages always keep the stored English. Strings identical in PT
 * (the CMS acronym, the Google Analytics product name, the Newsletter
 * loanword) map to themselves so the coverage is explicit. */
const FEATURE_LABEL_PT: Record<string, string> = {
  "website design": "Design do website",
  "website pages": "Páginas do website",
  responsive: "Responsivo",
  cms: "CMS",
  "web form": "Formulário web",
  "logo design": "Design de logótipo",
  domain: "Domínio",
  hosting: "Hospedagem",
  "social media": "Redes sociais",
  "image and video gallery": "Galeria de imagens e vídeos",
  "chat integration": "Integração de chat",
  newsletter: "Newsletter",
  database: "Base de dados",
  "payment gateway": "Gateway de pagamento",
  "google analytics": "Google Analytics",
  "blog design": "Design de blog",
};

const FEATURE_VALUE_PT: Record<string, string> = {
  "choose from our designs": "Escolha entre os nossos designs",
  "bespoke design": "Design personalizado",
  unlimited: "Ilimitado",
  "unlimited products": "Produtos ilimitados",
  "booking form": "Formulário de reserva",
  "audit report": "Relatório de auditoria",
  "audit + on-page seo": "Auditoria + SEO on-page",
  "full seo management": "Gestão completa de SEO",
};

/* The shared feature vocabulary from pricing_feature_texts, primed
 * from the content store (see src/lib/prime.ts): keyed by locale,
 * then by the lower-cased source string, exactly like the code
 * dictionaries below — which remain the interim net. */
let featureTexts: Record<
  string,
  { label: Record<string, string>; value: Record<string, string> }
> = {};

export function setPricingFeatureTexts(
  texts:
    | Record<
        string,
        { label: Record<string, string>; value: Record<string, string> }
      >
    | undefined
): void {
  featureTexts = texts ?? {};
}

export function pricingFeatureLabel(
  label: string,
  locale: "pt" | "en"
): string {
  const key = label.trim().toLowerCase();
  const fromDb = featureTexts[locale]?.label[key];
  if (fromDb) return fromDb;
  if (locale !== "pt") return label;
  return FEATURE_LABEL_PT[key] ?? label;
}

export function pricingFeatureValue(
  value: string,
  locale: "pt" | "en"
): string {
  const key = value.trim().toLowerCase();
  const fromDb = featureTexts[locale]?.value[key];
  if (fromDb) return fromDb;
  if (locale !== "pt") return value;
  return FEATURE_VALUE_PT[key] ?? value;
}

const FEATURE_LABELS = [
  "Website design",
  "Website Pages",
  "Responsive",
  "CMS",
  "Web form",
  "Logo design",
  "Domain",
  "Hosting",
  "Social media",
  "Image and video gallery",
  "Chat integration",
  "Newsletter",
  "Database",
  "Payment Gateway",
  "Google Analytics",
  "Blog design",
];

function plan(
  name: string,
  price: string,
  values: string[]
): PricingPlan {
  return {
    name,
    price,
    features: FEATURE_LABELS.map((label, i) => ({ label, value: values[i] ?? "" })),
  };
}

/* values order: design, pages, responsive, cms, form, logo, domain, hosting,
   social, gallery, chat, newsletter, database, payment, analytics, blog */
export const DEFAULT_PRICING_PACKAGES: PricingPackage[] = [
  {
    id: "p-startup",
    name: "SPECIAL OFFER - STARTUP",
    plans: [
      plan("ECONOMIC", "Rs. 20,000", ["Choose from our designs", "5", "✅", "✅", "1", "❌", "✅", "1 GB", "✅", "✅", "❌", "❌", "❌", "❌", "✅", "❌"]),
      plan("BUDGET", "Rs. 35,000", ["Bespoke design", "10", "✅", "✅", "2", "✅", "✅", "2 GB", "✅", "✅", "✅", "✅", "❌", "❌", "✅", "✅"]),
      plan("STANDARD", "Rs. 50,000", ["Bespoke design", "15", "✅", "✅", "Unlimited", "✅", "✅", "3 GB", "✅", "✅", "✅", "✅", "✅", "✅", "✅", "✅"]),
    ],
  },
  {
    id: "p-business",
    name: "BUSINESS PACKAGE",
    plans: [
      plan("ECONOMIC", "Rs. 40,000", ["Choose from our designs", "20", "❌", "✅", "1", "❌", "✅", "2 GB", "✅", "✅", "❌", "❌", "❌", "❌", "✅", "❌"]),
      plan("BUDGET", "Rs. 70,000", ["Bespoke design", "Unlimited", "✅", "✅", "2", "✅", "✅", "4 GB", "✅", "✅", "✅", "✅", "✅", "✅", "✅", "✅"]),
      plan("STANDARD", "Rs. 100,000", ["Bespoke design", "Unlimited", "✅", "✅", "Unlimited", "✅", "✅", "5 GB", "✅", "✅", "✅", "✅", "✅", "✅", "✅", "✅"]),
    ],
  },
  {
    id: "p-ngo",
    name: "NGO/INGO PACKAGE",
    plans: [
      plan("ECONOMIC", "Rs. 30,000", ["Choose from our designs", "8", "✅", "✅", "1", "✅", "✅", "2 GB", "✅", "✅", "❌", "✅", "❌", "❌", "✅", "❌"]),
      plan("BUDGET", "Rs. 55,000", ["Bespoke design", "Unlimited", "✅", "✅", "3", "✅", "✅", "4 GB", "✅", "✅", "✅", "✅", "✅", "❌", "✅", "✅"]),
      plan("STANDARD", "Rs. 80,000", ["Bespoke design", "Unlimited", "✅", "✅", "Unlimited", "✅", "✅", "5 GB", "✅", "✅", "✅", "✅", "✅", "✅", "✅", "✅"]),
    ],
  },
  {
    id: "p-travel",
    name: "TRAVEL/TREKKING PACKAGE",
    plans: [
      plan("ECONOMIC", "Rs. 35,000", ["Choose from our designs", "8", "✅", "✅", "1", "✅", "✅", "2 GB", "✅", "✅", "❌", "✅", "❌", "❌", "✅", "❌"]),
      plan("BUDGET", "Rs. 65,000", ["Bespoke design", "Unlimited", "✅", "✅", "Booking form", "✅", "✅", "5 GB", "✅", "✅", "✅", "✅", "✅", "✅", "✅", "✅"]),
      plan("STANDARD", "Rs. 90,000", ["Bespoke design", "Unlimited", "✅", "✅", "Unlimited", "✅", "✅", "8 GB", "✅", "✅", "✅", "✅", "✅", "✅", "✅", "✅"]),
    ],
  },
  {
    id: "p-ecommerce",
    name: "E-COMMERCE PACKAGE",
    plans: [
      plan("ECONOMIC", "Rs. 80,000", ["Choose from our designs", "Unlimited products", "✅", "✅", "2", "✅", "✅", "5 GB", "✅", "✅", "✅", "✅", "✅", "✅", "✅", "❌"]),
      plan("BUDGET", "Rs. 130,000", ["Bespoke design", "Unlimited products", "✅", "✅", "Unlimited", "✅", "✅", "10 GB", "✅", "✅", "✅", "✅", "✅", "✅", "✅", "✅"]),
      plan("STANDARD", "Rs. 190,000", ["Bespoke design", "Unlimited products", "✅", "✅", "Unlimited", "✅", "✅", "15 GB", "✅", "✅", "✅", "✅", "✅", "✅", "✅", "✅"]),
    ],
  },
  {
    id: "p-seo",
    name: "SEO PACKAGE",
    plans: [
      plan("ECONOMIC", "Rs. 12,000/mo", ["Audit report", "—", "—", "—", "—", "—", "—", "—", "✅", "—", "❌", "✅", "—", "—", "✅", "—"]),
      plan("BUDGET", "Rs. 22,000/mo", ["Audit + on-page SEO", "—", "—", "—", "—", "—", "—", "—", "✅", "—", "✅", "✅", "—", "—", "✅", "✅"]),
      plan("STANDARD", "Rs. 35,000/mo", ["Full SEO management", "—", "—", "—", "—", "—", "—", "—", "✅", "—", "✅", "✅", "—", "—", "✅", "✅"]),
    ],
  },
  {
    id: "p-hosting",
    name: "HOSTING PACKAGE",
    plans: [
      plan("ECONOMIC", "Rs. 4,000/yr", ["—", "—", "—", "—", "—", "—", "✅", "2 GB", "—", "—", "—", "—", "—", "—", "—", "—"]),
      plan("BUDGET", "Rs. 8,000/yr", ["—", "—", "—", "—", "—", "—", "✅", "5 GB", "—", "—", "—", "✅", "✅", "—", "—", "—"]),
      plan("STANDARD", "Rs. 15,000/yr", ["—", "—", "—", "—", "—", "—", "✅", "10 GB", "—", "—", "✅", "✅", "✅", "✅", "—", "—"]),
    ],
  },
];