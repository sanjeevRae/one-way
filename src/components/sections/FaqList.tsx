"use client";

import { useEffect, useState } from "react";
import type { Faq } from "@/lib/content";

/**
 * FAQ accordion, V6: editorial hairline rows — no numbers, no cards,
 * no circled toggle. A bare chevron rotates on open; the open row sits
 * on a flat whisper tint with a 3px gold bar at its left edge.
 * Answers animate open with the grid-template-rows 0fr → 1fr
 * technique. One row open at a time; the first row starts open on
 * desktop only.
 */
export default function FaqList({ faqs }: { faqs: Faq[] }) {
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    if (window.matchMedia("(min-width: 1024px)").matches) {
      setOpen(0);
    }
  }, []);

  return (
    <div className="faq-list">
      {faqs.map((faq, index) => (
        <article
          className={open === index ? "faq-item open" : "faq-item"}
          key={faq.id || faq.question}
        >
          <h3 className="faq-heading">
            <button
              type="button"
              id={`faq-button-${index}`}
              aria-expanded={open === index}
              aria-controls={`faq-answer-${index}`}
              onClick={() => setOpen(open === index ? null : index)}
            >
              <span className="faq-q">{faq.question}</span>
              <svg
                className="faq-chevron"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                focusable="false"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
          </h3>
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
