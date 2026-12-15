"use client";

import { useEffect, useRef } from "react";
import {
  buildTopArchCapPath,
  computeArchCapCurvature,
} from "@/lib/curve-swipe";
import { ensureScrollTrigger, getInvitationScroller } from "@/lib/gsap-scroll";
import { useScrollParallax } from "@/lib/use-scroll-parallax";
import {
  computeQuoteSnapTarget,
  LUXURY_SCROLL_PACING,
} from "@/lib/scroll-physics";

interface QuoteSectionProps {
  onRequestScrollTo?: (scrollTop: number) => void;
}

export function QuoteSection({ onRequestScrollTo }: QuoteSectionProps) {
  const { sectionRef, bgRef, contentRef } = useScrollParallax({
    bgRangePercent: 5,
    fgRangePx: 30,
  });
  const archPathRef = useRef<SVGPathElement | null>(null);
  const lastDirectionRef = useRef(1);
  const scrollCallbackRef = useRef(onRequestScrollTo);
  scrollCallbackRef.current = onRequestScrollTo;

  useEffect(() => {
    const section = sectionRef.current;
    const archPath = archPathRef.current;
    if (!section || !archPath) return;

    const { gsap, ScrollTrigger } = ensureScrollTrigger();
    const scroller = getInvitationScroller();
    let isSnapping = false;
    let triggerInstance: ScrollTrigger | null = null;

    const handleScrollEnd = () => {
      if (isSnapping || !triggerInstance || !scrollCallbackRef.current) return;
      const target = computeQuoteSnapTarget({
        progress: triggerInstance.progress,
        startScrollTop: triggerInstance.start,
        endScrollTop: triggerInstance.end,
        lastDirection: lastDirectionRef.current,
      });
      if (target !== null) {
        isSnapping = true;
        scrollCallbackRef.current(target);
        window.setTimeout(() => {
          isSnapping = false;
        }, 1120);
      }
    };

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        archPath.setAttribute("d", buildTopArchCapPath(0));
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        archPath.setAttribute("d", buildTopArchCapPath(0));
        let lastCurvature = 0;

        const archProxy = { progress: 0 };
        const archTween = gsap.to(archProxy, {
          progress: 1,
          ease: "none",
          scrollTrigger: {
            trigger: section,
            scroller,
            start: "top bottom",
            end: "top top",
            scrub: LUXURY_SCROLL_PACING.quoteArchScrubSec,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              lastDirectionRef.current = self.direction;
            },
          },
          onUpdate: () => {
            const curvature = computeArchCapCurvature(archProxy.progress, false);
            if (
              Math.abs(curvature - lastCurvature) >= 0.002 ||
              (curvature === 0 && lastCurvature !== 0)
            ) {
              lastCurvature = curvature;
              archPath.setAttribute("d", buildTopArchCapPath(curvature));
            }
          },
        });
        triggerInstance = archTween.scrollTrigger ?? null;

        ScrollTrigger.addEventListener("scrollEnd", handleScrollEnd);
      });
    }, sectionRef);

    return () => {
      ScrollTrigger.removeEventListener("scrollEnd", handleScrollEnd);
      ctx.revert();
    };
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
          src="/images/quote-bg.webp"
          alt="Nisa dan Reyfaldi"
          className="absolute inset-0 h-full w-full object-cover object-bottom"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(7,8,7,0.92) 0%, rgba(7,8,7,0.78) 32%, rgba(7,8,7,0.18) 54%, rgba(7,8,7,0) 68%, rgba(7,8,7,0) 100%)",
          }}
        />
      </div>

      <div
        ref={contentRef}
        className="relative z-10 flex flex-col items-center pt-2"
      >
        <h2 className="font-display-script text-[42px] leading-none text-[#f4f1ea]">
          With Love
        </h2>

        <p className="mt-6 max-w-[305px] font-serif text-[13.5px] leading-[1.55] text-[#f4f1ea]/95">
          &ldquo;Di antara tanda-tanda (kebesaran)-Nya ialah bahwa Dia
          menciptakan pasangan-pasangan untukmu dari (jenis) dirimu sendiri agar
          kamu merasa tenteram kepadanya. Dia menjadikan di antaramu rasa cinta
          dan kasih sayang. Sesungguhnya pada yang demikian itu benar-benar
          terdapat tanda-tanda (kebesaran Allah) bagi kaum yang berpikir.&rdquo;
        </p>

        <p className="mt-5 font-serif text-[14px] tracking-wide text-[#f4f1ea]/90">
          (Qs. Ar-Rum : 21)
        </p>
      </div>

      <div className="relative z-10 h-28" />
    </section>
  );
}
