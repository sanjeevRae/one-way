import { t, type Locale } from "@/lib/i18n";

/**
 * The WhatsApp chat window from the hero composition, standing alone
 * (Redesign R2, chatbots page): white card, teal header with the live
 * status dot, the same three dictionary bubbles and the quick-reply
 * pill. Reuses the hero chat styles; the .chat-mock wrapper resets
 * the hero's overlap positioning so the card sits naturally in flow.
 * Purely illustrative — the working demo is the site's chat bubble.
 */
export default function ChatMock({ locale }: { locale: Locale }) {
  return (
    <div className="chat-mock" aria-hidden="true">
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
    </div>
  );
}
