"use client";

import { useEffect, useRef, useState } from "react";
import { Images } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ensureScrollTrigger } from "@/lib/gsap-scroll";
import {
  computePolaroidStackDepth,
  getPolaroidCardRotation,
} from "@/lib/cover-scroll";

const ALL_GALLERY_IMAGES = Array.from({ length: 15 }, (_, index) => {
  const num = String(index + 1).padStart(2, "0");
  return {
    id: num,
    src: `/images/gallery/gallery-${num}.jpg`,
    alt: `Galeri Prewedding Nisa & Reyfaldi ${num}`,
  };
});

// 8 curated moments for the Polaroid Scroll Card Stack
const STACK_INDICES = [0, 2, 4, 6, 8, 10, 12, 14];
const STACK_IMAGES = STACK_INDICES.map((idx) => ALL_GALLERY_IMAGES[idx]);

export function GallerySection() {
  const trackRef = useRef<HTMLElement | null>(null);
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [activeSrc, setActiveSrc] = useState<string | null>(null);
  const [allOpen, setAllOpen] = useState(false);

  useEffect(() => {
    const track = trackRef.current;
    const cards = cardRefs.current.filter(
      (el): el is HTMLButtonElement => el !== null
    );
    if (!track || cards.length <= 1) return;

    const { gsap } = ensureScrollTrigger();

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        cards.forEach((card, index) => {
          const baseRotate = getPolaroidCardRotation(index);
          gsap.set(card, {
            yPercent: index === 0 ? 0 : 125,
            scale: 1,
            rotation: baseRotate,
            opacity: index === 0 ? 1 : 0.95,
            zIndex: index + 1,
          });
        });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: track,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.45,
            invalidateOnRefresh: true,
          },
        });

        for (let step = 1; step < cards.length; step++) {
          const incoming = cards[step];
          const label = `card-${step}`;
          tl.addLabel(label);

          // Incoming Polaroid slides up into the stack
          tl.to(
            incoming,
            {
              yPercent: 0,
              opacity: 1,
              duration: 1,
              ease: "power2.out",
            },
            label
          );

          // Previous buried cards scale down & tuck slightly for physical deck depth
          for (let prev = 0; prev < step; prev++) {
            const depth = computePolaroidStackDepth(step - prev);
            tl.to(
              cards[prev],
              {
                scale: depth.scale,
                y: depth.yOffsetPx,
                opacity: depth.dimOpacity,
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
            opacity: 1,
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
      className="relative h-[340svh] w-full bg-[#070807] text-[#f4f1ea] motion-reduce:h-auto motion-reduce:min-h-[100dvh]"
    >
      <div
        className="sticky top-0 flex h-[100dvh] min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-[#070807] px-5"
        style={{
          paddingTop: "max(2.5rem, calc(env(safe-area-inset-top) + 1rem))",
          paddingBottom: "max(2.25rem, calc(env(safe-area-inset-bottom) + 1rem))",
        }}
      >
        <div className="text-center">
          <p className="font-serif text-[11px] tracking-[0.26em] uppercase text-[#c59b4e]">
            MOMENTS
          </p>
          <h2 className="mt-1 font-display-script text-[38px] leading-tight text-[#f4f1ea]">
            Our Gallery
          </h2>
          <p className="mt-1 font-serif text-xs text-[#f4f1ea]/65">
            Scroll perlahan untuk membuka tumpukan foto
          </p>
        </div>

        {/* Polaroid Scroll Card Stack Stage */}
        <div className="relative mx-auto my-2 flex w-full max-w-[300px] flex-1 items-center justify-center">
          <div className="relative aspect-[3/4] max-h-[55svh] w-full">
            {STACK_IMAGES.map((item, idx) => (
              <button
                key={item.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                type="button"
                onClick={() => setActiveSrc(item.src)}
                aria-label={`Lihat ${item.alt}`}
                className="absolute inset-0 flex h-full w-full flex-col rounded-2xl border border-[#c59b4e]/40 bg-[#f4f1ea] p-2.5 pb-6 text-[#1b2d0d] shadow-[0_20px_50px_rgba(0,0,0,0.72)] will-change-transform"
              >
                <div className="relative h-full w-full overflow-hidden rounded-xl bg-[#121610]">
                  <img
                    src={item.src}
                    alt={item.alt}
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

        <div className="flex justify-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setAllOpen(true)}
            className="border-[#c59b4e]/55 text-[#f0d891]"
          >
            <Images className="h-4 w-4" />
            Lihat Semua (15 Foto)
          </Button>
        </div>
      </div>

      {/* Full 15-Photo Modal Grid */}
      <Dialog open={allOpen} onOpenChange={setAllOpen}>
        <DialogContent className="max-h-[85svh] max-w-[405px] overflow-y-auto border-[#c59b4e]/45 bg-[#0a0d09]">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg text-[#f0d891]">
              Galeri Lengkap (15 Foto)
            </DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2.5 pt-2">
            {ALL_GALLERY_IMAGES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSrc(item.src)}
                className="aspect-[3/4] overflow-hidden rounded-xl border border-[#c59b4e]/25 bg-[#121610]"
              >
                <img
                  src={item.src}
                  alt={item.alt}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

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
