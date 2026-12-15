import { describe, expect, it } from "vitest";
import {
  buildWeddingCalendarIcs,
  WEDDING_CALENDAR_FILENAME,
} from "@/lib/save-the-date";

describe("Save the Date iCalendar generator", () => {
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
});
