"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Disc3, VolumeX } from "lucide-react";
import { toast } from "sonner";
import {
  AUDIO_SRC,
  TRACK_LABEL,
  resolveVisibilityTransition,
  shouldUnlockOnFirstGesture,
  type MusicStatus,
} from "@/lib/music-player";

export function MusicPlayer() {
  const [status, setStatus] = useState<MusicStatus>("idle");

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const statusRef = useRef<MusicStatus>("idle");
  const userInteractedRef = useRef(false);
  const pausedByVisibilityRef = useRef(false);

  const syncStatus = useCallback((next: MusicStatus) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  const startPlayback = useCallback(async (): Promise<boolean> => {
    const audio = audioRef.current;
    if (!audio || statusRef.current === "unavailable") return false;
    try {
      await audio.play();
      syncStatus("playing");
      return true;
    } catch {
      if (audio.error) {
        syncStatus("unavailable");
      }
      return false;
    }
  }, [syncStatus]);

  useEffect(() => {
    let unlocked = false;
    const unlockEvents: Array<keyof WindowEventMap> = [
      "pointerdown",
      "touchstart",
      "click",
      "keydown",
    ];

    const detachUnlockListeners = () => {
      if (unlocked) return;
      unlocked = true;
      for (const evt of unlockEvents) {
        window.removeEventListener(evt, handleFirstGesture);
      }
    };

    const handleFirstGesture = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest?.("[data-music-toggle]")) {
        return;
      }
      if (
        !shouldUnlockOnFirstGesture(
          statusRef.current,
          userInteractedRef.current
        )
      ) {
        detachUnlockListeners();
        return;
      }
      detachUnlockListeners();
      void startPlayback();
    };

    for (const evt of unlockEvents) {
      window.addEventListener(evt, handleFirstGesture, { passive: true });
    }

    // Attempt muted-policy-exempt autoplay immediately if allowed by browser
    void startPlayback().then((started) => {
      if (started) detachUnlockListeners();
    });

    const handleVisibilityChange = () => {
      const audio = audioRef.current;
      if (!audio) return;

      const decision = resolveVisibilityTransition({
        hidden: document.hidden,
        status: statusRef.current,
        pausedByVisibility: pausedByVisibilityRef.current,
      });

      pausedByVisibilityRef.current = decision.pausedByVisibility;

      if (decision.action === "pause") {
        audio.pause();
        syncStatus("paused");
      } else if (decision.action === "resume") {
        void startPlayback();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      detachUnlockListeners();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      audioRef.current?.pause();
    };
  }, [startPlayback, syncStatus]);

  const handleToggle = useCallback(async () => {
    userInteractedRef.current = true;
    pausedByVisibilityRef.current = false;

    const audio = audioRef.current;
    if (!audio) return;

    if (statusRef.current === "unavailable") {
      toast.info("Audio latar belum tersedia di public/audio/always.mp3.");
      return;
    }

    if (statusRef.current === "playing") {
      audio.pause();
      syncStatus("paused");
      return;
    }

    const started = await startPlayback();
    if (!started && audio.error) {
      toast.info("Audio latar belum tersedia di public/audio/always.mp3.");
    }
  }, [startPlayback, syncStatus]);

  const isPlaying = status === "playing";

  return (
    <div
      data-lenis-prevent
      data-music-toggle="true"
      className="fixed bottom-5 right-[max(1rem,calc(50%-215px+1rem))] z-40"
    >
      <audio
        ref={audioRef}
        src={AUDIO_SRC}
        loop
        preload="metadata"
        playsInline
        onError={() => syncStatus("unavailable")}
      />

      <button
        type="button"
        onClick={() => void handleToggle()}
        aria-label={
          isPlaying
            ? `Jeda musik latar (${TRACK_LABEL})`
            : `Putar musik latar (${TRACK_LABEL})`
        }
        aria-pressed={isPlaying}
        title={TRACK_LABEL}
        className="flex h-11 w-11 items-center justify-center rounded-full border border-[#c59b4e]/60 bg-[#070807]/85 text-[#f0d891] shadow-[0_8px_24px_rgba(0,0,0,0.6)] backdrop-blur-sm transition-all hover:border-[#f0d891] active:scale-95"
      >
        {isPlaying ? (
          <Disc3 className="h-5 w-5 motion-safe:animate-[spin_8s_linear_infinite]" />
        ) : (
          <VolumeX className="h-4 w-4 text-[#f4f1ea]/75" />
        )}
      </button>
    </div>
  );
}
