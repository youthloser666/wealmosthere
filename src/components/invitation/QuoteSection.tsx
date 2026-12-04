"use client";

import { useScrollParallax } from "@/lib/use-scroll-parallax";

export function QuoteSection() {
  const { sectionRef, bgRef, contentRef } = useScrollParallax({
    bgRangePercent: 6,
    fgRangePx: 14,
  });

  return (
    <section
      id="quote"
      ref={sectionRef}
      className="relative flex min-h-full flex-col justify-between overflow-hidden bg-[#070807] px-7 py-14 text-center"
    >
      <img
        ref={bgRef}
        src="/images/quote-bg.jpg"
        alt="Nisa dan Reyfaldi"
        className="absolute -top-[10%] left-0 h-[120%] w-full object-cover object-bottom will-change-transform"
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(7,8,7,0.98) 0%, rgba(7,8,7,0.92) 48%, rgba(7,8,7,0.28) 78%, rgba(7,8,7,0.35) 100%)",
        }}
      />

      <div
        ref={contentRef}
        className="relative z-10 flex flex-col items-center pt-2 will-change-transform"
      >
        <h2 className="font-display-script text-[42px] leading-none text-[#f4f1ea]">
          With Love
        </h2>

        <p className="mt-8 max-w-[330px] font-serif text-[16px] leading-[1.58] text-[#f4f1ea]/95">
          &ldquo;Di antara tanda-tanda (kebesaran)-Nya ialah bahwa Dia
          menciptakan pasangan-pasangan untukmu dari (jenis) dirimu sendiri agar
          kamu merasa tenteram kepadanya. Dia menjadikan di antaramu rasa cinta
          dan kasih sayang. Sesungguhnya pada yang demikian itu benar-benar
          terdapat tanda-tanda (kebesaran Allah) bagi kaum yang berpikir.&rdquo;
        </p>

        <p className="mt-7 font-serif text-[17px] tracking-wide text-[#f4f1ea]/90">
          (Qs. Ar-Rum : 21)
        </p>
      </div>

      <div className="relative z-10 h-28" />
    </section>
  );
}
