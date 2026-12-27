"use client";

import gsap from "gsap";
import { useEffect, useRef, useState } from "react";
import type { ContactSheetItem } from "@/components/hub/ContactSheetGrid";
import { SpinText } from "@/components/hub/SpinText";
import {
  BOTTEGA_MOTION,
  createCubicBezierEase,
  formatFrameCounter,
  type HubFilter,
} from "@/lib/wedding-hub";
import { VENUE_MAPS_URL } from "@/lib/whatsapp-share";

function useAnimatedPresence(open: boolean, exitMs = 360) {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (open) {
      setMounted(true);
      if (prefersReducedMotion) {
        setVisible(true);
        return;
      }
      const raf = window.requestAnimationFrame(() => {
        setVisible(true);
      });
      return () => window.cancelAnimationFrame(raf);
    }

    setVisible(false);
    if (prefersReducedMotion) {
      setMounted(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setMounted(false);
    }, exitMs);
    return () => window.clearTimeout(timer);
  }, [exitMs, open]);

  return { mounted, visible };
}

const EASE_STYLE = {
  transitionTimingFunction: "cubic-bezier(0.24, 1, 0.52, 1)",
} as const;

const MENU_HUD_TEXT_CLASS =
  "hub-grotesk text-[20px] font-semibold uppercase leading-none tracking-[0.01em] [font-variation-settings:'wght'_640,'opsz'_44] text-white md:text-[25px] min-[1440px]:text-[30px]";

interface BottegaMenuOverlayProps {
  open: boolean;
  countdownLabel: string;
  soundPlaying: boolean;
  onClose: () => void;
  onResetTop: () => void;
  onSelectFilter: (filter: HubFilter) => void;
  onJumpWishes: () => void;
  onSaveTheDate: () => void;
  onToggleSound: () => void;
}

