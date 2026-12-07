"use client";

import { useScrollParallax } from "@/lib/use-scroll-parallax";

const MAPS_URL =
  "https://www.google.com/maps/search/?api=1&query=Joglo+Nokerto+Wonokerto+Tegalrejo+Magelang";

interface EventOvalSectionProps {
  id: string;
  title: string;
  timeLabel: string;
}

function EventOvalSection({ id, title, timeLabel }: EventOvalSectionProps) {
  const { sectionRef, bgRef, contentRef } = useScrollParallax({
    bgRangePercent: 5,
    fgRangePx: 20,
  });

  return (
    <section
      id={id}
      ref={sectionRef}
      className="relative flex min-h-[100dvh] aspect-[9/16] w-full flex-col items-center justify-center overflow-hidden bg-[#070807] px-7 py-16 text-center"
    >
      <img
        ref={bgRef}
        src="/images/schedule-bg.jpg"
        alt="Latar belakang dedaunan tropis"
        className="absolute inset-0 h-full w-full object-cover object-center opacity-70 will-change-transform"
      />
      <div className="absolute inset-0 bg-black/55" />

      <div
        ref={contentRef}
        className="gold-oval-frame relative z-10 w-full max-w-[330px] will-change-transform"
      >
        <div className="gold-oval-frame-inner flex flex-col items-center px-6 py-16 text-[#f4f1ea]">
          <p className="font-serif text-[20px] tracking-[0.14em] uppercase">
            {title}
          </p>

          <div className="mt-8 flex flex-col items-center">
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

          <div className="mt-8">
            <p className="font-serif text-[17px] tracking-[0.14em] uppercase text-[#f4f1ea]/90">
              PUKUL
            </p>
            <p className="mt-0.5 font-serif text-[21px] tracking-wide">
              {timeLabel}
            </p>
          </div>

          <a
            href={MAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Buka lokasi Joglo Nokerto di Google Maps"
            className="group mt-9 block font-serif text-[18px] leading-snug text-[#f4f1ea] transition-opacity hover:opacity-80"
          >
            <span className="block font-normal group-hover:underline">
              Joglo Nokerto
            </span>
            <span className="block italic text-[#f4f1ea]/85 group-hover:underline">
              Wonokerto, Tegalrejo
            </span>
            <span className="block text-[#f4f1ea]/90 group-hover:underline">
              Magelang
            </span>
          </a>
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
