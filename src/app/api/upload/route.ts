import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { csrfRejection } from "@/lib/csrf";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg","image/png","image/webp","image/avif","image/gif"]);
const EXT: Record<string, string> = {
  "image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/avif":"avif","image/gif":"gif",
};

/**
 * Derives the real image type from the file's leading bytes (audit F3).
 * The declared MIME type alone is attacker-controlled — a non-image
 * payload labelled image/png used to be stored and served as .png.
 * Returns the MIME type the bytes actually are, or null when the
 * signature matches none of the accepted formats.
 */
function sniffImageType(buf: Buffer): string | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buf.length >= 8 &&
    buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return "image/png";
  }
  if (buf.length >= 6) {
    const sig = buf.subarray(0, 6).toString("ascii");
    if (sig === "GIF87a" || sig === "GIF89a") return "image/gif";
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  if (buf.length >= 12 && buf.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buf.subarray(8, 12).toString("ascii");
    if (brand === "avif" || brand === "avis") return "image/avif";
  }
  return null;
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok:false, error:"Unauthorized" }, { status:401 });
  // Same-origin check on the write (audit F8).
  const rejected = csrfRejection(request);
  if (rejected) return rejected;
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ ok:false, error:"No file" }, { status:400 });
    if (!ALLOWED.has(file.type)) return NextResponse.json({ ok:false, error:"Type not allowed" }, { status:400 });
    if (file.size > MAX_BYTES) return NextResponse.json({ ok:false, error:"Too large" }, { status:400 });
    const buffer = Buffer.from(await file.arrayBuffer());
    // The bytes must BE the declared type, not just claim it.
    const sniffed = sniffImageType(buffer);
    if (!sniffed || sniffed !== file.type) {
      return NextResponse.json({ ok:false, error:"File content does not match its type" }, { status:400 });
    }
    const ext = EXT[sniffed];
    const base = (file.name || "image").replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9-]+/g,"-").replace(/-+/g,"-").replace(/^-+|-+$/g,"").slice(0,40) || "image";
    const fileName = `${Date.now()}-${base}.${ext}`;
    const dir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, fileName), buffer);
    return NextResponse.json({ ok:true, path:`/uploads/${fileName}` });
  } catch (e) {
    console.error("[api/upload] failed:", e);
    return NextResponse.json({ ok:false, error:(e as Error).message }, { status:500 });
  }
}
