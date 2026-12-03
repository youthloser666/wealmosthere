import crypto from "node:crypto";

/**
 * Normalizes Indonesian or international phone numbers to canonical digits (e.g. `6281234567890`).
 * Returns null if the resulting digit count is outside 10..15.
 */
export function normalizePhoneNumber(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let digits = trimmed.replace(/[^0-9+]/g, "");
  if (digits.startsWith("+")) {
    digits = digits.slice(1);
  }
  digits = digits.replace(/\D/g, "");

  if (digits.startsWith("0")) {
    digits = `62${digits.slice(1)}`;
  } else if (digits.startsWith("8")) {
    digits = `62${digits}`;
  }

  if (digits.length < 10 || digits.length > 15) {
    return null;
  }

  return digits;
}

/**
 * Normalizes URL invite tokens consistently (trimmed, lowercase alphanumeric).
 */
export function normalizeInviteToken(raw: string): string {
  return raw.trim().toLowerCase();
}

const TOKEN_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/**
 * Generates a cryptographically random, lowercase URL-safe 10-char invite token.
 */
export function generateInviteToken(length = 10): string {
  const bytes = crypto.randomBytes(length);
  let token = "";
  for (let i = 0; i < length; i++) {
    token += TOKEN_ALPHABET[bytes[i] % TOKEN_ALPHABET.length];
  }
  return token;
}
