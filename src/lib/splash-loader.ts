export const SPLASH_MAX_WAIT_MS = 6000;
export const SPLASH_MIN_DISPLAY_MS = 650;
export const SPLASH_PACE_MS = 2200;

/**
 * Maps completed vs total asset count into a clamped integer percentage [0..100].
 */
export function computeAssetProgress(
  loadedCount: number,
  totalCount: number
): number {
  if (
    !Number.isFinite(loadedCount) ||
    !Number.isFinite(totalCount) ||
    totalCount <= 0
  ) {
    return 100;
  }
  const ratio = Math.min(1, Math.max(0, loadedCount / totalCount));
  return Math.round(ratio * 100);
}

export interface PacedCounterInput {
  elapsedMs: number;
  paceDurationMs: number;
  assetsLoaded: boolean;
  rawProgress: number;
}

/**
 * Produces a deliberate, monotonic 1..100 loader counter capped at 99 until
 * both real web assets finish loading and the pacing delay completes.
 */
export function computePacedCounter({
  elapsedMs,
  paceDurationMs,
  assetsLoaded,
  rawProgress,
}: PacedCounterInput): number {
  const safeDuration = paceDurationMs > 0 ? paceDurationMs : 1;
  const normalized = Math.min(1, Math.max(0, elapsedMs / safeDuration));
  const eased = 1 - Math.pow(1 - normalized, 3);

  if (assetsLoaded && normalized >= 1 && rawProgress >= 100) {
    return 100;
  }

  return Math.min(99, Math.max(1, Math.round(1 + eased * 98)));
}
