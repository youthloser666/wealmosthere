export const RSVP_COUNT_MIN = 1;
export const RSVP_COUNT_MAX = 20;

/**
 * Strips non-digit characters while allowing an empty intermediate string
 * so users on mobile keyboards can erase "1" before typing "2".
 */
export function sanitizeAttendingCountInput(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, 2);
}

/**
 * Parses and clamps editable attendee text into [1..20], falling back to 1
 * when blurred or submitted blank.
 */
export function parseAttendingCount(raw: string): number {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return RSVP_COUNT_MIN;
  const parsed = Number.parseInt(digits, 10);
  if (!Number.isFinite(parsed)) return RSVP_COUNT_MIN;
  return Math.max(RSVP_COUNT_MIN, Math.min(RSVP_COUNT_MAX, parsed));
}

/**
 * Steps the attendee count up or down while enforcing valid bounds.
 */
export function stepAttendingCount(raw: string, delta: number): number {
  const current = parseAttendingCount(raw);
  return Math.max(RSVP_COUNT_MIN, Math.min(RSVP_COUNT_MAX, current + delta));
}