export function BottegaMenuOverlay({
  open,
  countdownLabel,
  soundPlaying,
  onClose,
  onResetTop,
  onSelectFilter,
  onJumpWishes,
  onSaveTheDate,
  onToggleSound,
}: BottegaMenuOverlayProps) {
  const [mounted, setMounted] = useState(open);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    if (open) {
      setMounted(true);
    } else {
      setHoveredKey(null);
    }
  }, [open]);

  useEffect(() => {
    if (!mounted) return;
    const menuEl = menuRef.current;
    if (!menuEl) return;

    tlRef.current?.kill();

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const maskItems = menuEl.querySelectorAll<HTMLElement>("[data-menu-mask]");

    if (open) {
      if (prefersReducedMotion) {
        gsap.set(menuEl, { autoAlpha: 1 });
        if (maskItems.length > 0) gsap.set(maskItems, { yPercent: 0 });
        return;
      }

      const ease = createCubicBezierEase(0.24, 1, 0.52, 1);
      const tl = gsap.timeline();
      tlRef.current = tl;

      tl.fromTo(
        menuEl,
        { autoAlpha: 0 },
        { autoAlpha: 1, duration: BOTTEGA_MOTION.menuFadeInSec, ease: "power1.out" }
      );
      if (maskItems.length > 0) {
        tl.fromTo(
          maskItems,
          { yPercent: 105 },
          { yPercent: 0, duration: 0.7, stagger: 0.04, ease },
          "<0.05"
        );
      }
      return () => {
        tl.kill();
      };
    }

    if (prefersReducedMotion) {
      setMounted(false);
      return;
    }

    // Clean container fade-out without reversing inner text spans downward
    const tl = gsap.timeline({
      onComplete: () => {
        setMounted(false);
      },
    });
    tlRef.current = tl;

    tl.to(menuEl, {
      autoAlpha: 0,
      duration: BOTTEGA_MOTION.menuFadeOutSec,
      ease: "power1.out",
    });

    return () => {
      tl.kill();
    };
  }, [mounted, open]);

  if (!mounted) return null;

  const dimClass = (key: string) =>
    hoveredKey !== null && hoveredKey !== key ? "opacity-20" : "opacity-100";

  return (
    <div
      ref={menuRef}
      role="dialog"
      aria-modal="true"
      aria-label="Menu navigasi utama"
      style={{ opacity: 0, visibility: "hidden" }}
      className="hub-grotesk fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-black px-[15px] pb-[15px] pt-[100px] text-white md:pb-[30px] md:pl-[30px] md:pr-[120px] md:pt-[130px]"
    >
      {/* Top-Left Brand locked to identical HUD coordinates */}
      <button
        type="button"
        onClick={() => {
          onResetTop();
          onClose();
        }}
        onMouseEnter={() => setHoveredKey("brand")}
        onMouseLeave={() => setHoveredKey(null)}
        className={`${MENU_HUD_TEXT_CLASS} fixed left-0 top-0 pb-4 pl-[15px] pr-4 pt-[15px] text-left transition-opacity duration-[600ms] md:pl-[30px] md:pt-[30px] ${dimClass(
          "brand"
        )}`}
        style={EASE_STYLE}
      >
        <span className="block overflow-hidden">
          <span data-menu-mask className="block">
            Nisa &amp; Reyfaldi
          </span>
        </span>
        <span className="mt-1 block overflow-hidden">
          <span
            data-menu-mask
            className="block text-[9px] font-medium tracking-[0.08em] text-white/45 md:text-[11px]"
          >
            17 &bull; 01 &bull; 27
          </span>
        </span>
      </button>

      {/* Top-Right Vertical CLOSE locked flush to identical HUD rail */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Tutup menu navigasi"
        className={`${MENU_HUD_TEXT_CLASS} spin-trigger fixed right-0 top-0 pb-6 pl-6 pr-[15px] pt-[15px] md:pr-[30px] md:pt-[30px]`}
      >
        <span className="writing-vertical block overflow-hidden">
          <span data-menu-mask className="block">
            <SpinText text="Close" orientation="vertical" />
          </span>
        </span>
      </button>

      {/* Upper-Right Monumental Primary Action */}
      <div className="my-auto flex flex-col items-start py-6 lg:items-end lg:text-right">
        <div className="overflow-hidden">
          <button
            type="button"
            onClick={onSaveTheDate}
            onMouseEnter={() => setHoveredKey("save")}
            onMouseLeave={() => setHoveredKey(null)}
            className={`block text-left text-[46px] font-semibold uppercase leading-[0.84] tracking-[-0.01em] text-white transition-opacity duration-[600ms] sm:text-[72px] lg:text-right lg:text-[116px] ${dimClass(
              "save"
            )}`}
            style={EASE_STYLE}
          >
            <span data-menu-mask className="block">
              Save The Date
            </span>
          </button>
        </div>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[12px] font-semibold uppercase tracking-[0.02em] text-white lg:justify-end lg:text-[14px]">
          <span>17 Januari 2027</span>
          <span>Akad 08.00 WIB</span>
          <span>Resepsi 09.00 WIB</span>
          <a
            href={VENUE_MAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            onMouseEnter={() => setHoveredKey("maps")}
            onMouseLeave={() => setHoveredKey(null)}
            className={`overflow-hidden transition-opacity duration-[600ms] ${dimClass(
              "maps"
            )}`}
            style={EASE_STYLE}
          >
            <span data-menu-mask className="block">
              Google Maps
            </span>
          </a>
        </div>
      </div>

      {/* Bottom Asymmetric Quadrants */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-end">
        <div>
          <nav
            aria-label="Navigasi bagian"
            className="flex flex-col items-start"
          >
            <div className="overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  onSelectFilter("wall");
                  onClose();
                }}
                onMouseEnter={() => setHoveredKey("wall")}
                onMouseLeave={() => setHoveredKey(null)}
                className={`block text-left text-[40px] font-semibold uppercase leading-[0.86] tracking-[-0.01em] text-white transition-opacity duration-[600ms] sm:text-[64px] lg:text-[96px] ${dimClass(
                  "wall"
                )}`}
                style={EASE_STYLE}
              >
                <span data-menu-mask className="block">
                  Wall Of Fame
                </span>
              </button>
            </div>
            <div className="overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  onSelectFilter("gallery");
                  onClose();
                }}
                onMouseEnter={() => setHoveredKey("gallery")}
                onMouseLeave={() => setHoveredKey(null)}
                className={`block text-left text-[40px] font-semibold uppercase leading-[0.86] tracking-[-0.01em] text-white transition-opacity duration-[600ms] sm:text-[64px] lg:text-[96px] ${dimClass(
                  "gallery"
                )}`}
                style={EASE_STYLE}
              >
                <span data-menu-mask className="block">
                  Gallery
                </span>
              </button>
            </div>
            <div className="overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  onJumpWishes();
                  onClose();
                }}
                onMouseEnter={() => setHoveredKey("ucapan")}
                onMouseLeave={() => setHoveredKey(null)}
                className={`block text-left text-[40px] font-semibold uppercase leading-[0.86] tracking-[-0.01em] text-white transition-opacity duration-[600ms] sm:text-[64px] lg:text-[96px] ${dimClass(
                  "ucapan"
                )}`}
                style={EASE_STYLE}
              >
                <span data-menu-mask className="block">
                  Ucapan
                </span>
              </button>
            </div>
          </nav>
          <p
            className="mt-5 overflow-hidden text-[11px] font-medium uppercase leading-snug tracking-[0.02em] text-white opacity-30 transition-opacity duration-[600ms] hover:opacity-100 lg:text-[12px]"
            style={EASE_STYLE}
          >
            <span data-menu-mask className="block">
              RSVP &amp; Dispocam diakses melalui link pribadi WhatsApp
            </span>
          </p>
        </div>

        <div className="flex flex-col items-start gap-1.5 text-[18px] font-semibold uppercase leading-[1.08] tracking-[0.01em] lg:items-end lg:text-right lg:text-[24px]">
          <span className="tabular-nums text-white">
            Countdown &mdash; {countdownLabel}
          </span>
          <button
            type="button"
            onClick={onToggleSound}
            onMouseEnter={() => setHoveredKey("sound")}
            onMouseLeave={() => setHoveredKey(null)}
            className={`overflow-hidden transition-opacity duration-[600ms] ${dimClass(
              "sound"
            )}`}
            style={EASE_STYLE}
          >
            <span data-menu-mask className="block">
              Sound: {soundPlaying ? "On" : "Off"}
            </span>
          </button>
          <span className="text-[12px] font-medium tracking-[0.02em] text-white/40 lg:text-[13px]">
            Joglo Nokerto, Wonokerto, Tegalrejo, Magelang
          </span>
        </div>
      </div>
    </div>
  );
}

