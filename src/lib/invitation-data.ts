import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { normalizeInviteToken } from "@/lib/normalize";
import { inviteTokenSchema } from "@/lib/validators";
import type { GuestProfile, WallPhoto, WishEntry } from "@/lib/supabase/types";

export interface InitialInvitationData {
  guest: GuestProfile | null;
  token: string | null;
  tokenInvalid: boolean;
  initialPhotos: WallPhoto[];
  initialWishes: WishEntry[];
}

export async function lookupGuestDisplayName(
  rawToken?: string
): Promise<string | null> {
  if (!rawToken || !isSupabaseConfigured()) {
    return null;
  }

  const parsed = inviteTokenSchema.safeParse(rawToken);
  if (!parsed.success) {
    return null;
  }

  try {
    const supabase = getSupabaseServerClient();
    const { data } = await supabase
      .from("guests")
      .select("display_name")
      .eq("invite_token", normalizeInviteToken(parsed.data))
      .maybeSingle();

    return data?.display_name ?? null;
  } catch {
    return null;
  }
}

export async function loadInvitationData(rawToken?: string): Promise<InitialInvitationData> {
  if (!isSupabaseConfigured()) {
    return {
      guest: null,
      token: null,
      tokenInvalid: Boolean(rawToken),
      initialPhotos: [],
      initialWishes: [],
    };
  }

  const supabase = getSupabaseServerClient();
  let guest: GuestProfile | null = null;
  let normalizedToken: string | null = null;
  let tokenInvalid = false;

  if (rawToken) {
    const parsed = inviteTokenSchema.safeParse(rawToken);
    if (!parsed.success) {
      tokenInvalid = true;
    } else {
      normalizedToken = normalizeInviteToken(parsed.data);
      const { data } = await supabase
        .from("guests")
        .select("id, display_name, quota_limit, quota_used, rsvp_status, attending_count")
        .eq("invite_token", normalizedToken)
        .maybeSingle();

      if (data) {
        guest = {
          id: data.id,
          displayName: data.display_name,
          quotaLimit: data.quota_limit,
          quotaUsed: data.quota_used,
          rsvpStatus: data.rsvp_status,
          attendingCount: data.attending_count,
        };
      } else {
        tokenInvalid = true;
        normalizedToken = null;
      }
    }
  }

  const photoQuery = rawToken
    ? guest
      ? supabase
          .from("dispocam_photos")
          .select("id, uploader_name, secure_url, caption, created_at")
          .eq("is_visible", true)
          .eq("guest_id", guest.id)
          .order("created_at", { ascending: false })
          .limit(60)
      : Promise.resolve({
          data: [] as Array<{
            id: string;
            uploader_name: string;
            secure_url: string;
            caption: string | null;
            created_at: string;
          }>,
        })
    : supabase
        .from("dispocam_photos")
        .select("id, uploader_name, secure_url, caption, created_at")
        .eq("is_visible", true)
        .order("created_at", { ascending: false })
        .limit(60);

  const [{ data: photoRows }, { data: wishRows }] = await Promise.all([
    photoQuery,
    supabase
      .from("guest_wishes")
      .select("id, author_name, message, rsvp_status, attending_count, created_at")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const initialPhotos: WallPhoto[] = (photoRows ?? []).map((row) => ({
    id: row.id,
    uploaderName: row.uploader_name,
    secureUrl: row.secure_url,
    caption: row.caption,
    createdAt: row.created_at,
  }));

  const initialWishes: WishEntry[] = (wishRows ?? []).map((row) => ({
    id: row.id,
    authorName: row.author_name,
    message: row.message,
    rsvpStatus: row.rsvp_status,
    attendingCount: row.attending_count,
    createdAt: row.created_at,
  }));

  return {
    guest,
    token: normalizedToken,
    tokenInvalid,
    initialPhotos,
    initialWishes,
  };
}
