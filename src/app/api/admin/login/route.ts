import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  getAdminEnvConfig,
  getAdminPathSlug,
  isCurrentDeviceTrusted,
  safeCompare,
  verifyPortalGateToken,
} from "@/lib/admin-auth";
import { isAdminTotpConfigured, verifyAdminTotpCode } from "@/lib/admin-totp";
import {
  checkIpBan,
  clearFailedAttempts,
  getClientIp,
  recordFailedAttempt,
} from "@/lib/admin-rate-limit";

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

  const device = await isCurrentDeviceTrusted();
  if (device.enabled && !device.trusted) {
    return NextResponse.json(
      {
        status: "device_unauthorized",
        message:
          "Bu cihaz yetkili değil. Önce DEVICE_LOCK_KEY ile cihazı yetkilendirin.",
      },
      { status: 403 }
    );
  }

  const clientIp = getClientIp(request);
  const banStatus = checkIpBan(clientIp);
  if (banStatus.blocked) {
    return NextResponse.json(
      {
        status: "rate_limited",
        message: `Çok fazla hatalı giriş denemesi nedeniyle IP adresiniz geçici olarak engellendi. Lütfen ${banStatus.remainingMins} dakika sonra tekrar deneyin.`,
      },
      { status: 429, headers: { "Retry-After": String(banStatus.retryAfterSec) } }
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
    const attempt = recordFailedAttempt(clientIp);
    if (attempt.banned) {
      return NextResponse.json(
        {
          status: "rate_limited",
          message: `Çok fazla hatalı giriş denemesi nedeniyle IP adresiniz ${attempt.remainingMins} dakika süreyle engellendi.`,
        },
        { status: 429, headers: { "Retry-After": String(attempt.retryAfterSec) } }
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

  clearFailedAttempts(clientIp);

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
