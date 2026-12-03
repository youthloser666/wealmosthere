import { NextResponse } from "next/server";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { normalizeInviteToken } from "@/lib/normalize";
import { inviteTokenSchema } from "@/lib/validators";
import type { GuestProfile } from "@/lib/supabase/types";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token: rawToken } = await context.params;
  const parsed = inviteTokenSchema.safeParse(rawToken);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "INVALID_TOKEN", message: "Token undangan tidak valid." } },
      { status: 404 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Database belum dikonfigurasi." } },
      { status: 503 }
    );
  }

  const token = normalizeInviteToken(parsed.data);
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("guests")
    .select("id, display_name, quota_limit, quota_used, rsvp_status, attending_count")
    .eq("invite_token", token)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Gagal memuat data tamu." } },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json(
      { error: { code: "INVALID_TOKEN", message: "Undangan tidak ditemukan." } },
      { status: 404 }
    );
  }

  const guest: GuestProfile = {
    id: data.id,
    displayName: data.display_name,
    quotaLimit: data.quota_limit,
    quotaUsed: data.quota_used,
    rsvpStatus: data.rsvp_status,
    attendingCount: data.attending_count,
  };

  return NextResponse.json({ guest });
}
