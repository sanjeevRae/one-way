import type { ReactNode } from "react";
import type { Faq } from "@/lib/content";

/**
 * FAQ grid, V7: no accordion. Every question and answer is visible at
 * once in a two-column grid (Untitled UI pattern Meena supplied): a
 * small line icon in a thin-outlined rounded box at the left of each
 * item, the question in semibold beside it, the answer in muted text
 * underneath, aligned with the question.
 *
 * Icons are assigned BY POSITION (the CMS order is curated): layers
 * for what we build, a clock for timing, a price tag for cost, a globe
 * for working abroad, and a help circle for anything further.
 */

const ICON_PROPS = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  focusable: false,
} as const;

const ICONS: ReactNode[] = [
  // 1 — layers: what we create
  <svg key="layers" {...ICON_PROPS}>
    <path d="m12 3 9 5-9 5-9-5 9-5Z" />
    <path d="m3 13 9 5 9-5" />
  </svg>,
  // 2 — clock: how long it takes
  <svg key="clock" {...ICON_PROPS}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>,
  // 3 — price tag: what it costs
  <svg key="tag" {...ICON_PROPS}>
    <path d="M20.59 13.41 12 2H2v10l8.59 8.59a2 2 0 0 0 2.82 0l7.18-7.18a2 2 0 0 0 0-2.82Z" />
    <path d="M7 7h.01" />
  </svg>,
  // 4 — globe: clients outside Nepal
  <svg key="globe" {...ICON_PROPS}>
    <circle cx="12" cy="12" r="10" />
    <path d="M2 12h20" />
    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z" />
  </svg>,
];

// Fallback for any further items: help circle.
const FALLBACK_ICON = (
  <svg {...ICON_PROPS}>
    <circle cx="12" cy="12" r="10" />
    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
    <path d="M12 17h.01" />
  </svg>
);

export default function FaqList({ faqs }: { faqs: Faq[] }) {
  return (
    <div className="faq-grid" data-reveal-group>
      {faqs.map((faq, index) => (
        <article className="faq-grid-item" key={faq.id || faq.question} data-reveal>
          <span className="faq-icon-box">{ICONS[index] ?? FALLBACK_ICON}</span>
          <div className="faq-grid-body">
            <h3 className="faq-grid-q">{faq.question}</h3>
            <p className="faq-grid-a">{faq.answer}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
