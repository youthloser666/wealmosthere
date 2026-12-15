export const WEDDING_CALENDAR_FILENAME = "nisa-reyfaldi-wedding.ics";
export const WEDDING_CALENDAR_ICS_PATH = "/api/calendar/save-the-date";

const WEDDING_EVENT_TITLE = "The Wedding of Nisa & Reyfaldi";
const WEDDING_LOCATION = "Joglo Nokerto, Wonokerto, Tegalrejo, Magelang";
const WEDDING_MAPS_URL =
  "https://www.google.com/maps/search/?api=1&query=Joglo+Nokerto+Wonokerto+Tegalrejo+Magelang";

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
    `SUMMARY:${WEDDING_EVENT_TITLE}`,
    "LOCATION:Joglo Nokerto\\, Wonokerto\\, Tegalrejo\\, Magelang",
    `DESCRIPTION:Akad Nikah (08.00 WIB) & Resepsi (09.00 WIB) Pernikahan Nisa Lutfita Sari & M. Reyfaldi Virgiawan. Lokasi: Joglo Nokerto\\, Wonokerto\\, Tegalrejo\\, Magelang. Google Maps: ${WEDDING_MAPS_URL}`,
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
 * Builds a direct Google Calendar template URL that opens Android Calendar / web
 * directly on the pre-filled Save Event screen.
 */
export function buildGoogleCalendarUrl(): string {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: WEDDING_EVENT_TITLE,
    dates: "20270117T010000Z/20270117T060000Z",
    ctz: "Asia/Jakarta",
    location: WEDDING_LOCATION,
    details: [
      "Akad Nikah (08.00 WIB) & Resepsi (09.00 WIB) Pernikahan Nisa Lutfita Sari & M. Reyfaldi Virgiawan.",
      "Pengingat H-1: Mohon pastikan notifikasi kalender aktif 1 hari sebelum acara (16 Januari 2027).",
      `Google Maps: ${WEDDING_MAPS_URL}`,
    ].join("\n"),
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Detects Apple iOS / iPadOS devices where an inline text/calendar endpoint
 * opens the native Apple Calendar Add Event sheet with built-in H-1 alarms.
 */
export function isAppleMobileDevice(
  userAgent?: string,
  platform?: string,
  maxTouchPoints?: number
): boolean {
  const ua =
    userAgent ?? (typeof navigator !== "undefined" ? navigator.userAgent : "");
  const plat =
    platform ?? (typeof navigator !== "undefined" ? navigator.platform : "");
  const touchPoints =
    maxTouchPoints ??
    (typeof navigator !== "undefined" ? navigator.maxTouchPoints ?? 0 : 0);

  if (/(iPad|iPhone|iPod)/i.test(ua)) return true;
  if (plat === "MacIntel" && touchPoints > 1) return true;
  return false;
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

/**
 * Opens Calendar directly on the pre-filled Save Event view across iOS, Android,
 * and Desktop browsers instead of leaving an unopened download.
 */
export function openSaveTheDateCalendar(): void {
  if (typeof window === "undefined") return;

  if (isAppleMobileDevice()) {
    window.location.href = WEDDING_CALENDAR_ICS_PATH;
    return;
  }

  const url = buildGoogleCalendarUrl();
  const popup = window.open(url, "_blank", "noopener,noreferrer");
  if (!popup) {
    window.location.href = url;
  }
}
