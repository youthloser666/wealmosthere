export const AUDIO_SRC = "/audio/always.mp3";
export const TRACK_LABEL = "Always — Daniel Caesar";
export const DEFAULT_SOUND_ENABLED = true;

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

export type MusicToggleAction = "play" | "pause" | "unavailable";

export interface MusicToggleInput {
  status: MusicStatus;
  manualMuted: boolean;
  audioPaused: boolean;
}

/**
 * Resolves click behavior on the floating music toggle. Only mutes when audio
 * is genuinely audible; tapping while silent always initiates playback cleanly.
 */
export function resolveMusicToggleAction({
  status,
  manualMuted,
  audioPaused,
}: MusicToggleInput): MusicToggleAction {
  if (status === "unavailable") return "unavailable";
  if (status === "playing" && !audioPaused && !manualMuted) {
    return "pause";
  }
  return "play";
}

/**
 * Returns whether the floating music control should display its active/ON visual
 * state (enabled by default unless manually muted or audio failed to load).
 */
export function isMusicButtonActive(
  status: MusicStatus,
  manualMuted: boolean
): boolean {
  return !manualMuted && status !== "unavailable";
}

/**
 * Returns whether first-gesture listeners should remain armed to unlock playback.
 */
export function shouldArmGestureUnlock(
  status: MusicStatus,
  manualMuted: boolean
): boolean {
  return !manualMuted && status !== "playing" && status !== "unavailable";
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
