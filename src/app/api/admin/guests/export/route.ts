import { NextResponse } from "next/server";
import { requireAdminApiAccess, resolveInviteBaseUrl } from "@/lib/admin-auth";
import {
  ADMIN_GUEST_SELECT,
  mapGuestRowToAdminGuest,
  type RawAdminGuestRow,
} from "@/lib/admin-mappers";
import { buildGuestsCsvExport } from "@/lib/guest-csv";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const access = await requireAdminApiAccess();
  if (!access.ok) return access.response;

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("guests")
    .select(ADMIN_GUEST_SELECT)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Gagal mengekspor data tamu." } },
      { status: 500 }
    );
  }

  const guests = ((data ?? []) as RawAdminGuestRow[]).map(
    mapGuestRowToAdminGuest
  );
  const csv = buildGuestsCsvExport(guests, resolveInviteBaseUrl(request));

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="wealmosthere-guests-rsvp.csv"',
      "Cache-Control": "no-store",
    },
  });
}
