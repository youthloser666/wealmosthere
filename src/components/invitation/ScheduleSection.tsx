"use client";

import { MapPin } from "lucide-react";
import { useScrollParallax } from "@/lib/use-scroll-parallax";
import { VENUE_MAPS_URL } from "@/lib/whatsapp-share";

interface EventOvalSectionProps {
  id: string;
  title: string;
  timeLabel: string;
}

function EventOvalSection({ id, title, timeLabel }: EventOvalSectionProps) {
  const { sectionRef, bgRef, contentRef } = useScrollParallax({
    bgRangePercent: 6,
    fgRangePx: 28,
  });

  return (
    <section
      id={id}
      ref={sectionRef}
      className="relative flex min-h-[100dvh] aspect-[9/16] w-full flex-col items-center justify-center overflow-hidden bg-[#070807] px-7 py-16 text-center"
    >
      <img
        ref={bgRef}
        src="/images/schedule-bg.webp"
        alt="Latar belakang dedaunan tropis"
        className="absolute inset-0 h-full w-full object-cover object-center opacity-70"
      />
      <div className="absolute inset-0 bg-black/55" />

      <div
        ref={contentRef}
        className="gold-oval-frame relative z-10 w-full max-w-[330px]"
      >
        <div className="gold-oval-frame-inner flex flex-col items-center px-6 py-14 text-[#f4f1ea]">
          <p className="font-serif text-[20px] tracking-[0.14em] uppercase">
            {title}
          </p>

          <div className="mt-7 flex flex-col items-center">
            <span className="font-serif text-[16px] tracking-[0.16em] uppercase text-[#f4f1ea]/90">
              MINGGU
            </span>
            <span className="my-1 font-serif text-[82px] leading-none">
              17
            </span>
            <span className="font-serif text-[20px] tracking-[0.14em] uppercase">
              JANUARI
            </span>
            <span className="font-serif text-[20px] tracking-[0.16em]">
              2027
            </span>
          </div>

          <div className="mt-7">
            <p className="font-serif text-[17px] tracking-[0.14em] uppercase text-[#f4f1ea]/90">
              PUKUL
            </p>
            <p className="mt-0.5 font-serif text-[21px] tracking-wide">
              {timeLabel}
            </p>
          </div>

          <div className="mt-7 flex flex-col items-center font-serif text-[17px] leading-snug text-[#f4f1ea]">
            <span className="block font-normal">Joglo Nokerto</span>
            <span className="block italic text-[#f4f1ea]/85">
              Wonokerto, Tegalrejo
            </span>
            <span className="block text-[#f4f1ea]/90">Magelang</span>

            <a
              href={VENUE_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Buka lokasi Joglo Nokerto di Google Maps"
              className="mt-4 inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-[#c59b4e]/80 bg-[#c59b4e]/15 px-4 py-2 font-serif text-[12px] tracking-[0.12em] uppercase text-[#f0d891] transition-colors hover:bg-[#c59b4e]/25 active:scale-95"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span>Buka Google Maps</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export function AkadSection() {
  return <EventOvalSection id="akad" title="AKAD NIKAH" timeLabel="08.00 WIB" />;
}

export function ResepsiSection() {
  return <EventOvalSection id="resepsi" title="RESEPSI" timeLabel="09.00 WIB" />;
}
