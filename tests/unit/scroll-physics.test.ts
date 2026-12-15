import { describe, expect, it } from "vitest";
import {
  computeFrameIndependentLerp,
  computeParallaxOffset,
  computeQuoteSnapTarget,
  computeSafeParallaxScale,
  LUXURY_SCROLL_PACING,
} from "@/lib/scroll-physics";

describe("computeFrameIndependentLerp", () => {
  it("keeps damping consistent between 60Hz and 120Hz frame rates", () => {
    const step60 = computeFrameIndependentLerp(1000 / 60, 0.1);
    const step120 = computeFrameIndependentLerp(1000 / 120, 0.1);

    // Remaining distance after 1 frame at 60Hz vs 2 frames at 120Hz must match
    const remaining60 = 1 - step60;
    const remaining120TwoFrames = Math.pow(1 - step120, 2);

    expect(step60).toBeCloseTo(0.1, 4);
    expect(remaining120TwoFrames).toBeCloseTo(remaining60, 3);
  });

  it("returns 0 when delta time is <= 0", () => {
    expect(computeFrameIndependentLerp(0, 0.1)).toBe(0);
    expect(computeFrameIndependentLerp(-5, 0.1)).toBe(0);
  });
});

describe("computeParallaxOffset", () => {
  it("maps progress across [-maxRange..+maxRange] and clamps boundaries", () => {
    expect(computeParallaxOffset(-0.5, 6)).toBe(-6);
    expect(computeParallaxOffset(0, 6)).toBe(-6);
    expect(computeParallaxOffset(0.5, 6)).toBe(0);
    expect(computeParallaxOffset(1, 6)).toBe(6);
    expect(computeParallaxOffset(1.8, 6)).toBe(6);
  });
});

describe("computeSafeParallaxScale", () => {
  it("returns uncropped scale 1 when bgRangePercent is 0", () => {
    expect(computeSafeParallaxScale(0)).toBe(1);
  });

  it("computes symmetric safe bleed scale matching vertical parallax range", () => {
    expect(computeSafeParallaxScale(2)).toBe(1.04);
    expect(computeSafeParallaxScale(-2)).toBe(1.04);
    expect(computeSafeParallaxScale(6)).toBe(1.12);
  });
});

describe("computeQuoteSnapTarget", () => {
  it("snaps downward past mid-screen directly to top of With Love", () => {
    expect(
      computeQuoteSnapTarget({
        progress: 0.45,
        startScrollTop: 800,
        endScrollTop: 1600,
        lastDirection: 1,
      })
    ).toBe(1600);
  });

  it("does not snap before midpoint, when already docked, or while scrolling back up", () => {
    expect(
      computeQuoteSnapTarget({
        progress: 0.3,
        startScrollTop: 800,
        endScrollTop: 1600,
        lastDirection: 1,
      })
    ).toBeNull();

    expect(
      computeQuoteSnapTarget({
        progress: 0.99,
        startScrollTop: 800,
        endScrollTop: 1600,
        lastDirection: 1,
      })
    ).toBeNull();

    expect(
      computeQuoteSnapTarget({
        progress: 0.6,
        startScrollTop: 800,
        endScrollTop: 1600,
        lastDirection: -1,
      })
    ).toBeNull();
  });
});

describe("LUXURY_SCROLL_PACING", () => {
  it("calibrates calmer desktop Lenis inertia and wheel step multiplier", () => {
    expect(LUXURY_SCROLL_PACING.desktopLerp).toBeGreaterThan(0.02);
    expect(LUXURY_SCROLL_PACING.desktopLerp).toBeLessThan(0.1);
    expect(LUXURY_SCROLL_PACING.desktopWheelMultiplier).toBeGreaterThan(0.4);
    expect(LUXURY_SCROLL_PACING.desktopWheelMultiplier).toBeLessThan(1);
  });

  it("keeps numeric GSAP scrub damping and entrance durations within luxury bounds", () => {
    const scrubs = [
      LUXURY_SCROLL_PACING.coverScrubSec,
      LUXURY_SCROLL_PACING.quoteArchScrubSec,
      LUXURY_SCROLL_PACING.parallaxScrubSec,
      LUXURY_SCROLL_PACING.galleryScrubSec,
    ];
    for (const scrubSec of scrubs) {
      expect(scrubSec).toBeGreaterThanOrEqual(0.7);
      expect(scrubSec).toBeLessThanOrEqual(1.5);
    }

    expect(LUXURY_SCROLL_PACING.quoteSnapDurationSec).toBeGreaterThanOrEqual(
      0.8
    );
    expect(LUXURY_SCROLL_PACING.quoteSnapDurationSec).toBeLessThanOrEqual(1.3);

    expect(LUXURY_SCROLL_PACING.revealDurationSec).toBeGreaterThanOrEqual(0.7);
    expect(LUXURY_SCROLL_PACING.revealDurationSec).toBeLessThanOrEqual(1.2);
  });
});
