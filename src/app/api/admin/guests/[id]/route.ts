import { NextResponse } from "next/server";
import { requireAdminApiAccess } from "@/lib/admin-auth";
import {
  ADMIN_GUEST_SELECT,
  broadcastWallPhotoRemovals,
  mapGuestRowToAdminGuest,
  type RawAdminGuestRow,
} from "@/lib/admin-mappers";
import { deleteCloudinaryAsset } from "@/lib/cloudinary";
import { normalizePhoneNumber } from "@/lib/normalize";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { adminGuestUpdateSchema, uuidParamSchema } from "@/lib/validators";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const access = await requireAdminApiAccess();
  if (!access.ok) return access.response;

  const { id } = await context.params;
  const parsedId = uuidParamSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "ID tamu tidak valid." } },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Format JSON tidak valid." } },
      { status: 400 }
    );
  }

  const parsed = adminGuestUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Payload tamu tidak valid.",
        },
      },
      { status: 400 }
    );
  }

  const supabase = getSupabaseServerClient();

  const { data: existing, error: fetchError } = await supabase
    .from("guests")
    .select(ADMIN_GUEST_SELECT)
    .eq("id", parsedId.data)
    .maybeSingle();

  if (fetchError) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Gagal memuat data tamu." } },
      { status: 500 }
    );
  }

  if (!existing) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Tamu tidak ditemukan." } },
      { status: 404 }
    );
  }

  const current = existing as RawAdminGuestRow;

  if (
    parsed.data.quotaLimit !== undefined &&
    parsed.data.quotaLimit < current.quota_used
  ) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: `Kuota foto minimal ${current.quota_used} karena tamu sudah mengunggah ${current.quota_used} foto.`,
        },
      },
      { status: 400 }
    );
  }

  let phoneNormalized = current.phone_normalized;
  if (parsed.data.phone !== undefined) {
    const normalized = normalizePhoneNumber(parsed.data.phone);
    if (!normalized) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "Nomor WhatsApp tidak valid (10-15 digit).",
          },
        },
        { status: 400 }
      );
    }
    phoneNormalized = normalized;

    if (phoneNormalized !== current.phone_normalized) {
      const { data: dup } = await supabase
        .from("guests")
        .select("id, display_name")
        .eq("phone_normalized", phoneNormalized)
        .neq("id", parsedId.data)
        .maybeSingle();

      if (dup) {
        return NextResponse.json(
          {
            error: {
              code: "DUPLICATE_PHONE",
              message: `Nomor HP sudah dipakai oleh ${dup.display_name}.`,
            },
          },
          { status: 409 }
        );
      }
    }
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.displayName !== undefined) {
    updates.display_name = parsed.data.displayName;
  }
  if (parsed.data.phone !== undefined) {
    updates.phone_normalized = phoneNormalized;
  }
  if (parsed.data.groupLabel !== undefined) {
    updates.group_label = parsed.data.groupLabel?.trim() || null;
  }
  if (parsed.data.quotaLimit !== undefined) {
    updates.quota_limit = parsed.data.quotaLimit;
  }
  if (parsed.data.waStatus !== undefined) {
    updates.wa_status = parsed.data.waStatus;
    if (parsed.data.waStatus === "sent") {
      updates.wa_sent_at = new Date().toISOString();
    } else if (parsed.data.waStatus === "pending") {
      updates.wa_sent_at = null;
    }
  }

  const { data: updated, error: updateError } = await supabase
    .from("guests")
    .update(updates)
    .eq("id", parsedId.data)
    .select(ADMIN_GUEST_SELECT)
    .single();

  if (updateError || !updated) {
    if (updateError?.code === "23505") {
      return NextResponse.json(
        { error: { code: "DUPLICATE_PHONE", message: "Nomor HP sudah terdaftar." } },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Gagal memperbarui tamu." } },
      { status: 500 }
    );
  }

  return NextResponse.json({
    guest: mapGuestRowToAdminGuest(updated as RawAdminGuestRow),
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const access = await requireAdminApiAccess();
  if (!access.ok) return access.response;

  const { id } = await context.params;
  const parsedId = uuidParamSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "ID tamu tidak valid." } },
      { status: 400 }
    );
  }

  const supabase = getSupabaseServerClient();

  const { data: guest, error: lookupError } = await supabase
    .from("guests")
    .select("id")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (lookupError) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Gagal memeriksa data tamu." } },
      { status: 500 }
    );
  }

  if (!guest) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Tamu tidak ditemukan." } },
      { status: 404 }
    );
  }

  const { data: guestPhotos } = await supabase
    .from("dispocam_photos")
    .select("id, cloudinary_public_id")
    .eq("guest_id", parsedId.data);

  const photoRows = guestPhotos ?? [];
  if (photoRows.length > 0) {
    await Promise.allSettled(
      photoRows.map((p) => deleteCloudinaryAsset(p.cloudinary_public_id))
    );
  }

  const { error: deleteError } = await supabase
    .from("guests")
    .delete()
    .eq("id", parsedId.data);

  if (deleteError) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Gagal menghapus tamu." } },
      { status: 500 }
    );
  }

  const removedPhotoIds = photoRows.map((p) => p.id as string);
  await broadcastWallPhotoRemovals(supabase, removedPhotoIds);

  return NextResponse.json({
    deletedId: parsedId.data,
    removedPhotoIds,
  });
}
