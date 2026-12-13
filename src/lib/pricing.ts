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

export interface PricingPackageTranslation {
  name: string;
  /** Card description in this locale (pricing_package_translations). */
  description?: string;
  /** Included items in this locale, one per line. */
  items?: string;
}

export interface PricingPackage {
  id: string;
  name: string;
  /** Card description, English base row (pricing_packages.description). */
  description?: string;
  /** Included items, English base, one per line (pricing_packages.items). */
  items?: string;
  plans: PricingPlan[];
  /** Per-locale card text from pricing_package_translations, keyed by locale. */
  translations?: Record<string, PricingPackageTranslation>;
}

/* Package names are stored in English in the CMS rows and render as
 * the package tag in the selector. Localisation comes ONLY from the
 * stored translation rows (pricing_package_translations): a locale
 * with a row shows the row's name, every other locale shows the
 * stored name itself. There is no code-side dictionary and no
 * built-in package set — the database is the only source. */
export function pricingPackageName(
  pkg: PricingPackage,
  locale: "pt" | "en"
): string {
  const fromDb = pkg.translations?.[locale]?.name;
  if (fromDb?.trim()) return fromDb;
  return pkg.name;
}

/* Card description and included items follow the same rule as the
 * title: English base row, Portuguese from the translation row, and
 * an empty translation falls back to the stored English text. Items
 * are stored one per line; the renderer gets a clean string list. */
export function pricingPackageDescription(
  pkg: PricingPackage,
  locale: "pt" | "en"
): string {
  const fromDb = pkg.translations?.[locale]?.description;
  if (fromDb?.trim()) return fromDb.trim();
  return (pkg.description ?? "").trim();
}

export function pricingPackageItems(
  pkg: PricingPackage,
  locale: "pt" | "en"
): string[] {
  const fromDb = pkg.translations?.[locale]?.items;
  const raw = fromDb?.trim() ? fromDb : pkg.items ?? "";
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/* Plan tier names follow the same rule, via pricing_plan_translations.
 * The card heading is CSS-uppercased, so translated names render in
 * caps just like the stored English ones do. */
export function pricingPlanName(
  plan: PricingPlan | string,
  locale: "pt" | "en"
): string {
  const name = typeof plan === "string" ? plan : plan.name;
  const fromDb =
    typeof plan === "string" ? undefined : plan.translations?.[locale]?.name;
  if (fromDb?.trim()) return fromDb;
  return name;
}

/* Feature labels and textual feature values are likewise stored in
 * English. Localisation comes ONLY from the shared vocabulary in
 * pricing_feature_texts (primed from the content store — see
 * src/lib/prime.ts), keyed by locale, then by the lower-cased source
 * string. A string with no stored translation renders exactly as
 * stored, in every locale. */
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
  return label;
}

export function pricingFeatureValue(
  value: string,
  locale: "pt" | "en"
): string {
  const key = value.trim().toLowerCase();
  const fromDb = featureTexts[locale]?.value[key];
  if (fromDb) return fromDb;
  return value;
}
