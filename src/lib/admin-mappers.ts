import type { SupabaseClient } from "@supabase/supabase-js";
import type { AdminGuest, RsvpStatus, WaStatus } from "@/lib/supabase/types";

export interface RawAdminGuestRow {
  id: string;
  display_name: string;
  phone_normalized: string;
  group_label: string | null;
  invite_token: string;
  quota_limit: number;
  quota_used: number;
  rsvp_status: RsvpStatus;
  attending_count: number;
  wa_status: WaStatus;
  wa_sent_at: string | null;
}

export const ADMIN_GUEST_SELECT =
  "id, display_name, phone_normalized, group_label, invite_token, quota_limit, quota_used, rsvp_status, attending_count, wa_status, wa_sent_at";

export function mapGuestRowToAdminGuest(row: RawAdminGuestRow): AdminGuest {
  return {
    id: row.id,
    displayName: row.display_name,
    phoneNormalized: row.phone_normalized,
    groupLabel: row.group_label,
    inviteToken: row.invite_token,
    quotaLimit: row.quota_limit,
    quotaUsed: row.quota_used,
    rsvpStatus: row.rsvp_status,
    attendingCount: row.attending_count,
    waStatus: row.wa_status,
    waSentAt: row.wa_sent_at,
  };
}

/**
 * Broadcasts instant removal of hidden/deleted photos on the public Wall of Fame channel.
 */
export async function broadcastWallPhotoRemovals(
  supabase: SupabaseClient,
  photoIds: string[]
): Promise<void> {
  if (photoIds.length === 0) return;
  try {
    const channel = supabase.channel("wall-of-fame");
    for (const id of photoIds) {
      await channel.send({
        type: "broadcast",
        event: "photo_visibility",
        payload: { id, isVisible: false },
      });
    }
    await supabase.removeChannel(channel);
  } catch {
    // Non-fatal if Realtime broadcast fails
  }
}
