/**
 * Server-only authentication helpers.
 *
 * Passwords are hashed with scrypt (Node's built-in crypto — no deps).
 * Sessions use an HMAC-signed HttpOnly cookie.
 * All DB lookups use parameterized queries (SQL-injection safe).
 */

import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { getSessionVersion } from "./sessionVersion";

export const SESSION_COOKIE = "oneway_admin_session";
const SESSION_TTL_MS = 60 * 60 * 1000; // 1 hour

/**
 * Minimum acceptable AUTH_SECRET length (CMS Phase 5B, audit F5).
 * Below this the secret is treated as NOT configured: login refuses to
 * sign tokens and previously issued tokens stop verifying, so a weak or
 * missing secret fails closed instead of leaving sessions forgeable.
 */
export const MIN_AUTH_SECRET_LENGTH = 32;

/** Long secret used to sign session cookies. Store in .env as AUTH_SECRET. */
function getSecret(): string {
  return process.env.AUTH_SECRET || "";
}

/** True only when AUTH_SECRET is set and meets the minimum length. */
export function authSecretReady(): boolean {
  return getSecret().length >= MIN_AUTH_SECRET_LENGTH;
}

/* ------------------------------------------------------------------ */
/* Password hashing (scrypt)                                          */
/* ------------------------------------------------------------------ */

const SCRYPT_OPTS = { N: 16384, r: 8, p: 1 };
const KEYLEN = 32;
const HASH_PREFIX = "scrypt$";

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, KEYLEN, SCRYPT_OPTS).toString("hex");
  return `${HASH_PREFIX}${salt}$${hash}`;
}

/** Constant-time password check. Returns false for malformed hashes. */
export function verifyPassword(password: string, stored: string): boolean {
  if (typeof stored !== "string" || !stored.startsWith(HASH_PREFIX)) return false;
  const [, salt, expectedHex] = stored.split("$");
  if (!salt || !expectedHex) return false;
  const expected = Buffer.from(expectedHex, "hex");
  const actual = scryptSync(password, salt, KEYLEN, SCRYPT_OPTS);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/* ------------------------------------------------------------------ */
/* Session tokens (HMAC-SHA256 signed payload)                        */
/* ------------------------------------------------------------------ */

function sign(value: string): string {
  const mac = createHmac("sha256", getSecret());
  mac.update(value);
  return mac.digest().toString("hex");
}

/**
 * Returns `base64url(payload).hex-signature` where the payload is
 * `username:expiry:sessionVersion`. The version ties the token to the
 * stored session version (see sessionVersion.ts): after a logout bumps
 * the stored version, every token issued before it stops verifying.
 */
export function createSessionToken(username: string, sessionVersion: number): string {
  const payload = Buffer.from(
    `${username}:${Date.now() + SESSION_TTL_MS}:${sessionVersion}`,
    "utf-8"
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export interface VerifiedSession {
  username: string;
  sessionVersion: number;
}

/**
 * Verifies the signature and expiry and returns the session claims, or
 * null. Fails closed when AUTH_SECRET is missing or below the minimum
 * length. Tokens in the pre-5B two-field format carry no version and
 * are rejected, so admins sign in once more after this deploy.
 */
export function verifySessionToken(token: string): VerifiedSession | null {
  if (!token || !authSecretReady()) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;

  const expected = sign(payload);
  const expectedBuf = Buffer.from(expected, "hex");
  const actualBuf = Buffer.from(sig, "hex");
  if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
    return null;
  }

  const decoded = Buffer.from(payload, "base64url").toString("utf-8");
  const parts = decoded.split(":");
  if (parts.length < 3) return null;
  const versionPart = parts.pop() as string;
  const expiryPart = parts.pop() as string;
  const username = parts.join(":");
  const expiry = Number(expiryPart);
  const sessionVersion = Number(versionPart);
  if (!username || !expiry || Date.now() >= expiry) return null;
  if (!Number.isInteger(sessionVersion) || sessionVersion < 0) return null;
  return { username, sessionVersion };
}

/** Reads & verifies the session cookie for the current request. Server-only. */
export async function getSessionUser(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value || "";
  const verified = verifySessionToken(token);
  if (!verified) return null;
  // The token must still match the stored session version: a logout
  // bumps the stored version and retires every earlier token.
  const currentVersion = await getSessionVersion();
  if (verified.sessionVersion !== currentVersion) return null;
  return verified.username;
}
