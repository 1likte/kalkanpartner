import type { Metadata } from "next";
import { ACTIVE_LOCALES, LOCALE_META, type Locale } from "@/i18n/config";
import { siteConfig } from "@/config/site";

export const GOOGLE_SITE_VERIFICATION =
  "97h3bbZ8QZzwYy1B_AZFtdRdwfoN_NgYAfBBNlFV1CQ";

export const BUSINESS_PROFILE_VERIFICATION =
  "T6bIcqEx6-8atRaq9vqvMdaxKx47__O7nm6ILpqTu7o";

export const DEFAULT_OG_IMAGE = "/images/hero-business-avenue.jpg";

export function getSiteBaseUrl(): string {
  return siteConfig.siteUrl.replace(/\/$/, "");
}

export interface BuildPageMetadataOptions {
  locale: Locale;
  path?: string;
  title: string;
  description: string;
  keywords?: string[];
  type?: "website" | "article";
  image?: string;
  imageAlt?: string;
}

/**
 * Build consistent Next.js Metadata with deduplicated brand titles,
 * canonical + hreflang alternates, OpenGraph image cards, and Twitter cards.
 */
export function buildPageMetadata({
  locale,
  path = "",
  title,
  description,
  keywords,
  type = "website",
  image,
  imageAlt,
}: BuildPageMetadataOptions): Metadata {
  const normalizedTitle = /kalkan partner/i.test(title)
    ? { absolute: title }
    : title;
  const canonicalPath = `/${locale}${path}`;
  const baseUrl = getSiteBaseUrl();
  const alternateLocales = ACTIVE_LOCALES.filter((l) => l !== locale).map(
    (l) => LOCALE_META[l].ogLocale
  );
  const ogImage = image || DEFAULT_OG_IMAGE;

  return {
    title: normalizedTitle,
    description,
    ...(keywords && keywords.length > 0 ? { keywords } : {}),
    alternates: {
      canonical: canonicalPath,
      languages: {
        "de-DE": `/de${path}`,
        "tr-TR": `/tr${path}`,
        "en-US": `/en${path}`,
        "x-default": `/de${path}`,
      },
    },
    openGraph: {
      title,
      description,
      url: `${baseUrl}${canonicalPath}`,
      type,
      locale: LOCALE_META[locale].ogLocale,
      alternateLocale: alternateLocales,
      siteName: siteConfig.brandName,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: imageAlt || title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}
