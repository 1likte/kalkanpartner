import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/content/types";
import type { PartnerLogosSettings } from "@/lib/cms";
import { PartnerLogoMarquee } from "./PartnerLogoMarquee";

interface HeroSectionProps {
  locale: Locale;
  dict: Dictionary;
  partnerLogos?: PartnerLogosSettings;
}

export function HeroSection({ locale, dict, partnerLogos }: HeroSectionProps) {
  const { hero } = dict;

  const activePartnerLogos = partnerLogos?.enabled
    ? partnerLogos.items.filter(
        (item) =>
          item.active &&
          (item.name.trim().length > 0 || item.logoUrl.trim().length > 0)
      )
    : [];
  const showPartnerStrip = activePartnerLogos.length > 0;
  const showPillars = !(showPartnerStrip && partnerLogos?.replaceHeroPillars);
  const stripTitle =
    locale === "tr"
      ? partnerLogos?.titleTr
      : locale === "en"
        ? partnerLogos?.titleEn
        : partnerLogos?.titleDe;

  return (
    <section className="relative flex min-h-[480px] flex-col justify-between overflow-hidden bg-navy-deep text-white lg:min-h-[510px]">
      {/* Vivid Full-Bleed Business Boulevard Photography with Neutral Readability Scrim */}
      <div className="absolute inset-0">
        <Image
          src="/images/hero-business-avenue.jpg"
          alt="Bustling modern German commercial business boulevard with offices, storefronts, and executives"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/38 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/15" />
      </div>

      <div className="relative mx-auto w-full max-w-7xl px-4 pt-8 pb-6 sm:px-6 sm:pt-10 sm:pb-7 lg:px-8 lg:pt-11 lg:pb-8">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-gold/60 bg-black/45 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-gold-light backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-gold" />
            <span>{hero.eyebrow}</span>
          </div>

          <p className="mt-3 font-serif text-lg sm:text-xl italic text-gold-light tracking-wide drop-shadow-sm">
            {hero.slogan}
          </p>

          <h1 className="mt-1.5 font-serif text-3xl font-semibold leading-[1.08] tracking-tight text-white sm:text-4xl lg:text-[2.85rem] drop-shadow-md">
            {hero.headline}
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-relaxed text-white sm:text-base drop-shadow-sm">
            {hero.description}
          </p>

          {/* Primary Calls to Action */}
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href={`/${locale}/services`}
              className="inline-flex items-center justify-center gap-2.5 rounded-md bg-gold px-6 py-2.5 sm:py-3 text-sm font-semibold text-navy-deep shadow-md transition-all hover:bg-gold-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              <span>{hero.primaryCta}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href={`/${locale}/contact`}
              className="inline-flex items-center justify-center gap-2.5 rounded-md border border-white/55 bg-black/40 px-6 py-2.5 sm:py-3 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:border-gold-light hover:bg-black/65"
            >
              <span>{hero.secondaryCta}</span>
            </Link>
          </div>

          {/* Compact Legal Positioning Pill */}
          <div className="mt-4 inline-flex items-center gap-2 rounded-md bg-black/35 px-3 py-1.5 text-xs text-white/95 backdrop-blur-xs">
            <ShieldCheck
              className="h-4 w-4 shrink-0 text-gold"
              aria-hidden="true"
            />
            <span>{hero.complianceBadge}</span>
          </div>
        </div>
      </div>

      {/* Full-Width Bottom Hero Strip: Admin Partner Logos and/or Corporate Pillars */}
      <div className="relative z-10 w-full border-t border-white/15 bg-black/70 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 sm:py-3.5 lg:px-8">
          {showPartnerStrip ? (
            <div className="space-y-4">
              <div>
                {stripTitle?.trim() && (
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-light">
                    {stripTitle}
                  </p>
                )}
                <PartnerLogoMarquee items={activePartnerLogos} />
              </div>

              {showPillars && (
                <div className="grid grid-cols-2 gap-4 border-t border-white/15 pt-4 sm:grid-cols-4">
                  {hero.pillars.map((pillar) => (
                    <div key={pillar.label} className="space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-light">
                        {pillar.label}
                      </p>
                      <p className="text-sm font-semibold text-white sm:text-base">
                        {pillar.value}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {hero.pillars.map((pillar) => (
                <div key={pillar.label} className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-light">
                    {pillar.label}
                  </p>
                  <p className="text-sm font-semibold text-white sm:text-base">
                    {pillar.value}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
