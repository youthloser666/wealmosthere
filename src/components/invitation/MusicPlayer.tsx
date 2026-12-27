"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { Disc3, VolumeX } from "lucide-react";
import { toast } from "sonner";
import {
  AUDIO_SRC,
  DEFAULT_SOUND_ENABLED,
  TRACK_LABEL,
  isMusicButtonActive,
  resolveMusicToggleAction,
  resolveVisibilityTransition,
  shouldArmGestureUnlock,
  type MusicStatus,
} from "@/lib/music-player";

export interface MusicPlayerHandle {
  playFromUserGesture: () => void;
}

export interface MusicPlayerProps {
  autoStart?: boolean;
  placement?: "phone-frame" | "viewport";
}

export const MusicPlayer = forwardRef<MusicPlayerHandle, MusicPlayerProps>(
  function MusicPlayer(
    { autoStart = DEFAULT_SOUND_ENABLED, placement = "phone-frame" },
    ref
  ) {
    const [status, setStatus] = useState<MusicStatus>("idle");
    const [manualMuted, setManualMuted] = useState(!autoStart);

    const audioRef = useRef<HTMLAudioElement | null>(null);
    const statusRef = useRef<MusicStatus>("idle");
    const manualMutedRef = useRef(!autoStart);
    const pausedByVisibilityRef = useRef(false);

  const syncStatus = useCallback((next: MusicStatus) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  const syncManualMuted = useCallback((muted: boolean) => {
    manualMutedRef.current = muted;
    setManualMuted(muted);
  }, []);

  const startPlayback = useCallback((): Promise<boolean> => {
    const audio = audioRef.current;
    if (!audio || statusRef.current === "unavailable") {
      return Promise.resolve(false);
    }
    try {
      // Invoke play() synchronously inside the caller's gesture stack for iOS/Chrome activation
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === "function") {
        return playPromise
          .then(() => {
            syncStatus("playing");
            return true;
          })
          .catch(() => {
            if (audio.error) {
              syncStatus("unavailable");
            }
            return false;
          });
      }
      syncStatus("playing");
      return Promise.resolve(true);
    } catch {
      if (audio.error) {
        syncStatus("unavailable");
      }
      return Promise.resolve(false);
    }
  }, [syncStatus]);

  useImperativeHandle(
    ref,
    () => ({
      playFromUserGesture: () => {
        pausedByVisibilityRef.current = false;
        syncManualMuted(false);
        void startPlayback();
      },
    }),
    [startPlayback, syncManualMuted]
  );

  useEffect(() => {
    let detached = false;
    let unlocking = false;
    const unlockEvents: Array<keyof WindowEventMap> = [
      "touchend",
      "pointerup",
      "click",
      "keydown",
    ];

    const detachUnlockListeners = () => {
      if (detached) return;
      detached = true;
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
        !shouldArmGestureUnlock(statusRef.current, manualMutedRef.current)
      ) {
        detachUnlockListeners();
        return;
      }
      if (unlocking) return;
      unlocking = true;

      void startPlayback().then((started) => {
        unlocking = false;
        if (
          started ||
          !shouldArmGestureUnlock(statusRef.current, manualMutedRef.current)
        ) {
          detachUnlockListeners();
        }
      });
    };

    for (const evt of unlockEvents) {
      window.addEventListener(evt, handleFirstGesture, { passive: true });
    }

    if (!manualMutedRef.current) {
      void startPlayback().then((started) => {
        if (started) detachUnlockListeners();
      });
    }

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
      } else if (decision.action === "resume" && !manualMutedRef.current) {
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

  const handleToggle = useCallback(() => {
    pausedByVisibilityRef.current = false;

    const audio = audioRef.current;
    if (!audio) return;

    const action = resolveMusicToggleAction({
      status: statusRef.current,
      manualMuted: manualMutedRef.current,
      audioPaused: audio.paused,
    });

    if (action === "unavailable") {
      toast.info("Audio latar belum tersedia di public/audio/always.mp3.");
      return;
    }

    if (action === "pause") {
      syncManualMuted(true);
      audio.pause();
      syncStatus("paused");
      return;
    }

    syncManualMuted(false);
    void startPlayback().then((started) => {
      if (!started && audio.error) {
        toast.info("Audio latar belum tersedia di public/audio/always.mp3.");
      }
    });
  }, [startPlayback, syncManualMuted, syncStatus]);

  const isActive = isMusicButtonActive(status, manualMuted);

  const wrapperClass =
    placement === "viewport"
      ? "fixed bottom-5 right-5 z-40"
      : "fixed bottom-5 right-[max(1rem,calc(50%-215px+1rem))] z-40";

  return (
    <div
      data-lenis-prevent
      data-music-toggle="true"
      className={wrapperClass}
    >
      <audio
        ref={audioRef}
        src={AUDIO_SRC}
        loop
        preload="auto"
        playsInline
        onError={() => syncStatus("unavailable")}
      />

      <button
        type="button"
        onClick={handleToggle}
        aria-label={
          isActive
            ? `Matikan musik latar (${TRACK_LABEL})`
            : `Nyalakan musik latar (${TRACK_LABEL})`
        }
        aria-pressed={isActive}
        title={TRACK_LABEL}
        className="flex h-11 w-11 items-center justify-center rounded-full border border-[#c59b4e]/60 bg-[#070807]/95 text-[#f0d891] shadow-lg transition-all hover:border-[#f0d891] active:scale-95"
      >
        {isActive ? (
          <Disc3 className="h-5 w-5 motion-safe:animate-[spin_8s_linear_infinite]" />
        ) : (
          <VolumeX className="h-4 w-4 text-[#f4f1ea]/75" />
        )}
      </button>
    </div>
  );
});
