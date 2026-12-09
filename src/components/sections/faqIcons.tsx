import type { ReactNode } from "react";

/**
 * The FAQ icon set, shared by the public grid (FaqList), the homepage
 * teaser (via FaqList), the admin preview and the admin icon picker.
 *
 * Each glyph has a stable string name; a FAQ stores one of these names
 * in its `icon` field. An empty or unknown name means "default": the
 * icon is picked BY POSITION (the CMS order is curated — layers for
 * what we build, a clock for timing, a price tag for cost, a globe for
 * working abroad), and anything past the position list falls back to
 * the help circle.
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

export const FAQ_ICONS: Record<string, ReactNode> = {
  // layers: what we create
  layers: (
    <svg {...ICON_PROPS}>
      <path d="m12 3 9 5-9 5-9-5 9-5Z" />
      <path d="m3 13 9 5 9-5" />
    </svg>
  ),
  // clock: how long it takes
  clock: (
    <svg {...ICON_PROPS}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  ),
  // tag: what it costs
  tag: (
    <svg {...ICON_PROPS}>
      <path d="M20.59 13.41 12 2H2v10l8.59 8.59a2 2 0 0 0 2.82 0l7.18-7.18a2 2 0 0 0 0-2.82Z" />
      <path d="M7 7h.01" />
    </svg>
  ),
  // globe: clients outside Nepal
  globe: (
    <svg {...ICON_PROPS}>
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z" />
    </svg>
  ),
  // help: anything further (also the fallback glyph)
  help: (
    <svg {...ICON_PROPS}>
      <circle cx="12" cy="12" r="10" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <path d="M12 17h.01" />
    </svg>
  ),
};

/** Every pickable icon name, in picker order. */
export const FAQ_ICON_NAMES: string[] = [
  "layers",
  "clock",
  "tag",
  "globe",
  "help",
];

/** The position-based defaults, in order. */
const POSITION_ICON_NAMES: string[] = ["layers", "clock", "tag", "globe"];

export const FAQ_FALLBACK_ICON: ReactNode = FAQ_ICONS.help;

/**
 * The icon a FAQ renders with: its own stored pick when the name is in
 * the registry, otherwise the position default, otherwise the help
 * circle.
 */
export function resolveFaqIcon(
  icon: string | undefined | null,
  index: number
): ReactNode {
  if (icon && FAQ_ICONS[icon]) return FAQ_ICONS[icon];
  return FAQ_ICONS[POSITION_ICON_NAMES[index]] ?? FAQ_FALLBACK_ICON;
}
