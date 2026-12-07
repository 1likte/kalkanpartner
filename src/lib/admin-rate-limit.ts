interface AttemptRecord {
  count: number;
  blockedUntil: number;
  lastAttemptAt: number;
}

const BAN_DECAY_MS = 24 * 60 * 60 * 1000; // 24 hours
const failedAttempts = new Map<string, AttemptRecord>();

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "local";
}

function getBanDurationMs(attemptCount: number): number {
  if (attemptCount >= 7) return 24 * 60 * 60 * 1000; // 24 hours
  if (attemptCount >= 5) return 2 * 60 * 60 * 1000; // 2 hours
  if (attemptCount >= 3) return 15 * 60 * 1000; // 15 minutes
  return 0;
}

function pruneStaleAttempts(now: number) {
  if (failedAttempts.size <= 500) return;
  for (const [ip, rec] of failedAttempts.entries()) {
    if (now >= rec.blockedUntil && now - rec.lastAttemptAt > BAN_DECAY_MS) {
      failedAttempts.delete(ip);
    }
  }
}

export function checkIpBan(
  ip: string,
  now = Date.now()
): { blocked: boolean; retryAfterSec: number; remainingMins: number } {
  pruneStaleAttempts(now);
  const record = failedAttempts.get(ip);
  if (!record || now >= record.blockedUntil) {
    return { blocked: false, retryAfterSec: 0, remainingMins: 0 };
  }

  const retryAfterSec = Math.max(
    1,
    Math.ceil((record.blockedUntil - now) / 1000)
  );
  const remainingMins = Math.max(1, Math.ceil(retryAfterSec / 60));
  return { blocked: true, retryAfterSec, remainingMins };
}

export function recordFailedAttempt(
  ip: string,
  now = Date.now()
): { banned: boolean; retryAfterSec: number; remainingMins: number } {
  const record = failedAttempts.get(ip);
  const baseCount =
    record && now - record.lastAttemptAt <= BAN_DECAY_MS ? record.count : 0;
  const nextCount = baseCount + 1;
  const banDurationMs = getBanDurationMs(nextCount);
  const blockedUntil = banDurationMs > 0 ? now + banDurationMs : 0;

  failedAttempts.set(ip, {
    count: nextCount,
    blockedUntil,
    lastAttemptAt: now,
  });

  if (banDurationMs <= 0) {
    return { banned: false, retryAfterSec: 0, remainingMins: 0 };
  }

  const retryAfterSec = Math.ceil(banDurationMs / 1000);
  const remainingMins = Math.max(1, Math.ceil(retryAfterSec / 60));
  return { banned: true, retryAfterSec, remainingMins };
}

export function clearFailedAttempts(ip: string): void {
  failedAttempts.delete(ip);
}
