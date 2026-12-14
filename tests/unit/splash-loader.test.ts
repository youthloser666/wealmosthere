import { describe, expect, it } from "vitest";
import {
  SPLASH_MAX_WAIT_MS,
  SPLASH_MIN_DISPLAY_MS,
  SPLASH_PACE_MS,
  computeAssetProgress,
  computePacedCounter,
} from "@/lib/splash-loader";

describe("splash-loader constants", () => {
  it("defines sensible min display, pace delay, and max safety timeout bounds", () => {
    expect(SPLASH_MIN_DISPLAY_MS).toBeGreaterThanOrEqual(300);
    expect(SPLASH_PACE_MS).toBeGreaterThanOrEqual(1500);
    expect(SPLASH_MAX_WAIT_MS).toBeGreaterThan(SPLASH_PACE_MS);
  });
});

describe("computeAssetProgress", () => {
  it("computes clamped integer percentages cleanly", () => {
    expect(computeAssetProgress(0, 10)).toBe(0);
    expect(computeAssetProgress(5, 10)).toBe(50);
    expect(computeAssetProgress(10, 10)).toBe(100);
    expect(computeAssetProgress(15, 10)).toBe(100);
    expect(computeAssetProgress(-3, 10)).toBe(0);
  });

  it("returns 100 when totalCount is zero or non-finite inputs appear", () => {
    expect(computeAssetProgress(0, 0)).toBe(100);
    expect(computeAssetProgress(Number.NaN, 10)).toBe(100);
    expect(computeAssetProgress(3, Number.NaN)).toBe(100);
  });
});

describe("computePacedCounter", () => {
  it("starts at 1 and paces smoothly up to 99 while delay runs or assets remain loading", () => {
    expect(
      computePacedCounter({
        elapsedMs: 0,
        paceDurationMs: 2200,
        assetsLoaded: true,
        rawProgress: 100,
      })
    ).toBe(1);

    const mid = computePacedCounter({
      elapsedMs: 1100,
      paceDurationMs: 2200,
      assetsLoaded: true,
      rawProgress: 100,
    });
    expect(mid).toBeGreaterThan(50);
    expect(mid).toBeLessThan(99);

    expect(
      computePacedCounter({
        elapsedMs: 2600,
        paceDurationMs: 2200,
        assetsLoaded: false,
        rawProgress: 80,
      })
    ).toBe(99);
  });

  it("reaches 100 only once both pacing duration and asset loading complete", () => {
    expect(
      computePacedCounter({
        elapsedMs: 2200,
        paceDurationMs: 2200,
        assetsLoaded: true,
        rawProgress: 100,
      })
    ).toBe(100);
  });
});
