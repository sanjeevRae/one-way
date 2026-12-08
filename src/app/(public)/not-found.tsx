import Link from "next/link";
import { getContentStore } from "@/lib/db";
import WhatsAppButton from "@/components/WhatsAppButton";
import { t, whatsAppMessage } from "@/lib/i18n";
import { primeContent } from "@/lib/prime";
import { pathFor } from "@/lib/routes";

/**
 * Localized 404 for the public site: Portuguese first (the default
 * locale), one English line, ways back home in both locales and the
 * quiet WhatsApp link — never a filled CTA on an error page. Every
 * line of copy comes from ui_strings (notfound.* keys); the English
 * note is read with the "en" locale by design, as before.
 */
export default async function NotFound() {
  const content = await getContentStore();
  primeContent(content);
  const phone = content.contactPhone?.trim() || "";

  return (
    <main className="ow-page">
      <div className="ow-wrap">
        <header className="ow-page-head">
          <p className="ow-kicker">404</p>
          <h1>{t("pt", "notfound.title")}</h1>
          <p className="ow-lede">{t("pt", "notfound.lede")}</p>
          <p className="ow-en-note">{t("en", "notfound.enNote")}</p>
        </header>
        <p className="ow-404-actions">
          <Link href={pathFor("home", "pt") ?? "/"} className="ow-quiet-link">
            {t("pt", "notfound.backHome")}
          </Link>
          <Link href={pathFor("home", "en") ?? "/en"} className="ow-quiet-link">
            {t("pt", "notfound.enHome")}
          </Link>
          <WhatsAppButton
            phone={phone}
            message={whatsAppMessage("pt", "home")}
            placement="not-found"
            variant="quiet"
          >
            {t("pt", "notfound.whatsapp")}
          </WhatsAppButton>
        </p>
      </div>
    </main>
  );
}
