import { describe, expect, it } from "vitest";
import {
  buildTopArchCapPath,
  computeArchCapCurvature,
} from "@/lib/curve-swipe";

describe("computeArchCapCurvature", () => {
  it("stays flat at 0 before QuoteSection enters and flattens back to 0 at top dock", () => {
    expect(computeArchCapCurvature(0)).toBe(0);
    expect(computeArchCapCurvature(-0.25)).toBe(0);
    expect(computeArchCapCurvature(1)).toBeCloseTo(0, 4);
    expect(computeArchCapCurvature(1.4)).toBeCloseTo(0, 4);
  });

  it("reaches peak convex curvature of 1.0 at midpoint entrance", () => {
    expect(computeArchCapCurvature(0.5)).toBe(1);
    expect(computeArchCapCurvature(0.25)).toBeCloseTo(Math.SQRT1_2, 3);
  });

  it("disables arch curvature when reduced motion is enabled or input is non-finite", () => {
    expect(computeArchCapCurvature(0.5, true)).toBe(0);
    expect(computeArchCapCurvature(Number.NaN)).toBe(0);
  });
});

describe("buildTopArchCapPath", () => {
  it("renders flat bottom line at curvature 0 and full convex dome at curvature 1", () => {
    expect(buildTopArchCapPath(0)).toBe("M 0 100 Q 50 100 100 100 Z");
    expect(buildTopArchCapPath(1)).toBe("M 0 100 Q 50 -100 100 100 Z");
  });

  it("raises quadratic control point proportionally at intermediate curvature", () => {
    expect(buildTopArchCapPath(0.5)).toBe("M 0 100 Q 50 0 100 100 Z");
  });

  it("clamps out-of-range and non-finite inputs cleanly", () => {
    expect(buildTopArchCapPath(-1)).toBe(buildTopArchCapPath(0));
    expect(buildTopArchCapPath(2)).toBe(buildTopArchCapPath(1));
    expect(buildTopArchCapPath(Number.NaN)).toBe(buildTopArchCapPath(0));
  });
});
