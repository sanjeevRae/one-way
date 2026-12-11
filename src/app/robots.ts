import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

/**
 * Everything public is crawlable; the admin and the API are not.
 * The AI search crawlers are named explicitly so answer engines
 * (ChatGPT, Perplexity, Claude, Gemini) may read and cite the site.
 * Each named group repeats the admin/API disallow, because a
 * user-agent-specific group replaces the wildcard group entirely.
 * CCBot (Common Crawl, a source many AI systems train and retrieve
 * from) is allowed on the same terms: the owner wants AI visibility.
 */
const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "anthropic-ai",
  "PerplexityBot",
  "Google-Extended",
  "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api/"],
      },
      ...AI_CRAWLERS.map((userAgent) => ({
        userAgent,
        allow: "/",
        disallow: ["/admin", "/api/"],
      })),
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
