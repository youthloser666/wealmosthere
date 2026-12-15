import { NextResponse } from "next/server";
import { requireAdminApiAccess } from "@/lib/admin-auth";
import {
  ADMIN_GUEST_SELECT,
  mapGuestRowToAdminGuest,
  type RawAdminGuestRow,
} from "@/lib/admin-mappers";
import { generateInviteToken, normalizePhoneNumber } from "@/lib/normalize";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { adminGuestCreateSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const access = await requireAdminApiAccess();
  if (!access.ok) return access.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Format JSON tidak valid." } },
      { status: 400 }
    );
  }

  const parsed = adminGuestCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Data tamu tidak valid.",
        },
      },
      { status: 400 }
    );
  }

  const phoneNormalized = normalizePhoneNumber(parsed.data.phone);
  if (!phoneNormalized) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Nomor WhatsApp tidak valid (harus 10-15 digit, contoh 081234567890).",
        },
      },
      { status: 400 }
    );
  }

  const supabase = getSupabaseServerClient();

  const { data: duplicate, error: dupError } = await supabase
    .from("guests")
    .select("id, display_name")
    .eq("phone_normalized", phoneNormalized)
    .maybeSingle();

  if (dupError) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Gagal memeriksa duplikasi nomor HP." } },
      { status: 500 }
    );
  }

  if (duplicate) {
    return NextResponse.json(
      {
        error: {
          code: "DUPLICATE_PHONE",
          message: `Nomor HP sudah terdaftar atas nama ${duplicate.display_name}.`,
        },
      },
      { status: 409 }
    );
  }

  let createdGuest: RawAdminGuestRow | null = null;
  let lastInsertError: { code?: string; message?: string } | null = null;

  for (let attempt = 0; attempt < 5; attempt++) {
    const token = generateInviteToken(10);
    const { data, error } = await supabase
      .from("guests")
      .insert({
        display_name: parsed.data.displayName,
        phone_normalized: phoneNormalized,
        invite_token: token,
        group_label: parsed.data.groupLabel?.trim() || null,
        quota_limit: parsed.data.quotaLimit,
        quota_used: 0,
        wa_status: "pending",
      })
      .select(ADMIN_GUEST_SELECT)
      .single();

    if (!error && data) {
      createdGuest = data as RawAdminGuestRow;
      break;
    }

    lastInsertError = error;
    if (error?.code === "23505" && error.message?.includes("phone_normalized")) {
      return NextResponse.json(
        {
          error: {
            code: "DUPLICATE_PHONE",
            message: "Nomor HP sudah terdaftar.",
          },
        },
        { status: 409 }
      );
    }
    if (error?.code !== "23505") {
      break;
    }
  }

  if (!createdGuest) {
    return NextResponse.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: lastInsertError?.message ?? "Gagal menambahkan tamu.",
        },
      },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { guest: mapGuestRowToAdminGuest(createdGuest) },
    { status: 201 }
  );
}
