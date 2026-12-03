import Link from "next/link";
import CompassRose from "@/components/visual/CompassRose";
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
      <div className="ow-name-compass" aria-hidden="true">
        <CompassRose size={420} needle="#D9A93B" />
      </div>
      <div className="ow-wrap ow-name-inner" data-reveal>
        <span className="ow-name-rule" aria-hidden="true" />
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
