"use client";

import { ArrowUp } from "lucide-react";

/**
 * The desktop footer's back-to-top button (round 17 design): a
 * hairline-outlined square with an up arrow that smooth-scrolls to
 * the top of the page. Rendered by the (server) Footer; the button
 * itself is display:none below 768px via CSS, so the mobile footer
 * never sees it.
 */
export default function BackToTopButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="site-footer-backtotop"
      aria-label={label}
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
    >
      <ArrowUp size={18} aria-hidden="true" />
    </button>
  );
}
