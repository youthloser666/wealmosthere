"use client";

import Lenis from "lenis";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { BottegaFooter } from "@/components/hub/BottegaFooter";
import {
  BottegaFilterOverlay,
  BottegaMenuOverlay,
  BottegaSpreadViewer,
} from "@/components/hub/BottegaOverlays";
import { BottegaPreloader } from "@/components/hub/BottegaPreloader";
import {
  ContactSheetGrid,
  type ContactSheetItem,
} from "@/components/hub/ContactSheetGrid";
import { SpinText } from "@/components/hub/SpinText";
import { computeWeddingCountdown } from "@/lib/countdown";
import {
  AUDIO_SRC,
  TRACK_LABEL,
  resolveVisibilityTransition,
  type MusicStatus,
} from "@/lib/music-player";
import { PREWEDDING_GALLERY_IMAGES } from "@/lib/prewedding-gallery";
import { openSaveTheDateCalendar } from "@/lib/save-the-date";
import { useRealtimeWallPhotos } from "@/lib/use-realtime-wall-photos";
import {
  BOTTEGA_MOTION,
  formatActiveFilterLabel,
  formatCountdownCompact,
  resolveHubSectionOrder,
  stepGalleryIndex,
  type HubFilter,
} from "@/lib/wedding-hub";
import {
  WISHES_PER_PAGE,
  getVisiblePageNumbers,
  getWishPageSlice,
  resolveHubWishesPerPage,
} from "@/lib/wishes-pagination";
import type { WallPhoto, WishEntry } from "@/lib/supabase/types";

interface WeddingHubViewProps {
  initialPhotos: WallPhoto[];
  initialWishes: WishEntry[];
}

interface ActiveSpreadState {
  items: readonly ContactSheetItem[];
  index: number;
}

const EASE_CURVE = "cubic-bezier(0.24, 1, 0.52, 1)";

