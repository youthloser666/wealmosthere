import { describe, expect, it } from "vitest";
import {
  AUDIO_SRC,
  TRACK_LABEL,
  resolveVisibilityTransition,
  shouldUnlockOnFirstGesture,
} from "@/lib/music-player";

describe("music-player constants", () => {
  it("points to the local public audio file for Always by Daniel Caesar", () => {
    expect(AUDIO_SRC).toBe("/audio/always.mp3");
    expect(TRACK_LABEL).toContain("Always");
    expect(TRACK_LABEL).toContain("Daniel Caesar");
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
