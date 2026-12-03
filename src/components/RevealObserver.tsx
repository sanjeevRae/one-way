"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * AOS-style scroll reveal, dependency-free (V4.1): every element with
 * a `data-reveal` attribute starts hidden (only when the inline
 * `reveal-ready` class is on <html>, so no-JS visitors see everything)
 * and is revealed ONCE — opacity + a small rise — when it enters the
 * viewport. Re-runs on client-side navigations so pages reached via
 * the router get their observer too. Reduced-motion visitors get the
 * content immediately via the CSS guard.
 */
export default function RevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    const els = Array.from(
      document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-revealed)")
    );
    if (els.length === 0) return;
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-revealed"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -48px 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);

  return null;
}
