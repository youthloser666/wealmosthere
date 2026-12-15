import { describe, expect, it } from "vitest";
import {
  buildGoogleCalendarUrl,
  buildWeddingCalendarIcs,
  isAppleMobileDevice,
  WEDDING_CALENDAR_FILENAME,
} from "@/lib/save-the-date";

describe("Save the Date calendar integration", () => {
  it("generates an RFC 5545 CRLF event with H-1 (-P1D) alarm reminder", () => {
    const ics = buildWeddingCalendarIcs();

    expect(WEDDING_CALENDAR_FILENAME).toBe("nisa-reyfaldi-wedding.ics");
    expect(ics).toContain("\r\n");
    expect(ics).toContain("BEGIN:VCALENDAR\r\n");
    expect(ics).toContain("DTSTART:20270117T010000Z\r\n");
    expect(ics).toContain("DTEND:20270117T060000Z\r\n");
    expect(ics).toContain("SUMMARY:The Wedding of Nisa & Reyfaldi\r\n");
    expect(ics).toContain("Joglo Nokerto");
    expect(ics).toContain("BEGIN:VALARM\r\n");
    expect(ics).toContain("TRIGGER:-P1D\r\n");
    expect(ics).toContain("END:VCALENDAR\r\n");
  });

  it("builds a direct Google Calendar template URL with WIB timezone, venue, and H-1 details", () => {
    const url = new URL(buildGoogleCalendarUrl());

    expect(url.origin).toBe("https://calendar.google.com");
    expect(url.pathname).toBe("/calendar/render");
    expect(url.searchParams.get("action")).toBe("TEMPLATE");
    expect(url.searchParams.get("text")).toBe("The Wedding of Nisa & Reyfaldi");
    expect(url.searchParams.get("dates")).toBe(
      "20270117T010000Z/20270117T060000Z"
    );
    expect(url.searchParams.get("ctz")).toBe("Asia/Jakarta");
    expect(url.searchParams.get("location")).toContain("Joglo Nokerto");
    expect(url.searchParams.get("details")).toContain("H-1");
  });

  it("identifies Apple iOS/iPadOS devices separately from Android and desktop", () => {
    expect(
      isAppleMobileDevice(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X)",
        "iPhone",
        5
      )
    ).toBe(true);
    expect(
      isAppleMobileDevice(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
        "MacIntel",
        5
      )
    ).toBe(true);
    expect(
      isAppleMobileDevice(
        "Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/131.0.0.0 Mobile",
        "Linux armv8l",
        5
      )
    ).toBe(false);
    expect(
      isAppleMobileDevice(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0",
        "Win32",
        0
      )
    ).toBe(false);
  });
});
