import { NextResponse } from "next/server";
import { getSessionUser, SESSION_COOKIE } from "@/lib/auth";
import { csrfRejection } from "@/lib/csrf";
import { bumpSessionVersion } from "@/lib/sessionVersion";

export const runtime = "nodejs";

export async function POST(request: Request) {
  // Logout changes server state now (it retires every issued token), so
  // it gets the same same-origin check as the other admin writes —
  // otherwise a cross-site form could force-logout the admin at will.
  const rejected = csrfRejection(request);
  if (rejected) return rejected;

  // Bump the stored session version so the token being logged out (and
  // any copy of it) stops verifying immediately, instead of staying
  // valid until its expiry (audit F6). Only a genuinely signed-in
  // request may bump it — an unauthenticated caller must not be able to
  // log the admin out by spamming this route.
  const user = await getSessionUser();
  if (user) {
    await bumpSessionVersion();
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
