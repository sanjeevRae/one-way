/**
 * Same-origin check for state-changing API routes (CMS Phase 5B, F8).
 *
 * The session cookie is SameSite=Lax, which already stops cross-site
 * POSTs from carrying the cookie in modern browsers. This is the
 * explicit second barrier the audit asked for: when a browser sends an
 * Origin header (every cross-site fetch/form POST does), it must name
 * this site's own host; Referer is the fallback when Origin is absent.
 *
 * Requests with NEITHER header are non-browser tooling (curl, scripts,
 * server-to-server calls) — browsers cannot suppress both on a
 * state-changing request — so they are allowed through and still face
 * the session check itself. That keeps the operator's scripted access
 * working without weakening the browser case.
 */

import { NextResponse } from "next/server";

function headerHost(value: string | null): string | null {
  if (!value) return null;
  try {
    return new URL(value).host;
  } catch {
    return null;
  }
}

/** True when the request may proceed, false when it must be rejected. */
export function isSameOriginRequest(request: Request): boolean {
  const host = request.headers.get("host");
  if (!host) return false;

  const originHost = headerHost(request.headers.get("origin"));
  if (originHost) return originHost === host;

  const refererHost = headerHost(request.headers.get("referer"));
  if (refererHost) return refererHost === host;

  return true;
}

/** A 403 response when the request is cross-origin, otherwise null. */
export function csrfRejection(request: Request): NextResponse | null {
  if (isSameOriginRequest(request)) return null;
  return NextResponse.json(
    { ok: false, error: "Cross-origin request rejected" },
    { status: 403 }
  );
}
