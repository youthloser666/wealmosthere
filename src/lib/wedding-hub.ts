import type { WeddingCountdown } from "@/lib/countdown";

export type HubFilter = "all" | "gallery" | "wall";
export type HubPhotoSection = "gallery" | "wall";

/**
 * Always leads with the couple's editorial gallery at pixel (0,0) and places
 * the live guest Dispocam ("Wall Of Fame") directly beneath it in "all" view.
 */
export function resolveHubSectionOrder(
  _guestPhotoCount: number,
  filter: HubFilter
): HubPhotoSection[] {
  if (filter === "wall") return ["wall"];
  if (filter === "gallery") return ["gallery"];
  return ["gallery", "wall"];
}

/**
 * Formats live countdown tokens compactly for the editorial HUD, MENU, and footer.
 */
export function formatCountdownCompact(countdown: WeddingCountdown): string {
  if (countdown.isPassed) return "TODAY";
  return `${countdown.days}D ${countdown.hours}H ${countdown.minutes}M`;
}

export const BOTTEGA_MOTION = {
  filterVeilInMs: 160,
  filterVeilOutMs: 220,
  preloaderCounterMs: 1700,
  preloaderHoldMs: 250,
  preloaderExitMs: 950,
  preloaderWordmarkPullSec: 1.2,
  filterScrimOpacity: 0.85,
  filterAnimSec: 0.6,
  filterStaggerAmountSec: 0.5,
  menuFadeInSec: 0.45,
  menuFadeOutSec: 0.4,
  gridRevealMs: 1000,
  spreadVeilInMs: 220,
  spreadVeilOutMs: 240,
  spreadDetailLoaderMs: 550,
  spreadScrimLiftSec: 0.8,
  spreadSlideSec: 0.65,
  spreadWheelCooldownMs: 420,
  spreadSwipeThresholdPx: 44,
} as const;

/**
 * Wraps gallery frame navigation cleanly across array boundaries.
 */
export function stepGalleryIndex(
  currentIndex: number,
  delta: number,
  total: number
): number {
  if (total <= 0) return 0;
  return (((currentIndex + delta) % total) + total) % total;
}

/**
 * Formats 1-based editorial spread counter (e.g. "01 / 15").
 */
export function formatFrameCounter(index: number, total: number): string {
  if (total <= 0) return "00 / 00";
  const safeIndex = stepGalleryIndex(index, 0, total);
  const padLen = Math.max(2, String(total).length);
  return `${String(safeIndex + 1).padStart(padLen, "0")} / ${String(total).padStart(padLen, "0")}`;
}

/**
 * Resolves the bottom-left category label beside the rotated "×" trigger.
 */
export function formatActiveFilterLabel(filter: HubFilter): string | null {
  if (filter === "wall") return "Wall Of Fame";
  if (filter === "gallery") return "Gallery";
  return null;
}

export type CollageBreakpoint = "lg" | "bg" | "sm" | "xs";

export interface CollageTileOffset {
  left: number;
  top: number;
  origin: string;
}

const DESKTOP_STAGGER_ORDER: readonly number[] = [0, 3, 1, 4, 2, 5];
const MOBILE_STAGGER_ORDER: readonly number[] = [1, 0, 2, 3, 4, 5, 6, 7];

const COLLAGE_OFFSETS: Record<CollageBreakpoint, readonly CollageTileOffset[]> = {
  lg: [
    { left: 90, top: 210, origin: "left top" },
    { left: 330, top: -285, origin: "left bottom" },
    { left: 130, top: 30, origin: "left top" },
    { left: 30, top: 75, origin: "left top" },
    { left: 0, top: 120, origin: "left top" },
    { left: -180, top: -75, origin: "center top" },
  ],
  bg: [
    { left: 85, top: 201, origin: "left top" },
    { left: 255, top: -139, origin: "left bottom" },
    { left: 170, top: 31, origin: "left top" },
    { left: 80, top: 31, origin: "left top" },
    { left: 0, top: 116, origin: "left top" },
    { left: -85, top: -224, origin: "center top" },
  ],
  sm: [
    { left: -2, top: 41, origin: "left top" },
    { left: 0, top: 150, origin: "left bottom" },
    { left: 238, top: -153, origin: "left top" },
    { left: 94, top: 134, origin: "left top" },
    { left: 95, top: -154, origin: "left top" },
    { left: -98, top: 132, origin: "center top" },
    { left: 93, top: -61, origin: "center top" },
    { left: 94, top: 131, origin: "center top" },
  ],
  xs: [
    { left: 0, top: 45, origin: "left top" },
    { left: 0, top: 80, origin: "left bottom" },
    { left: 112, top: -55, origin: "left top" },
    { left: 45, top: 80, origin: "left top" },
    { left: 45, top: -65, origin: "left top" },
    { left: -45, top: 70, origin: "center top" },
    { left: 44, top: -30, origin: "center top" },
    { left: 45, top: 60, origin: "center top" },
  ],
};

export function resolveCollageBreakpoint(
  viewportWidth: number
): CollageBreakpoint {
  if (viewportWidth >= 1200) return "lg";
  if (viewportWidth >= 1024) return "bg";
  if (viewportWidth >= 768) return "sm";
  return "xs";
}

export function getCollageStaggerOrder(
  breakpoint: CollageBreakpoint
): readonly number[] {
  return breakpoint === "lg" || breakpoint === "bg"
    ? DESKTOP_STAGGER_ORDER
    : MOBILE_STAGGER_ORDER;
}

export function getCollageOffsets(
  breakpoint: CollageBreakpoint
): readonly CollageTileOffset[] {
  return COLLAGE_OFFSETS[breakpoint];
}

/**
 * Pure cubic-bezier easing solver for GSAP without requiring CustomEase plugin.
 */
export function createCubicBezierEase(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): (t: number) => number {
  const sampleX = (u: number) =>
    3 * (1 - u) * (1 - u) * u * x1 + 3 * (1 - u) * u * u * x2 + u * u * u;
  const sampleY = (u: number) =>
    3 * (1 - u) * (1 - u) * u * y1 + 3 * (1 - u) * u * u * y2 + u * u * u;

  return (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;

    let lo = 0;
    let hi = 1;
    let mid = t;
    for (let i = 0; i < 16; i += 1) {
      mid = (lo + hi) * 0.5;
      const x = sampleX(mid);
      if (Math.abs(x - t) < 1e-5) break;
      if (x < t) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    return sampleY(mid);
  };
}
