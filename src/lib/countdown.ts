// Target: Minggu, 17 Januari 2027 08:00:00 WIB (UTC+7)
export const WEDDING_TARGET_MS = new Date("2027-01-17T08:00:00+07:00").getTime();

export interface WeddingCountdown {
  days: string;
  hours: string;
  minutes: string;
  isPassed: boolean;
}

/**
 * Computes remaining days, hours, and minutes until the wedding Akad Nikah
 * ceremony (17 January 2027 08:00 WIB).
 */
export function computeWeddingCountdown(nowMs: number): WeddingCountdown {
  const diff = WEDDING_TARGET_MS - nowMs;
  if (diff <= 0) {
    return { days: "00", hours: "00", minutes: "00", isPassed: true };
  }
  const totalMinutes = Math.floor(diff / 60_000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  return {
    days: String(days).padStart(2, "0"),
    hours: String(hours).padStart(2, "0"),
    minutes: String(minutes).padStart(2, "0"),
    isPassed: false,
  };
}
