"use client";

import { useEffect, useRef } from "react";
import { ensureScrollTrigger, getInvitationScroller } from "@/lib/gsap-scroll";
import { computeSafeParallaxScale } from "@/lib/scroll-physics";

interface CoverSectionProps {
  guestName: string | null;
  tokenInvalid?: boolean;
}

export function CoverSection({
  guestName,
  tokenInvalid = false,
}: CoverSectionProps) {
  const trackRef = useRef<HTMLElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const curtainRef = useRef<HTMLDivElement | null>(null);
  const photoRef = useRef<HTMLImageElement | null>(null);
  const displayName = guestName ?? "Invited Guest";

  useEffect(() => {
    const track = trackRef.current;
    const frame = frameRef.current;
    const curtain = curtainRef.current;
    const photo = photoRef.current;
    if (!track || !curtain) return;

    const { gsap, ScrollTrigger } = ensureScrollTrigger();
    const scroller = getInvitationScroller();
    const photoScale = computeSafeParallaxScale(3);

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(curtain, { yPercent: 100 });
        if (frame) {
          gsap.set(frame, { clearProps: "transform,opacity" });
        }
        if (photo) {
          gsap.set(photo, { clearProps: "transform" });
        }
        ScrollTrigger.create({
          trigger: track,
          scroller,
          start: "top top",
          end: "bottom bottom",
          onUpdate: (self) => {
            gsap.set(curtain, { yPercent: self.progress >= 0.3 ? 0 : 100 });
          },
        });
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.set(curtain, { yPercent: 100 });
        if (frame) {
          gsap.set(frame, { scale: 1, opacity: 1 });
        }

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: track,
            scroller,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.35,
            invalidateOnRefresh: true,
          },
        });

        // Bounded vertical parallax on couple portrait across cover-to-date reveal
        if (photo) {
          tl.fromTo(
            photo,
            { yPercent: -3, scale: photoScale },
            { yPercent: 3, scale: photoScale, duration: 0.5, ease: "none" },
            0
          );
        }

        // 1. Portrait hold (0.00-0.08) -> 2. Date curtain rise (0.08-0.38)
        // -> 3. Date hold (0.38-0.50) -> 4. Subtle pinned recess as With Love sweeps up (0.50-1.00)
        tl.to(curtain, { yPercent: 100, duration: 0.08, ease: "none" }, 0)
          .to(curtain, { yPercent: 0, duration: 0.3, ease: "none" })
          .to(curtain, { yPercent: 0, duration: 0.12, ease: "none" });

        if (frame) {
          tl.to(
            frame,
            { scale: 0.96, opacity: 0.72, duration: 0.5, ease: "none" },
            0.5
          );
        } else {
          tl.to(curtain, { yPercent: 0, duration: 0.5, ease: "none" }, 0.5);
        }
      });
    }, trackRef);

    return () => ctx.revert();
  }, []);

  const bgStyle = {
    backgroundImage: "url('/images/bg.png')",
    backgroundSize: "100% auto",
    backgroundRepeat: "repeat-y",
    backgroundPosition: "center top",
  } as const;

  return (
    <section
      id="cover"
      ref={trackRef}
      className="relative z-10 h-[300dvh] w-full text-[#273e14]"
      style={bgStyle}
    >
      <div
        className="sticky top-0 flex h-[100dvh] max-h-full w-full items-center justify-center overflow-hidden"
        style={{
          ...bgStyle,
        }}
      >
        {/* Exact 9:16 coordinate frame matching COVER.png (1080x1920) */}
        <div
          ref={frameRef}
          className="relative aspect-[9/16] max-h-full w-full will-change-transform"
          style={{
            WebkitMaskImage:
              "linear-gradient(to bottom, transparent 0%, black 2.5%, black 97.5%, transparent 100%)",
            maskImage:
              "linear-gradient(to bottom, transparent 0%, black 2.5%, black 97.5%, transparent 100%)",
          }}
        >
          {/* Oval Window Region behind COVER.png transparent cutout */}
          <div
            aria-label="Foto pasangan Nisa dan Reyfaldi menuju tanggal 17 01 27"
            className="absolute overflow-hidden"
            style={{
              left: "13.5%",
              right: "13.5%",
              top: "17%",
              bottom: "25%",
            }}
          >
            {/* Base Layer: Couple Portrait (COVER/FOTO 1.png) with bounded parallax */}
            <img
              ref={photoRef}
              src="/images/cover-couple.jpg"
              alt="Nisa dan Reyfaldi"
              className="h-full w-full object-cover object-center will-change-transform"
            />

            {/* Curtain Layer: Rises bottom-to-top via GSAP ScrollTrigger */}
            <div
              ref={curtainRef}
              className="absolute inset-0 flex h-full w-full flex-col items-center justify-center overflow-hidden text-[#e8e0cf] will-change-transform"
            >
              <img
                src="/images/cover-date-bg.jpg"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="relative z-10 flex flex-col items-center justify-center gap-2.5 select-none">
                <span className="font-serif text-[clamp(42px,11.5vw,58px)] font-bold leading-none tracking-[0.06em]">
                  17
                </span>
                <span className="font-serif text-[clamp(42px,11.5vw,58px)] font-bold leading-none tracking-[0.06em]">
                  01
                </span>
                <span className="font-serif text-[clamp(42px,11.5vw,58px)] font-bold leading-none tracking-[0.06em]">
                  27
                </span>
              </div>
            </div>
          </div>

          {/* Foreground Die-Cut Paper Frame (COVER/COVER.png) */}
          <img
            src="/images/cover-frame.png"
            alt="You're Invited to Our Wedding — Nisa & Reyfaldi"
            className="pointer-events-none relative z-10 h-full w-full select-none object-fill"
          />

          {/* Dynamic Guest Name placed directly onto the printed "Dear," underline */}
          <div
            className="pointer-events-none absolute z-20 flex items-end justify-center px-1"
            style={{
              left: "40.2%",
              width: "30.8%",
              bottom: "91.2%",
            }}
          >
            <span className="w-full truncate text-center font-serif text-[clamp(12px,3.5vw,16px)] leading-none text-[#1b2d0d]">
              {displayName}
            </span>
          </div>

          {tokenInvalid && (
            <div
              className="pointer-events-none absolute inset-x-0 z-20 flex justify-center"
              style={{ top: "10.2%" }}
            >
              <span className="rounded-full bg-[#273e14]/10 px-2.5 py-0.5 text-[10px] text-[#273e14]">
                Link undangan tidak dikenali — mode baca publik aktif
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
