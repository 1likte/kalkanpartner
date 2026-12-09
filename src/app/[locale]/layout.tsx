import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import { notFound } from "next/navigation";
import {
  ACTIVE_LOCALES,
  isValidLocale,
  LOCALE_META,
  type Locale,
} from "@/i18n/config";
import { getDictionary } from "@/content";
import { siteConfig } from "@/config/site";
import { getSiteSettings } from "@/lib/cms";
import {
  BUSINESS_PROFILE_VERIFICATION,
  DEFAULT_OG_IMAGE,
  getSiteBaseUrl,
  GOOGLE_SITE_VERIFICATION,
} from "@/lib/seo";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import "../globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

export function generateStaticParams() {
  return ACTIVE_LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};

  const dict = getDictionary(locale);
  const meta = LOCALE_META[locale];
  const baseUrl = getSiteBaseUrl();
  const alternateLocales = ACTIVE_LOCALES.filter((l) => l !== locale).map(
    (l) => LOCALE_META[l].ogLocale
  );

  return {
    metadataBase: new URL(siteConfig.siteUrl),
    title: {
      default: dict.meta.title,
      template: "%s | KALKAN PARTNER",
    },
    description: dict.meta.description,
    keywords: dict.meta.keywords,
    verification: {
      google: GOOGLE_SITE_VERIFICATION,
      other: {
        "business-profile-verification": BUSINESS_PROFILE_VERIFICATION,
      },
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    alternates: {
      canonical: `/${locale}`,
      languages: {
        "de-DE": "/de",
        "tr-TR": "/tr",
        "en-US": "/en",
        "x-default": "/de",
      },
    },
    openGraph: {
      title: dict.meta.title,
      description: dict.meta.description,
      url: `${baseUrl}/${locale}`,
      type: "website",
      locale: meta.ogLocale,
      alternateLocale: alternateLocales,
      siteName: siteConfig.brandName,
      images: [
        {
          url: DEFAULT_OG_IMAGE,
          width: 1200,
          height: 630,
          alt: dict.meta.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: dict.meta.title,
      description: dict.meta.description,
      images: [DEFAULT_OG_IMAGE],
    },
  };
}

export default async function LocaleRootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  const typedLocale: Locale = locale;
  const dict = getDictionary(typedLocale);
  const site = getSiteSettings();
  const baseUrl = getSiteBaseUrl();
  const sameAs = [
    site.instagramUrl,
    site.linkedinUrl,
    site.facebookUrl,
    site.youtubeUrl,
    site.tiktokUrl,
  ].filter(Boolean);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Organization", "ProfessionalService"],
        "@id": `${baseUrl}/#organization`,
        name: `${site.owner} – ${site.brandName}`,
        alternateName: site.brandName,
        url: baseUrl,
        logo: `${baseUrl}/brand/kp-logo.png`,
        image: `${baseUrl}${DEFAULT_OG_IMAGE}`,
        description: dict.meta.description,
        email: site.email,
        telephone: site.phoneHref,
        address: {
          "@type": "PostalAddress",
          streetAddress: site.streetAddress,
          postalCode: "79739",
          addressLocality: "Schwörstadt",
          addressCountry: "DE",
        },
        contactPoint: {
          "@type": "ContactPoint",
          telephone: site.phoneHref,
          email: site.email,
          availableLanguage: ["German", "Turkish", "English"],
        },
        areaServed: ["DE", "TR"],
        ...(sameAs.length > 0 ? { sameAs } : {}),
      },
      {
        "@type": "WebSite",
        "@id": `${baseUrl}/#website`,
        url: baseUrl,
        name: site.brandName,
        inLanguage: ["de-DE", "tr-TR", "en-US"],
        publisher: {
          "@id": `${baseUrl}/#organization`,
        },
      },
    ],
  };

  return (
    <html
      lang={LOCALE_META[typedLocale].htmlLang}
      className={`${plusJakarta.variable} ${cormorant.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-surface text-ink">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData),
          }}
        />
        <Header
          locale={typedLocale}
          dict={dict}
          site={site}
        />
        <main className="flex-1">{children}</main>
        <Footer locale={typedLocale} dict={dict} site={site} />
      </body>
    </html>
  );
}
