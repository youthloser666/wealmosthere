export const AUDIO_SRC = "/audio/always.mp3";
export const TRACK_LABEL = "Always — Daniel Caesar";

export type MusicStatus = "idle" | "playing" | "paused" | "unavailable";

export interface VisibilityTransitionInput {
  hidden: boolean;
  status: MusicStatus;
  pausedByVisibility: boolean;
}

export interface VisibilityTransitionResult {
  action: "pause" | "resume" | "none";
  pausedByVisibility: boolean;
}

/**
 * Determines whether the first user gesture should attempt autoplay unlock.
 * Respects guests who have already interacted manually or when audio failed to load.
 */
export function shouldUnlockOnFirstGesture(
  status: MusicStatus,
  userInteracted: boolean
): boolean {
  return status === "idle" && !userInteracted;
}

/**
 * Computes clean pause/resume behavior when switching browser tabs or minimizing.
 */
export function resolveVisibilityTransition({
  hidden,
  status,
  pausedByVisibility,
}: VisibilityTransitionInput): VisibilityTransitionResult {
  if (hidden) {
    if (status === "playing") {
      return { action: "pause", pausedByVisibility: true };
    }
    return { action: "none", pausedByVisibility: false };
  }

  if (pausedByVisibility && status !== "unavailable") {
    return { action: "resume", pausedByVisibility: false };
  }

  return { action: "none", pausedByVisibility: false };
}
