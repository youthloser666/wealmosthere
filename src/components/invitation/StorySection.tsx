"use client";

import { useScrollParallax } from "@/lib/use-scroll-parallax";

export function StorySection() {
  const { sectionRef, bgRef, contentRef } = useScrollParallax({
    bgRangePercent: 4,
    fgRangePx: 22,
  });

  return (
    <section
      id="story"
      ref={sectionRef}
      className="relative flex min-h-[100dvh] aspect-[9/16] w-full flex-col justify-between overflow-hidden bg-[#070807] px-7 py-14 text-center"
    >
      <img
        ref={bgRef}
        src="/images/story-bg.jpg"
        alt="Nisa dan Reyfaldi tersenyum bersama"
        className="absolute inset-0 h-full w-full object-cover object-bottom will-change-transform"
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(7,8,7,0.92) 0%, rgba(7,8,7,0.78) 42%, rgba(7,8,7,0.16) 60%, rgba(7,8,7,0) 74%, rgba(7,8,7,0) 100%)",
        }}
      />

      <div
        ref={contentRef}
        className="relative z-10 flex flex-col items-center pt-2 will-change-transform"
      >
        <h2 className="font-display-script text-[42px] leading-none text-[#f4f1ea]">
          Always, Us
        </h2>

        <div className="mt-6 max-w-[305px] space-y-3.5 font-serif text-[13px] leading-[1.52] text-[#f4f1ea]/92">
          <p>
            Segalanya bermula pada tahun 2020, dari sebuah pertemuan sederhana
            di tempat kerja yang tak pernah kami sangka akan menjadi awal dari
            cerita panjang ini.
          </p>
          <p>
            Tujuh tahun perjalanan membawa kami melewati berbagai cerita, dari
            kebahagiaan hingga masa-masa sulit. Pernah terlintas untuk berjalan
            sendiri-sendiri, namun pada akhirnya kami selalu memilih untuk tetap
            bersama, saling mendukung, dan menguatkan.
          </p>
          <p>
            Kini, di tahun 2027, kami siap membuka babak baru. Melangkah
            bersama, dengan segala cerita yang telah membentuk kami, menuju
            selamanya.
          </p>
        </div>
      </div>

      <div className="relative z-10 h-32" />
    </section>
  );
}
