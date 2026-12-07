import { NextResponse } from "next/server";
import {
  createTrustedDeviceToken,
  DEVICE_COOKIE_NAME,
  DEVICE_DURATION_SECONDS,
  getAdminEnvConfig,
  getAdminPathSlug,
  getDeviceLockKey,
  isDeviceLockEnabled,
  safeCompare,
  verifyPortalGateToken,
} from "@/lib/admin-auth";
import {
  checkIpBan,
  clearFailedAttempts,
  getClientIp,
  recordFailedAttempt,
} from "@/lib/admin-rate-limit";

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!host) return true;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json(
      { status: "error", message: "Yetkisiz kaynak." },
      { status: 403 }
    );
  }

  const { secret, configured } = getAdminEnvConfig();
  if (!configured || !isDeviceLockEnabled()) {
    return NextResponse.json(
      {
        status: "not_configured",
        message: "Cihaz kilidi (DEVICE_LOCK_KEY) aktif değil.",
      },
      { status: 503 }
    );
  }

  let body: {
    deviceLabel?: string;
    deviceKey?: string;
    portalToken?: string;
  };
  try {
    body = (await request.json()) as {
      deviceLabel?: string;
      deviceKey?: string;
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
  const banStatus = checkIpBan(clientIp);
  if (banStatus.blocked) {
    return NextResponse.json(
      {
        status: "rate_limited",
        message: `Çok fazla hatalı deneme nedeniyle IP adresiniz geçici olarak engellendi. Lütfen ${banStatus.remainingMins} dakika sonra tekrar deneyin.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(banStatus.retryAfterSec) },
      }
    );
  }

  const inputKey = typeof body.deviceKey === "string" ? body.deviceKey.trim() : "";
  const deviceLockKey = getDeviceLockKey();

  if (!inputKey || !safeCompare(inputKey, deviceLockKey)) {
    const attempt = recordFailedAttempt(clientIp);
    if (attempt.banned) {
      return NextResponse.json(
        {
          status: "rate_limited",
          message: `Çok fazla hatalı deneme nedeniyle IP adresiniz ${attempt.remainingMins} dakika süreyle engellendi.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(attempt.retryAfterSec) },
        }
      );
    }

    return NextResponse.json(
      {
        status: "invalid_key",
        message: "Cihaz anahtarı (DEVICE_LOCK_KEY) hatalı.",
      },
      { status: 401 }
    );
  }

  clearFailedAttempts(clientIp);

  const rawLabel =
    typeof body.deviceLabel === "string" ? body.deviceLabel.trim() : "";
  const label = rawLabel.slice(0, 40) || "my-device";

  const deviceToken = createTrustedDeviceToken(label, secret, deviceLockKey);
  const response = NextResponse.json(
    { status: "ok", label },
    { status: 200 }
  );

  response.cookies.set(DEVICE_COOKIE_NAME, deviceToken, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DEVICE_DURATION_SECONDS,
  });

  return response;
}
