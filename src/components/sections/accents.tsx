import type { ReactNode } from "react";

/**
 * Accent markup for designated CMS strings: *palavra* renders as <em>
 * (Poppins italic + teal, styled by the .public-shell em rule). No raw
 * HTML is ever honoured — the text is split on asterisks and everything
 * else renders as plain text.
 */
export function renderAccents(text: string): ReactNode {
  if (!text.includes("*")) return text;
  const parts = text.split("*");
  return parts.map((part, i) =>
    i % 2 === 1 ? <em key={i}>{part}</em> : <span key={i}>{part}</span>
  );
}
