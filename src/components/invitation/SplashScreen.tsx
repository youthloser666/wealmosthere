"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  SPLASH_MAX_WAIT_MS,
  SPLASH_PACE_MS,
  computeAssetProgress,
  computePacedCounter,
} from "@/lib/splash-loader";

interface SplashScreenProps {
  guestName: string | null;
  onOpenInvitation: () => void;
  onExited?: () => void;
}

export function SplashScreen({
  guestName,
  onOpenInvitation,
  onExited,
}: SplashScreenProps) {
  const [counter, setCounter] = useState(1);
  const [isReady, setIsReady] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const assetsLoadedRef = useRef(false);
  const rawProgressRef = useRef(0);

  useEffect(() => {
    let active = true;
    let rafId = 0;
    const startTime = performance.now();

    const eagerImages = Array.from(document.images).filter(
      (img) => img.loading !== "lazy"
    );
    const totalCount = 2 + eagerImages.length; // document + fonts + eager images
    const completedKeys = new Set<string>();

    const markDone = (key: string) => {
      if (!active || completedKeys.has(key)) return;
      completedKeys.add(key);
      rawProgressRef.current = computeAssetProgress(
        completedKeys.size,
        totalCount
      );
      if (completedKeys.size >= totalCount) {
        assetsLoadedRef.current = true;
        rawProgressRef.current = 100;
      }
    };

    const onWindowLoad = () => markDone("document");
    if (document.readyState === "complete") {
      markDone("document");
    } else {
      window.addEventListener("load", onWindowLoad, { once: true });
    }

    if (document.fonts?.ready) {
      void document.fonts.ready.then(
        () => markDone("fonts"),
        () => markDone("fonts")
      );
    } else {
      markDone("fonts");
    }

    const imageCleanups: Array<() => void> = [];
    eagerImages.forEach((img, index) => {
      const key = `img-${index}`;
      if (img.complete) {
        markDone(key);
        return;
      }
      const onSettled = () => markDone(key);
      img.addEventListener("load", onSettled, { once: true });
      img.addEventListener("error", onSettled, { once: true });
      imageCleanups.push(() => {
        img.removeEventListener("load", onSettled);
        img.removeEventListener("error", onSettled);
      });
    });

    const maxTimer = window.setTimeout(() => {
      if (!active) return;
      assetsLoadedRef.current = true;
      rawProgressRef.current = 100;
    }, SPLASH_MAX_WAIT_MS);

    const step = (now: number) => {
      if (!active) return;
      const next = computePacedCounter({
        elapsedMs: now - startTime,
        paceDurationMs: SPLASH_PACE_MS,
        assetsLoaded: assetsLoadedRef.current,
        rawProgress: rawProgressRef.current,
      });
      setCounter((prev) => (next > prev ? next : prev));

      if (next >= 100) {
        setIsReady(true);
        return;
      }
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);

    return () => {
      active = false;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(maxTimer);
      window.removeEventListener("load", onWindowLoad);
      imageCleanups.forEach((cleanup) => cleanup());
    };
  }, []);

  const handleOpen = () => {
    if (isClosing) return;
    // Trigger Cover bottom-to-top reveal & synchronous music activation together
    onOpenInvitation();
    setIsClosing(true);

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    window.setTimeout(() => {
      onExited?.();
    }, reduceMotion ? 0 : 720);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pembuka Undangan Pernikahan Nisa dan Reyfaldi"
      data-lenis-prevent
      className={`fixed inset-0 z-50 mx-auto flex max-w-[430px] flex-col items-center justify-between overflow-hidden bg-[#070807] px-7 py-14 text-center text-[#f4f1ea] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform motion-reduce:duration-0 ${
        isClosing ? "pointer-events-none -translate-y-full" : "translate-y-0"
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 42%, rgba(39,62,20,0.34) 0%, rgba(7,8,7,0.96) 70%)",
        }}
      />

      <div className="relative z-10 h-6" />

      <div className="relative z-10 flex w-full max-w-[290px] flex-col items-center rounded-full border border-[#c59b4e]/35 bg-[#0c0f0a]/75 px-6 py-16 shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
        <p className="font-serif text-[10px] tracking-[0.28em] uppercase text-[#c59b4e]">
          THE WEDDING OF
        </p>

        <h1 className="mt-4 flex flex-col items-center font-script text-[44px] leading-[1.05] text-[#f4f1ea]">
          <span>Nisa</span>
          <span className="my-0.5 text-[32px] leading-none text-[#f0d891]">
            &amp;
          </span>
          <span>Reyfaldi</span>
        </h1>

        <p className="mt-3 font-serif text-xs tracking-[0.26em] text-[#f0d891]/85">
          17 &bull; 01 &bull; 27
        </p>

        {guestName && (
          <div className="mt-6 border-t border-[#c59b4e]/25 pt-4">
            <p className="font-serif text-[11px] tracking-widest uppercase text-[#f4f1ea]/55">
              Kepada Yth.
            </p>
            <p className="mt-1 font-serif text-sm text-[#f0d891]">
              {guestName}
            </p>
          </div>
        )}
      </div>

      <div className="relative z-10 grid min-h-[64px] w-full place-items-center overflow-hidden">
        <span
          aria-hidden={isReady}
          className={`col-start-1 row-start-1 font-serif text-2xl font-bold tabular-nums tracking-[0.12em] text-[#f0d891] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:duration-0 ${
            isReady
              ? "pointer-events-none -translate-y-4 opacity-0"
              : "translate-y-0 opacity-100"
          }`}
        >
          {counter}
        </span>

        <Button
          type="button"
          variant="gold"
          size="lg"
          onClick={handleOpen}
          tabIndex={isReady ? 0 : -1}
          aria-hidden={!isReady}
          className={`col-start-1 row-start-1 min-w-[205px] shadow-[0_8px_28px_rgba(197,155,78,0.32)] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:duration-0 ${
            isReady
              ? "translate-y-0 opacity-100"
              : "pointer-events-none translate-y-8 opacity-0"
          }`}
        >
          Buka Undangan
        </Button>
      </div>
    </div>
  );
}
