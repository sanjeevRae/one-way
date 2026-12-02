import { t, type Locale } from "@/lib/i18n";

/** The One Way Instagram profile the band points at. */
export const INSTAGRAM_PROFILE_URL = "https://www.instagram.com/onewaynepal";

/** The featured post (the web-development carousel) and its embed URL. */
export const INSTAGRAM_POST_URL = "https://www.instagram.com/p/DfHWj9kgYg_/";
export const INSTAGRAM_POST_EMBED_URL = "https://www.instagram.com/p/DfHWj9kgYg_/embed";

/**
 * Instagram connect band on deep teal: an invitation to follow
 * @onewaynepal beside a white-framed embed of a real post, with a
 * plain fallback link under the frame for when the embed cannot load.
 */
export default function InstagramConnect({ locale }: { locale: Locale }) {
  return (
    <section className="ow-instagram">
      <div className="ow-wrap ow-instagram-layout">
        <div className="ow-instagram-copy">
          <p className="ow-kicker">{t(locale, "instagram.kicker")}</p>
          <h2>{t(locale, "instagram.heading")}</h2>
          <p>{t(locale, "instagram.text")}</p>
          <p className="ow-instagram-action">
            <a
              className="ow-pill-link"
              href={INSTAGRAM_PROFILE_URL}
              target="_blank"
              rel="noreferrer"
            >
              {t(locale, "instagram.follow")}
            </a>
          </p>
        </div>
        <div className="ow-instagram-embed">
          <div className="ow-instagram-frame">
            <iframe
              src={INSTAGRAM_POST_EMBED_URL}
              title={t(locale, "instagram.frameTitle")}
              loading="lazy"
              scrolling="no"
            />
          </div>
          <a
            className="ow-quiet-link-dark"
            href={INSTAGRAM_POST_URL}
            target="_blank"
            rel="noreferrer"
          >
            {t(locale, "instagram.viewOn")}
          </a>
        </div>
      </div>
    </section>
  );
}
