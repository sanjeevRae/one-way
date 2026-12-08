import { NextResponse } from "next/server";
import {
  getContentStore,
  getBackendInfo,
  saveContentStore,
  ContentUnavailableError,
} from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { csrfRejection } from "@/lib/csrf";
import { ValidationError } from "@/lib/site";
import type { SiteContent } from "@/lib/content";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  // Only an authenticated admin can read the full content store.
  // (The public site reads the store directly in server components;
  // the only client caller of this endpoint is the admin panel.)
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const content = await getContentStore();
    const backend = await getBackendInfo();
    return NextResponse.json({ ...content, _backend: backend });
  } catch (error) {
    console.error("[api/content] GET failed:", error);
    if (error instanceof ContentUnavailableError) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Load failed" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  // Only an authenticated admin can write content.

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  // Same-origin check on the write (audit F8).
  const rejected = csrfRejection(request);
  if (rejected) return rejected;

  try {
    const body = (await request.json()) as SiteContent;
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { ok: false, error: "Invalid payload" },
        { status: 400 }
      );
    }

    await saveContentStore(body);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof ContentUnavailableError) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 503 }
      );
    }
    if (error instanceof ValidationError) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 400 }
      );
    }
    console.error("[api/content] PUT failed:", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Save failed" },
      { status: 500 }
    );
  }
}