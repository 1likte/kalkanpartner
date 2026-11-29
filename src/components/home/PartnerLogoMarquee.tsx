/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { PartnerLogoItem } from "@/lib/cms";

interface PartnerLogoMarqueeProps {
  items: PartnerLogoItem[];
}

function PartnerCard({ item }: { item: PartnerLogoItem }) {
  const safeHref = /^https?:\/\//i.test(item.websiteUrl.trim())
    ? item.websiteUrl.trim()
    : "";
  const safeLogo =
    /^(https?:\/\/|\/|data:image\/(png|jpeg|jpg|webp);base64,)/i.test(
      item.logoUrl.trim()
    )
      ? item.logoUrl.trim()
      : "";

  const hasLogo = safeLogo.length > 0;
  const showName = (!hasLogo || item.showNameWithLogo) && item.name.trim().length > 0;

  const inner = (
    <>
      {hasLogo && (
        <img
          src={safeLogo}
          alt={item.name || "Partner"}
          className="h-12 w-auto max-w-[185px] object-contain sm:h-14"
          loading="lazy"
        />
      )}
      {showName && (
        <div className="space-y-0.5">
          <p
            className={
              hasLogo
                ? "text-xs font-semibold leading-tight text-navy sm:text-[13px]"
                : "text-sm font-semibold leading-tight text-navy sm:text-base"
            }
          >
            {item.name}
          </p>
          {item.subtitle.trim().length > 0 && (
            <p
              className={
                hasLogo
                  ? "text-[11px] leading-tight text-muted"
                  : "text-xs leading-tight text-muted"
              }
            >
              {item.subtitle}
            </p>
          )}
        </div>
      )}
    </>
  );

  const cardClasses =
    "inline-flex min-w-[155px] sm:min-w-[180px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl border border-white/40 bg-white px-5 py-3 text-center text-navy shadow-md";

  return safeHref ? (
    <a
      href={safeHref}
      target="_blank"
      rel="noopener noreferrer"
      className={`${cardClasses} transition-all hover:-translate-y-0.5 hover:border-gold`}
    >
      {inner}
    </a>
  ) : (
    <div className={cardClasses}>{inner}</div>
  );
}

export function PartnerLogoMarquee({ items }: PartnerLogoMarqueeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const singleGroupRef = useRef<HTMLDivElement>(null);
  const [shouldScroll, setShouldScroll] = useState(false);

  useEffect(() => {
    const checkOverflow = () => {
      const container = containerRef.current;
      const group = singleGroupRef.current;
      if (!container || !group) return;
      // Measure pure content width (excluding trailing pr-4 padding if needed, offsetWidth includes it cleanly)
      setShouldScroll(group.offsetWidth > container.clientWidth + 2);
    };

    checkOverflow();

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(checkOverflow)
        : null;

    if (observer && containerRef.current && singleGroupRef.current) {
      observer.observe(containerRef.current);
      observer.observe(singleGroupRef.current);
    }
    window.addEventListener("resize", checkOverflow);

    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", checkOverflow);
    };
  }, [items]);

  const durationSeconds = Math.max(18, items.length * 4.5);
  const trackStyle = {
    "--marquee-duration": `${durationSeconds}s`,
  } as CSSProperties;

  return (
    <div
      ref={containerRef}
      className={
        shouldScroll
          ? "partner-marquee-wrapper overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]"
          : "overflow-hidden"
      }
    >
      <div
        className={shouldScroll ? "partner-marquee-track" : "flex w-max"}
        style={shouldScroll ? trackStyle : undefined}
      >
        <div
          ref={singleGroupRef}
          className="flex shrink-0 items-stretch gap-4 pr-4"
        >
          {items.map((item) => (
            <PartnerCard key={item.id} item={item} />
          ))}
        </div>

        {shouldScroll && (
          <div
            className="flex shrink-0 items-stretch gap-4 pr-4"
            aria-hidden="true"
          >
            {items.map((item) => (
              <PartnerCard key={`${item.id}-dup`} item={item} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
