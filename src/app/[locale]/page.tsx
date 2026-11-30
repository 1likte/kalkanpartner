import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isValidLocale } from "@/i18n/config";
import { getDictionary } from "@/content";
import { buildPageMetadata } from "@/lib/seo";
import { getPartnerLogosSettings } from "@/lib/cms";
import { HeroSection } from "@/components/home/HeroSection";
import { DepartmentsSection } from "@/components/home/DepartmentsSection";
import { WhyUsSection } from "@/components/home/WhyUsSection";
import { HowWeWorkSection } from "@/components/home/HowWeWorkSection";
import { InternationalSection } from "@/components/home/InternationalSection";
import { RestaurantSpotlightSection } from "@/components/home/RestaurantSpotlightSection";
import { ContactCtaSection } from "@/components/home/ContactCtaSection";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};

  const dict = getDictionary(locale);

  return buildPageMetadata({
    locale,
    path: "",
    title: dict.meta.title,
    description: dict.meta.description,
    keywords: dict.meta.keywords,
  });
}

export default async function LocaleHomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  const dict = getDictionary(locale);
  const partnerLogos = getPartnerLogosSettings();

  return (
    <>
      <HeroSection locale={locale} dict={dict} partnerLogos={partnerLogos} />
      <DepartmentsSection locale={locale} dict={dict} />
      <WhyUsSection dict={dict} />
      <HowWeWorkSection dict={dict} />
      <InternationalSection dict={dict} />
      <RestaurantSpotlightSection locale={locale} dict={dict} />
      <ContactCtaSection locale={locale} dict={dict} />
    </>
  );
}
