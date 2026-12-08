"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Mobile process hairlines: each `.ow-process-row` gets `.is-reached`
 * ONCE, when it enters the upper ~65% of the viewport (a -35% bottom
 * rootMargin shrinks the observer root to that band), so the teal
 * fill above the step can grow left-to-right. Mirrors
 * RevealObserver's lifecycle (re-runs on client-side navigations).
 * The lines are only rendered below the process mobile breakpoint;
 * under prefers-reduced-motion the CSS draws them fully with no
 * transition, reached or not.
 */
export default function ProcessProgress() {
  const pathname = usePathname();

  useEffect(() => {
    const rows = Array.from(
      document.querySelectorAll<HTMLElement>(".ow-process-row:not(.is-reached)")
    );
    if (rows.length === 0) return;

    if (!("IntersectionObserver" in window)) {
      rows.forEach((row) => row.classList.add("is-reached"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-reached");
          io.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -35% 0px", threshold: 0 }
    );
    rows.forEach((row) => io.observe(row));
    return () => io.disconnect();
  }, [pathname]);

  return null;
}
