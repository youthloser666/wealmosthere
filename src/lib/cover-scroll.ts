function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/**
 * Computes the vertical translateY percentage [100..0] for the bottom-to-top
 * curtain reveal of the wedding date inside the Cover oval.
 */
export function computeCoverCurtainPercent(
  progress: number,
  reducedMotion = false
): number {
  const p = clamp01(progress);

  if (reducedMotion) {
    return p < 0.5 ? 100 : 0;
  }

  const start = 0.12;
  const end = 0.72;
  if (p <= start) return 100;
  if (p >= end) return 0;

  const t = (p - start) / (end - start);
  return Number(((1 - t) * 100).toFixed(2));
}

/**
 * Alternating Polaroid deck tilt (-2 deg / +2 deg) matching physical photo stacks.
 */
export function getPolaroidCardRotation(index: number): number {
  return index % 2 === 0 ? -2 : 2;
}

export const GALLERY_MAX_VISIBLE_DEPTH = 4;

/**
 * Scale, vertical offset, and visibility culling for buried Polaroid cards.
 */
export function computePolaroidStackDepth(buriedCount: number): {
  scale: number;
  yOffsetPx: number;
  dimOpacity: number;
  hidden: boolean;
} {
  const clamped = Math.max(0, buriedCount);
  const hidden = clamped >= GALLERY_MAX_VISIBLE_DEPTH;
  return {
    scale: Number(Math.max(0.86, 1 - clamped * 0.025).toFixed(3)),
    yOffsetPx: -Math.min(28, clamped * 6),
    dimOpacity: hidden ? 0 : Number(Math.max(0.55, 1 - clamped * 0.08).toFixed(2)),
    hidden,
  };
}
