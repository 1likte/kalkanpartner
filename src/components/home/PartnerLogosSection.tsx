import type { Locale } from "@/i18n/config";
import type { PartnerLogosSettings } from "@/lib/cms";
import { PartnerLogoMarquee } from "./PartnerLogoMarquee";

interface PartnerLogosSectionProps {
  locale: Locale;
  partnerLogos?: PartnerLogosSettings;
}

export function PartnerLogosSection({
  locale,
  partnerLogos,
}: PartnerLogosSectionProps) {
  const activePartnerLogos = partnerLogos?.enabled
    ? partnerLogos.items.filter(
        (item) =>
          item.active &&
          (item.name.trim().length > 0 || item.logoUrl.trim().length > 0)
      )
    : [];

  if (activePartnerLogos.length === 0) {
    return null;
  }

  const stripTitle =
    locale === "tr"
      ? partnerLogos?.titleTr
      : locale === "en"
        ? partnerLogos?.titleEn
        : partnerLogos?.titleDe;

  return (
    <section className="bg-ivory pt-7 pb-2 sm:pt-9 sm:pb-4">
      {stripTitle?.trim() && (
        <div className="mx-auto max-w-7xl px-4 pb-3 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-dark">
            {stripTitle}
          </p>
        </div>
      )}
      <div className="w-full border-y border-gold/25 bg-navy-deep py-4 sm:py-5">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <PartnerLogoMarquee items={activePartnerLogos} />
        </div>
      </div>
    </section>
  );
}
