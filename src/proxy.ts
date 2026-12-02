import { NextResponse, type NextRequest } from "next/server";

/**
 * Locale header for the public site (Slice D).
 *
 * The root layout must render <html lang> on the server, but the locale
 * lives in the URL (/en prefix). This proxy stamps an `x-locale`
 * request header from the path so the layout — and the shared Footer —
 * can read it via headers(). It runs ONLY for public page paths: admin,
 * API, uploads and static assets are excluded by the matcher below, so
 * nothing about how those are served changes.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const locale =
    pathname === "/en" || pathname.startsWith("/en/") ? "en" : "pt";

  const headers = new Headers(request.headers);
  headers.set("x-locale", locale);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: [
    // Everything except: /admin, /api, /uploads, Next internals, the
    // favicon, and any path containing a dot (public-dir files such as
    // /icon.png, /fonts/*.ttf, screenshots).
    "/((?!admin|api|uploads|_next/static|_next/image|favicon.ico|.*\\..*).*)",
  ],
};