export function WeddingHubView({
  initialPhotos,
  initialWishes,
}: WeddingHubViewProps) {
  const photos = useRealtimeWallPhotos(initialPhotos);

  const [preloaderMounted, setPreloaderMounted] = useState(true);
  const [entryStaged, setEntryStaged] = useState(false);

  const [activeFilter, setActiveFilter] = useState<HubFilter>("all");
  const [veilVisible, setVeilVisible] = useState(false);
  const [veilTiming, setVeilTiming] = useState<{ inMs: number; outMs: number }>({
    inMs: BOTTEGA_MOTION.filterVeilInMs,
    outMs: BOTTEGA_MOTION.filterVeilOutMs,
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [activeSpread, setActiveSpread] = useState<ActiveSpreadState | null>(
    null
  );
  const [spreadDirection, setSpreadDirection] = useState<-1 | 0 | 1>(0);
  const [spreadTransitioning, setSpreadTransitioning] = useState(false);
  const [footerVisible, setFooterVisible] = useState(false);
  const [wishesRevealed, setWishesRevealed] = useState(false);

  const [countdownLabel, setCountdownLabel] = useState(() =>
    formatCountdownCompact(computeWeddingCountdown(Date.now()))
  );
  const [wishes, setWishes] = useState<WishEntry[]>(initialWishes);
  const [hubWishesPerPage, setHubWishesPerPage] = useState<number>(WISHES_PER_PAGE);
  const [wishesPage, setWishesPage] = useState(1);
  const [hasMoreWishes, setHasMoreWishes] = useState(
    initialWishes.length >= 50
  );
  const [loadingWishes, setLoadingWishes] = useState(false);

  const [soundPlaying, setSoundPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const soundStatusRef = useRef<MusicStatus>("idle");
  const pausedByVisibilityRef = useRef(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLElement | null>(null);
  const primaryGalleryRef = useRef<HTMLElement | null>(null);
  const footerRef = useRef<HTMLElement | null>(null);
  const wishesRef = useRef<HTMLElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const savedScrollTopRef = useRef<number>(0);
  const spreadTransitioningRef = useRef(false);
  const veilSwapTimerRef = useRef<number | null>(null);
  const veilEndTimerRef = useRef<number | null>(null);
  const veilReleaseTimerRef = useRef<number | null>(null);

  const overlayActive =
    preloaderMounted || menuOpen || filterOpen || Boolean(activeSpread);

  const wallItems = useMemo<ContactSheetItem[]>(
    () =>
      photos.map((photo) => ({
        id: `wall-${photo.id}`,
        src: photo.secureUrl,
        alt: photo.caption ?? `Foto dari ${photo.uploaderName}`,
        title: photo.uploaderName,
        tag: "Wall Of Fame",
        subtitle: photo.caption,
      })),
    [photos]
  );

  const galleryItems = useMemo<ContactSheetItem[]>(
    () =>
      PREWEDDING_GALLERY_IMAGES.map((item) => ({
        id: `gallery-${item.id}`,
        src: item.src,
        alt: item.alt,
        title: "Nisa & Reyfaldi",
        tag: item.label,
        subtitle: "Magelang",
      })),
    []
  );

  const sectionOrder = useMemo(
    () => resolveHubSectionOrder(wallItems.length, activeFilter),
    [activeFilter, wallItems.length]
  );

  const activeFilterLabel = useMemo(
    () => formatActiveFilterLabel(activeFilter),
    [activeFilter]
  );

  const handleStageRelease = useCallback(() => {
    setEntryStaged(true);
  }, []);

  const handlePreloaderComplete = useCallback(() => {
    setPreloaderMounted(false);
  }, []);

  useEffect(() => {
    const update = () =>
      setCountdownLabel(
        formatCountdownCompact(computeWeddingCountdown(Date.now()))
      );
    update();
    const timer = window.setInterval(update, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  // Sync responsive Hub wishes page size (5 mobile / 6 tablet / 9 desktop = 3 rows)
  useEffect(() => {
    const syncPerPage = () => {
      setHubWishesPerPage(resolveHubWishesPerPage(window.innerWidth));
    };
    syncPerPage();
    window.addEventListener("resize", syncPerPage);
    return () => window.removeEventListener("resize", syncPerPage);
  }, []);

  const clearVeilTimers = useCallback(() => {
    if (veilSwapTimerRef.current !== null) {
      window.clearTimeout(veilSwapTimerRef.current);
      veilSwapTimerRef.current = null;
    }
    if (veilEndTimerRef.current !== null) {
      window.clearTimeout(veilEndTimerRef.current);
      veilEndTimerRef.current = null;
    }
    if (veilReleaseTimerRef.current !== null) {
      window.clearTimeout(veilReleaseTimerRef.current);
      veilReleaseTimerRef.current = null;
    }
  }, []);

  // Clean up any pending white-veil timers on unmount
  useEffect(() => {
    return () => {
      clearVeilTimers();
    };
  }, [clearVeilTimers]);

  // Desktop Lenis smooth wheel scroll (syncTouch: false preserves native mobile FPS)
  useEffect(() => {
    const scrollEl = scrollRef.current;
    const contentEl = contentRef.current;
    if (!scrollEl || !contentEl) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    const lenis = new Lenis({
      wrapper: scrollEl,
      content: contentEl,
      lerp: 0.075,
      wheelMultiplier: 0.85,
      smoothWheel: true,
      syncTouch: false,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Pause Lenis scroll physics while preloader, overlays, or spread viewer are active
  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (overlayActive) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [overlayActive]);

  // Auto-hide bottom-left "+" trigger once footer masthead enters view
  useEffect(() => {
    const footerEl = footerRef.current;
    const rootEl = scrollRef.current;
    if (!footerEl || !rootEl || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        setFooterVisible(entries.some((entry) => entry.isIntersecting));
      },
      { root: rootEl, threshold: 0.08 }
    );

    observer.observe(footerEl);
    return () => observer.disconnect();
  }, []);

  // One-shot IntersectionObserver reveal for UCAPAN & DOA heading & cards
  useEffect(() => {
    const wishesEl = wishesRef.current;
    const rootEl = scrollRef.current;
    if (!wishesEl || !rootEl) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion || typeof IntersectionObserver === "undefined") {
      setWishesRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setWishesRevealed(true);
          observer.disconnect();
        }
      },
      { root: rootEl, threshold: 0.08 }
    );

    observer.observe(wishesEl);
    return () => observer.disconnect();
  }, []);

  const restoreSavedScrollTop = useCallback(() => {
    const saved = savedScrollTopRef.current;
    if (scrollRef.current) {
      scrollRef.current.scrollTop = saved;
    }
    lenisRef.current?.scrollTo(saved, { immediate: true });
    window.requestAnimationFrame(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = saved;
      }
      lenisRef.current?.scrollTo(saved, { immediate: true });
    });
  }, []);

  const handleOpenSpread = useCallback(
    (items: readonly ContactSheetItem[], index: number) => {
      if (spreadTransitioningRef.current) return;
      savedScrollTopRef.current = scrollRef.current?.scrollTop ?? 0;
      setSpreadDirection(0);

      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (prefersReducedMotion) {
        setActiveSpread({ items, index });
        return;
      }

      clearVeilTimers();
      spreadTransitioningRef.current = true;
      setSpreadTransitioning(true);
      setVeilTiming({
        inMs: BOTTEGA_MOTION.spreadVeilInMs,
        outMs: BOTTEGA_MOTION.spreadVeilOutMs,
      });
      setVeilVisible(true);
      veilSwapTimerRef.current = window.setTimeout(() => {
        setActiveSpread({ items, index });
        veilEndTimerRef.current = window.setTimeout(() => {
          setVeilVisible(false);
        }, 30);
        veilReleaseTimerRef.current = window.setTimeout(() => {
          spreadTransitioningRef.current = false;
          setSpreadTransitioning(false);
        }, BOTTEGA_MOTION.spreadVeilOutMs + 40);
      }, BOTTEGA_MOTION.spreadVeilInMs);
    },
    [clearVeilTimers]
  );

  const handleCloseSpread = useCallback(() => {
    clearVeilTimers();

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      setActiveSpread(null);
      restoreSavedScrollTop();
      spreadTransitioningRef.current = false;
      setSpreadTransitioning(false);
      return;
    }

    spreadTransitioningRef.current = true;
    setSpreadTransitioning(true);
    setVeilTiming({
      inMs: BOTTEGA_MOTION.spreadVeilInMs,
      outMs: BOTTEGA_MOTION.spreadVeilOutMs,
    });
    setVeilVisible(true);
    veilSwapTimerRef.current = window.setTimeout(() => {
      setActiveSpread(null);
      restoreSavedScrollTop();
      veilEndTimerRef.current = window.setTimeout(() => {
        setVeilVisible(false);
      }, 30);
      veilReleaseTimerRef.current = window.setTimeout(() => {
        spreadTransitioningRef.current = false;
        setSpreadTransitioning(false);
      }, 60);
    }, BOTTEGA_MOTION.spreadVeilInMs);
  }, [clearVeilTimers, restoreSavedScrollTop]);

  const handleStepSpread = useCallback((delta: number) => {
    setSpreadDirection(delta >= 0 ? 1 : -1);
    setActiveSpread((prev) => {
      if (!prev || prev.items.length === 0) return prev;
      return {
        ...prev,
        index: stepGalleryIndex(prev.index, delta, prev.items.length),
      };
    });
  }, []);

  // Keyboard controls for overlays and 50/50 editorial spread
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (activeSpread) {
          handleCloseSpread();
        } else if (menuOpen) {
          setMenuOpen(false);
        } else if (filterOpen) {
          setFilterOpen(false);
        }
        return;
      }

      if (activeSpread) {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          handleStepSpread(-1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          handleStepSpread(1);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeSpread, filterOpen, handleCloseSpread, handleStepSpread, menuOpen]);

  // Pause manual soundtrack automatically when tab is hidden
  useEffect(() => {
    const handleVisibilityChange = () => {
      const audio = audioRef.current;
      if (!audio) return;

      const decision = resolveVisibilityTransition({
        hidden: document.hidden,
        status: soundStatusRef.current,
        pausedByVisibility: pausedByVisibilityRef.current,
      });

      pausedByVisibilityRef.current = decision.pausedByVisibility;
      if (decision.action === "pause") {
        audio.pause();
        soundStatusRef.current = "paused";
        setSoundPlaying(false);
      } else if (decision.action === "resume") {
        void audio
          .play()
          .then(() => {
            soundStatusRef.current = "playing";
            setSoundPlaying(true);
          })
          .catch(() => undefined);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  const handleToggleSound = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    pausedByVisibilityRef.current = false;
    if (!audio.paused && soundStatusRef.current === "playing") {
      audio.pause();
      soundStatusRef.current = "paused";
      setSoundPlaying(false);
      return;
    }

    void audio
      .play()
      .then(() => {
        soundStatusRef.current = "playing";
        setSoundPlaying(true);
      })
      .catch(() => {
        if (audio.error) {
          soundStatusRef.current = "unavailable";
          toast.info("Audio latar belum tersedia di public/audio/always.mp3.");
        }
      });
  }, []);

  const handleSaveTheDate = useCallback(() => {
    openSaveTheDateCalendar();
    toast.success("Membuka kalender untuk menyimpan jadwal acara...");
  }, []);

  const scrollToTopImmediate = useCallback(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      scrollRef.current?.scrollTo({ top: 0, behavior: "auto" });
    }
  }, []);

  const applyFilterWithVeil = useCallback(
    (filter: HubFilter) => {
      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (prefersReducedMotion || filter === activeFilter) {
        setActiveFilter(filter);
        scrollToTopImmediate();
        return;
      }

      clearVeilTimers();
      setVeilTiming({
        inMs: BOTTEGA_MOTION.filterVeilInMs,
        outMs: BOTTEGA_MOTION.filterVeilOutMs,
      });
      setVeilVisible(true);
      veilSwapTimerRef.current = window.setTimeout(() => {
        setActiveFilter(filter);
        scrollToTopImmediate();
        veilEndTimerRef.current = window.setTimeout(() => {
          setVeilVisible(false);
        }, 30);
      }, BOTTEGA_MOTION.filterVeilInMs);
    },
    [activeFilter, clearVeilTimers, scrollToTopImmediate]
  );

  const handleResetTop = useCallback(() => {
    if (activeFilter !== "all") {
      applyFilterWithVeil("all");
      return;
    }
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0);
    } else {
      scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [activeFilter, applyFilterWithVeil]);

  const handleSelectFilter = useCallback(
    (filter: HubFilter) => {
      applyFilterWithVeil(filter);
    },
    [applyFilterWithVeil]
  );

  const handleJumpWishes = useCallback(() => {
    const target = wishesRef.current;
    if (!target) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target);
    } else {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const handlePlusClick = useCallback(() => {
    if (activeFilter !== "all" && !filterOpen) {
      applyFilterWithVeil("all");
      return;
    }
    setFilterOpen((prev) => !prev);
  }, [activeFilter, applyFilterWithVeil, filterOpen]);

  const handleLoadMoreWishes = async (): Promise<boolean> => {
    setLoadingWishes(true);
    try {
      const res = await fetch(`/api/wishes?limit=50&offset=${wishes.length}`);
      const json = await res.json();
      if (res.ok && Array.isArray(json.wishes)) {
        const nextItems = json.wishes as WishEntry[];
        if (nextItems.length > 0) {
          setWishes((prev) => [...prev, ...nextItems]);
        }
        setHasMoreWishes(Boolean(json.hasMore));
        return nextItems.length > 0;
      }
      return false;
    } finally {
      setLoadingWishes(false);
    }
  };

  const {
    page: safeWishesPage,
    totalPages: wishesTotalPages,
    items: visibleWishes,
  } = getWishPageSlice(wishes, wishesPage, hubWishesPerPage);
  const wishesPageNumbers = getVisiblePageNumbers(
    safeWishesPage,
    wishesTotalPages
  );

  useEffect(() => {
    if (wishesPage !== safeWishesPage) {
      setWishesPage(safeWishesPage);
    }
  }, [safeWishesPage, wishesPage]);

  const handleNextWishesPage = async () => {
    if (safeWishesPage < wishesTotalPages) {
      setWishesPage(safeWishesPage + 1);
      return;
    }
    if (hasMoreWishes && !loadingWishes) {
      const loaded = await handleLoadMoreWishes();
      if (loaded) {
        setWishesPage(safeWishesPage + 1);
      }
    }
  };

  const hideCornerNav = menuOpen || filterOpen || Boolean(activeSpread);
  const hidePlusTrigger =
    !entryStaged ||
    spreadTransitioning ||
    menuOpen ||
    Boolean(activeSpread) ||
    (footerVisible && !filterOpen);
  const showRotatedCross = filterOpen || activeFilter !== "all";
  const showActiveFilterLabel =
    entryStaged &&
    Boolean(activeFilterLabel) &&
    !spreadTransitioning &&
    !menuOpen &&
    !activeSpread &&
    !footerVisible;

  const hudVisible = entryStaged && !spreadTransitioning;
  const hudMaskClass = hudVisible ? "translate-y-0" : "translate-y-[105%]";
  const hudControlBaseClass =
    "hub-grotesk text-[20px] font-semibold uppercase leading-none tracking-[0.01em] [font-variation-settings:'wght'_640,'opsz'_44] text-white mix-blend-difference md:text-[25px] min-[1440px]:text-[30px]";
  const hudControlClass = `${hudControlBaseClass} transition-opacity duration-300 ease-in-out hover:opacity-75`;

  return (
    <>
      <audio
        ref={audioRef}
        src={AUDIO_SRC}
        loop
        preload="none"
        playsInline
        onError={() => {
          soundStatusRef.current = "unavailable";
          setSoundPlaying(false);
        }}
      />

      {/* Scrollable #FFFFFF canvas kept without z-index/transform/isolation so fixed difference HUD & preloader wordmark invert cleanly */}
      <div
        id="wedding-hub-scroller"
        ref={scrollRef}
        className={`hub-grotesk no-scrollbar h-full w-full overflow-x-clip bg-white text-black ${
          preloaderMounted ? "overflow-hidden" : "overflow-y-auto"
        }`}
      >
        <main
          ref={contentRef}
          className={`w-full bg-white transition-opacity duration-[400ms] motion-reduce:transition-none ${
            spreadTransitioning ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
          style={{ transitionTimingFunction: EASE_CURVE }}
        >
          {sectionOrder.map((section, idx) => {
            if (section === "wall") {
              return (
                <section key="wall" id="wall-of-fame" className="w-full bg-white">
                  {(idx > 0 || wallItems.length === 0) && (
                    <div className="bg-white pb-[20px] pl-[15px] pr-[50px] pt-[52px] lg:pb-[28px] lg:pl-[30px] lg:pr-[120px] lg:pt-[80px]">
                      <div className="flex flex-wrap items-baseline justify-between gap-3">
                        <h2 className="text-[36px] font-semibold uppercase leading-[0.85] tracking-[-0.03em] text-black lg:text-[80px]">
                          Wall Of Fame
                        </h2>
                        <span className="text-[12px] font-medium uppercase tracking-[0.02em] text-black/30">
                          {wallItems.length} Frames &middot; Live
                        </span>
                      </div>
                    </div>
                  )}

                  {wallItems.length === 0 ? (
                    <div className="bg-white pb-[56px] pl-[15px] pr-[50px] pt-2 lg:pb-[84px] lg:pl-[30px] lg:pr-[120px]">
                      <p className="text-[14px] font-semibold uppercase tracking-[0.02em] text-black lg:text-[18px]">
                        No guest photos yet
                      </p>
                      <p className="hub-serif mt-2 max-w-[520px] text-[16px] leading-[1.55] text-black/65 lg:text-[18px]">
                        Foto Dispocam dari para tamu akan tampil langsung di sini
                        secara real-time pada hari bahagia (17 Januari 2027).
                        Untuk mengunggah foto, silakan buka link undangan
                        pribadi yang dikirim melalui WhatsApp.
                      </p>
                    </div>
                  ) : (
                    <ContactSheetGrid
                      items={wallItems}
                      eagerCount={idx === 0 ? 8 : 0}
                      onSelect={(index) => handleOpenSpread(wallItems, index)}
                    />
                  )}
                </section>
              );
            }

            return (
              <section
                key="gallery"
                id="gallery"
                ref={idx === 0 ? primaryGalleryRef : undefined}
                className="w-full bg-white"
              >
                <ContactSheetGrid
                  items={galleryItems}
                  eagerCount={idx === 0 ? 8 : 0}
                  isPrimaryGrid={idx === 0}
                  collageActive={preloaderMounted}
                  onSelect={(index) => handleOpenSpread(galleryItems, index)}
                />
              </section>
            );
          })}

          {/* Stark Swiss Editorial Read-Only Guestbook */}
          <section
            ref={wishesRef}
            id="hub-wishes"
            className="w-full bg-white pb-[56px] pl-[15px] pr-[50px] pt-[64px] text-black lg:pb-[72px] lg:pl-[30px] lg:pr-[120px] lg:pt-[96px]"
          >
            <div className="mb-10 flex flex-wrap items-baseline justify-between gap-3">
              <div className="overflow-hidden">
                <h2
                  className={`text-[36px] font-semibold uppercase leading-[0.85] tracking-[-0.03em] text-black transition-transform duration-700 motion-reduce:transform-none motion-reduce:transition-none lg:text-[80px] ${
                    wishesRevealed ? "translate-y-0" : "translate-y-[105%]"
                  }`}
                  style={{ transitionTimingFunction: EASE_CURVE }}
                >
                  Ucapan &amp; Doa
                </h2>
              </div>
              <span className="text-[12px] font-medium uppercase tracking-[0.02em] text-black/30">
                {wishes.length} Entries
              </span>
            </div>

            <p className="mb-10 max-w-[580px] text-[11px] font-medium uppercase leading-relaxed tracking-[0.02em] text-black/35 lg:text-[12px]">
              Untuk mengisi konfirmasi RSVP atau mengirim ucapan &amp; doa, buka
              link undangan pribadi Anda dari WhatsApp.
            </p>

            {wishes.length === 0 ? (
              <p className="hub-serif border-t border-black/15 pt-6 text-[16px] text-black/55">
                Belum ada ucapan tertulis.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
                {visibleWishes.map((item, idx) => (
                  <article
                    key={item.id}
                    className={`border-t border-black/15 pt-4 transition-[opacity,transform] duration-[750ms] motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none ${
                      wishesRevealed
                        ? "translate-y-0 opacity-100"
                        : "translate-y-6 opacity-0"
                    }`}
                    style={{
                      transitionTimingFunction: EASE_CURVE,
                      transitionDelay: wishesRevealed
                        ? `${Math.min(idx, 5) * 60}ms`
                        : "0ms",
                    }}
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="truncate text-[14px] font-semibold uppercase leading-none tracking-[0.02em] text-black">
                        {item.authorName}
                      </h3>
                      <span className="shrink-0 text-[10px] font-medium uppercase tracking-[0.02em] text-black/35">
                        {item.rsvpStatus === "hadir"
                          ? `Hadir · ${item.attendingCount}`
                          : "Berhalangan"}
                      </span>
                    </div>
                    <p className="hub-serif mt-3 whitespace-pre-line text-[16px] leading-[1.55] text-black/85">
                      {item.message}
                    </p>
                  </article>
                ))}
              </div>
            )}

            {(wishesTotalPages > 1 || hasMoreWishes) && (
              <nav
                aria-label="Navigasi halaman ucapan"
                className="mt-12 flex flex-wrap items-center gap-1.5"
              >
                <button
                  type="button"
                  aria-label="Halaman sebelumnya"
                  disabled={safeWishesPage <= 1 || loadingWishes}
                  onClick={() => setWishesPage(Math.max(1, safeWishesPage - 1))}
                  className="flex h-9 w-9 items-center justify-center border border-black/20 bg-white text-black transition-colors hover:border-black hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                {wishesPageNumbers.map((entry, idx) =>
                  entry === "ellipsis" ? (
                    <span
                      key={`hub-ellipsis-${idx}`}
                      aria-hidden="true"
                      className="px-1.5 text-[12px] font-medium text-black/40"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={entry}
                      type="button"
                      aria-current={entry === safeWishesPage ? "page" : undefined}
                      disabled={loadingWishes}
                      onClick={() => setWishesPage(entry)}
                      className={`flex h-9 min-w-[36px] items-center justify-center border px-2 text-[12px] font-semibold tabular-nums transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                        entry === safeWishesPage
                          ? "border-black bg-black text-white"
                          : "border-black/20 bg-white text-black/75 hover:border-black hover:text-black"
                      }`}
                    >
                      {entry}
                    </button>
                  )
                )}

                <button
                  type="button"
                  aria-label="Halaman berikutnya"
                  disabled={
                    loadingWishes ||
                    (safeWishesPage >= wishesTotalPages && !hasMoreWishes)
                  }
                  onClick={() => void handleNextWishesPage()}
                  className="flex h-9 w-9 items-center justify-center border border-black/20 bg-white text-black transition-colors hover:border-black hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </nav>
            )}
          </section>

          <BottegaFooter
            footerRef={footerRef}
            countdownLabel={countdownLabel}
            onOpenMenu={() => setMenuOpen(true)}
            onSaveTheDate={handleSaveTheDate}
          />
        </main>
      </div>

      {/* White Veil Transition on Category Filter or Photo Spread Change */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-[98] bg-white transition-opacity motion-reduce:transition-none ${
          veilVisible ? "opacity-100" : "opacity-0"
        }`}
        style={{
          transitionDuration: veilVisible
            ? `${veilTiming.inMs}ms`
            : `${veilTiming.outMs}ms`,
          transitionTimingFunction: EASE_CURVE,
        }}
      />

      {/* Fixed Four-Corner Perimeter HUD (mix-blend-mode: difference, balanced right vertical rail) */}
      {!hideCornerNav && (
        <>
          <button
            type="button"
            onClick={handleResetTop}
            aria-label="Kembali ke atas — Nisa dan Reyfaldi"
            className={`${hudControlClass} fixed left-0 top-0 z-30 pb-4 pl-[15px] pr-4 pt-[15px] text-left md:pl-[30px] md:pt-[30px]`}
          >
            <span className="block overflow-hidden">
              <span
                className={`block transition-transform duration-700 motion-reduce:transform-none motion-reduce:transition-none ${hudMaskClass}`}
                style={{ transitionTimingFunction: EASE_CURVE }}
              >
                Nisa &amp; Reyfaldi
              </span>
            </span>
            <span className="mt-1 block overflow-hidden">
              <span
                className={`block text-[9px] font-medium tracking-[0.08em] text-white/80 transition-transform duration-700 motion-reduce:transform-none motion-reduce:transition-none md:text-[11px] ${hudMaskClass}`}
                style={{
                  transitionTimingFunction: EASE_CURVE,
                  transitionDelay: entryStaged ? "60ms" : "0ms",
                }}
              >
                17 &bull; 01 &bull; 27
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Buka menu navigasi"
            className={`${hudControlBaseClass} spin-trigger fixed right-0 top-0 z-30 pb-6 pl-6 pr-[15px] pt-[15px] md:pr-[30px] md:pt-[30px]`}
          >
            <span className="writing-vertical block overflow-hidden">
              <span
                className={`block transition-transform duration-700 motion-reduce:transform-none motion-reduce:transition-none ${hudMaskClass}`}
                style={{
                  transitionTimingFunction: EASE_CURVE,
                  transitionDelay: entryStaged ? "90ms" : "0ms",
                }}
              >
                <SpinText text="Menu" orientation="vertical" />
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={handleToggleSound}
            aria-pressed={soundPlaying}
            aria-label={
              soundPlaying
                ? `Matikan musik latar (${TRACK_LABEL})`
                : `Nyalakan musik latar (${TRACK_LABEL})`
            }
            title={TRACK_LABEL}
            className={`${hudControlBaseClass} spin-trigger fixed bottom-0 right-0 z-30 pb-[15px] pl-6 pr-[15px] pt-6 md:pb-[30px] md:pr-[30px]`}
          >
            <span className="writing-vertical block overflow-hidden">
              <span
                className={`block transition-transform duration-700 motion-reduce:transform-none motion-reduce:transition-none ${hudMaskClass}`}
                style={{
                  transitionTimingFunction: EASE_CURVE,
                  transitionDelay: entryStaged ? "120ms" : "0ms",
                }}
              >
                <SpinText
                  text={soundPlaying ? "Sound On" : "Sound Off"}
                  orientation="vertical"
                />
              </span>
            </span>
          </button>
        </>
      )}

      {/* Bottom-Left Geometric "+" / "×" Trigger & Vertically Centered Active Category Label */}
      <div
        className={`fixed bottom-[15px] left-[15px] z-50 flex items-center mix-blend-difference transition-opacity lg:bottom-[30px] lg:left-[30px] ${
          hidePlusTrigger
            ? "pointer-events-none opacity-0 duration-200"
            : "opacity-100 duration-[400ms]"
        }`}
        style={{ transitionTimingFunction: EASE_CURVE }}
      >
        <button
          type="button"
          onClick={handlePlusClick}
          aria-expanded={filterOpen}
          aria-label={
            filterOpen
              ? "Tutup filter kategori"
              : activeFilter !== "all"
                ? `Hapus filter ${activeFilterLabel ?? ""}`
                : "Buka filter kategori"
          }
          className="flex h-[45px] w-[45px] items-center justify-center text-white transition-opacity duration-[400ms] ease-in-out hover:opacity-60 lg:h-[96px] lg:w-[96px]"
        >
          <svg
            viewBox="0 0 100 100"
            aria-hidden="true"
            className={`h-full w-full origin-center fill-current transition-transform duration-[400ms] ease-in-out motion-reduce:transition-none ${
              showRotatedCross ? "rotate-[135deg]" : "rotate-0"
            }`}
          >
            <rect x="42" y="4" width="16" height="92" />
            <rect x="4" y="42" width="92" height="16" />
          </svg>
        </button>

        {showActiveFilterLabel && activeFilterLabel && (
          <button
            type="button"
            onClick={() => applyFilterWithVeil("all")}
            aria-label={`Kembali ke semua foto dari filter ${activeFilterLabel}`}
            className="hub-grotesk absolute left-[calc(100%+20px)] top-1/2 -translate-y-1/2 overflow-hidden whitespace-nowrap text-left text-[36px] font-semibold uppercase leading-none tracking-[0.01em] [font-variation-settings:'wght'_640,'opsz'_44] text-white transition-opacity duration-300 ease-in-out hover:opacity-75 lg:text-[84px]"
          >
            <span
              className={`block transition-transform duration-700 motion-reduce:transform-none motion-reduce:transition-none ${
                filterOpen ? "translate-y-[120%]" : "translate-y-0"
              }`}
              style={{ transitionTimingFunction: EASE_CURVE }}
            >
              {activeFilterLabel}
            </span>
          </button>
        )}
      </div>

      {/* Automatic Click-Free Preloader & Two-Stage Floating Collage Reveal */}
      {preloaderMounted && (
        <BottegaPreloader
          gridContainerRef={primaryGalleryRef}
          onStageRelease={handleStageRelease}
          onComplete={handlePreloaderComplete}
        />
      )}

      {/* Overlays & 50/50 Split Editorial Spread Viewer */}
      <BottegaMenuOverlay
        open={menuOpen}
        countdownLabel={countdownLabel}
        soundPlaying={soundPlaying}
        onClose={() => setMenuOpen(false)}
        onResetTop={handleResetTop}
        onSelectFilter={handleSelectFilter}
        onJumpWishes={handleJumpWishes}
        onSaveTheDate={handleSaveTheDate}
        onToggleSound={handleToggleSound}
      />

      <BottegaFilterOverlay
        open={filterOpen}
        activeFilter={activeFilter}
        onClose={() => setFilterOpen(false)}
        onSelectFilter={handleSelectFilter}
        onJumpWishes={handleJumpWishes}
      />

      <BottegaSpreadViewer
        items={activeSpread?.items ?? []}
        index={activeSpread?.index ?? 0}
        open={Boolean(activeSpread)}
        stepDirection={spreadDirection}
        onClose={handleCloseSpread}
        onStep={handleStepSpread}
      />
    </>
  );
}
