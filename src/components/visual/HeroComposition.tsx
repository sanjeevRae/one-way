import CompassRose from "./CompassRose";
import { t, type Locale } from "@/lib/i18n";

/**
 * The hero's right-hand visual anchor, built entirely in CSS/SVG (no
 * photography exists yet): a blueprint grid and a cropped compass rose
 * behind two layered product artifacts — a browser-frame mock of a
 * website and an overlapping WhatsApp chat window — finished with a
 * telemetry caption carrying the studio's real Kathmandu coordinates.
 * Purely decorative: the copy beside it says everything.
 */
export default function HeroComposition({ locale }: { locale: Locale }) {
  return (
    <div className="hero-comp" aria-hidden="true">
      <div className="hero-comp-grid" />
      <CompassRose size={300} className="hero-comp-rose" />

      <div className="hero-browser">
        <div className="hero-browser-bar">
          <span className="hero-browser-dot" />
          <span className="hero-browser-dot" />
          <span className="hero-browser-dot" />
          <span className="hero-browser-url">onewaynepal.com</span>
        </div>
        <div className="hero-browser-hero" />
        <div className="hero-browser-row">
          <span className="hero-browser-block" />
          <span className="hero-browser-block" />
        </div>
        <div className="hero-browser-lines">
          <span style={{ width: "82%" }} />
          <span style={{ width: "63%" }} />
          <span style={{ width: "71%" }} />
        </div>
      </div>

      <div className="hero-chat">
        <div className="hero-chat-head">
          <span className="hero-chat-dot" />
          <span>{t(locale, "chat.botName")}</span>
        </div>
        <div className="hero-chat-body">
          <p className="hero-chat-bubble is-visitor">{t(locale, "chat.visitor")}</p>
          <p className="hero-chat-bubble is-bot">{t(locale, "chat.bot")}</p>
          <span className="hero-chat-pill">{t(locale, "chat.pill")}</span>
        </div>
      </div>

      <p className="hero-comp-telemetry">{t(locale, "chat.telemetry")}</p>
    </div>
  );
}
