import { describe, expect, it } from "vitest";
import {
  AUDIO_SRC,
  DEFAULT_SOUND_ENABLED,
  TRACK_LABEL,
  isMusicButtonActive,
  resolveMusicToggleAction,
  resolveVisibilityTransition,
  shouldArmGestureUnlock,
  shouldUnlockOnFirstGesture,
} from "@/lib/music-player";

describe("music-player constants", () => {
  it("points to the local public audio file for Always by Daniel Caesar and defaults sound ON", () => {
    expect(AUDIO_SRC).toBe("/audio/always.mp3");
    expect(TRACK_LABEL).toContain("Always");
    expect(TRACK_LABEL).toContain("Daniel Caesar");
    expect(DEFAULT_SOUND_ENABLED).toBe(true);
  });
});

describe("isMusicButtonActive & shouldArmGestureUnlock", () => {
  it("shows active ON indicator immediately on idle load unless muted or unavailable", () => {
    expect(isMusicButtonActive("idle", false)).toBe(true);
    expect(isMusicButtonActive("playing", false)).toBe(true);
    expect(isMusicButtonActive("paused", true)).toBe(false);
    expect(isMusicButtonActive("idle", true)).toBe(false);
    expect(isMusicButtonActive("unavailable", false)).toBe(false);
  });

  it("keeps unlock listeners armed until audio starts playing or guest manually mutes", () => {
    expect(shouldArmGestureUnlock("idle", false)).toBe(true);
    expect(shouldArmGestureUnlock("paused", false)).toBe(true);
    expect(shouldArmGestureUnlock("playing", false)).toBe(false);
    expect(shouldArmGestureUnlock("idle", true)).toBe(false);
    expect(shouldArmGestureUnlock("unavailable", false)).toBe(false);
  });
});

describe("resolveMusicToggleAction", () => {
  it("plays instead of muting when clicked while audio is silent", () => {
    expect(
      resolveMusicToggleAction({
        status: "idle",
        manualMuted: false,
        audioPaused: true,
      })
    ).toBe("play");

    expect(
      resolveMusicToggleAction({
        status: "paused",
        manualMuted: true,
        audioPaused: true,
      })
    ).toBe("play");
  });

  it("pauses only when audio is actively playing, and handles unavailable cleanly", () => {
    expect(
      resolveMusicToggleAction({
        status: "playing",
        manualMuted: false,
        audioPaused: false,
      })
    ).toBe("pause");

    expect(
      resolveMusicToggleAction({
        status: "unavailable",
        manualMuted: false,
        audioPaused: true,
      })
    ).toBe("unavailable");
  });
});

describe("shouldUnlockOnFirstGesture", () => {
  it("allows autoplay unlock only when idle and user has not manually interacted", () => {
    expect(shouldUnlockOnFirstGesture("idle", false)).toBe(true);
    expect(shouldUnlockOnFirstGesture("idle", true)).toBe(false);
    expect(shouldUnlockOnFirstGesture("paused", true)).toBe(false);
    expect(shouldUnlockOnFirstGesture("playing", false)).toBe(false);
    expect(shouldUnlockOnFirstGesture("unavailable", false)).toBe(false);
  });
});

describe("resolveVisibilityTransition", () => {
  it("pauses when tab hides during active playback and remembers visibility pause", () => {
    expect(
      resolveVisibilityTransition({
        hidden: true,
        status: "playing",
        pausedByVisibility: false,
      })
    ).toEqual({ action: "pause", pausedByVisibility: true });
  });

  it("does not pause or resume when guest manually paused or audio is unavailable", () => {
    expect(
      resolveVisibilityTransition({
        hidden: true,
        status: "paused",
        pausedByVisibility: false,
      })
    ).toEqual({ action: "none", pausedByVisibility: false });

    expect(
      resolveVisibilityTransition({
        hidden: false,
        status: "paused",
        pausedByVisibility: false,
      })
    ).toEqual({ action: "none", pausedByVisibility: false });

    expect(
      resolveVisibilityTransition({
        hidden: false,
        status: "unavailable",
        pausedByVisibility: true,
      })
    ).toEqual({ action: "none", pausedByVisibility: false });
  });

  it("resumes when returning to visible tab after a visibility-triggered pause", () => {
    expect(
      resolveVisibilityTransition({
        hidden: false,
        status: "paused",
        pausedByVisibility: true,
      })
    ).toEqual({ action: "resume", pausedByVisibility: false });
  });
});
