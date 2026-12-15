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

export const TOUCH_SWIPE_GUARD = {
  velocityThresholdPxPerMs: 0.65,
  dragThresholdRatio: 0.55,
  maxTravelViewportRatio: 0.85,
  settleDurationSec: 0.65,
} as const;

export interface LongTouchSwipeInput {
  velocityPxPerMs: number;
  dragDistancePx: number;
  viewportHeight: number;
}

/**
 * Returns true when a single-finger mobile gesture qualifies as a fast fling or
 * overly long drag that should be bounded to prevent skipping sections.
 */
export function isLongTouchSwipe({
  velocityPxPerMs,
  dragDistancePx,
  viewportHeight,
}: LongTouchSwipeInput): boolean {
  if (
    !Number.isFinite(velocityPxPerMs) ||
    !Number.isFinite(dragDistancePx) ||
    !Number.isFinite(viewportHeight) ||
    viewportHeight <= 0
  ) {
    return false;
  }

  return (
    Math.abs(velocityPxPerMs) > TOUCH_SWIPE_GUARD.velocityThresholdPxPerMs ||
    Math.abs(dragDistancePx) >
      viewportHeight * TOUCH_SWIPE_GUARD.dragThresholdRatio
  );
}

export interface BoundedTouchSwipeInput {
  startScrollTop: number;
  currentScrollTop: number;
  viewportHeight: number;
  maxScrollTop: number;
  direction: number;
}

/**
 * Caps overly long mobile touch flings within 0.85x viewport distance from gesture
 * start without snapping backward if the user already dragged further manually.
 */
export function computeBoundedTouchSwipeTarget({
  startScrollTop,
  currentScrollTop,
  viewportHeight,
  maxScrollTop,
  direction,
}: BoundedTouchSwipeInput): number {
  const safeMax = Number.isFinite(maxScrollTop) ? Math.max(0, maxScrollTop) : 0;
  const clampedCurrent = Number.isFinite(currentScrollTop)
    ? Math.max(0, Math.min(safeMax, currentScrollTop))
    : 0;

  if (
    !Number.isFinite(startScrollTop) ||
    !Number.isFinite(viewportHeight) ||
    viewportHeight <= 0 ||
    direction === 0
  ) {
    return clampedCurrent;
  }

  const maxTravel = Math.round(
    viewportHeight * TOUCH_SWIPE_GUARD.maxTravelViewportRatio
  );
  const sign = direction > 0 ? 1 : -1;
  const bound = Math.max(
    0,
    Math.min(safeMax, startScrollTop + sign * maxTravel)
  );

  if (sign > 0) {
    return clampedCurrent >= bound ? clampedCurrent : bound;
  }

  return clampedCurrent <= bound ? clampedCurrent : bound;
}
