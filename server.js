try {
  if (typeof process.loadEnvFile === "function") {
    process.loadEnvFile();
  }
} catch (error) {
  console.error("Could not load .env:", error);
}

const { createServer } = require("http");
const fs = require("fs");
const net = require("net");
const os = require("os");
const path = require("path");
const next = require("next");

const port = parseInt(process.env.PORT || "3000", 10);

console.log("Database:", process.env.DATABASE_NAME);
console.log("Database user:", process.env.DATABASE_USER);
console.log("Database password:", process.env.DATABASE_PASSWORD ? "SET" : "NOT SET");

/* ------------------------------------------------------------------ */
/* Content availability gate (CMS Phase 5A).                           */
/*                                                                     */
/* The database is the ONLY content source — there is no file          */
/* fallback. When this process has never loaded the content store      */
/* and the database is unreachable, a page render would fail deep      */
/* inside Next (which cannot turn a document render into a 503), so    */
/* page documents are gated here instead:                              */
/*                                                                     */
/*  - src/lib/db.ts writes a heartbeat file on every successful        */
/*    content load/save, stamped with this process's pid. A warm       */
/*    heartbeat means the in-memory cache can serve (degraded mode     */
/*    included), so requests pass.                                     */
/*  - Without a warm heartbeat, the database TCP endpoint is probed    */
/*    (result cached ~2s). Reachable → pass (the render loads and      */
/*    warms the cache); unreachable → a clean, content-free 503.       */
/*                                                                     */
/* API routes, /admin, static assets and files are NOT gated: the      */
/* API maps store failures to a real 503 itself, and the admin         */
/* login must stay reachable so the operator can see the problem.      */
/* CONTENT_HEALTH_FILE here must match src/lib/db.ts exactly.          */
/* ------------------------------------------------------------------ */

const CONTENT_HEALTH_FILE = path.join(os.tmpdir(), "oneway-content-health.json");

if (!process.env.DATABASE_HOST || !process.env.DATABASE_USER) {
  console.error(
    "[server] FATAL: DATABASE_HOST / DATABASE_USER are not set. " +
      "The database is the only content source and there is no file fallback — " +
      "public pages will answer 503 until the database is configured."
  );
}

function heartbeatWarm() {
  try {
    const data = JSON.parse(fs.readFileSync(CONTENT_HEALTH_FILE, "utf8"));
    return Boolean(data) && data.pid === process.pid;
  } catch {
    return false;
  }
}

let tcpCache = { at: 0, ok: false };

function dbReachable() {
  return new Promise((resolve) => {
    const now = Date.now();
    if (now - tcpCache.at < 2000) {
      resolve(tcpCache.ok);
      return;
    }
    const host = process.env.DATABASE_HOST;
    if (!host) {
      tcpCache = { at: now, ok: false };
      resolve(false);
      return;
    }
    const dbPort = parseInt(process.env.DATABASE_PORT || "3306", 10);
    const socket = net.connect({ host, port: dbPort });
    let settled = false;
    const done = (ok) => {
      if (settled) return;
      settled = true;
      tcpCache = { at: Date.now(), ok };
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(700);
    socket.once("connect", () => done(true));
    socket.once("timeout", () => done(false));
    socket.once("error", () => done(false));
  });
}

function isPageDocument(req) {
  if (req.method !== "GET" && req.method !== "HEAD") return false;
  const url = req.url || "/";
  if (
    url.startsWith("/api/") ||
    url.startsWith("/admin") ||
    url.startsWith("/_next") ||
    url.startsWith("/uploads")
  ) {
    return false;
  }
  // Anything with a file extension is an asset, not a page document.
  if (url.includes(".")) return false;
  return true;
}

const UNAVAILABLE_HTML =
  '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
  "<title>Temporarily unavailable</title></head><body>" +
  "<p>This site is temporarily unavailable. Please try again shortly.</p>" +
  "</body></html>";

/* ------------------------------------------------------------------ */
/* Uploads serving.                                                    */
/*                                                                     */
/* The admin upload route writes new files into public/uploads while   */
/* the app is running, but Next's production handler only serves the   */
/* public files it found at startup — a freshly uploaded image 404s    */
/* until the app restarts. So /uploads/* is served straight from disk  */
/* here, read-only and strictly confined to public/uploads: the        */
/* resolved (and real) path must stay inside that directory, anything  */
/* else is refused. Upload-time validation is unchanged; this only     */
/* reads files that are already stored.                                */
/* ------------------------------------------------------------------ */

const UPLOADS_DIR = path.join(__dirname, "public", "uploads");
const UPLOAD_TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
};

function serveUpload(req, res) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  } catch {
    return false;
  }
  if (!pathname.startsWith("/uploads/")) return false;
  const rel = pathname.slice("/uploads/".length);
  if (!rel) return false;

  const refuse = (status, text) => {
    res.writeHead(status, {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
    });
    res.end(text);
    return true;
  };

  const filePath = path.resolve(UPLOADS_DIR, rel);
  if (!filePath.startsWith(UPLOADS_DIR + path.sep)) {
    return refuse(403, "Forbidden");
  }
  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch {
    return false; // Not on disk — let Next answer (404) as before.
  }
  if (!stat.isFile()) return false;
  try {
    // Guard against a symlink inside uploads pointing outside it.
    if (!fs.realpathSync(filePath).startsWith(fs.realpathSync(UPLOADS_DIR) + path.sep)) {
      return refuse(403, "Forbidden");
    }
  } catch {
    return false;
  }

  res.writeHead(200, {
    "Content-Type": UPLOAD_TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream",
    "Content-Length": stat.size,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "public, max-age=31536000, immutable",
  });
  if (req.method === "HEAD") {
    res.end();
    return true;
  }
  fs.createReadStream(filePath).pipe(res);
  return true;
}

const app = next({
  dev: false,
  hostname: "0.0.0.0",
});

const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer(async (req, res) => {
    if ((req.method === "GET" || req.method === "HEAD") && serveUpload(req, res)) {
      return;
    }
    if (isPageDocument(req) && !heartbeatWarm() && !(await dbReachable())) {
      res.writeHead(503, {
        "Content-Type": "text/html; charset=utf-8",
        "Retry-After": "30",
      });
      res.end(UNAVAILABLE_HTML);
      return;
    }
    handle(req, res);
  }).listen(port, "0.0.0.0", () => {
    console.log(`Ready on port ${port}`);
  });
});
