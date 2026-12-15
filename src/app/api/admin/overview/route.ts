import { NextResponse } from "next/server";
import { requireAdminApiAccess, resolveInviteBaseUrl } from "@/lib/admin-auth";
import {
  ADMIN_GUEST_SELECT,
  mapGuestRowToAdminGuest,
  type RawAdminGuestRow,
} from "@/lib/admin-mappers";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const access = await requireAdminApiAccess();
  if (!access.ok) return access.response;

  const supabase = getSupabaseServerClient();

  const [
    { data: guests, error: guestsError },
    { data: photos, error: photosError },
    { data: wishes, error: wishesError },
  ] = await Promise.all([
    supabase
      .from("guests")
      .select(ADMIN_GUEST_SELECT)
      .order("created_at", { ascending: false }),
    supabase
      .from("dispocam_photos")
      .select("id, uploader_name, secure_url, caption, is_visible, bytes, created_at")
      .order("created_at", { ascending: false }),
    supabase
      .from("guest_wishes")
      .select("id, guest_id, author_name, message, rsvp_status, attending_count, created_at")
      .order("created_at", { ascending: false }),
  ]);

  if (guestsError || photosError || wishesError) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Gagal memuat ringkasan admin." } },
      { status: 500 }
    );
  }

  const guestRows = (guests ?? []) as RawAdminGuestRow[];
  const photoRows = photos ?? [];
  const wishRows = wishes ?? [];

  const summary = {
    totalGuests: guestRows.length,
    waSentCount: guestRows.filter((g) => g.wa_status === "sent").length,
    rsvpHadirCount: guestRows.filter((g) => g.rsvp_status === "hadir").length,
    totalAttendingHeadcount: guestRows.reduce(
      (sum, g) => sum + (g.rsvp_status === "hadir" ? g.attending_count : 0),
      0
    ),
    totalWishes: wishRows.length,
    totalPhotos: photoRows.length,
    hiddenPhotos: photoRows.filter((p) => !p.is_visible).length,
  };

  return NextResponse.json({
    inviteBaseUrl: resolveInviteBaseUrl(request),
    summary,
    guests: guestRows.map(mapGuestRowToAdminGuest),
    photos: photoRows.map((p) => ({
      id: p.id,
      uploaderName: p.uploader_name,
      secureUrl: p.secure_url,
      caption: p.caption,
      isVisible: p.is_visible,
      bytes: p.bytes,
      createdAt: p.created_at,
    })),
    wishes: wishRows.map((w) => ({
      id: w.id,
      guestId: w.guest_id,
      authorName: w.author_name,
      message: w.message,
      rsvpStatus: w.rsvp_status,
      attendingCount: w.attending_count,
      createdAt: w.created_at,
    })),
  });
}
