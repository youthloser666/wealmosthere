import { describe, expect, it } from "vitest";
import { shouldIncludeRealtimePhoto } from "@/lib/use-realtime-wall-photos";
import { resolvePostUploadCameraState } from "@/lib/dispocam-session";

describe("shouldIncludeRealtimePhoto", () => {
  it("allows any visible photo when filterGuestId is undefined (global Hub)", () => {
    expect(
      shouldIncludeRealtimePhoto({ guest_id: "guest-a", is_visible: true }, undefined)
    ).toBe(true);
    expect(
      shouldIncludeRealtimePhoto({ guest_id: "guest-b", is_visible: true }, undefined)
    ).toBe(true);
    expect(
      shouldIncludeRealtimePhoto({ guest_id: "guest-a", is_visible: false }, undefined)
    ).toBe(false);
  });

  it("rejects all photos when filterGuestId is null (invalid token)", () => {
    expect(
      shouldIncludeRealtimePhoto({ guest_id: "guest-a", is_visible: true }, null)
    ).toBe(false);
    expect(
      shouldIncludeRealtimePhoto({ guest_id: "guest-a", is_visible: false }, null)
    ).toBe(false);
  });

  it("allows strictly visible photos owned by filterGuestId", () => {
    expect(
      shouldIncludeRealtimePhoto({ guest_id: "guest-a", is_visible: true }, "guest-a")
    ).toBe(true);
    expect(
      shouldIncludeRealtimePhoto({ guest_id: "guest-b", is_visible: true }, "guest-a")
    ).toBe(false);
    expect(
      shouldIncludeRealtimePhoto({ guest_id: "guest-a", is_visible: false }, "guest-a")
    ).toBe(false);
  });
});

describe("resolvePostUploadCameraState", () => {
  it("keeps camera open and filter active when remaining quota >= 1", () => {
    expect(resolvePostUploadCameraState(1, 5)).toEqual({
      remaining: 4,
      shouldStayOpen: true,
      shouldResetFilter: false,
    });
    expect(resolvePostUploadCameraState(4, 5)).toEqual({
      remaining: 1,
      shouldStayOpen: true,
      shouldResetFilter: false,
    });
  });

  it("closes camera and resets filter when quota reaches 0 or overshoots", () => {
    expect(resolvePostUploadCameraState(5, 5)).toEqual({
      remaining: 0,
      shouldStayOpen: false,
      shouldResetFilter: true,
    });
    expect(resolvePostUploadCameraState(6, 5)).toEqual({
      remaining: 0,
      shouldStayOpen: false,
      shouldResetFilter: true,
    });
  });
});
