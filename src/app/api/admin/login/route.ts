import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  signAdminSessionToken,
  verifyAdminPin,
} from "@/lib/admin-auth";
import { adminLoginSchema } from "@/lib/validators";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Format JSON tidak valid." } },
      { status: 400 }
    );
  }

  const parsed = adminLoginSchema.safeParse(body);
  if (!parsed.success || !verifyAdminPin(parsed.data.pin)) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "PIN admin salah." } },
      { status: 401 }
    );
  }

  const token = signAdminSessionToken();
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });

  return response;
}
