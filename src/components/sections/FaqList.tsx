"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import type { Faq } from "@/lib/content";

/**
 * FAQ accordion reusing the site's long-standing .faq-list / .faq-item /
 * .faq-answer styles (the same rendering the old homepage used).
 */
export default function FaqList({ faqs }: { faqs: Faq[] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="faq-list">
      {faqs.map((faq, index) => (
        <article
          className={open === index ? "faq-item open" : "faq-item"}
          key={faq.id || faq.question}
        >
          <button
            type="button"
            id={`faq-button-${index}`}
            aria-expanded={open === index}
            aria-controls={`faq-answer-${index}`}
            onClick={() => setOpen(open === index ? null : index)}
          >
            <span>{faq.question}</span>
            {open === index ? <X size={16} /> : <Plus size={16} />}
          </button>
          <div
            className="faq-answer"
            id={`faq-answer-${index}`}
            role="region"
            aria-labelledby={`faq-button-${index}`}
          >
            <p>{faq.answer}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
