import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export const INVITATION_SCROLLER_ID = "invitation-scroller";

let registered = false;

/**
 * Registers GSAP ScrollTrigger once and configures mobile resize immunity
 * so dynamic mobile address bars never cause jitter.
 */
export function ensureScrollTrigger(): {
  gsap: typeof gsap;
  ScrollTrigger: typeof ScrollTrigger;
} {
  if (!registered && typeof window !== "undefined") {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({
      ignoreMobileResize: true,
    });
    registered = true;
  }
  return { gsap, ScrollTrigger };
}

/**
 * Resolves the fixed-bar invitation scroll container element on the client.
 */
export function getInvitationScroller(): HTMLElement | Window {
  if (typeof document === "undefined") {
    return globalThis as unknown as Window;
  }
  return document.getElementById(INVITATION_SCROLLER_ID) ?? window;
}
