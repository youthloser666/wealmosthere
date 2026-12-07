"use client";

import { useEffect, useRef } from "react";
import {
  buildTopArchCapPath,
  computeArchCapCurvature,
} from "@/lib/curve-swipe";
import { ensureScrollTrigger, getInvitationScroller } from "@/lib/gsap-scroll";
import { useScrollParallax } from "@/lib/use-scroll-parallax";

export function QuoteSection() {
  const { sectionRef, bgRef, contentRef } = useScrollParallax({
    bgRangePercent: 4,
    fgRangePx: 22,
  });
  const archPathRef = useRef<SVGPathElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const archPath = archPathRef.current;
    if (!section || !archPath) return;

    const { gsap, ScrollTrigger } = ensureScrollTrigger();
    const scroller = getInvitationScroller();

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        archPath.setAttribute("d", buildTopArchCapPath(0));
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        archPath.setAttribute("d", buildTopArchCapPath(0));

        ScrollTrigger.create({
          trigger: section,
          scroller,
          start: "top bottom",
          end: "top top",
          scrub: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const curvature = computeArchCapCurvature(self.progress, false);
            archPath.setAttribute("d", buildTopArchCapPath(curvature));
          },
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [sectionRef]);

  return (
    <section
      id="quote"
      ref={sectionRef}
      className="relative z-20 -mt-[100dvh] flex min-h-[100dvh] aspect-[9/16] w-full flex-col justify-between bg-[#070807] px-7 pt-10 pb-14 text-center"
    >
      {/* Leading dark convex arch cap sweeping directly into "With Love" */}
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-[calc(100%-1px)] z-10 h-[14dvh] w-full"
      >
        <path
          ref={archPathRef}
          d={buildTopArchCapPath(0)}
          fill="#070807"
        />
      </svg>

      {/* Inner clipping wrapper keeps outer arch unclipped while clipping scaled bg */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          ref={bgRef}
          src="/images/quote-bg.jpg"
          alt="Nisa dan Reyfaldi"
          className="absolute inset-0 h-full w-full object-cover object-bottom will-change-transform"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(7,8,7,0.98) 0%, rgba(7,8,7,0.92) 48%, rgba(7,8,7,0.28) 78%, rgba(7,8,7,0.35) 100%)",
          }}
        />
      </div>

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
