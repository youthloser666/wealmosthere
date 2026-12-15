import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { normalizePublicBaseUrl } from "@/lib/whatsapp-share";

export const ADMIN_COOKIE_NAME = "wealmosthere_admin";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

function getSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) {
    throw new Error("Missing ADMIN_SESSION_SECRET environment variable.");
  }
  return secret;
}

export function verifyAdminPin(pin: string): boolean {
  const expected = process.env.ADMIN_PIN;
  if (!expected) return false;

  const a = Buffer.from(pin);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function signAdminSessionToken(nowSec = Math.floor(Date.now() / 1000)): string {
  const payload = `${nowSec}`;
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(
  token: string | undefined,
  nowSec = Math.floor(Date.now() / 1000)
): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [issuedRaw, providedSig] = parts;
  const issuedSec = Number(issuedRaw);
  if (!Number.isFinite(issuedSec) || nowSec - issuedSec > SESSION_TTL_SECONDS || issuedSec > nowSec + 60) {
    return false;
  }

  let expectedSig: string;
  try {
    expectedSig = crypto
      .createHmac("sha256", getSecret())
      .update(issuedRaw)
      .digest("hex");
  } catch {
    return false;
  }

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const cookie = store.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(cookie);
}

export async function requireAdminApiAccess(): Promise<
  { ok: true } | { ok: false; response: NextResponse }
> {
  if (!(await isAdminAuthenticated())) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sesi admin tidak valid." } },
        { status: 401 }
      ),
    };
  }

  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: { code: "INTERNAL_ERROR", message: "Database belum dikonfigurasi." } },
        { status: 503 }
      ),
    };
  }

  return { ok: true };
}

export function resolveInviteBaseUrl(request?: Request): string {
  const configured =
    process.env.PUBLIC_INVITE_BASE_URL ??
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.VERCEL_PROJECT_PRODUCTION_URL ??
    process.env.VERCEL_URL;
  if (configured?.trim()) {
    return normalizePublicBaseUrl(configured);
  }
  if (request?.url) {
    try {
      return normalizePublicBaseUrl(new URL(request.url).origin);
    } catch {
      // Fallback below
    }
  }
  return "http://localhost:3000";
}
