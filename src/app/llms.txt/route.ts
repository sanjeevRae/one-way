import { getContentStore } from "@/lib/db";
import { serviceEnSlug, serviceLabel, tr } from "@/lib/i18n";
import { primeContent } from "@/lib/prime";
import { pathFor, type RouteKey } from "@/lib/routes";
import {
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
  plainText,
  visibleSocialUrls,
} from "@/lib/seo";

/**
 * /llms.txt for AI answer engines: a plain-text map of the site,
 * generated from the same CMS content the pages render. Every line
 * is a stored fact; a value the CMS does not hold omits its line.
 */
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const lines: string[] = [];
  let content = null;
  try {
    content = await getContentStore();
    primeContent(content);
  } catch {
    content = null;
  }

  const name = content?.siteSettings?.site_name?.trim() || SITE_NAME;
  lines.push(`# ${name}`, "");

  const description =
    content?.pageSeo?.default?.en?.description?.trim() ||
    (content
      ? plainText(
          tr("en", content.heroOutcome, content.translations, "heroOutcome")
        )
      : "");
  if (description) lines.push(`> ${description}`, "");

  lines.push(
    "The website is bilingual: Portuguese is the default locale and English lives under /en.",
    ""
  );

  const page = (label: string, key: RouteKey) => {
    const pt = pathFor(key, "pt");
    const en = pathFor(key, "en");
    if (pt) lines.push(`- [${label} (PT)](${absoluteUrl(pt)})`);
    if (en && en !== pt) lines.push(`- [${label} (EN)](${absoluteUrl(en)})`);
  };

  lines.push("## Main pages", "");
  page("Home", "home");
  page("Services", "servicos");
  page("Work", "trabalhos");
  page("About", "sobre");
  page("Pricing", "precos");
  page("Blog", "blogs");
  page("Careers", "careers");
  lines.push("");

  const services = (content?.services ?? []).filter((s) => s.slug);
  if (services.length > 0) {
    lines.push("## Services", "");
    for (const service of services) {
      const pt = pathFor("service", "pt", { slug: service.slug ?? "" });
      const enSlug = serviceEnSlug(service.slug ?? "");
      const en = enSlug
        ? pathFor("service", "en", { slug: enSlug ?? service.slug ?? "" })
        : null;
      const label = serviceLabel("en", service) || service.label;
      if (en) lines.push(`- [${label} (EN)](${absoluteUrl(en)})`);
      if (pt) lines.push(`- [${service.label} (PT)](${absoluteUrl(pt)})`);
    }
    lines.push("");
  }

  const works = (content?.works ?? []).filter((w) => w.slug);
  if (works.length > 0) {
    lines.push("## Case studies", "");
    for (const work of works) {
      const pt = pathFor("case", "pt", { slug: work.slug });
      const en = pathFor("case", "en", { slug: work.slug });
      if (en) lines.push(`- [${work.title} (EN)](${absoluteUrl(en)})`);
      if (pt) lines.push(`- [${work.title} (PT)](${absoluteUrl(pt)})`);
    }
    lines.push("");
  }

  const blogs = (content?.blogs ?? []).filter((b) => b.slug);
  if (blogs.length > 0) {
    lines.push("## Blog posts", "");
    for (const blog of blogs) {
      const path = pathFor("blogPost", "pt", { slug: blog.slug });
      if (path) lines.push(`- [${blog.title}](${absoluteUrl(path)})`);
    }
    lines.push("");
  }

  if (content) {
    const contact: string[] = [];
    const phone = content.contactPhone?.trim() || "";
    const email = content.contactEmail?.trim() || "";
    const address = content.contactAddress?.trim() || "";
    if (phone) {
      contact.push(`- Phone / WhatsApp: ${phone}`);
      const digits = phone.replace(/\D/g, "");
      if (digits) contact.push(`- WhatsApp: https://wa.me/${digits}`);
    }
    if (email) contact.push(`- Email: ${email}`);
    if (address) contact.push(`- Address: ${address}`);
    for (const url of visibleSocialUrls(content)) {
      contact.push(`- Social: ${url}`);
    }
    if (contact.length > 0) {
      lines.push("## Contact", "", ...contact, "");
    }
  }

  lines.push("## Sitemap", "", `- ${SITE_URL}/sitemap.xml`, "");

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
