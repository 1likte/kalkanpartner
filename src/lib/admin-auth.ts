import crypto from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "kp_admin_session";
export const DEVICE_COOKIE_NAME = "kp_trusted_device";
const SESSION_DURATION_MS = 12 * 60 * 60 * 1000; // 12 hours
export const DEVICE_DURATION_SECONDS = 90 * 24 * 60 * 60; // 90 days
const PORTAL_GATE_DURATION_MS = 30 * 60 * 1000; // 30 minutes

const RESERVED_ADMIN_SLUGS = new Set([
  "de",
  "tr",
  "en",
  "api",
  "admin",
  "_next",
  "images",
  "brand",
  "legal",
  "robots.txt",
  "sitemap.xml",
]);

/**
 * Resolve optional secret admin URL slug from ADMIN_PATH_SLUG.
 * Must be >= 6 characters of [a-zA-Z0-9_-] and not collide with reserved routes.
 */
export function getAdminPathSlug(): string | null {
  const raw = (process.env.ADMIN_PATH_SLUG || "")
    .trim()
    .replace(/^\/+|\/+$/g, "");
  if (raw.length < 6) return null;
  if (!/^[a-zA-Z0-9_-]+$/.test(raw)) return null;
  if (RESERVED_ADMIN_SLUGS.has(raw.toLowerCase())) return null;
  return raw;
}

/**
 * Create a short-lived signed portal gate token embedded in the login form
 * so direct requests to /api/admin/login without visiting the secret URL fail.
 */
export function createPortalGateToken(secret: string): string {
  const expiresAt = Date.now() + PORTAL_GATE_DURATION_MS;
  const payload = Buffer.from(
    JSON.stringify({ t: "kp-portal", exp: expiresAt }),
    "utf8"
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyPortalGateToken(
  token: string | undefined,
  secret: string
): boolean {
  if (!token || !secret) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  if (!safeCompare(sig, expectedSig)) return false;

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { t?: string; exp?: number };
    return (
      parsed.t === "kp-portal" &&
      typeof parsed.exp === "number" &&
      Date.now() <= parsed.exp
    );
  } catch {
    return false;
  }
}

function sha256Buffer(input: string): Buffer {
  return crypto.createHash("sha256").update(input, "utf8").digest();
}

export function safeCompare(a: string, b: string): boolean {
  const bufA = sha256Buffer(a);
  const bufB = sha256Buffer(b);
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getAdminEnvConfig() {
  const username = process.env.ADMIN_USERNAME || "";
  const password = process.env.ADMIN_PASSWORD || "";
  const secret = process.env.ADMIN_SESSION_SECRET || "";
  const configured =
    username.length > 0 && password.length > 0 && secret.length >= 16;

  return { username, password, secret, configured };
}

export function createSessionToken(username: string, secret: string): string {
  const expiresAt = Date.now() + SESSION_DURATION_MS;
  const payload = Buffer.from(
    JSON.stringify({ u: username, exp: expiresAt }),
    "utf8"
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined,
  expectedUsername: string,
  secret: string
): boolean {
  if (!token || !secret || !expectedUsername) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  if (!safeCompare(sig, expectedSig)) return false;

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { u?: string; exp?: number };

    if (!parsed.u || typeof parsed.exp !== "number") return false;
    if (Date.now() > parsed.exp) return false;
    return safeCompare(parsed.u, expectedUsername);
  } catch {
    return false;
  }
}

export function getDeviceLockKey(): string {
  return (process.env.DEVICE_LOCK_KEY || "").trim();
}

export function isDeviceLockEnabled(): boolean {
  return getDeviceLockKey().length >= 8;
}

function deriveDeviceSigningKey(
  sessionSecret: string,
  deviceLockKey: string
): Buffer {
  return sha256Buffer(`${sessionSecret}:${deviceLockKey}`);
}

export function createTrustedDeviceToken(
  deviceLabel: string,
  sessionSecret: string,
  deviceLockKey: string
): string {
  const expiresAt = Date.now() + DEVICE_DURATION_SECONDS * 1000;
  const payload = Buffer.from(
    JSON.stringify({ d: deviceLabel, exp: expiresAt }),
    "utf8"
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", deriveDeviceSigningKey(sessionSecret, deviceLockKey))
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyTrustedDeviceToken(
  token: string | undefined,
  sessionSecret: string,
  deviceLockKey: string
): { valid: boolean; label?: string } {
  if (!token || !sessionSecret || !deviceLockKey) return { valid: false };
  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false };

  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", deriveDeviceSigningKey(sessionSecret, deviceLockKey))
    .update(payload)
    .digest("base64url");

  if (!safeCompare(sig, expectedSig)) return { valid: false };

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { d?: string; exp?: number };

    if (!parsed.d || typeof parsed.exp !== "number") return { valid: false };
    if (Date.now() > parsed.exp) return { valid: false };
    return { valid: true, label: parsed.d };
  } catch {
    return { valid: false };
  }
}

export async function isCurrentDeviceTrusted(): Promise<{
  trusted: boolean;
  enabled: boolean;
  label?: string;
}> {
  if (!isDeviceLockEnabled()) {
    return { trusted: true, enabled: false };
  }
  const { secret, configured } = getAdminEnvConfig();
  if (!configured) {
    return { trusted: false, enabled: true };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(DEVICE_COOKIE_NAME)?.value;
  const verified = verifyTrustedDeviceToken(token, secret, getDeviceLockKey());
  return {
    trusted: verified.valid,
    enabled: true,
    label: verified.label,
  };
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const { username, secret, configured } = getAdminEnvConfig();
  if (!configured) return false;

  const device = await isCurrentDeviceTrusted();
  if (device.enabled && !device.trusted) {
    return false;
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token, username, secret);
}
