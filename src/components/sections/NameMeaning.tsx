import Link from "next/link";
import { renderAccents } from "./accents";
import type { SiteContent } from "@/lib/content";
import { t, tr, type Locale } from "@/lib/i18n";
import { pathFor } from "@/lib/routes";

/**
 * "The meaning of our name" as a compact dictionary entry: the name,
 * then the entry line, then the short story. The full version lives on
 * /sobre. Renders only when the CMS carries the text.
 */
export default function NameMeaning({
  content,
  locale,
  full = false,
}: {
  content: SiteContent;
  locale: Locale;
  /** On /sobre the whole text shows and the "full story" link is dropped. */
  full?: boolean;
}) {
  const about = content.about;
  const title = tr(locale, about?.nameTitle ?? "", content.translations, "nameTitle");
  const text = tr(locale, about?.nameText ?? "", content.translations, "nameText");
  if (!text.trim()) return null;

  // The seeded copy opens with the dictionary line ("one way · inglês —
  // caminho único…"); split it off so it can be set as the entry line.
  const splitAt = text.indexOf(". ");
  const entryLine = splitAt > 0 ? text.slice(0, splitAt + 1) : "";
  const body = splitAt > 0 ? text.slice(splitAt + 2) : text;
  const sobreHref = pathFor("sobre", locale);

  return (
    <section className="ow-name">
      <div className="ow-wrap ow-name-inner">
        <div className="ow-azimuth" aria-hidden="true">
          <svg width="14" height="18" viewBox="0 0 14 18" focusable="false">
            <path d="M7 0 L11 13.5 L7 10.8 L3 13.5 Z" fill="#007967" />
            <rect x="6.4" y="13" width="1.2" height="5" fill="#007967" />
          </svg>
        </div>
        {title.trim() && <h2 className="ow-name-title">{title}</h2>}
        {entryLine && <p className="ow-name-entry">{entryLine}</p>}
        <p className="ow-name-body">{renderAccents(body)}</p>
        {!full && sobreHref && (
          <Link href={sobreHref} className="ow-quiet-link">
            {t(locale, "name.more")}
          </Link>
        )}
      </div>
    </section>
  );
}
