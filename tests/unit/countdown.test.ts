import { describe, expect, it } from "vitest";
import {
  computeWeddingCountdown,
  WEDDING_TARGET_MS,
} from "@/lib/countdown";

describe("computeWeddingCountdown", () => {
  it("computes exact zero-padded days, hours, and minutes prior to the ceremony", () => {
    const offsetMs = (2 * 24 * 60 + 5 * 60 + 9) * 60_000;
    expect(computeWeddingCountdown(WEDDING_TARGET_MS - offsetMs)).toEqual({
      days: "02",
      hours: "05",
      minutes: "09",
      isPassed: false,
    });
  });

  it("marks countdown as passed at and after the wedding start timestamp", () => {
    expect(computeWeddingCountdown(WEDDING_TARGET_MS)).toEqual({
      days: "00",
      hours: "00",
      minutes: "00",
      isPassed: true,
    });
    expect(computeWeddingCountdown(WEDDING_TARGET_MS + 60_000)).toEqual({
      days: "00",
      hours: "00",
      minutes: "00",
      isPassed: true,
    });
  });
});
