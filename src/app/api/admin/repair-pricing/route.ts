import { NextResponse } from "next/server";
import { ContentUnavailableError, repairPricingSymbols } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { csrfRejection } from "@/lib/csrf";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * POST /api/admin/repair-pricing — one-click repair for the seed-time
 * character damage in pricing plan features ("?" where the canonical
 * seed holds ✅ / ❌). Session-gated and same-origin checked exactly
 * like the other admin writes; the repair itself lives in the db layer
 * (repairPricingSymbols) and only ever rewrites "?" values in plans
 * that still match the canonical seed structure.
 */
export async function POST(request: Request) {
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
    const summary = await repairPricingSymbols();
    return NextResponse.json({ ok: true, ...summary });
  } catch (error) {
    if (error instanceof ContentUnavailableError) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 503 }
      );
    }
    console.error("[api/admin/repair-pricing] POST failed:", error);
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Repair failed",
      },
      { status: 500 }
    );
  }
}
