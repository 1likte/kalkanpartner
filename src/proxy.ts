import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { DEFAULT_LOCALE } from "@/i18n/config";

const RESERVED_SLUGS = new Set([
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

function resolveAdminPathSlug(): string | null {
  const raw = (process.env.ADMIN_PATH_SLUG || "")
    .trim()
    .replace(/^\/+|\/+$/g, "");
  if (raw.length < 6) return null;
  if (!/^[a-zA-Z0-9_-]+$/.test(raw)) return null;
  if (RESERVED_SLUGS.has(raw.toLowerCase())) return null;
  return raw;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/") {
    return NextResponse.rewrite(new URL(`/${DEFAULT_LOCALE}`, request.url));
  }

  const secretSlug = resolveAdminPathSlug();

  if (secretSlug) {
    if (pathname === "/admin" || pathname.startsWith("/admin/")) {
      return NextResponse.rewrite(new URL("/__not_found__", request.url));
    }

    if (pathname === `/${secretSlug}` || pathname === `/${secretSlug}/`) {
      const response = NextResponse.rewrite(new URL("/admin", request.url));
      response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
      response.headers.set("Cache-Control", "no-store, max-age=0");
      return response;
    }
  } else if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const response = NextResponse.next();
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|images|brand|legal|favicon\\.ico|icon\\.png|apple-icon\\.png|robots\\.txt|sitemap\\.xml).*)",
  ],
};
