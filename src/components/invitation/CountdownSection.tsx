"use client";

import { useEffect, useState } from "react";
import { CalendarPlus } from "lucide-react";
import { toast } from "sonner";
import { downloadWeddingCalendar } from "@/lib/save-the-date";
import { useScrollParallax } from "@/lib/use-scroll-parallax";

// Target: Minggu, 17 Januari 2027 08:00:00 WIB (UTC+7)
const WEDDING_TARGET_MS = new Date("2027-01-17T08:00:00+07:00").getTime();

interface TimeRemaining {
  days: string;
  hours: string;
  minutes: string;
  isPassed: boolean;
}

function computeRemaining(nowMs: number): TimeRemaining {
  const diff = WEDDING_TARGET_MS - nowMs;
  if (diff <= 0) {
    return { days: "00", hours: "00", minutes: "00", isPassed: true };
  }
  const totalMinutes = Math.floor(diff / 60_000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  return {
    days: String(days).padStart(2, "0"),
    hours: String(hours).padStart(2, "0"),
    minutes: String(minutes).padStart(2, "0"),
    isPassed: false,
  };
}

export function CountdownSection() {
  const [remaining, setRemaining] = useState<TimeRemaining>(() =>
    computeRemaining(Date.now())
  );

  const { sectionRef, bgRef, contentRef } = useScrollParallax({
    bgRangePercent: 6,
    fgRangePx: 28,
  });

  useEffect(() => {
    const update = () => setRemaining(computeRemaining(Date.now()));
    update();
    const timer = window.setInterval(update, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section
      id="countdown"
      ref={sectionRef}
      className="relative flex min-h-[100dvh] aspect-[9/16] w-full flex-col items-center justify-center overflow-hidden bg-[#070807] px-7 py-16 text-center"
    >
      <img
        ref={bgRef}
        src="/images/schedule-bg.webp"
        alt="Latar belakang tropis"
        className="absolute inset-0 h-full w-full object-cover object-center opacity-70"
      />
      <div className="absolute inset-0 bg-black/55" />

      <div
        ref={contentRef}
        className="gold-oval-frame relative z-10 w-full max-w-[330px]"
      >
        <div className="gold-oval-frame-inner flex flex-col items-center px-6 py-20 text-[#f4f1ea]">
          <h2 className="font-serif text-[20px] leading-snug tracking-[0.14em] uppercase">
            WE ALMOST
            <br />
            THERE
          </h2>

          <div className="mt-12 flex flex-col items-center">
            <span
              suppressHydrationWarning
              className="font-serif text-[72px] leading-none tracking-tight"
            >
              {remaining.days}
            </span>
            <span className="mt-1 font-serif text-xs tracking-[0.22em] uppercase text-[#f0d891]">
              HARI
            </span>
          </div>

          <div className="mt-10 flex flex-col items-center">
            <span
              suppressHydrationWarning
              className="font-serif text-[72px] leading-none tracking-tight"
            >
              {remaining.hours}
            </span>
            <span className="mt-1 font-serif text-xs tracking-[0.22em] uppercase text-[#f0d891]">
              JAM
            </span>
          </div>

          {remaining.isPassed ? (
            <p className="mt-8 font-serif text-sm italic text-[#f0d891]">
              Hari Bahagia Telah Tiba
            </p>
          ) : (
            <p
              suppressHydrationWarning
              className="mt-8 font-serif text-xs tracking-[0.16em] text-[#f4f1ea]/70"
            >
              {remaining.minutes} MENIT MENUJU AKAD
            </p>
          )}

          <button
            type="button"
            onClick={() => {
              downloadWeddingCalendar();
              toast.success(
                "Save the Date tersimpan! Buka file kalender untuk mengaktifkan pengingat H-1."
              );
            }}
            aria-label="Simpan jadwal pernikahan ke kalender dengan pengingat H-1"
            className="mt-5 inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-[#c59b4e]/80 bg-[#c59b4e]/15 px-4 py-2 font-serif text-[12px] tracking-[0.12em] uppercase text-[#f0d891] transition-colors hover:bg-[#c59b4e]/25 active:scale-95"
          >
            <CalendarPlus className="h-3.5 w-3.5 shrink-0" />
            <span>Save the Date</span>
          </button>
        </div>
      </div>
    </section>
  );
}
