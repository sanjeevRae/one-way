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
import {
  completeWithTranslations,
  countTranslationPending,
  type Lang,
} from "@/lib/translate";
import { loadContentStoreFresh } from "@/lib/db";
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
    const translationPending = await countTranslationPending();
    return NextResponse.json({
      ...content,
      _backend: backend,
      _translationPending: translationPending,
    });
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
    const raw = (await request.json()) as SiteContent & {
      writingLanguage?: string;
    };
    if (!raw || typeof raw !== "object") {
      return NextResponse.json(
        { ok: false, error: "Invalid payload" },
        { status: 400 }
      );
    }

    // Phase 3: the panel sends its writing language as save metadata.
    // It steers the auto-translate completion only and is stripped
    // before the store is written — the stored shape is unchanged.
    const writingLanguage: Lang = raw.writingLanguage === "en" ? "en" : "pt";
    const { writingLanguage: _writingLanguage, ...body } = raw;
    const payload = body as SiteContent;

    // Auto-translate completion: diff against the store as it exists
    // in the database right now, fill the other language side of
    // every changed pair, then hand the completed payload to the
    // untouched save path. Translation can never fail the save.
    let translatedCount = 0;
    let pendingCount = 0;
    let skippedCount = 0;
    try {
      const prev = await loadContentStoreFresh();
      const summary = await completeWithTranslations(
        payload,
        prev,
        writingLanguage
      );
      translatedCount = summary.translatedCount;
      pendingCount = summary.pendingCount;
      skippedCount = summary.skippedCount;
    } catch (error) {
      console.error(
        "[api/content] translation completion failed; saving as submitted:",
        error
      );
    }

    await saveContentStore(payload);
    return NextResponse.json({ ok: true, translatedCount, pendingCount, skippedCount });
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