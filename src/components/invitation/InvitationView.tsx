"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import { MotionConfig, motion } from "framer-motion";
import { CoverSection } from "@/components/invitation/CoverSection";
import { QuoteSection } from "@/components/invitation/QuoteSection";
import { CoupleSection } from "@/components/invitation/CoupleSection";
import {
  AkadSection,
  ResepsiSection,
} from "@/components/invitation/ScheduleSection";
import { CountdownSection } from "@/components/invitation/CountdownSection";
import { StorySection } from "@/components/invitation/StorySection";
import { GallerySection } from "@/components/invitation/GallerySection";
import {
  MusicPlayer,
  type MusicPlayerHandle,
} from "@/components/invitation/MusicPlayer";
import { SplashScreen } from "@/components/invitation/SplashScreen";
import { DispocamModal } from "@/components/dispocam/DispocamModal";
import { WallOfFameSection } from "@/components/wall/WallOfFameSection";
import { WishesRsvpSection } from "@/components/wishes/WishesRsvpSection";
import {
  ensureScrollTrigger,
  INVITATION_SCROLLER_ID,
} from "@/lib/gsap-scroll";
import {
  computeBoundedTouchSwipeTarget,
  isLongTouchSwipe,
  LUXURY_SCROLL_PACING,
  TOUCH_SWIPE_GUARD,
} from "@/lib/scroll-physics";
import type { GuestProfile, WallPhoto, WishEntry } from "@/lib/supabase/types";

interface InvitationViewProps {
  guest: GuestProfile | null;
  token: string | null;
  tokenInvalid?: boolean;
  initialPhotos: WallPhoto[];
  initialWishes: WishEntry[];
}

function RevealSection({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: LUXURY_SCROLL_PACING.revealDurationSec,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </motion.div>
  );
}

