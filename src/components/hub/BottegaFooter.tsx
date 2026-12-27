"use client";

import type { RefObject } from "react";
import { VENUE_MAPS_URL } from "@/lib/whatsapp-share";

interface BottegaFooterProps {
  footerRef: RefObject<HTMLElement | null>;
  countdownLabel: string;
  onOpenMenu: () => void;
  onSaveTheDate: () => void;
}

export function BottegaFooter({
  footerRef,
  countdownLabel,
  onOpenMenu,
  onSaveTheDate,
}: BottegaFooterProps) {
  return (
    <footer
      ref={footerRef}
      className="hub-grotesk bg-white pb-[15px] pl-[15px] pr-[50px] pt-[40px] text-black lg:pb-[30px] lg:pl-[30px] lg:pr-[120px] lg:pt-[75px]"
    >
      <div className="grid grid-cols-2 gap-x-4 gap-y-6 text-[14px] font-semibold uppercase leading-[1.08] tracking-[0.01em] lg:grid-cols-4 lg:text-[20px]">
        <div className="col-span-2 flex flex-col items-start gap-1.5 lg:col-span-1">
          <button
            type="button"
            onClick={onSaveTheDate}
            className="shrink-underline"
          >
            Save The Date (H-1)
          </button>
          <a
            href={VENUE_MAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-underline"
          >
            Joglo Nokerto &mdash; Maps
          </a>
          <span className="mt-1 text-[12px] font-medium text-black/40 lg:text-[14px]">
            17 Januari 2027
          </span>
        </div>

        <div className="flex flex-col items-start gap-1.5">
          <button
            type="button"
            onClick={onOpenMenu}
            className="transition-opacity hover:opacity-60"
          >
            Menu
          </button>
          <span className="tabular-nums text-black/45">{countdownLabel}</span>
        </div>

        <div className="flex flex-col items-end text-right">
          <span className="text-black/30">Akad &amp; Resepsi</span>
          <span className="mt-1">08.00 &mdash; 09.00 WIB</span>
        </div>

        <div className="col-span-2 flex flex-col items-start text-left lg:col-span-1 lg:items-end lg:text-right">
          <span>&copy;2027</span>
          <span>Nisa &amp; Reyfaldi</span>
          <span>- Magelang, ID</span>
        </div>
      </div>

      {/* Edge-to-edge magazine masthead SVG wordmark */}
      <div className="mt-[22px] w-full overflow-hidden lg:mt-[44px]">
        <svg
          viewBox="0 0 1200 132"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label="NISA & REYFALDI"
          className="block h-auto w-full fill-black"
        >
          <text
            x="0"
            y="112"
            textLength="1200"
            lengthAdjust="spacingAndGlyphs"
            fontFamily="Inter Tight Variable, FormaDJRVariable, Helvetica Neue, Arial, sans-serif"
            fontWeight="700"
            fontSize="132"
            letterSpacing="-2"
          >
            NISA &amp; REYFALDI
          </text>
        </svg>
      </div>
    </footer>
  );
}
