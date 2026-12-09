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
 * the help circle. The wider set below the original five is reachable
 * only by an explicit pick in the admin; it never affects the
 * position defaults.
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
  // pin: where we are / where you are
  pin: (
    <svg {...ICON_PROPS}>
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  ),
  // money: payments and budgets
  money: (
    <svg {...ICON_PROPS}>
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.6" />
      <path d="M6 12h.01" />
      <path d="M18 12h.01" />
    </svg>
  ),
  // calendar: schedules and deadlines
  calendar: (
    <svg {...ICON_PROPS}>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4" />
      <path d="M8 2v4" />
      <path d="M3 10h18" />
    </svg>
  ),
  // headset: customer support
  headset: (
    <svg {...ICON_PROPS}>
      <path d="M3 11h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5Zm0 0a9 9 0 0 1 18 0m0 0v5a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3Z" />
      <path d="M21 16v2a4 4 0 0 1-4 4h-5" />
    </svg>
  ),
  // phone: call us
  phone: (
    <svg {...ICON_PROPS}>
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z" />
    </svg>
  ),
  // mail: email us
  mail: (
    <svg {...ICON_PROPS}>
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2Z" />
      <path d="m22 6-10 7L2 6" />
    </svg>
  ),
  // chat: messaging and chatbots
  chat: (
    <svg {...ICON_PROPS}>
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
    </svg>
  ),
  // bot: AI assistants
  bot: (
    <svg {...ICON_PROPS}>
      <path d="M12 8V4H8" />
      <rect x="4" y="8" width="16" height="12" rx="2" />
      <path d="M2 14h2" />
      <path d="M20 14h2" />
      <path d="M15 13v2" />
      <path d="M9 13v2" />
    </svg>
  ),
  // monitor: websites on desktop
  monitor: (
    <svg {...ICON_PROPS}>
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8" />
      <path d="M12 17v4" />
    </svg>
  ),
  // smartphone: mobile apps
  smartphone: (
    <svg {...ICON_PROPS}>
      <rect x="5" y="2" width="14" height="20" rx="2" />
      <path d="M12 18h.01" />
    </svg>
  ),
  // mic: voice features
  mic: (
    <svg {...ICON_PROPS}>
      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3Z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <path d="M12 19v4" />
      <path d="M8 23h8" />
    </svg>
  ),
  // brush: design work
  brush: (
    <svg {...ICON_PROPS}>
      <rect x="10" y="2" width="4" height="10" rx="2" />
      <path d="M9 12h6l-.55 4.4c-.28 2-1.1 3.4-2.45 5.1-1.35-1.7-2.17-3.1-2.45-5.1L9 12Z" />
      <path d="M9.35 15h5.3" />
    </svg>
  ),
  // shield: trust and security
  shield: (
    <svg {...ICON_PROPS}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
    </svg>
  ),
  // users: our team / your customers
  users: (
    <svg {...ICON_PROPS}>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  // check: included / done
  check: (
    <svg {...ICON_PROPS}>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  ),
  // star: quality and reviews
  star: (
    <svg {...ICON_PROPS}>
      <path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z" />
    </svg>
  ),
  // rocket: launching and going live
  rocket: (
    <svg {...ICON_PROPS}>
      <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09Z" />
      <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2Z" />
      <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
      <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
    </svg>
  ),
  // code: development
  code: (
    <svg {...ICON_PROPS}>
      <path d="m16 18 6-6-6-6" />
      <path d="m8 6-6 6 6 6" />
    </svg>
  ),
  // briefcase: business and work
  briefcase: (
    <svg {...ICON_PROPS}>
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </svg>
  ),
  // heart: care and support
  heart: (
    <svg {...ICON_PROPS}>
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z" />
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
  "pin",
  "money",
  "calendar",
  "headset",
  "phone",
  "mail",
  "chat",
  "bot",
  "monitor",
  "smartphone",
  "mic",
  "brush",
  "shield",
  "users",
  "check",
  "star",
  "rocket",
  "code",
  "briefcase",
  "heart",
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
