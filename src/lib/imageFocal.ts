/**
 * Image focal points: which part of a cover-cropped image stays
 * visible. One setting per image PATH (image_focal table), so the
 * choice follows the image wherever it is used. x/y are percentages
 * (0-100) fed straight to CSS object-position.
 *
 * Like i18n.ts / serviceImages.ts this is a synchronous registry:
 * primeContent() copies the loaded store's map in before render, and
 * the admin preview primes from its draft store, so preview and
 * public pages resolve identically. No entry = no inline style, so
 * the stylesheet's own object-position (centre, or the hardcoded
 * per-slot focals) keeps applying exactly as before.
 */

export interface ImageFocalPoint {
  x: number;
  y: number;
}

export type ImageFocalMap = Record<string, ImageFocalPoint>;

let registry: ImageFocalMap = {};

export function setImageFocal(map: ImageFocalMap | null | undefined): void {
  registry = normalizeImageFocal(map);
}

function clampPercent(value: unknown): number | null {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.min(100, Math.max(0, Math.round(n * 10) / 10));
}

/** Keeps only well-formed entries: non-empty path, x/y within 0-100. */
export function normalizeImageFocal(value: unknown): ImageFocalMap {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const clean: ImageFocalMap = {};
  for (const [path, point] of Object.entries(value as Record<string, unknown>)) {
    if (!path || !point || typeof point !== "object") continue;
    const x = clampPercent((point as { x?: unknown }).x);
    const y = clampPercent((point as { y?: unknown }).y);
    if (x === null || y === null) continue;
    clean[path] = { x, y };
  }
  return clean;
}

/** "35% 20%" for a stored focal point, undefined when unset. */
export function focalPosition(src: string | null | undefined): string | undefined {
  if (!src) return undefined;
  const point = registry[src.trim()];
  return point ? `${point.x}% ${point.y}%` : undefined;
}

/** Inline style for a cover-cropped img, undefined when unset so the
 *  stylesheet default (incl. hardcoded slot focals) still applies. */
export function focalStyle(
  src: string | null | undefined
): { objectPosition: string } | undefined {
  const position = focalPosition(src);
  return position ? { objectPosition: position } : undefined;
}
