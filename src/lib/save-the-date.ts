export const WEDDING_CALENDAR_FILENAME = "nisa-reyfaldi-wedding.ics";

/**
 * Generates an RFC 5545 calendar event for Sunday, 17 January 2027 (08:00–13:00 WIB)
 * with a built-in H-1 display alarm reminder (-P1D).
 */
export function buildWeddingCalendarIcs(): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//WeAlmostHere//Wedding Invitation//ID",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    "UID:nisa-reyfaldi-20270117@wealmosthere.vercel.app",
    "DTSTAMP:20261216T000000Z",
    "DTSTART:20270117T010000Z",
    "DTEND:20270117T060000Z",
    "SUMMARY:The Wedding of Nisa & Reyfaldi",
    "LOCATION:Joglo Nokerto\\, Wonokerto\\, Tegalrejo\\, Magelang",
    "DESCRIPTION:Akad Nikah (08.00 WIB) & Resepsi (09.00 WIB) Pernikahan Nisa Lutfita Sari & M. Reyfaldi Virgiawan. Lokasi: Joglo Nokerto\\, Wonokerto\\, Tegalrejo\\, Magelang. Google Maps: https://www.google.com/maps/search/?api=1&query=Joglo+Nokerto+Wonokerto+Tegalrejo+Magelang",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "TRIGGER:-P1D",
    "DESCRIPTION:Pengingat H-1: Besok pernikahan Nisa & Reyfaldi dimulai pukul 08.00 WIB di Joglo Nokerto\\, Magelang.",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return `${lines.join("\r\n")}\r\n`;
}

/**
 * Triggers browser download of the wedding Save the Date calendar file.
 */
export function downloadWeddingCalendar(): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const icsContent = buildWeddingCalendarIcs();
  const blob = new Blob([icsContent], {
    type: "text/calendar;charset=utf-8",
  });
  const url = window.URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = WEDDING_CALENDAR_FILENAME;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  window.setTimeout(() => {
    window.URL.revokeObjectURL(url);
  }, 1500);
}
