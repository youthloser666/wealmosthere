import { NextResponse } from "next/server";
import { requireAdminApiAccess } from "@/lib/admin-auth";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { uuidParamSchema } from "@/lib/validators";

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
      { error: { code: "VALIDATION_ERROR", message: "ID ucapan tidak valid." } },
      { status: 400 }
    );
  }

  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("guest_wishes")
    .delete()
    .eq("id", parsedId.data)
    .select("id")
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Gagal menghapus ucapan." } },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Ucapan tidak ditemukan." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ deletedId: data.id });
}
