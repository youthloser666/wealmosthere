"use client";

import { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { ensureScrollTrigger, getInvitationScroller } from "@/lib/gsap-scroll";
import {
  GALLERY_MAX_VISIBLE_DEPTH,
  computePolaroidStackDepth,
  getPolaroidCardRotation,
} from "@/lib/cover-scroll";
import { LUXURY_SCROLL_PACING } from "@/lib/scroll-physics";

const ALL_GALLERY_IMAGES = Array.from({ length: 15 }, (_, index) => {
  const num = String(index + 1).padStart(2, "0");
  return {
    id: num,
    src: `/images/gallery/gallery-${num}.webp`,
    alt: `Galeri Prewedding Nisa & Reyfaldi ${num}`,
  };
});

const STACK_IMAGES = ALL_GALLERY_IMAGES;

export function GallerySection() {
  const trackRef = useRef<HTMLElement | null>(null);
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [activeSrc, setActiveSrc] = useState<string | null>(null);

  useEffect(() => {
    const track = trackRef.current;
    const cards = cardRefs.current.filter(
      (el): el is HTMLButtonElement => el !== null
    );
    if (!track || cards.length <= 1) return;

    const { gsap } = ensureScrollTrigger();
    const scroller = getInvitationScroller();

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        cards.forEach((card, index) => {
          const baseRotate = getPolaroidCardRotation(index);
          gsap.set(card, {
            yPercent: index === 0 ? 0 : 125,
            scale: 1,
            rotation: baseRotate,
            autoAlpha: index === 0 ? 1 : 0,
            zIndex: index + 1,
          });
        });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: track,
            scroller,
            start: "top top",
            end: "bottom bottom",
            scrub: LUXURY_SCROLL_PACING.galleryScrubSec,
            invalidateOnRefresh: true,
          },
        });

        for (let step = 1; step < cards.length; step++) {
          const incoming = cards[step];
          const label = `card-${step}`;
          tl.addLabel(label);

          // Incoming Polaroid slides up into the stack and becomes visible
          tl.to(
            incoming,
            {
              yPercent: 0,
              duration: 1,
              ease: "power2.out",
            },
            label
          ).to(
            incoming,
            {
              autoAlpha: 1,
              duration: 0.2,
              ease: "none",
            },
            label
          );

          // Bounded visible deck depth: cull cards buried >= GALLERY_MAX_VISIBLE_DEPTH
          const windowStart = Math.max(0, step - GALLERY_MAX_VISIBLE_DEPTH);
          for (let prev = windowStart; prev < step; prev++) {
            const depth = computePolaroidStackDepth(step - prev);
            tl.to(
              cards[prev],
              {
                scale: depth.scale,
                y: depth.yOffsetPx,
                autoAlpha: depth.dimOpacity,
                duration: 1,
                ease: "power2.out",
              },
              label
            );
          }
        }
      });

      mm.add("(prefers-reduced-motion: reduce)", () => {
        cards.forEach((card, index) => {
          gsap.set(card, {
            yPercent: 0,
            scale: 1 - (cards.length - 1 - index) * 0.015,
            rotation: getPolaroidCardRotation(index),
            autoAlpha: 1,
            zIndex: index + 1,
          });
        });
      });
    }, trackRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="gallery"
      ref={trackRef}
      className="relative h-[720svh] w-full bg-[#070807] text-[#f4f1ea] motion-reduce:h-auto motion-reduce:min-h-[100dvh]"
    >
      <div className="sticky top-0 flex h-[100dvh] min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-[#070807] px-5 py-8">
        <div className="text-center">
          <p className="font-serif text-[11px] tracking-[0.26em] uppercase text-[#c59b4e]">
            MOMENTS
          </p>
          <h2 className="mt-1 font-display-script text-[38px] leading-tight text-[#f4f1ea]">
            Our Gallery
          </h2>
        </div>

        {/* Polaroid Scroll Card Stack Stage (All 15 Photos) */}
        <div className="relative mx-auto my-2 flex w-full max-w-[300px] flex-1 items-center justify-center">
          <div className="relative aspect-[3/4] max-h-[58svh] w-full">
            {STACK_IMAGES.map((item, idx) => (
              <button
                key={item.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                type="button"
                onClick={() => setActiveSrc(item.src)}
                aria-label={`Lihat ${item.alt}`}
                className="absolute inset-0 flex h-full w-full flex-col rounded-2xl border border-[#c59b4e]/40 bg-[#f4f1ea] p-2.5 pb-6 text-[#1b2d0d] shadow-md"
              >
                <div className="relative h-full w-full overflow-hidden rounded-xl bg-[#121610]">
                  <img
                    src={item.src}
                    alt={item.alt}
                    decoding="async"
                    loading={idx >= 3 ? "lazy" : "eager"}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="mt-2 flex w-full items-center justify-between px-1 font-serif text-[11px] tracking-wider text-[#273e14]">
                  <span className="italic">Nisa &amp; Reyfaldi</span>
                  <span>
                    {String(idx + 1).padStart(2, "0")} /{" "}
                    {String(STACK_IMAGES.length).padStart(2, "0")}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="h-4" />
      </div>

      {/* Single Photo Lightbox */}
      <Dialog
        open={Boolean(activeSrc)}
        onOpenChange={(open) => !open && setActiveSrc(null)}
      >
        <DialogContent className="max-w-[400px] border-[#c59b4e]/50 bg-[#070807] p-2">
          <DialogTitle className="sr-only">Preview Foto Galeri</DialogTitle>
          {activeSrc && (
            <img
              src={activeSrc}
              alt="Foto Prewedding Nisa dan Reyfaldi"
              className="max-h-[80svh] w-full rounded-xl object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
