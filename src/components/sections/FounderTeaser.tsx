import Image from "next/image";
import Link from "next/link";
import { renderAccents } from "./accents";
import type { SiteContent } from "@/lib/content";
import { t, type Locale } from "@/lib/i18n";
import { pathFor } from "@/lib/routes";

/**
 * Founder teaser. Renders ONLY when the founder photo AND greeting both
 * exist in the CMS — until Matheus supplies them, the section simply
 * isn't there (DB-only rule). Layout follows the client's own split
 * reference: photo left (~40%, black & white), deep-teal panel right
 * with white text and a white-pill link to /sobre.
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

  return (
    <section className="ow-founder">
      <div className="ow-wrap">
        <div className="ow-founder-grid">
          <div className="ow-founder-photo">
            <Image
              src={about.founderPhoto}
              alt={about.founderGreeting}
              width={480}
              height={560}
              unoptimized
            />
          </div>
          <div className="ow-founder-copy">
            <h2>{renderAccents(about.founderGreeting)}</h2>
            {about.founderRole.trim() && (
              <p className="ow-founder-role">{about.founderRole}</p>
            )}
            {about.founderHelp.trim() && <p>{about.founderHelp}</p>}
            {about.founderBridge.trim() && <p>{about.founderBridge}</p>}
            {sobreHref && (
              <p className="ow-founder-action">
                <Link href={sobreHref} className="ow-pill-link">
                  {t(locale, "founder.more")}
                </Link>
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
