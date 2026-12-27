import { describe, expect, it } from "vitest";
import {
  MIN_TARGET_BYTES,
  WEBP_MAX_BYTES,
  selectAdaptiveEncodedBlob,
  shouldMirrorLivePreview,
} from "@/lib/webp-compress";

function fakeBlob(size: number, type = "image/webp"): Blob {
  return { size, type } as unknown as Blob;
}

describe("dispocam mirror & adaptive compression", () => {
  it("mirrors live preview for front selfie camera only (Option A)", () => {
    expect(shouldMirrorLivePreview("user")).toBe(true);
    expect(shouldMirrorLivePreview("environment")).toBe(false);
  });

  it("keeps 0.94 probe immediately when file size lands inside 500KB-1MB", async () => {
    const called: number[] = [];
    const res = await selectAdaptiveEncodedBlob(
      async (q) => {
        called.push(q);
        return fakeBlob(780_000);
      },
      { minTargetBytes: MIN_TARGET_BYTES, maxBytes: WEBP_MAX_BYTES }
    );

    expect(called).toEqual([0.94]);
    expect(res.qualityUsed).toBe(0.94);
    expect(res.blob.size).toBe(780_000);
  });

  it("bumps quality to 0.98 when 0.94 falls below 500KB and 0.98 fits under cap", async () => {
    const called: number[] = [];
    const res = await selectAdaptiveEncodedBlob(
      async (q) => {
        called.push(q);
        return fakeBlob(q === 0.94 ? 220_000 : 640_000);
      },
      { minTargetBytes: MIN_TARGET_BYTES, maxBytes: WEBP_MAX_BYTES }
    );

    expect(called).toEqual([0.94, 0.98]);
    expect(res.qualityUsed).toBe(0.98);
    expect(res.blob.size).toBe(640_000);
  });

  it("falls back safely to 0.94 if 0.98 exceeds maxBytes", async () => {
    const res = await selectAdaptiveEncodedBlob(
      async (q) => fakeBlob(q === 0.94 ? 220_000 : 1_150_000),
      { minTargetBytes: MIN_TARGET_BYTES, maxBytes: WEBP_MAX_BYTES }
    );

    expect(res.qualityUsed).toBe(0.94);
    expect(res.blob.size).toBe(220_000);
  });

  it("keeps max quality 0.98 on plain scenes naturally under 500KB", async () => {
    const res = await selectAdaptiveEncodedBlob(
      async (q) => fakeBlob(q === 0.94 ? 190_000 : 310_000),
      { minTargetBytes: MIN_TARGET_BYTES, maxBytes: WEBP_MAX_BYTES }
    );

    expect(res.qualityUsed).toBe(0.98);
    expect(res.blob.size).toBe(310_000);
  });

  it("steps quality down until image fits safely under maxBytes", async () => {
    const map: Record<number, number> = {
      0.94: 1_500_000,
      0.88: 1_180_000,
      0.82: 910_000,
    };
    const called: number[] = [];
    const res = await selectAdaptiveEncodedBlob(
      async (q) => {
        called.push(q);
        return fakeBlob(map[q] ?? 800_000);
      },
      { minTargetBytes: MIN_TARGET_BYTES, maxBytes: WEBP_MAX_BYTES }
    );

    expect(called).toEqual([0.94, 0.88, 0.82]);
    expect(res.qualityUsed).toBe(0.82);
    expect(res.blob.size).toBe(910_000);
  });
});
