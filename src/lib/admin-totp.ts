import crypto from "node:crypto";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const TOTP_STEP_SECONDS = 30;
const TOTP_DIGITS = 6;
const REPLAY_TTL_MS = 90 * 1000;

const usedCodeCache = new Map<string, number>();

/**
 * Decode an RFC 4648 Base32 secret (case-insensitive, ignores spaces/hyphens/=).
 */
export function decodeBase32(input: string): Buffer | null {
  const clean = input
    .toUpperCase()
    .replace(/[\s=-]+/g, "")
    .trim();
  if (!clean) return null;

  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) return null;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return bytes.length > 0 ? Buffer.from(bytes) : null;
}

export function getAdminTotpSecret(): string {
  return (process.env.ADMIN_TOTP_SECRET || "").trim();
}

export function isAdminTotpConfigured(): boolean {
  const decoded = decodeBase32(getAdminTotpSecret());
  return Boolean(decoded && decoded.length >= 10);
}

function generateHotp(secret: Buffer, counter: number): string {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter), 0);

  const hmac = crypto.createHmac("sha1", secret).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const otp = binary % 10 ** TOTP_DIGITS;
  return otp.toString().padStart(TOTP_DIGITS, "0");
}

function pruneUsedCodeCache(now: number) {
  for (const [key, expiresAt] of usedCodeCache.entries()) {
    if (now >= expiresAt) {
      usedCodeCache.delete(key);
    }
  }
}

/**
 * Verify a 6-digit RFC 6238 TOTP code with ±1 time-step drift tolerance
 * and single-use replay prevention within the active window.
 */
export function verifyAdminTotpCode(rawCode: string): boolean {
  const key = decodeBase32(getAdminTotpSecret());
  if (!key || key.length < 10) return false;

  const code = rawCode.replace(/\s+/g, "").trim();
  if (!/^\d{6}$/.test(code)) return false;

  const now = Date.now();
  pruneUsedCodeCache(now);

  const currentStep = Math.floor(now / 1000 / TOTP_STEP_SECONDS);
  const codeBuf = Buffer.from(code, "utf8");

  for (let delta = -1; delta <= 1; delta += 1) {
    const step = currentStep + delta;
    if (step < 0) continue;
    const expected = generateHotp(key, step);
    const expectedBuf = Buffer.from(expected, "utf8");

    if (
      expectedBuf.length === codeBuf.length &&
      crypto.timingSafeEqual(expectedBuf, codeBuf)
    ) {
      const replayKey = `${step}:${code}`;
      if (usedCodeCache.has(replayKey)) {
        return false;
      }
      usedCodeCache.set(replayKey, now + REPLAY_TTL_MS);
      return true;
    }
  }

  return false;
}
