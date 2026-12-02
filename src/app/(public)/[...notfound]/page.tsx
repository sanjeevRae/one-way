import { notFound } from "next/navigation";

/**
 * Catch-all for otherwise-unmatched public URLs. A route group's
 * not-found.tsx only handles notFound() calls from inside the group;
 * this catch-all routes stray paths (typos, dead links) into it, so
 * they render the localized 404 with the site chrome instead of the
 * framework default. Real routes — /admin, /api, files — always win
 * over a catch-all.
 */
export default function CatchAllPage() {
  notFound();
}
