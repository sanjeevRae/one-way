"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Enter-only page fade for the public routes (premium polish): on a
 * route change the incoming page settles in with a short opacity +
 * 8px rise (see .ow-page-fade in globals.css). Enter-only, so back
 * and forward feel instant; the header and footer live in the layout
 * and never move. The animation is suppressed while a locale switch
 * is in flight (html[data-locale-switching]) and under
 * prefers-reduced-motion. Keyed by pathname so each navigation
 * remounts and replays exactly once.
 */
export default function PublicTemplate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div key={pathname} className="ow-page-fade">
      {children}
    </div>
  );
}
