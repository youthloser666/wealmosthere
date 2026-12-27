"use client";

import { useEffect, useRef, useState } from "react";
import { BOTTEGA_MOTION } from "@/lib/wedding-hub";

export interface ContactSheetItem {
  id: string;
  src: string;
  alt: string;
  title: string;
  tag: string;
  subtitle?: string | null;
}

interface ContactSheetGridProps {
  items: readonly ContactSheetItem[];
  eagerCount?: number;
  isPrimaryGrid?: boolean;
  collageActive?: boolean;
  onSelect: (index: number) => void;
}

export function ContactSheetGrid({
  items,
  eagerCount = 8,
  isPrimaryGrid = false,
  collageActive = false,
  onSelect,
}: ContactSheetGridProps) {
  const buttonRefs = useRef<Map<number, HTMLButtonElement>>(new Map());
  const backdropTimersRef = useRef<Map<number, number>>(new Map());
  const [revealed, setRevealed] = useState<Set<number>>(() => new Set());
  const [backdropDone, setBackdropDone] = useState<Set<number>>(() => new Set());

  useEffect(() => {
    const timers = backdropTimersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  useEffect(() => {
    if (items.length <= eagerCount) return;
    if (isPrimaryGrid && collageActive) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion || typeof IntersectionObserver === "undefined") {
      setRevealed((prev) => {
        const next = new Set(prev);
        for (let i = eagerCount; i < items.length; i += 1) {
          next.add(i);
        }
        return next;
      });
      setBackdropDone((prev) => {
        const next = new Set(prev);
        for (let i = eagerCount; i < items.length; i += 1) {
          next.add(i);
        }
        return next;
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const newlyVisible: number[] = [];
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const rawIdx = (entry.target as HTMLElement).dataset.tileIndex;
          const parsedIdx = rawIdx ? Number(rawIdx) : NaN;
          if (!Number.isNaN(parsedIdx)) {
            newlyVisible.push(parsedIdx);
            observer.unobserve(entry.target);
          }
        }
        if (newlyVisible.length > 0) {
          setRevealed((prev) => {
            const next = new Set(prev);
            for (const idx of newlyVisible) next.add(idx);
            return next;
          });
          for (const idx of newlyVisible) {
            if (!backdropTimersRef.current.has(idx)) {
              const timerId = window.setTimeout(() => {
                backdropTimersRef.current.delete(idx);
                setBackdropDone((prev) => {
                  if (prev.has(idx)) return prev;
                  const next = new Set(prev);
                  next.add(idx);
                  return next;
                });
              }, BOTTEGA_MOTION.gridRevealMs + 50);
              backdropTimersRef.current.set(idx, timerId);
            }
          }
        }
      },
      { rootMargin: "20px 0px", threshold: 0.01 }
    );

    buttonRefs.current.forEach((el, idx) => {
      if (idx >= eagerCount && !revealed.has(idx)) {
        observer.observe(el);
      }
    });

    return () => observer.disconnect();
  }, [collageActive, eagerCount, isPrimaryGrid, items.length, revealed]);

  return (
    <div className="grid w-full grid-cols-2 gap-0 bg-white lg:grid-cols-3">
      {items.map((item, idx) => {
        const isInitialTile = idx < eagerCount;
        const isRevealed = isInitialTile ? true : revealed.has(idx);
        const holdOffscreenReveal = !isInitialTile && !(isPrimaryGrid && collageActive);
        const showBlurBackdrop = holdOffscreenReveal && !backdropDone.has(idx);

        return (
          <div
            key={item.id}
            data-collage-tile={isPrimaryGrid ? idx : undefined}
            className="relative aspect-[4/5] w-full bg-white"
          >
            <button
              ref={(el) => {
                if (el) {
                  buttonRefs.current.set(idx, el);
                } else {
                  buttonRefs.current.delete(idx);
                }
              }}
              data-tile-index={idx}
              type="button"
              onClick={() => onSelect(idx)}
              aria-label={`Lihat ${item.title}`}
              className="group relative block h-full w-full overflow-hidden rounded-none border-0 bg-[#f2f2f2] p-0 text-left focus:z-10 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-black"
            >
              {showBlurBackdrop && (
                <img
                  src={item.src}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  className="pointer-events-none absolute inset-0 hidden h-full w-full scale-[1.3] object-cover object-center blur-[20px] lg:block"
                />
              )}
              <img
                src={item.src}
                alt={item.alt}
                loading={isInitialTile ? "eager" : "lazy"}
                decoding="async"
                className={`contact-sheet-zoom relative block h-full w-[calc(100%+1px)] max-w-none object-cover object-center lg:group-hover:scale-[1.025] motion-reduce:opacity-100 motion-reduce:transition-none ${
                  holdOffscreenReveal
                    ? isRevealed
                      ? "opacity-100"
                      : "opacity-100 lg:opacity-0"
                    : "opacity-100"
                }`}
                style={
                  holdOffscreenReveal
                    ? {
                        transitionProperty: "opacity, transform",
                        transitionDuration: `${BOTTEGA_MOTION.gridRevealMs}ms, 1300ms`,
                        transitionTimingFunction:
                          "ease-out, cubic-bezier(0.24, 1, 0.52, 1)",
                      }
                    : undefined
                }
              />

              {/* Desktop-only quiet hover caption scrim; mobile stays pure contact-sheet tiles */}
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 hidden flex-col justify-end px-4 pb-4 pt-16 opacity-0 transition-opacity duration-[600ms] lg:flex lg:group-hover:opacity-100"
                style={{
                  background:
                    "linear-gradient(0deg, rgba(0,0,0,0.52), transparent)",
                  transitionTimingFunction: "cubic-bezier(0.24, 1, 0.52, 1)",
                }}
              >
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-[13px] font-semibold uppercase leading-none tracking-[0.02em] text-white">
                    {item.title}
                  </span>
                  <span className="text-[10px] font-medium uppercase leading-none tracking-[0.02em] text-white/90">
                    {item.tag}
                  </span>
                </span>
                {item.subtitle && (
                  <span className="hub-serif mt-1.5 block break-words text-[12.5px] leading-snug tracking-[0.01em] text-white/95">
                    {item.subtitle}
                  </span>
                )}
              </div>
            </button>
          </div>
        );
      })}
    </div>
  );
}
