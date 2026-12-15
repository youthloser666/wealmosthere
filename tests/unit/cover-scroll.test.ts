import { describe, expect, it } from "vitest";
import {
  GALLERY_MAX_VISIBLE_DEPTH,
  computeCoverCurtainPercent,
  computePolaroidStackDepth,
  getPolaroidCardRotation,
} from "@/lib/cover-scroll";

describe("computeCoverCurtainPercent", () => {
  it("keeps curtain below oval at start and fully raised at end", () => {
    expect(computeCoverCurtainPercent(0)).toBe(100);
    expect(computeCoverCurtainPercent(0.12)).toBe(100);
    expect(computeCoverCurtainPercent(0.72)).toBe(0);
    expect(computeCoverCurtainPercent(1)).toBe(0);
  });

  it("rises smoothly from 100% to 0% at midpoint scroll", () => {
    expect(computeCoverCurtainPercent(0.42)).toBe(50);
  });

  it("snaps cleanly at midpoint when reduced motion is enabled", () => {
    expect(computeCoverCurtainPercent(0.49, true)).toBe(100);
    expect(computeCoverCurtainPercent(0.5, true)).toBe(0);
  });
});

describe("Polaroid stack helpers", () => {
  it("alternates -2 and +2 degree rotation across cards", () => {
    expect(getPolaroidCardRotation(0)).toBe(-2);
    expect(getPolaroidCardRotation(1)).toBe(2);
    expect(getPolaroidCardRotation(2)).toBe(-2);
  });

  it("reduces scale and dims buried cards progressively", () => {
    expect(computePolaroidStackDepth(0)).toEqual({
      scale: 1,
      yOffsetPx: -0,
      dimOpacity: 1,
      hidden: false,
    });
    const buried = computePolaroidStackDepth(3);
    expect(buried.scale).toBeCloseTo(0.925, 3);
    expect(buried.yOffsetPx).toBe(-18);
    expect(buried.dimOpacity).toBeCloseTo(0.76, 2);
    expect(buried.hidden).toBe(false);
  });

  it("culls cards buried at or beyond GALLERY_MAX_VISIBLE_DEPTH and restores shallower depths", () => {
    expect(GALLERY_MAX_VISIBLE_DEPTH).toBe(4);
    for (const deep of [GALLERY_MAX_VISIBLE_DEPTH, 5, 10]) {
      const buried = computePolaroidStackDepth(deep);
      expect(buried.hidden).toBe(true);
      expect(buried.dimOpacity).toBe(0);
    }
    for (const visible of [0, 1, 2, 3]) {
      const restored = computePolaroidStackDepth(visible);
      expect(restored.hidden).toBe(false);
      expect(restored.dimOpacity).toBeGreaterThan(0);
    }
  });
});
