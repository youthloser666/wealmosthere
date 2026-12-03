import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Sesi admin tidak valid." } },
      { status: 401 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Database belum dikonfigurasi." } },
      { status: 503 }
    );
  }

  const supabase = getSupabaseServerClient();

  const [{ data: guests, error: guestsError }, { data: photos, error: photosError }] =
    await Promise.all([
      supabase
        .from("guests")
        .select(
          "id, display_name, group_label, invite_token, quota_limit, quota_used, rsvp_status, attending_count, wa_status, wa_sent_at"
        )
        .order("created_at", { ascending: false }),
      supabase
        .from("dispocam_photos")
        .select("id, uploader_name, secure_url, caption, is_visible, bytes, created_at")
        .order("created_at", { ascending: false }),
    ]);

  if (guestsError || photosError) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Gagal memuat ringkasan admin." } },
      { status: 500 }
    );
  }

  const guestRows = guests ?? [];
  const photoRows = photos ?? [];

  const summary = {
    totalGuests: guestRows.length,
    waSentCount: guestRows.filter((g) => g.wa_status === "sent").length,
    rsvpHadirCount: guestRows.filter((g) => g.rsvp_status === "hadir").length,
    totalAttendingHeadcount: guestRows.reduce(
      (sum, g) => sum + (g.rsvp_status === "hadir" ? g.attending_count : 0),
      0
    ),
    totalPhotos: photoRows.length,
    hiddenPhotos: photoRows.filter((p) => !p.is_visible).length,
  };

  return NextResponse.json({
    summary,
    guests: guestRows.map((g) => ({
      id: g.id,
      displayName: g.display_name,
      groupLabel: g.group_label,
      inviteToken: g.invite_token,
      quotaLimit: g.quota_limit,
      quotaUsed: g.quota_used,
      rsvpStatus: g.rsvp_status,
      attendingCount: g.attending_count,
      waStatus: g.wa_status,
      waSentAt: g.wa_sent_at,
    })),
    photos: photoRows.map((p) => ({
      id: p.id,
      uploaderName: p.uploader_name,
      secureUrl: p.secure_url,
      caption: p.caption,
      isVisible: p.is_visible,
      bytes: p.bytes,
      createdAt: p.created_at,
    })),
  });
}
