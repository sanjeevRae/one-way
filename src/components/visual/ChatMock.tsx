import { t, type Locale } from "@/lib/i18n";

/**
 * Realistic chat panel mock for the chatbots page (Meena's reference,
 * 2026-12-04): light header with the bot avatar, the name "One Way
 * Bot" and a Live status, a natural conversation (bot text plain on
 * white, the visitor in a filled teal bubble) and the familiar input
 * row with a Send action. Purely illustrative and non-interactive —
 * the working demo is the site's chat bubble; the caption under each
 * placement says the conversation is a sample.
 */
export default function ChatMock({ locale }: { locale: Locale }) {
  const fields = [
    t(locale, "chat.fieldName"),
    t(locale, "chat.fieldDate"),
    t(locale, "chat.fieldTime"),
    t(locale, "chat.fieldContact"),
  ];
  return (
    <div className="chat-mock" aria-hidden="true">
      <div className="chat-panel" data-chat-seq>
        <div className="chat-panel-head">
          <span className="chat-panel-avatar">O</span>
          <span className="chat-panel-name">{t(locale, "chat.panelName")}</span>
          <span className="chat-panel-live">
            <span className="chat-panel-live-dot" />
            {t(locale, "chat.live")}
          </span>
        </div>
        <div className="chat-panel-body">
          <p className="chat-panel-msg is-bot">{t(locale, "chat.panelOpener")}</p>
          <p className="chat-panel-msg is-user">{t(locale, "chat.panelUser")}</p>
          <div className="chat-panel-msg is-bot">
            <p>{t(locale, "chat.panelReply")}</p>
            <ul className="chat-panel-fields">
              {fields.map((field) => (
                <li key={field}>{field}</li>
              ))}
            </ul>
            <p>{t(locale, "chat.panelClose")}</p>
          </div>
        </div>
        <div className="chat-panel-input">
          <span className="chat-panel-placeholder">{t(locale, "chat.ask")}</span>
          <span className="chat-panel-send">{t(locale, "chat.send")}</span>
        </div>
      </div>
    </div>
  );
}
