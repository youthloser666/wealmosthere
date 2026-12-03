import { NextResponse } from "next/server";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { normalizeInviteToken } from "@/lib/normalize";
import { wishSubmitSchema } from "@/lib/validators";

export async function GET(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ wishes: [], hasMore: false });
  }

  const { searchParams } = new URL(request.url);
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") ?? 50)));
  const offset = Math.max(0, Number(searchParams.get("offset") ?? 0));

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("guest_wishes")
    .select("id, author_name, message, rsvp_status, attending_count, created_at")
    .order("created_at", { ascending: false })
    .range(offset, offset + limit);

  if (error) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Gagal memuat ucapan." } },
      { status: 500 }
    );
  }

  const rows = data ?? [];
  const hasMore = rows.length > limit;
  const wishes = rows.slice(0, limit).map((row) => ({
    id: row.id,
    authorName: row.author_name,
    message: row.message,
    rsvpStatus: row.rsvp_status,
    attendingCount: row.attending_count,
    createdAt: row.created_at,
  }));

  return NextResponse.json({ wishes, hasMore });
}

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

  const parsed = wishSubmitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Data ucapan tidak valid.",
        },
      },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Database belum dikonfigurasi." } },
      { status: 503 }
    );
  }

  const token = normalizeInviteToken(parsed.data.token);
  const attendingCount =
    parsed.data.rsvpStatus === "hadir" ? parsed.data.attendingCount : 0;

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase.rpc("submit_guest_wish", {
    p_invite_token: token,
    p_message: parsed.data.message,
    p_rsvp_status: parsed.data.rsvpStatus,
    p_attending_count: attendingCount,
  });

  if (error) {
    if (error.code === "P0002" || error.message.includes("INVALID_TOKEN")) {
      return NextResponse.json(
        { error: { code: "INVALID_TOKEN", message: "Undangan tidak ditemukan." } },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Gagal menyimpan ucapan." } },
      { status: 500 }
    );
  }

  return NextResponse.json({ wish: data }, { status: 201 });
}
