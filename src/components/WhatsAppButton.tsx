"use client";

import type { ReactNode } from "react";
import { whatsAppHref } from "@/lib/i18n";

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
  }
}

interface WhatsAppButtonProps {
  /** Display phone number from Branding (any format; digits are extracted). */
  phone: string;
  /** Prefilled message — build it with whatsAppMessage(locale, routeKey). */
  message: string;
  /** Where the click happened ("header", "hero", "final-band", …). */
  placement: string;
  /**
   * "primary" = teal pill for light surfaces; "dark" = white pill for
   * dark surfaces; "quiet" = underlined text link (teal on light);
   * "quietDark" = underlined text link (mint on dark).
   */
  variant?: "primary" | "dark" | "quiet" | "quietDark";
  className?: string;
  children: ReactNode;
}

/**
 * The one WhatsApp CTA used across the public site. Every click is
 * measured two ways: a dataLayer push for tag managers/analytics and a
 * `whatsapp-click` CustomEvent other code can listen for.
 */
export default function WhatsAppButton({
  phone,
  message,
  placement,
  variant = "primary",
  className = "",
  children,
}: WhatsAppButtonProps) {
  const handleClick = () => {
    if (typeof window !== "undefined") {
      window.dataLayer = window.dataLayer ?? [];
      window.dataLayer.push({ event: "whatsapp_click", placement });
      window.dispatchEvent(
        new CustomEvent("whatsapp-click", { detail: { placement } })
      );
    }
  };

  return (
    <a
      href={whatsAppHref(phone, message)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
      className={`whatsapp-btn whatsapp-btn-${variant} ${className}`.trim()}
      data-placement={placement}
    >
      {children}
    </a>
  );
}
