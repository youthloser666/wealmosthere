import { describe, expect, it } from "vitest";
import {
  parseAttendingCount,
  RSVP_COUNT_MAX,
  RSVP_COUNT_MIN,
  sanitizeAttendingCountInput,
  stepAttendingCount,
} from "@/lib/rsvp-count";

describe("rsvp attending count helpers", () => {
  it("allows clearing the input temporarily before typing a new number", () => {
    expect(sanitizeAttendingCountInput("")).toBe("");
    expect(sanitizeAttendingCountInput("2")).toBe("2");
    expect(sanitizeAttendingCountInput("2abc")).toBe("2");
    expect(sanitizeAttendingCountInput("125")).toBe("12");
  });

  it("parses valid digits and clamps empty or out-of-range values on blur/submit", () => {
    expect(parseAttendingCount("")).toBe(RSVP_COUNT_MIN);
    expect(parseAttendingCount("0")).toBe(RSVP_COUNT_MIN);
    expect(parseAttendingCount("2")).toBe(2);
    expect(parseAttendingCount("15")).toBe(15);
    expect(parseAttendingCount("99")).toBe(RSVP_COUNT_MAX);
  });

  it("steps attendee count cleanly within [1..20]", () => {
    expect(stepAttendingCount("1", 1)).toBe(2);
    expect(stepAttendingCount("1", -1)).toBe(1);
    expect(stepAttendingCount("20", 1)).toBe(20);
    expect(stepAttendingCount("", 1)).toBe(2);
  });
});
