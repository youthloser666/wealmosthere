export const VENUE_MAPS_URL =
  "https://www.google.com/maps/search/?api=1&query=Joglo+Nokerto+Wonokerto+Tegalrejo+Magelang";

function isLocalHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return (
    lower === "localhost" ||
    lower === "127.0.0.1" ||
    lower === "::1" ||
    lower.endsWith(".local")
  );
}

/**
 * Normalizes a configured base URL, upgrading non-local hosts to `https://`
 * while keeping `http://` intact for local development hosts.
 */
export function normalizePublicBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, "");
  if (!trimmed) return "http://localhost:3000";

  const hasScheme = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed);
  const candidate = hasScheme
    ? trimmed
    : `${trimmed.startsWith("localhost") || trimmed.startsWith("127.0.0.1") ? "http" : "https"}://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (!isLocalHostname(parsed.hostname) && parsed.protocol === "http:") {
      parsed.protocol = "https:";
    }
    return parsed.origin.replace(/\/+$/, "");
  } catch {
    return trimmed;
  }
}

/**
 * Client-safe URL helpers for personal guest links and pre-filled WhatsApp share links.
 */
export function buildPersonalInviteUrl(
  baseUrl: string,
  inviteToken: string
): string {
  const normalizedBase = normalizePublicBaseUrl(baseUrl);
  return `${normalizedBase}/i/${inviteToken}`;
}

export function buildWhatsAppShareUrl(
  phoneNormalized: string,
  displayName: string,
  inviteUrl: string,
  mapsUrl = VENUE_MAPS_URL
): string {
  let cleanInviteUrl = inviteUrl.trim();
  try {
    const parsed = new URL(cleanInviteUrl);
    if (!isLocalHostname(parsed.hostname) && parsed.protocol === "http:") {
      parsed.protocol = "https:";
      cleanInviteUrl = parsed.toString();
    }
  } catch {
    // Keep provided URL if non-standard
  }

  const message = [
    `Assalamu'alaikum / Salam hangat *${displayName}*,`,
    "",
    "Dengan penuh kebahagiaan, kami mengundang Anda untuk hadir & memberikan doa restu pada pernikahan kami:",
    "*Nisa Lutfita Sari & M. Reyfaldi Virgiawan*",
    "Minggu, 17 Januari 2027 • 08.00 WIB – selesai",
    "Joglo Nokerto, Wonokerto, Tegalrejo, Magelang",
    "",
    "Buka undangan pribadi & RSVP:",
    cleanInviteUrl,
    "",
    "Petunjuk arah Google Maps (Joglo Nokerto):",
    mapsUrl,
    "",
    "Terima kasih atas doa dan kehadirannya.",
  ].join("\n");

  return `https://wa.me/${phoneNormalized}?text=${encodeURIComponent(message)}`;
}
