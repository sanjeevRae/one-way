import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { renderAccents } from "./accents";
import type { SiteContent } from "@/lib/content";
import { t, tr, type Locale } from "@/lib/i18n";
import { pathFor } from "@/lib/routes";
import { focalStyle } from "@/lib/imageFocal";

/**
 * Wrap the first occurrence of `phrase` in `text` in the gold
 * hand-drawn underline mark (V4). Plain string match only — no HTML —
 * and when the phrase is empty or absent the text renders untouched.
 */
function withHighlight(text: string, phrase: string): ReactNode {
  const needle = phrase.trim();
  if (!needle) return text;
  const at = text.indexOf(needle);
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark className="hl">{needle}</mark>
      {text.slice(at + needle.length)}
    </>
  );
}

/**
 * Founder intro — the client's #1 section (V4, Selah-modelled).
 * Renders ONLY when the founder photo AND greeting both exist in the
 * CMS. Until Matheus supplies his real photo and words, the JSON seed
 * carries a placeholder portrait and first-person copy (admin can
 * overwrite every field). The B&W portrait is a full-bleed panel: it
 * fills the left half of the section edge to edge (no frame, radius
 * or card), and the copy column sits on white at the right carrying
 * only the greeting with a gold hairline dash, the
 * "I help…" paragraph (its CMS highlight phrase underlined by the
 * hand-drawn gold stroke), the story paragraph and the small-caps
 * SOBRE A ONE WAY link. (The owner removed the giant role line —
 * the greeting is the section's headline now.)
 */
export default function FounderTeaser({
  content,
  locale,
}: {
  content: SiteContent;
  locale: Locale;
}) {
  const about = content.about;
  if (!about?.founderPhoto.trim() || !about?.founderGreeting.trim()) {
    return null;
  }
  const sobreHref = pathFor("sobre", locale);
  const greetingText = tr(locale, about.founderGreeting, content.translations, "founderGreeting");
  const help = tr(locale, about.founderHelp, content.translations, "founderHelp");
  const highlight = tr(locale, about.founderHighlight, content.translations, "founderHighlight");
  const bridge = tr(locale, about.founderBridge, content.translations, "founderBridge");
  const greeting = renderAccents(greetingText);

  return (
    <section className="ow-founder ow-founder-bleed">
      <div className="ow-founder-photo" data-reveal="fade">
        <Image
          src={about.founderPhoto}
          style={focalStyle(about.founderPhoto)}
          alt={greetingText}
          width={1152}
          height={1440}
          unoptimized
          className="ow-founder-img"
        />
      </div>
      <div className="ow-founder-copy" data-reveal>
        <h2 className="ow-founder-greeting">
          {greeting}
          <span className="ow-founder-dash" aria-hidden="true" />
        </h2>
        {help.trim() && (
          <p className="ow-founder-help">
            {withHighlight(help, highlight)}
          </p>
        )}
        {bridge.trim() && (
          <p className="ow-founder-bridge">{bridge}</p>
        )}
        {sobreHref && (
          <p className="ow-founder-action">
            <Link href={sobreHref} className="ow-founder-link">
              {t(locale, "founder.more")}
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
