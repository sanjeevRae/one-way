"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Scroll-spy for the sticky-split sections (WebX-style structure,
 * dependency-free): ONE IntersectionObserver with a band near the
 * middle of the viewport watches every `[data-spy]` section. When a
 * section crosses the band it becomes "current":
 *
 * - every `[data-spy-target="<id>"]` link (the services index) gets
 *   the `is-active` class, and the others lose it;
 * - every `[data-spy-number]` display (the process big step number)
 *   is set to the section's `data-spy-num` text.
 *
 * When NO section is in the band (gaps between sections) the last
 * state is kept — the active item is never cleared. Re-runs on
 * client-side navigations like RevealObserver. With no JS (or no
 * IntersectionObserver) everything stays static and readable: index
 * links are plain anchors and the number shows its server-rendered
 * initial value.
 */
export default function ScrollSpy() {
  const pathname = usePathname();

  useEffect(() => {
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>("[data-spy]")
    );
    if (sections.length === 0) return;
    if (!("IntersectionObserver" in window)) return;

    const activate = (section: HTMLElement) => {
      const id = section.getAttribute("data-spy");
      if (id) {
        document
          .querySelectorAll<HTMLElement>("[data-spy-target]")
          .forEach((link) => {
            link.classList.toggle(
              "is-active",
              link.getAttribute("data-spy-target") === id
            );
          });
      }
      const num = section.getAttribute("data-spy-num");
      if (num) {
        document
          .querySelectorAll<HTMLElement>("[data-spy-number]")
          .forEach((display) => {
            display.textContent = num;
          });
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            activate(entry.target as HTMLElement);
          }
        }
      },
      { rootMargin: "-40% 0px -55% 0px", threshold: 0 }
    );
    sections.forEach((section) => io.observe(section));
    return () => io.disconnect();
  }, [pathname]);

  return null;
}
