"use client";

import { useEffect, useState } from "react";
import type { Faq } from "@/lib/content";

/**
 * FAQ accordion, V5: numbered rows (01, 02… via a CSS counter) on a
 * 56px / 1fr / 36px grid, a circular deep-teal toggle whose plus
 * collapses into a minus, and the open row lifted onto a soft mist
 * panel with one gold dot at its left edge. Answers animate open with
 * the grid-template-rows 0fr → 1fr technique. One row open at a time;
 * the first row starts open on desktop only.
 */
export default function FaqList({ faqs }: { faqs: Faq[] }) {
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    if (window.matchMedia("(min-width: 1024px)").matches) {
      setOpen(0);
    }
  }, []);

  return (
    <div className="faq-list" data-reveal-group>
      {faqs.map((faq, index) => (
        <article
          className={open === index ? "faq-item open" : "faq-item"}
          key={faq.id || faq.question}
          data-reveal
        >
          <button
            type="button"
            id={`faq-button-${index}`}
            aria-expanded={open === index}
            aria-controls={`faq-answer-${index}`}
            onClick={() => setOpen(open === index ? null : index)}
          >
            <span className="faq-num" aria-hidden="true" />
            <span className="faq-q">{faq.question}</span>
            <span className="faq-toggle" aria-hidden="true" />
          </button>
          <div
            className="faq-answer"
            id={`faq-answer-${index}`}
            role="region"
            aria-labelledby={`faq-button-${index}`}
          >
            <div className="faq-answer-inner">
              <p>{faq.answer}</p>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