export function InvitationView({
  guest,
  token,
  tokenInvalid = false,
  initialPhotos,
  initialWishes,
}: InvitationViewProps) {
  const [quotaLimit, setQuotaLimit] = useState(guest?.quotaLimit ?? 5);
  const [quotaUsed, setQuotaUsed] = useState(guest?.quotaUsed ?? 0);
  const [latestPhoto, setLatestPhoto] = useState<WallPhoto | null>(null);
  const [isOpened, setIsOpened] = useState(false);
  const [splashExited, setSplashExited] = useState(false);

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const musicPlayerRef = useRef<MusicPlayerHandle | null>(null);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const content = contentRef.current;
    if (!scroller || !content) return;

    const { gsap, ScrollTrigger } = ensureScrollTrigger();
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let rafId = 0;
    if (reduceMotion) {
      rafId = window.requestAnimationFrame(() => {
        ScrollTrigger.refresh();
      });
      return () => window.cancelAnimationFrame(rafId);
    }

    const lenis = new Lenis({
      wrapper: scroller,
      content,
      lerp: LUXURY_SCROLL_PACING.desktopLerp,
      wheelMultiplier: LUXURY_SCROLL_PACING.desktopWheelMultiplier,
      smoothWheel: true,
      syncTouch: false,
      prevent: (node) =>
        Boolean(node.closest("[data-lenis-prevent], [role='dialog']")),
    });
    lenisRef.current = lenis;
    lenis.stop();

    lenis.on("scroll", ScrollTrigger.update);
    const onNativeScroll = () => ScrollTrigger.update();
    scroller.addEventListener("scroll", onNativeScroll, { passive: true });

    // Passive bounded touch-swipe guard: preserves syncTouch:false FPS & pacing,
    // restraining only overly vigorous single-finger flings on mobile.
    let gestureActive = false;
    let gestureStartScrollTop = 0;
    let gestureStartY = 0;
    let lastTouchY = 0;
    let lastTouchTime = 0;
    let velocityPxPerMs = 0;

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) {
        gestureActive = false;
        return;
      }
      const target = event.target as HTMLElement | null;
      if (target?.closest("[data-lenis-prevent], [role='dialog']")) {
        gestureActive = false;
        return;
      }
      const touch = event.touches[0];
      gestureActive = true;
      gestureStartScrollTop = scroller.scrollTop;
      gestureStartY = touch.clientY;
      lastTouchY = touch.clientY;
      lastTouchTime = performance.now();
      velocityPxPerMs = 0;
    };

    const onTouchMove = (event: TouchEvent) => {
      if (!gestureActive || event.touches.length !== 1) return;
      const touch = event.touches[0];
      const now = performance.now();
      const dt = now - lastTouchTime;
      if (dt > 0) {
        velocityPxPerMs = (lastTouchY - touch.clientY) / dt;
      }
      lastTouchY = touch.clientY;
      lastTouchTime = now;
    };

    const onTouchEnd = () => {
      if (!gestureActive) return;
      gestureActive = false;

      const dragDistancePx = Math.abs(gestureStartY - lastTouchY);
      if (
        !isLongTouchSwipe({
          velocityPxPerMs,
          dragDistancePx,
          viewportHeight: scroller.clientHeight,
        })
      ) {
        return;
      }

      const direction =
        Math.abs(velocityPxPerMs) > 0.05
          ? Math.sign(velocityPxPerMs)
          : Math.sign(gestureStartY - lastTouchY);
      if (direction === 0) return;

      const maxScrollTop = Math.max(
        0,
        scroller.scrollHeight - scroller.clientHeight
      );
      const boundedTarget = computeBoundedTouchSwipeTarget({
        startScrollTop: gestureStartScrollTop,
        currentScrollTop: scroller.scrollTop,
        viewportHeight: scroller.clientHeight,
        maxScrollTop,
        direction,
      });

      scroller.scrollTo({ top: scroller.scrollTop, behavior: "auto" });
      lenis.scrollTo(boundedTarget, {
        duration: TOUCH_SWIPE_GUARD.settleDurationSec,
        easing: (t) => 1 - Math.pow(1 - t, 3),
      });
    };

    scroller.addEventListener("touchstart", onTouchStart, { passive: true });
    scroller.addEventListener("touchmove", onTouchMove, { passive: true });
    scroller.addEventListener("touchend", onTouchEnd, { passive: true });
    scroller.addEventListener("touchcancel", onTouchEnd, { passive: true });

    const onTick = (timeSec: number) => {
      lenis.raf(timeSec * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    rafId = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      scroller.removeEventListener("scroll", onNativeScroll);
      scroller.removeEventListener("touchstart", onTouchStart);
      scroller.removeEventListener("touchmove", onTouchMove);
      scroller.removeEventListener("touchend", onTouchEnd);
      scroller.removeEventListener("touchcancel", onTouchEnd);
      gsap.ticker.remove(onTick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!isOpened) return;
    lenisRef.current?.start();
    const rafId = window.requestAnimationFrame(() => {
      lenisRef.current?.resize();
      ensureScrollTrigger().ScrollTrigger.refresh();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [isOpened]);

  const handleOpenInvitation = () => {
    // Call audio play synchronously inside click stack for reliable autoplay
    musicPlayerRef.current?.playFromUserGesture();
    setIsOpened(true);
  };

  const handleRequestScrollTo = useCallback((scrollTop: number) => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(scrollTop, {
        duration: LUXURY_SCROLL_PACING.quoteSnapDurationSec,
        easing: (t) => 1 - Math.pow(1 - t, 3),
      });
      return;
    }
    scrollerRef.current?.scrollTo({ top: scrollTop, behavior: "smooth" });
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div
        id={INVITATION_SCROLLER_ID}
        ref={scrollerRef}
        className={
          isOpened
            ? "h-full w-full overflow-y-auto overflow-x-clip overscroll-y-contain"
            : "h-full w-full overflow-hidden"
        }
      >
        <main ref={contentRef} className="w-full">
          <CoverSection
            guestName={guest?.displayName ?? null}
            tokenInvalid={tokenInvalid}
            isOpened={isOpened}
          />

          <QuoteSection onRequestScrollTo={handleRequestScrollTo} />

          <CoupleSection />

          <RevealSection>
            <AkadSection />
          </RevealSection>

          <RevealSection>
            <ResepsiSection />
          </RevealSection>

          <RevealSection>
            <CountdownSection />
          </RevealSection>

          <RevealSection>
            <StorySection />
          </RevealSection>

          <GallerySection />

          <RevealSection>
            <DispocamModal
              token={token}
              quotaLimit={quotaLimit}
              quotaUsed={quotaUsed}
              onQuotaChange={(used, limit) => {
                setQuotaUsed(used);
                setQuotaLimit(limit);
              }}
              onUploaded={(photo) => setLatestPhoto(photo)}
            />
          </RevealSection>

          <RevealSection>
            <WallOfFameSection
              initialPhotos={initialPhotos}
              injectedPhoto={latestPhoto}
            />
          </RevealSection>

          <RevealSection>
            <WishesRsvpSection
              token={token}
              guestName={guest?.displayName ?? null}
              initialRsvpStatus={guest?.rsvpStatus ?? "pending"}
              initialAttendingCount={guest?.attendingCount ?? 0}
              initialWishes={initialWishes}
            />
          </RevealSection>

          <footer className="border-t border-[#c59b4e]/20 bg-[#070807] px-6 py-8 text-center font-serif text-xs text-[#f4f1ea]/55">
            <p className="font-script text-2xl text-[#c59b4e]">
              Nisa &amp; Reyfaldi
            </p>
            <p className="mt-2 tracking-[0.14em] uppercase">
              17 Januari 2027 • Magelang
            </p>
          </footer>
        </main>
      </div>
      {!splashExited && (
        <SplashScreen
          guestName={guest?.displayName ?? null}
          onOpenInvitation={handleOpenInvitation}
          onExited={() => setSplashExited(true)}
        />
      )}
      <MusicPlayer ref={musicPlayerRef} />
    </MotionConfig>
  );
}
