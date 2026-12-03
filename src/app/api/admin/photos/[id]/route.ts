import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { adminPhotoVisibilitySchema } from "@/lib/validators";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Sesi admin tidak valid." } },
      { status: 401 }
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

  const parsed = adminPhotoVisibilitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Payload isVisible tidak valid." } },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Database belum dikonfigurasi." } },
      { status: 503 }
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

  // Broadcast instant visibility update to connected Wall of Fame clients
  try {
    const channel = supabase.channel("wall-of-fame");
    await channel.send({
      type: "broadcast",
      event: "photo_visibility",
      payload: { id: data.id, isVisible: data.is_visible },
    });
    await supabase.removeChannel(channel);
  } catch {
    // Non-fatal if Realtime broadcast fails
  }

  return NextResponse.json({
    photo: { id: data.id, isVisible: data.is_visible },
  });
}
