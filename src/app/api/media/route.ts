import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * The media library behind the admin image picker: every image the
 * site can already serve, from the two collections the picker is
 * allowed to see — runtime uploads (public/uploads, served from disk
 * by server.js) and the shipped site assets (public/images/site).
 * Session-gated like every other admin endpoint: the library reveals
 * the server's file names, so it is never public.
 *
 * Returns the exact path strings the image fields store, so picking a
 * tile writes a value the site renders unchanged.
 */

const IMAGE_EXTS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".avif",
  ".svg",
]);

export interface MediaImage {
  /** The stored value the field receives, e.g. "/uploads/123-photo.webp". */
  path: string;
  name: string;
  source: "uploads" | "site";
  sizeBytes: number;
  mtime: string;
}

const MAX_DEPTH = 3;

async function collect(
  rootDir: string,
  urlPrefix: string,
  source: MediaImage["source"],
  out: MediaImage[],
  depth = 0
): Promise<void> {
  let entries;
  try {
    entries = await fs.readdir(rootDir, { withFileTypes: true });
  } catch {
    return; // A missing collection is an empty collection, not an error.
  }
  const rootReal = await fs.realpath(rootDir).catch(() => rootDir);
  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(rootDir, entry.name);
    if (entry.isDirectory()) {
      if (depth < MAX_DEPTH) {
        await collect(full, `${urlPrefix}/${entry.name}`, source, out, depth + 1);
      }
      continue;
    }
    if (!entry.isFile()) continue;
    if (!IMAGE_EXTS.has(path.extname(entry.name).toLowerCase())) continue;
    // Never let a symlink point the listing outside its collection.
    const real = await fs.realpath(full).catch(() => full);
    if (!real.startsWith(rootReal + path.sep)) continue;
    const stat = await fs.stat(full).catch(() => null);
    if (!stat) continue;
    out.push({
      path: `${urlPrefix}/${entry.name}`,
      name: entry.name,
      source,
      sizeBytes: stat.size,
      mtime: stat.mtime.toISOString(),
    });
  }
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  const cwd = process.cwd();
  const uploads: MediaImage[] = [];
  await collect(path.join(cwd, "public", "uploads"), "/uploads", "uploads", uploads);
  const site: MediaImage[] = [];
  await collect(
    path.join(cwd, "public", "images", "site"),
    "/images/site",
    "site",
    site
  );

  // Uploads newest first (the admin's own recent picks on top), the
  // shipped assets alphabetical so they scan predictably.
  uploads.sort((a, b) => (a.mtime < b.mtime ? 1 : -1));
  site.sort((a, b) => a.name.localeCompare(b.name));

  return NextResponse.json({ ok: true, images: [...uploads, ...site] });
}
