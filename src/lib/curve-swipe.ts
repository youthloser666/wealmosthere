function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/**
 * Maps QuoteSection's top-to-bottom entrance progress [0..1] into a smooth
 * convex dome curvature factor [0..1..0] that opens as the arch enters view
 * and flattens seamlessly when "With Love" docks at the top edge.
 */
export function computeArchCapCurvature(
  progress: number,
  reducedMotion = false
): number {
  if (reducedMotion) return 0;
  const clamped = clamp01(progress);
  return Number(Math.sin(clamped * Math.PI).toFixed(4));
}

/**
 * Builds an SVG path inside viewBox="0 0 100 100" representing a top dark
 * convex arch cap above QuoteSection (y=100 bottom seam -> apex at y=0 when curvature=1).
 */
export function buildTopArchCapPath(curvature: number): string {
  const c = clamp01(curvature);
  const ctrlY = Number((100 - c * 200).toFixed(3));
  return `M 0 100 Q 50 ${ctrlY} 100 100 Z`;
}
