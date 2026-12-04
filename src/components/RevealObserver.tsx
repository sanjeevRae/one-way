"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * AOS-style scroll reveal, dependency-free: every element with a
 * `data-reveal` attribute starts hidden (only when the inline
 * `reveal-ready` class is on <html>, so no-JS visitors see everything)
 * and is revealed ONCE — opacity + a small rise — as it approaches the
 * viewport (threshold 0.05 plus a bottom rootMargin pre-trigger, 80px
 * on desktop / 64px on mobile, so the motion is already flowing when
 * the element arrives). Re-runs on client-side navigations so pages
 * reached via the router get their observer too. Reduced-motion
 * visitors get the content immediately via the CSS guard.
 *
 * The same observer also plays the chat-panel message sequence: a
 * `[data-chat-seq]` panel gets `.is-playing` when it enters, and its
 * messages step in under the same reveal-ready guard.
 */
export default function RevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    const els = Array.from(
      document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-revealed)")
    );
    const panels = Array.from(
      document.querySelectorAll<HTMLElement>("[data-chat-seq]:not(.is-playing)")
    );
    if (els.length === 0 && panels.length === 0) return;
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-revealed"));
      panels.forEach((el) => el.classList.add("is-playing"));
      return;
    }
    const rootMargin = window.matchMedia("(max-width: 767px)").matches
      ? "0px 0px 64px 0px"
      : "0px 0px 80px 0px";
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const target = entry.target as HTMLElement;
          if (target.hasAttribute("data-chat-seq")) {
            target.classList.add("is-playing");
          } else {
            target.classList.add("is-revealed");
          }
          io.unobserve(target);
        }
      },
      { threshold: 0.05, rootMargin }
    );
    els.forEach((el) => io.observe(el));
    panels.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);

  return null;
}
