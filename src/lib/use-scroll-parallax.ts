"use client";

import { useEffect, useRef } from "react";
import { ensureScrollTrigger, getInvitationScroller } from "@/lib/gsap-scroll";

interface UseScrollParallaxOptions {
  bgRangePercent?: number;
  fgRangePx?: number;
}

export function useScrollParallax(options: UseScrollParallaxOptions = {}) {
  const { bgRangePercent = 6, fgRangePx = 14 } = options;

  const sectionRef = useRef<HTMLElement | null>(null);
  const bgRef = useRef<HTMLImageElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const bg = bgRef.current;
    if (!section || !bg) return;

    const { gsap } = ensureScrollTrigger();
    const scroller = getInvitationScroller();

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          bg,
          { yPercent: -bgRangePercent },
          {
            yPercent: bgRangePercent,
            ease: "none",
            scrollTrigger: {
              trigger: section,
              scroller,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
              invalidateOnRefresh: true,
            },
          }
        );

        if (contentRef.current && fgRangePx !== 0) {
          gsap.fromTo(
            contentRef.current,
            { y: fgRangePx },
            {
              y: -fgRangePx,
              ease: "none",
              scrollTrigger: {
                trigger: section,
                scroller,
                start: "top bottom",
                end: "bottom top",
                scrub: true,
                invalidateOnRefresh: true,
              },
            }
          );
        }
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [bgRangePercent, fgRangePx]);

  return { sectionRef, bgRef, contentRef };
}
