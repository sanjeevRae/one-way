"use client";

import { useState } from "react";
import ContactSlideOver from "@/components/ContactSlideOver";

/**
 * The quiet secondary contact path: a plain underlined link that opens
 * the existing EmailJS slide-over. Used beside the filled gold WhatsApp
 * CTA (hero/final band) for visitors without WhatsApp.
 */
export default function EmailLink({
  label,
  className = "",
}: {
  label: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={`email-quiet-link ${className}`.trim()}
        onClick={() => setOpen(true)}
      >
        {label}
      </button>
      <ContactSlideOver open={open} onClose={() => setOpen(false)} />
    </>
  );
}
