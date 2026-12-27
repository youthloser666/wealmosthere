"use client";

import gsap from "gsap";
import { useEffect, useRef, useState, type RefObject } from "react";
import {
  BOTTEGA_MOTION,
  createCubicBezierEase,
  getCollageOffsets,
  getCollageStaggerOrder,
  resolveCollageBreakpoint,
} from "@/lib/wedding-hub";

interface BottegaPreloaderProps {
  gridContainerRef: RefObject<HTMLElement | null>;
  onStageRelease: () => void;
  onComplete: () => void;
}

export function BottegaPreloader({
  gridContainerRef,
  onStageRelease,
  onComplete,
}: BottegaPreloaderProps) {
  const [percent, setPercent] = useState(1);
  const [backdropReady, setBackdropReady] = useState(false);

  const wordmarkRef = useRef<HTMLParagraphElement | null>(null);
  const counterRef = useRef<HTMLSpanElement | null>(null);
  const onStageReleaseRef = useRef(onStageRelease);
  const onCompleteRef = useRef(onComplete);

  onStageReleaseRef.current = onStageRelease;
  onCompleteRef.current = onComplete;

  useEffect(() => {
    let cancelled = false;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      onStageReleaseRef.current();
      onCompleteRef.current();
      return;
    }

    const containerEl = gridContainerRef.current;
    const allTiles = containerEl
      ? Array.from(
          containerEl.querySelectorAll<HTMLElement>("[data-collage-tile]")
        )
      : [];

    const bp = resolveCollageBreakpoint(window.innerWidth);
    const staggerOrder = getCollageStaggerOrder(bp);
    const offsets = getCollageOffsets(bp);
    const ease = createCubicBezierEase(0.24, 1, 0.52, 1);

    const stagedIndices = staggerOrder.filter((idx) => idx < allTiles.length);
    const stagedSet = new Set(stagedIndices);
    const orderedTiles = stagedIndices.map((idx) => allTiles[idx]);
    const unstagedTiles = allTiles.filter((_, idx) => !stagedSet.has(idx));

    const viewportHeight = window.innerHeight;

    orderedTiles.forEach((tile, d) => {
      const offset = offsets[d] ?? { left: 0, top: 0, origin: "center top" };
      gsap.set(tile, {
        position: "relative",
        top: viewportHeight,
        x: offset.left,
        y: offset.top,
        scale: 0.78,
        transformOrigin: offset.origin,
        padding: 10,
        zIndex: 2,
      });
    });

    if (unstagedTiles.length > 0) {
      gsap.set(unstagedTiles, { autoAlpha: 0 });
    }

    setBackdropReady(true);

    const wordmarkEl = wordmarkRef.current;
    const counterEl = counterRef.current;
    const progressState = { value: 1 };

    const tl = gsap.timeline({
      onComplete: () => {
        if (cancelled) return;
        if (allTiles.length > 0) {
          gsap.set(allTiles, { clearProps: "all" });
        }
        onCompleteRef.current();
      },
    });

    // Boot mask-in: centered wordmark + 1% bottom-right counter
    if (wordmarkEl && counterEl) {
      tl.fromTo(
        [wordmarkEl, counterEl],
        { yPercent: 105 },
        { yPercent: 0, duration: 0.85, ease }
      );
    }

    // Linear 1% -> 100% counter + brief beat at 100%
    tl.to(progressState, {
      value: 100,
      duration: BOTTEGA_MOTION.preloaderCounterMs / 1000,
      ease: "none",
      onUpdate: () => {
        if (!cancelled) {
          setPercent(Math.max(1, Math.min(100, Math.round(progressState.value))));
        }
      },
    });
    tl.to({}, { duration: BOTTEGA_MOTION.preloaderHoldMs / 1000 });

    // Counter exits upward out of its mask
    if (counterEl) {
      tl.to(counterEl, { yPercent: -130, duration: 0.9, ease });
      tl.set(counterEl, { autoAlpha: 0 });
    }

    // Stage 1: Floating asymmetric collage rise through mix-blend-difference wordmark
    if (orderedTiles.length > 0) {
      tl.to(orderedTiles, {
        top: 0,
        duration: 1.2,
        stagger: 0.15,
        ease,
      });

      // Stage 2: Simultaneous snap-to-monolith expansion + centered wordmark exit
      tl.to(orderedTiles, {
        x: 0,
        y: 0,
        scale: 1,
        padding: 0,
        duration: BOTTEGA_MOTION.preloaderWordmarkPullSec,
        ease,
      });
    }

    if (wordmarkEl) {
      tl.to(
        wordmarkEl,
        {
          yPercent: -105,
          duration: BOTTEGA_MOTION.preloaderWordmarkPullSec,
          ease,
        },
        orderedTiles.length > 0 ? "<" : undefined
      );
      tl.call(
        () => {
          if (!cancelled) {
            onStageReleaseRef.current();
          }
        },
        undefined,
        "<0.18"
      );
    } else {
      tl.call(() => {
        if (!cancelled) {
          onStageReleaseRef.current();
        }
      });
    }

    return () => {
      cancelled = true;
      tl.kill();
      if (allTiles.length > 0) {
        gsap.set(allTiles, { clearProps: "all" });
      }
    };
  }, [gridContainerRef]);

  return (
    <>
      {!backdropReady && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[85] bg-white motion-reduce:hidden"
        />
      )}

      {/* Centered wordmark uses mix-blend-difference so rising collage prints invert live */}
      <div
        role="status"
        aria-label="Memuat galeri pernikahan"
        className="hub-grotesk pointer-events-none fixed inset-0 z-[90] flex items-center justify-center mix-blend-difference motion-reduce:hidden"
      >
        <div className="overflow-hidden px-4">
          <p
            ref={wordmarkRef}
            style={{ transform: "translateY(105%)" }}
            className="text-center text-[clamp(30px,6.4vw,88px)] font-semibold uppercase leading-none tracking-[-0.02em] text-white"
          >
            Nisa &amp; Reyfaldi
          </p>
        </div>
      </div>

      {/* Bottom-right live counter clear of bottom-left "+" trigger */}
      <div
        aria-hidden="true"
        className="hub-grotesk pointer-events-none fixed bottom-[15px] right-[15px] z-[91] overflow-hidden text-right motion-reduce:hidden lg:bottom-[30px] lg:right-[30px]"
      >
        <span
          ref={counterRef}
          style={{ transform: "translateY(105%)" }}
          className="block tabular-nums text-[24px] font-semibold leading-[1.15] text-black lg:text-[30px]"
        >
          {percent}%
        </span>
      </div>
    </>
  );
}
