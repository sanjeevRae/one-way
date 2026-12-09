import type { Faq } from "@/lib/content";
import { resolveFaqIcon } from "./faqIcons";

/**
 * FAQ grid, V7: no accordion. Every question and answer is visible at
 * once in a two-column grid (Untitled UI pattern Meena supplied): a
 * small line icon in a thin-outlined rounded box at the left of each
 * item, the question in semibold beside it, the answer in muted text
 * underneath, aligned with the question.
 *
 * Each question can carry its own icon pick from the shared registry
 * (faqIcons.tsx); without a pick the icon is assigned BY POSITION (the
 * CMS order is curated): layers for what we build, a clock for timing,
 * a price tag for cost, a globe for working abroad, and a help circle
 * for anything further.
 */

export default function FaqList({ faqs }: { faqs: Faq[] }) {
  return (
    <div className="faq-grid" data-reveal-group>
      {faqs.map((faq, index) => (
        <article className="faq-grid-item" key={faq.id || faq.question} data-reveal>
          <span className="faq-icon-box">{resolveFaqIcon(faq.icon, index)}</span>
          <div className="faq-grid-body">
            <h3 className="faq-grid-q">{faq.question}</h3>
            <p className="faq-grid-a">{faq.answer}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
