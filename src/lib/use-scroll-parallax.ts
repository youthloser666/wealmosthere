"use client";

import { useEffect, useRef } from "react";
import { ensureScrollTrigger, getInvitationScroller } from "@/lib/gsap-scroll";
import {
  computeSafeParallaxScale,
  LUXURY_SCROLL_PACING,
} from "@/lib/scroll-physics";

interface UseScrollParallaxOptions {
  bgRangePercent?: number;
  bgFromPercent?: number;
  bgToPercent?: number;
  bgTransformOrigin?: string;
  fgRangePx?: number;
}

export function useScrollParallax(options: UseScrollParallaxOptions = {}) {
  const {
    bgRangePercent = 4,
    bgFromPercent,
    bgToPercent,
    bgTransformOrigin = "50% 50%",
    fgRangePx = 20,
  } = options;

  const sectionRef = useRef<HTMLElement | null>(null);
  const bgRef = useRef<HTMLImageElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const bg = bgRef.current;
    if (!section || !bg) return;

    const { gsap } = ensureScrollTrigger();
    const scroller = getInvitationScroller();
    const fromY = bgFromPercent ?? -bgRangePercent;
    const toY = bgToPercent ?? bgRangePercent;
    const safeScale = computeSafeParallaxScale(bgRangePercent);

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const animateBg = fromY !== 0 || toY !== 0;
        const animateFg = Boolean(contentRef.current && fgRangePx !== 0);

        if (!animateBg) {
          gsap.set(bg, { clearProps: "transform" });
        }

        if (!animateBg && !animateFg) {
          return;
        }

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            scroller,
            start: "top bottom",
            end: "bottom top",
            scrub: LUXURY_SCROLL_PACING.parallaxScrubSec,
            invalidateOnRefresh: true,
          },
        });

        if (animateBg) {
          tl.fromTo(
            bg,
            { yPercent: fromY, scale: safeScale, transformOrigin: bgTransformOrigin },
            {
              yPercent: toY,
              scale: safeScale,
              transformOrigin: bgTransformOrigin,
              ease: "none",
            },
            0
          );
        }

        if (animateFg && contentRef.current) {
          tl.fromTo(
            contentRef.current,
            { y: fgRangePx },
            {
              y: -fgRangePx,
              ease: "none",
            },
            0
          );
        }
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [bgFromPercent, bgRangePercent, bgToPercent, bgTransformOrigin, fgRangePx]);

  return { sectionRef, bgRef, contentRef };
}
