/**
 * Luxury cinematic scroll calibration constants synchronized with slower ballad
 * pacing while preserving native mobile hardware touch physics (syncTouch: false).
 */
export const LUXURY_SCROLL_PACING = {
  desktopLerp: 0.055,
  desktopWheelMultiplier: 0.65,
  coverScrubSec: 0.95,
  quoteArchScrubSec: 0.9,
  parallaxScrubSec: 1.05,
  galleryScrubSec: 1.15,
  quoteSnapDurationSec: 1.05,
  revealDurationSec: 0.95,
} as const;

/**
 * Computes a frame-rate-independent exponential smoothing factor from elapsed dtMs,
 * calibrated against a baseline 60Hz (16.667ms) lerp factor so 60Hz, 90Hz, and
 * 120Hz+ displays produce uniform inertial deceleration.
 */
export function computeFrameIndependentLerp(
  dtMs: number,
  lerpAt60Hz = 0.1
): number {
  if (dtMs <= 0) return 0;
  const clampedLerp = Math.min(0.9999, Math.max(0.0001, lerpAt60Hz));
  const frameRatio = dtMs / (1000 / 60);
  return Number((1 - Math.pow(1 - clampedLerp, frameRatio)).toFixed(6));
}

/**
 * Maps normalized scroll progress [0..1] linearly to [-maxRange..+maxRange].
 */
export function computeParallaxOffset(
  progress: number,
  maxRange: number
): number {
  const clamped = Math.min(1, Math.max(0, progress));
  return Number(((clamped * 2 - 1) * maxRange).toFixed(4));
}

/**
 * Computes the minimum symmetric background scale factor required so vertical
 * yPercent parallax travel never exposes empty edges or forces excess overscan crop.
 */
export function computeSafeParallaxScale(bgRangePercent: number): number {
  const range = Math.abs(bgRangePercent);
  if (range === 0) return 1;
  return Number((1 + (range * 2) / 100).toFixed(4));
}

export interface QuoteSnapInput {
  progress: number;
  startScrollTop: number;
  endScrollTop: number;
  lastDirection: number;
}

/**
 * Resolves automatic snap-to-top target when scrolling downward past mid-screen
 * into "With Love", preventing stops mid-transition while leaving reverse scroll free.
 */
export function computeQuoteSnapTarget({
  progress,
  startScrollTop,
  endScrollTop,
  lastDirection,
}: QuoteSnapInput): number | null {
  if (
    !Number.isFinite(progress) ||
    !Number.isFinite(startScrollTop) ||
    !Number.isFinite(endScrollTop) ||
    endScrollTop <= startScrollTop
  ) {
    return null;
  }

  if (lastDirection >= 0 && progress >= 0.42 && progress < 0.98) {
    return endScrollTop;
  }

  return null;
}
