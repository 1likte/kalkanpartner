import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  getAdminEnvConfig,
  getAdminPathSlug,
  safeCompare,
  verifyPortalGateToken,
} from "@/lib/admin-auth";
import { isAdminTotpConfigured, verifyAdminTotpCode } from "@/lib/admin-totp";

interface AttemptRecord {
  count: number;
  blockedUntil: number;
  lastAttemptAt: number;
}

const BAN_DECAY_MS = 24 * 60 * 60 * 1000; // 24 hours
const failedAttempts = new Map<string, AttemptRecord>();

function getClientIp(request: Request): string {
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

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) {
        return NextResponse.json(
          { status: "error", message: "Yetkisiz kaynak." },
          { status: 403 }
        );
      }
    } catch {
      return NextResponse.json(
        { status: "error", message: "Yetkisiz kaynak." },
        { status: 403 }
      );
    }
  }

  const { username, password, secret, configured } = getAdminEnvConfig();

  if (!configured) {
    return NextResponse.json(
      {
        status: "not_configured",
        message:
          "Admin ortam değişkenleri (ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_SESSION_SECRET) henüz sunucuda tanımlanmamış.",
      },
      { status: 503 }
    );
  }

  let body: {
    username?: string;
    password?: string;
    totpCode?: string;
    portalToken?: string;
  };
  try {
    body = (await request.json()) as {
      username?: string;
      password?: string;
      totpCode?: string;
      portalToken?: string;
    };
  } catch {
    return NextResponse.json(
      { status: "error", message: "Geçersiz istek." },
      { status: 400 }
    );
  }

  const secretSlug = getAdminPathSlug();
  if (secretSlug && !verifyPortalGateToken(body.portalToken, secret)) {
    return NextResponse.json({ status: "not_found" }, { status: 404 });
  }

  const clientIp = getClientIp(request);
  const now = Date.now();
  pruneStaleAttempts(now);

  const record = failedAttempts.get(clientIp);
  if (record && now < record.blockedUntil) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((record.blockedUntil - now) / 1000)
    );
    const remainingMins = Math.max(1, Math.ceil(retryAfterSec / 60));
    return NextResponse.json(
      {
        status: "rate_limited",
        message: `Çok fazla hatalı giriş denemesi nedeniyle IP adresiniz geçici olarak engellendi. Lütfen ${remainingMins} dakika sonra tekrar deneyin.`,
      },
      { status: 429, headers: { "Retry-After": String(retryAfterSec) } }
    );
  }

  const inputUser = typeof body.username === "string" ? body.username.trim() : "";
  const inputPass = typeof body.password === "string" ? body.password : "";
  const inputTotp = typeof body.totpCode === "string" ? body.totpCode : "";

  const totpRequired = isAdminTotpConfigured();
  const userOk = safeCompare(inputUser, username);
  const passOk = safeCompare(inputPass, password);
  const totpOk = !totpRequired || verifyAdminTotpCode(inputTotp);

  if (!userOk || !passOk || !totpOk) {
    const baseCount =
      record && now - record.lastAttemptAt <= BAN_DECAY_MS ? record.count : 0;
    const nextCount = baseCount + 1;
    const banDurationMs = getBanDurationMs(nextCount);
    const blockedUntil = banDurationMs > 0 ? now + banDurationMs : 0;

    failedAttempts.set(clientIp, {
      count: nextCount,
      blockedUntil,
      lastAttemptAt: now,
    });

    if (banDurationMs > 0) {
      const retryAfterSec = Math.ceil(banDurationMs / 1000);
      const remainingMins = Math.max(1, Math.ceil(retryAfterSec / 60));
      return NextResponse.json(
        {
          status: "rate_limited",
          message: `Çok fazla hatalı giriş denemesi nedeniyle IP adresiniz ${remainingMins} dakika süreyle engellendi.`,
        },
        { status: 429, headers: { "Retry-After": String(retryAfterSec) } }
      );
    }

    return NextResponse.json(
      {
        status: "invalid_credentials",
        message: totpRequired
          ? "Kullanıcı adı, şifre veya 2FA kodu hatalı."
          : "Kullanıcı adı veya şifre hatalı.",
      },
      { status: 401 }
    );
  }

  failedAttempts.delete(clientIp);

  const token = createSessionToken(username, secret);
  const response = NextResponse.json({ status: "ok" }, { status: 200 });

  response.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 12 * 60 * 60,
  });

  return response;
}