interface BottegaFilterOverlayProps {
  open: boolean;
  activeFilter: HubFilter;
  onClose: () => void;
  onSelectFilter: (filter: HubFilter) => void;
  onJumpWishes: () => void;
}

const FILTER_OPTIONS: ReadonlyArray<{
  key: HubFilter | "ucapan";
  label: string;
}> = [
  { key: "all", label: "All" },
  { key: "gallery", label: "Gallery" },
  { key: "wall", label: "Wall Of Fame" },
  { key: "ucapan", label: "Ucapan" },
];

export function BottegaFilterOverlay({
  open,
  activeFilter,
  onClose,
  onSelectFilter,
  onJumpWishes,
}: BottegaFilterOverlayProps) {
  const [mounted, setMounted] = useState(open);
  const [hoverReady, setHoverReady] = useState(false);
  const scrimRef = useRef<HTMLDivElement | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    if (open) {
      setMounted(true);
    }
  }, [open]);

  useEffect(() => {
    if (!mounted) return;
    const scrimEl = scrimRef.current;
    if (!scrimEl) return;

    tlRef.current?.kill();

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const spans = scrimEl.querySelectorAll<HTMLElement>("[data-filter-span]");

    if (open) {
      if (prefersReducedMotion) {
        gsap.set(scrimEl, {
          backgroundColor: `rgba(0, 0, 0, ${BOTTEGA_MOTION.filterScrimOpacity})`,
        });
        gsap.set(spans, { yPercent: 0, opacity: 1 });
        setHoverReady(true);
        return;
      }

      setHoverReady(false);
      const tl = gsap.timeline({
        onComplete: () => {
          gsap.set(spans, { clearProps: "y,transform" });
          setHoverReady(true);
        },
      });
      tlRef.current = tl;

      tl.to(
        scrimEl,
        {
          backgroundColor: `rgba(0, 0, 0, ${BOTTEGA_MOTION.filterScrimOpacity})`,
          duration: BOTTEGA_MOTION.filterAnimSec,
        },
        "<"
      );
      tl.fromTo(
        spans,
        { yPercent: 105, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          stagger: { amount: BOTTEGA_MOTION.filterStaggerAmountSec },
          duration: BOTTEGA_MOTION.filterAnimSec,
        },
        "<"
      );

      return () => {
        tl.kill();
      };
    }

    if (prefersReducedMotion) {
      setMounted(false);
      return;
    }

    setHoverReady(false);
    gsap.set(spans, { transition: "none" });
    const tl = gsap.timeline({
      onComplete: () => {
        setMounted(false);
      },
    });
    tlRef.current = tl;

    tl.to(spans, {
      yPercent: -105,
      opacity: 0,
      stagger: { amount: BOTTEGA_MOTION.filterStaggerAmountSec },
      duration: BOTTEGA_MOTION.filterAnimSec,
    });
    tl.to(
      scrimEl,
      {
        backgroundColor: "rgba(0, 0, 0, 0)",
        duration: BOTTEGA_MOTION.filterAnimSec,
      },
      "-=0.45"
    );

    return () => {
      tl.kill();
    };
  }, [mounted, open]);

  if (!mounted) return null;

  return (
    <div
      ref={scrimRef}
      role="dialog"
      aria-modal="true"
      aria-label="Filter galeri"
      onClick={onClose}
      style={{ backgroundColor: "rgba(0, 0, 0, 0)" }}
      className="hub-grotesk fixed inset-0 z-40 flex flex-col items-end justify-center px-[15px] text-white lg:px-[30px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex flex-col items-end text-right mix-blend-difference"
      >
        {FILTER_OPTIONS.map((option) => {
          const isActive = option.key === activeFilter;
          return (
            <button
              key={option.key}
              type="button"
              data-active={isActive ? "true" : "false"}
              onClick={() => {
                if (option.key === "ucapan") {
                  onJumpWishes();
                } else {
                  onSelectFilter(option.key);
                }
                onClose();
              }}
              className="group max-w-fit overflow-hidden pl-0 text-right text-[48px] font-semibold uppercase leading-[0.86] tracking-[0.01em] text-white [font-variation-settings:'opsz'_56,'wght'_640] lg:pl-[20px] lg:text-[clamp(58px,9.5vh,98px)]"
            >
              <span
                data-filter-span
                className={`inline-block whitespace-nowrap ${
                  hoverReady
                    ? "transition-transform duration-[400ms] ease-in-out lg:group-hover:-translate-x-5"
                    : ""
                }`}
              >
                {option.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface BottegaSpreadViewerProps {
  items: readonly ContactSheetItem[];
  index: number;
  open: boolean;
  stepDirection?: -1 | 0 | 1;
  onClose: () => void;
  onStep: (delta: number) => void;
}

export function BottegaSpreadViewer({
  items,
  index,
  open,
  stepDirection = 0,
  onClose,
  onStep,
}: BottegaSpreadViewerProps) {
  const [snapshot, setSnapshot] = useState<{
    items: readonly ContactSheetItem[];
    index: number;
  } | null>(null);
  const [detailPercent, setDetailPercent] = useState(1);
  const [detailImgLoaded, setDetailImgLoaded] = useState(false);
  const [detailReady, setDetailReady] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const wheelCooldownRef = useRef<number>(0);

  useEffect(() => {
    if (open && items.length > 0) {
      setSnapshot({ items, index });
    }
  }, [index, items, open]);

  useEffect(() => {
    if (!open) {
      setDetailPercent(1);
      setDetailImgLoaded(false);
      setDetailReady(false);
      return;
    }

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) {
      setDetailPercent(100);
      setDetailImgLoaded(true);
      setDetailReady(true);
      return;
    }

    setDetailPercent(1);
    setDetailImgLoaded(false);
    setDetailReady(false);

    const progress = { value: 1 };
    const tween = gsap.to(progress, {
      value: 100,
      duration: BOTTEGA_MOTION.spreadDetailLoaderMs / 1000,
      ease: "none",
      onUpdate: () => {
        setDetailPercent(Math.max(1, Math.min(100, Math.round(progress.value))));
      },
    });

    const safetyTimer = window.setTimeout(() => {
      setDetailImgLoaded(true);
    }, 650);

    return () => {
      tween.kill();
      window.clearTimeout(safetyTimer);
    };
  }, [open]);

  useEffect(() => {
    if (!open || detailPercent < 100 || !detailImgLoaded) return;
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) {
      setDetailReady(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setDetailReady(true);
    }, 60);
    return () => window.clearTimeout(timer);
  }, [detailImgLoaded, detailPercent, open]);

  const { mounted, visible } = useAnimatedPresence(open && items.length > 0, 260);

  if (!mounted || !snapshot || snapshot.items.length === 0) return null;

  const currentItems = open && items.length > 0 ? items : snapshot.items;
  const currentIndex = open && items.length > 0 ? index : snapshot.index;
  const safeIndex = Math.min(
    Math.max(0, currentIndex),
    currentItems.length - 1
  );
  const item = currentItems[safeIndex];
  const counterLabel = formatFrameCounter(safeIndex, currentItems.length);
  const canStep = currentItems.length > 1;
  const contentVisible = visible && detailReady;
  const slideAnimClass =
    stepDirection > 0
      ? "bottega-slide-next"
      : stepDirection < 0
        ? "bottega-slide-prev"
        : "bottega-spread-fade";

  const handleDesktopWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!canStep) return;
    const absX = Math.abs(e.deltaX);
    const absY = Math.abs(e.deltaY);
    if (absY <= 16 && absX <= 16) return;
    const now = Date.now();
    if (now - wheelCooldownRef.current < BOTTEGA_MOTION.spreadWheelCooldownMs) {
      return;
    }
    wheelCooldownRef.current = now;
    const delta = absX > absY ? e.deltaX : e.deltaY;
    onStep(delta > 0 ? 1 : -1);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!canStep || e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!canStep || !touchStartRef.current || e.changedTouches.length !== 1) {
      touchStartRef.current = null;
      return;
    }
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (
      Math.abs(dx) >= BOTTEGA_MOTION.spreadSwipeThresholdPx &&
      Math.abs(dx) > Math.abs(dy)
    ) {
      onStep(dx < 0 ? 1 : -1);
    }
  };

  const markImgReadyRef = (el: HTMLImageElement | null) => {
    if (el?.complete) {
      setDetailImgLoaded(true);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      onClick={onClose}
      className={`hub-grotesk fixed inset-0 z-50 transition-opacity duration-[260ms] motion-reduce:transition-none ${
        visible ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
      style={EASE_STYLE}
    >
      {/* Desktop 50/50 Editorial Split-Screen Spread */}
      <div
        onClick={(e) => e.stopPropagation()}
        onWheel={handleDesktopWheel}
        className="hidden h-full w-full lg:grid lg:grid-cols-2 lg:bg-white"
      >
        <div className="flex h-full flex-col justify-between bg-white p-[30px] text-black">
          <div className="flex items-start justify-between overflow-hidden">
            <button
              type="button"
              onClick={onClose}
              className={`writing-vertical text-[24px] font-semibold uppercase leading-none tracking-[0.01em] text-black transition-[opacity,transform] duration-500 hover:opacity-55 motion-reduce:transform-none motion-reduce:transition-none ${
                contentVisible ? "translate-y-0" : "translate-y-[105%]"
              }`}
              style={EASE_STYLE}
            >
              Back
            </button>
          </div>

          <div className="my-auto max-w-[520px] overflow-hidden pr-6">
            <div
              className={`transition-transform duration-700 motion-reduce:transform-none motion-reduce:transition-none ${
                contentVisible ? "translate-y-0" : "translate-y-[105%]"
              }`}
              style={EASE_STYLE}
            >
              <span className="block text-[11px] font-medium uppercase tracking-[0.06em] text-black/45">
                {item.tag}
              </span>
              <h2 className="hub-serif mt-3 text-[clamp(38px,4.8vw,72px)] font-normal leading-[0.92] tracking-normal text-black">
                {item.title}
              </h2>
              {item.subtitle && (
                <p className="hub-serif mt-4 break-words text-[20px] leading-[1.45] text-black/80">
                  {item.subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="overflow-hidden">
            <div
              className={`flex items-end justify-between text-[14px] font-semibold uppercase tracking-[0.02em] text-black transition-transform duration-500 motion-reduce:transform-none motion-reduce:transition-none ${
                contentVisible ? "translate-y-0" : "translate-y-[105%]"
              }`}
              style={EASE_STYLE}
            >
              <span className="tabular-nums text-black/60">{counterLabel}</span>
              {canStep && (
                <div className="flex items-center gap-6">
                  <button
                    type="button"
                    onClick={() => onStep(-1)}
                    className="shrink-underline"
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => onStep(1)}
                    className="shrink-underline"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="relative flex h-screen w-full items-center justify-center overflow-hidden bg-[#0a0a0a] p-8">
          <img
            key={item.id}
            ref={markImgReadyRef}
            src={item.src}
            alt={item.alt}
            onLoad={() => setDetailImgLoaded(true)}
            className={`${slideAnimClass} max-h-full max-w-full rounded-none object-contain`}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 bg-black/60 transition-opacity duration-[800ms] ease-linear motion-reduce:transition-none ${
              detailReady ? "opacity-0" : "opacity-100"
            }`}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center mix-blend-difference"
          >
            <span
              className={`origin-top tabular-nums text-[55px] font-semibold leading-none text-white transition-[transform,opacity] duration-[320ms] motion-reduce:hidden ${
                detailReady ? "scale-y-0 opacity-0" : "scale-y-100 opacity-100"
              }`}
              style={EASE_STYLE}
            >
              {detailPercent}%
            </span>
          </div>
        </div>
      </div>

      {/* Mobile Fullscreen Black Viewer */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full flex-col justify-between bg-black p-[15px] text-white lg:hidden"
      >
        <div className="overflow-hidden">
          <div
            className={`flex items-center justify-between transition-transform duration-500 motion-reduce:transform-none motion-reduce:transition-none ${
              contentVisible ? "translate-y-0" : "translate-y-[105%]"
            }`}
            style={EASE_STYLE}
          >
            <span className="tabular-nums text-[12px] font-semibold uppercase tracking-[0.04em] text-white/60">
              {counterLabel}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="spin-trigger text-[16px] font-semibold uppercase leading-none tracking-[0.02em] text-white"
            >
              <SpinText text="Close" orientation="horizontal" />
            </button>
          </div>
        </div>

        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="relative my-auto flex max-h-[68svh] w-full items-center justify-center overflow-hidden py-4"
        >
          <img
            key={item.id}
            ref={markImgReadyRef}
            src={item.src}
            alt={item.alt}
            onLoad={() => setDetailImgLoaded(true)}
            className={`${slideAnimClass} max-h-full w-auto max-w-full rounded-none object-contain`}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 bg-black/60 transition-opacity duration-[800ms] ease-linear motion-reduce:transition-none ${
              detailReady ? "opacity-0" : "opacity-100"
            }`}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center mix-blend-difference"
          >
            <span
              className={`origin-top tabular-nums text-[36px] font-semibold leading-none text-white transition-[transform,opacity] duration-[320ms] motion-reduce:hidden ${
                detailReady ? "scale-y-0 opacity-0" : "scale-y-100 opacity-100"
              }`}
              style={EASE_STYLE}
            >
              {detailPercent}%
            </span>
          </div>
        </div>

        <div className="overflow-hidden">
          <div
            className={`flex flex-col gap-3 transition-transform duration-500 motion-reduce:transform-none motion-reduce:transition-none ${
              contentVisible ? "translate-y-0" : "translate-y-[105%]"
            }`}
            style={EASE_STYLE}
          >
            <div className="flex flex-col items-center gap-1 text-center">
              <div className="flex flex-wrap items-baseline justify-center gap-x-2">
                <span className="text-[13px] font-semibold uppercase tracking-[0.02em] text-white">
                  {item.title}
                </span>
                <span className="text-[10px] font-medium uppercase tracking-[0.02em] text-white/55">
                  {item.tag}
                </span>
              </div>
              {item.subtitle && (
                <p className="hub-serif max-w-full break-words px-2 text-center text-[14px] leading-snug text-white/85">
                  {item.subtitle}
                </p>
              )}
            </div>
            {canStep && (
              <div className="flex items-center justify-between border-t border-white/15 pt-3 text-[13px] font-semibold uppercase tracking-[0.04em]">
                <button
                  type="button"
                  onClick={() => onStep(-1)}
                  className="py-1 text-white transition-opacity hover:opacity-65"
                >
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() => onStep(1)}
                  className="py-1 text-white transition-opacity hover:opacity-65"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
