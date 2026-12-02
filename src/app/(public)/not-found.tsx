import Link from "next/link";
import { getContentStore } from "@/lib/db";
import WhatsAppButton from "@/components/WhatsAppButton";
import { whatsAppMessage } from "@/lib/i18n";
import { pathFor } from "@/lib/routes";
import { DEFAULT_CONTACT_PHONE } from "@/lib/site";

/**
 * Localized 404 for the public site: Portuguese first (the default
 * locale), one English line, ways back home in both locales and the
 * quiet WhatsApp link — never a filled CTA on an error page.
 */
export default async function NotFound() {
  const content = await getContentStore();
  const phone = content.contactPhone?.trim() || DEFAULT_CONTACT_PHONE;

  return (
    <main className="ow-page">
      <div className="ow-wrap">
        <header className="ow-page-head">
          <p className="ow-kicker">404</p>
          <h1>Página não encontrada</h1>
          <p className="ow-lede">
            A página que procura não existe ou foi movida. Volte ao início
            para continuar.
          </p>
          <p className="ow-en-note">
            This page could not be found — head back home to keep going.
          </p>
        </header>
        <p className="ow-404-actions">
          <Link href={pathFor("home", "pt") ?? "/"} className="ow-quiet-link">
            ← Voltar ao início
          </Link>
          <Link href={pathFor("home", "en") ?? "/en"} className="ow-quiet-link">
            English home →
          </Link>
          <WhatsAppButton
            phone={phone}
            message={whatsAppMessage("pt", "home")}
            placement="not-found"
            variant="quiet"
          >
            Fale conosco no WhatsApp
          </WhatsAppButton>
        </p>
      </div>
    </main>
  );
}
