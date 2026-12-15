export const INVITATION_BASE_TITLE = "We Almost There 🩷 🎀";

export const INVITATION_META_DESCRIPTION =
  "Minggu, 17 Januari 2027 • 08.00 WIB • Joglo Nokerto, Magelang";

/**
 * Formats shareable link preview titles directly with guest names when available.
 */
export function buildInvitationTitle(guestName?: string | null): string {
  const trimmed = guestName?.trim();
  if (!trimmed) return INVITATION_BASE_TITLE;
  return `${INVITATION_BASE_TITLE} — ${trimmed}`;
}
