import { describe, expect, it } from "vitest";
import {
  BOTTEGA_MOTION,
  createCubicBezierEase,
  formatActiveFilterLabel,
  formatCountdownCompact,
  formatFrameCounter,
  getCollageOffsets,
  getCollageStaggerOrder,
  resolveCollageBreakpoint,
  resolveHubSectionOrder,
  stepGalleryIndex,
} from "@/lib/wedding-hub";

describe("wedding hub pure helpers", () => {
  it("always leads with couple gallery above Wall of Fame regardless of guest photo count", () => {
    expect(resolveHubSectionOrder(0, "all")).toEqual(["gallery", "wall"]);
    expect(resolveHubSectionOrder(5, "all")).toEqual(["gallery", "wall"]);
  });

  it("isolates Wall of Fame or Gallery when explicitly filtered", () => {
    expect(resolveHubSectionOrder(0, "wall")).toEqual(["wall"]);
    expect(resolveHubSectionOrder(6, "gallery")).toEqual(["gallery"]);
  });

  it("formats countdown compactly for editorial HUD and menu", () => {
    expect(
      formatCountdownCompact({
        days: "12",
        hours: "04",
        minutes: "30",
        isPassed: false,
      })
    ).toBe("12D 04H 30M");

    expect(
      formatCountdownCompact({
        days: "00",
        hours: "00",
        minutes: "00",
        isPassed: true,
      })
    ).toBe("TODAY");
  });

  it("wraps gallery spread index safely across boundaries", () => {
    expect(stepGalleryIndex(0, -1, 15)).toBe(14);
    expect(stepGalleryIndex(14, 1, 15)).toBe(0);
    expect(stepGalleryIndex(5, 2, 15)).toBe(7);
    expect(stepGalleryIndex(3, 1, 0)).toBe(0);
  });

  it("formats 1-based editorial spread frame counters", () => {
    expect(formatFrameCounter(0, 15)).toBe("01 / 15");
    expect(formatFrameCounter(14, 15)).toBe("15 / 15");
    expect(formatFrameCounter(0, 0)).toBe("00 / 00");
  });

  it("resolves bottom-left active category labels without PREWEDDING text", () => {
    expect(formatActiveFilterLabel("all")).toBeNull();
    expect(formatActiveFilterLabel("wall")).toBe("Wall Of Fame");
    expect(formatActiveFilterLabel("gallery")).toBe("Gallery");
  });

  it("resolves Bottega53 collage breakpoints, stagger orders, and scatter tables", () => {
    expect(resolveCollageBreakpoint(1440)).toBe("lg");
    expect(resolveCollageBreakpoint(1100)).toBe("bg");
    expect(resolveCollageBreakpoint(900)).toBe("sm");
    expect(resolveCollageBreakpoint(390)).toBe("xs");

    expect(getCollageStaggerOrder("lg")).toEqual([0, 3, 1, 4, 2, 5]);
    expect(getCollageStaggerOrder("bg")).toEqual([0, 3, 1, 4, 2, 5]);
    expect(getCollageStaggerOrder("sm")).toEqual([1, 0, 2, 3, 4, 5, 6, 7]);
    expect(getCollageStaggerOrder("xs")).toEqual([1, 0, 2, 3, 4, 5, 6, 7]);

    expect(getCollageOffsets("lg")).toHaveLength(6);
    expect(getCollageOffsets("bg")).toHaveLength(6);
    expect(getCollageOffsets("sm")).toHaveLength(8);
    expect(getCollageOffsets("xs")).toHaveLength(8);

    expect(getCollageOffsets("lg")[0]).toEqual({
      left: 90,
      top: 210,
      origin: "left top",
    });
    expect(getCollageOffsets("xs")[2]).toEqual({
      left: 112,
      top: -55,
      origin: "left top",
    });
  });

  it("solves cubic-bezier(0.24, 1, 0.52, 1) accurately and monotonically", () => {
    const ease = createCubicBezierEase(0.24, 1, 0.52, 1);
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    expect(ease(0.25)).toBeGreaterThan(0.25);
    expect(ease(0.5)).toBeGreaterThan(ease(0.25));
    expect(ease(0.75)).toBeGreaterThan(ease(0.5));
  });

  it("omits idle auto-scroll keys and defines Bottega53 filter/menu/photo motion timings", () => {
    expect("idleAutoScrollDelayMs" in BOTTEGA_MOTION).toBe(false);
    expect("desktopCrawlPxPerSec" in BOTTEGA_MOTION).toBe(false);
    expect("mobileCrawlPxPerSec" in BOTTEGA_MOTION).toBe(false);
    expect(BOTTEGA_MOTION.preloaderCounterMs).toBe(1700);
    expect(BOTTEGA_MOTION.preloaderHoldMs).toBe(250);
    expect(BOTTEGA_MOTION.preloaderWordmarkPullSec).toBe(1.2);
    expect(BOTTEGA_MOTION.filterScrimOpacity).toBe(0.85);
    expect(BOTTEGA_MOTION.filterAnimSec).toBe(0.6);
    expect(BOTTEGA_MOTION.filterStaggerAmountSec).toBe(0.5);
    expect(BOTTEGA_MOTION.menuFadeInSec).toBe(0.45);
    expect(BOTTEGA_MOTION.menuFadeOutSec).toBe(0.4);
    expect(BOTTEGA_MOTION.gridRevealMs).toBe(1000);
    expect(BOTTEGA_MOTION.spreadVeilInMs).toBe(220);
    expect(BOTTEGA_MOTION.spreadVeilOutMs).toBe(240);
    expect(BOTTEGA_MOTION.spreadDetailLoaderMs).toBe(550);
    expect(BOTTEGA_MOTION.spreadScrimLiftSec).toBe(0.8);
    expect(BOTTEGA_MOTION.spreadSlideSec).toBe(0.65);
    expect(BOTTEGA_MOTION.spreadWheelCooldownMs).toBe(420);
    expect(BOTTEGA_MOTION.spreadSwipeThresholdPx).toBe(44);
  });
});
