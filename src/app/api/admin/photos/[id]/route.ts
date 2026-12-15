import { NextResponse } from "next/server";
import { requireAdminApiAccess } from "@/lib/admin-auth";
import { broadcastWallPhotoRemovals } from "@/lib/admin-mappers";
import { deleteCloudinaryAsset } from "@/lib/cloudinary";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { adminPhotoVisibilitySchema, uuidParamSchema } from "@/lib/validators";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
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

  const parsed = adminPhotoVisibilitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Payload isVisible tidak valid." } },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("dispocam_photos")
    .update({ is_visible: parsed.data.isVisible })
    .eq("id", id)
    .select("id, is_visible")
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Gagal memperbarui visibilitas foto." } },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Foto tidak ditemukan." } },
      { status: 404 }
    );
  }

  await broadcastWallPhotoRemovals(
    supabase,
    data.is_visible ? [] : [data.id as string]
  );

  return NextResponse.json({
    photo: { id: data.id, isVisible: data.is_visible },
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
      { error: { code: "VALIDATION_ERROR", message: "ID foto tidak valid." } },
      { status: 400 }
    );
  }

  const supabase = getSupabaseServerClient();

  const { data: photo, error: lookupError } = await supabase
    .from("dispocam_photos")
    .select("id, cloudinary_public_id")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (lookupError) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Gagal memeriksa foto." } },
      { status: 500 }
    );
  }

  if (!photo) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Foto tidak ditemukan." } },
      { status: 404 }
    );
  }

  await deleteCloudinaryAsset(photo.cloudinary_public_id);

  const { error: deleteError } = await supabase
    .from("dispocam_photos")
    .delete()
    .eq("id", parsedId.data);

  if (deleteError) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Gagal menghapus foto." } },
      { status: 500 }
    );
  }

  await broadcastWallPhotoRemovals(supabase, [parsedId.data]);

  return NextResponse.json({ deletedId: parsedId.data });
}
