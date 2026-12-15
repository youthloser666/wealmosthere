/**
 * Client-safe URL helpers for personal guest links and pre-filled WhatsApp share links.
 */
export function buildPersonalInviteUrl(
  baseUrl: string,
  inviteToken: string
): string {
  const normalizedBase = baseUrl.trim().replace(/\/$/, "");
  return `${normalizedBase}/i/${inviteToken}`;
}

export function buildWhatsAppShareUrl(
  phoneNormalized: string,
  displayName: string,
  inviteUrl: string
): string {
  const message = [
    `Assalamu'alaikum / Salam hangat ${displayName},`,
    "",
    "Dengan penuh kebahagiaan, kami mengundang Anda untuk hadir & memberikan doa restu pada pernikahan kami:",
    "*Nisa Lutfita Sari & M. Reyfaldi Virgiawan*",
    "Minggu, 17 Januari 2027 • Joglo Nokerto, Magelang",
    "",
    `Buka undangan pribadi & RSVP di:\n${inviteUrl}`,
    "",
    "Terima kasih atas doa dan kehadirannya.",
  ].join("\n");

  return `https://wa.me/${phoneNormalized}?text=${encodeURIComponent(message)}`;
}
