/**
 * Server-only session-version store (CMS Phase 5B, audit F6).
 *
 * Session tokens are stateless HMAC tokens, so on their own a copied
 * token stays valid until expiry even after the admin logs out. To make
 * logout real, every issued token embeds the current session version,
 * stored as the `session_version` row in site_settings. Logout bumps
 * the stored version, which instantly invalidates every token issued
 * before it (single-admin site: there is exactly one version counter).
 *
 * The value is cached in-process for a few seconds so session checks
 * stay cheap; a bump updates the cache synchronously, so in the normal
 * single-process deployment invalidation is immediate. The counter is
 * created lazily by the first bump — no migration is needed, the
 * site_settings table has existed since the first schema.
 */

const SETTINGS_KEY = "session_version";
const CACHE_TTL_MS = 5_000;

let _pool: any = null;
let _cache: { value: number; at: number } | null = null;

function getPool(): any | null {
  if (_pool) return _pool;

  // Mirrors src/lib/db.ts: a DATABASE_URL, when present, is not used by
  // this codebase — the individual DATABASE_* variables are.
  if (process.env.DATABASE_URL) return null;
  const host = process.env.DATABASE_HOST;
  const user = process.env.DATABASE_USER;
  if (!host || !user) return null;

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mysql = require("mysql2/promise");
    _pool = mysql.createPool({
      host,
      user,
      password: process.env.DATABASE_PASSWORD || "",
      database: process.env.DATABASE_NAME || "oneway_nepal",
      port: process.env.DATABASE_PORT ? Number(process.env.DATABASE_PORT) : 3306,
      waitForConnections: true,
      connectionLimit: 2,
      queueLimit: 0,
    });
    return _pool;
  } catch (error) {
    console.error("[sessionVersion] Failed to create MySQL pool:", error);
    return null;
  }
}

/** Current session version. A missing row (nobody has logged out yet) is 0. */
export async function getSessionVersion(): Promise<number> {
  const now = Date.now();
  if (_cache && now - _cache.at < CACHE_TTL_MS) return _cache.value;

  const pool = getPool();
  if (!pool) return _cache?.value ?? 0;

  try {
    const [rows] = await pool.query(
      "SELECT `value` FROM site_settings WHERE `key` = ? LIMIT 1",
      [SETTINGS_KEY]
    );
    const raw = Array.isArray(rows) && rows[0] ? String(rows[0].value ?? "") : "";
    const parsed = Number.parseInt(raw, 10);
    const value = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    _cache = { value, at: now };
    return value;
  } catch (error) {
    console.error("[sessionVersion] Read failed:", error);
    return _cache?.value ?? 0;
  }
}

/**
 * Increments the stored session version and returns the new value.
 * Every token issued before this call stops verifying.
 */
export async function bumpSessionVersion(): Promise<number> {
  const pool = getPool();
  if (!pool) {
    const next = (_cache?.value ?? 0) + 1;
    _cache = { value: next, at: Date.now() };
    return next;
  }

  try {
    await pool.query(
      "INSERT INTO site_settings (`key`, `value`) VALUES (?, '1') " +
        "ON DUPLICATE KEY UPDATE `value` = CAST(CAST(`value` AS UNSIGNED) + 1 AS CHAR)",
      [SETTINGS_KEY]
    );
    // Re-read through a fresh query (not the cache) to learn the new value.
    const [rows] = await pool.query(
      "SELECT `value` FROM site_settings WHERE `key` = ? LIMIT 1",
      [SETTINGS_KEY]
    );
    const raw = Array.isArray(rows) && rows[0] ? String(rows[0].value ?? "") : "";
    const parsed = Number.parseInt(raw, 10);
    const value = Number.isFinite(parsed) && parsed > 0 ? parsed : (_cache?.value ?? 0) + 1;
    _cache = { value, at: Date.now() };
    return value;
  } catch (error) {
    console.error("[sessionVersion] Bump failed:", error);
    const next = (_cache?.value ?? 0) + 1;
    _cache = { value: next, at: Date.now() };
    return next;
  }
}
