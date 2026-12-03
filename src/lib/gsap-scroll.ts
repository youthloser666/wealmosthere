import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let registered = false;

/**
 * Registers GSAP ScrollTrigger once and configures mobile resize immunity
 * so dynamic mobile address bars (Safari/Chrome/WA webview) never cause jitter.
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
