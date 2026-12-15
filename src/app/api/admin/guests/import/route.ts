import { NextResponse } from "next/server";
import { requireAdminApiAccess } from "@/lib/admin-auth";
import { MAX_CSV_IMPORT_ROWS, parseGuestCsv } from "@/lib/guest-csv";
import { generateInviteToken } from "@/lib/normalize";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { adminCsvImportSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const access = await requireAdminApiAccess();
  if (!access.ok) return access.response;

  let csvText = "";
  let defaultQuota = 5;

  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) {
    try {
      const formData = await request.formData();
      const file = formData.get("file");
      const rawCsv = formData.get("csvText");
      const rawQuota = formData.get("defaultQuota");

      if (file instanceof File) {
        csvText = await file.text();
      } else if (typeof rawCsv === "string") {
        csvText = rawCsv;
      }

      if (rawQuota !== null && String(rawQuota).trim() !== "") {
        const parsedQuota = Number(rawQuota);
        if (Number.isInteger(parsedQuota) && parsedQuota >= 0 && parsedQuota <= 100) {
          defaultQuota = parsedQuota;
        }
      }
    } catch {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "File CSV tidak valid." } },
        { status: 400 }
      );
    }
  } else {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Format JSON tidak valid." } },
        { status: 400 }
      );
    }

    const parsed = adminCsvImportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Payload CSV tidak valid.",
          },
        },
        { status: 400 }
      );
    }
    csvText = parsed.data.csvText;
    defaultQuota = parsed.data.defaultQuota;
  }

  const parsedCsv = parseGuestCsv(csvText, defaultQuota);
  if (parsedCsv.tooManyRows) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: `Maksimal ${MAX_CSV_IMPORT_ROWS} baris per import CSV.`,
        },
      },
      { status: 400 }
    );
  }

  if (parsedCsv.totalRows === 0) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "CSV kosong atau tidak memiliki baris data." } },
      { status: 400 }
    );
  }

  const supabase = getSupabaseServerClient();
  const { data: existingRows, error: fetchError } = await supabase
    .from("guests")
    .select("id, phone_normalized, invite_token, quota_used");

  if (fetchError) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Gagal membaca daftar tamu." } },
      { status: 500 }
    );
  }

  const existingByPhone = new Map(
    (existingRows ?? []).map((row) => [row.phone_normalized as string, row])
  );
  const usedTokens = new Set(
    (existingRows ?? []).map((row) => row.invite_token as string)
  );

  let created = 0;
  let updated = 0;
  const errors = [...parsedCsv.errors];

  for (const entry of parsedCsv.validRows) {
    const existing = existingByPhone.get(entry.phoneNormalized);
    if (existing) {
      const safeQuotaLimit = Math.max(
        entry.quotaLimit,
        Number(existing.quota_used ?? 0)
      );
      const { error } = await supabase
        .from("guests")
        .update({
          display_name: entry.displayName,
          group_label: entry.groupLabel,
          quota_limit: safeQuotaLimit,
        })
        .eq("id", existing.id);

      if (error) {
        errors.push({
          row: entry.row,
          reason: `Gagal memperbarui ${entry.phoneNormalized}: ${error.message}`,
        });
      } else {
        updated++;
      }
      continue;
    }

    let token = generateInviteToken(10);
    while (usedTokens.has(token)) {
      token = generateInviteToken(10);
    }
    usedTokens.add(token);

    const { error } = await supabase.from("guests").insert({
      display_name: entry.displayName,
      phone_normalized: entry.phoneNormalized,
      invite_token: token,
      group_label: entry.groupLabel,
      quota_limit: entry.quotaLimit,
      quota_used: 0,
      wa_status: "pending",
    });

    if (error) {
      errors.push({
        row: entry.row,
        reason: `Gagal menambahkan ${entry.phoneNormalized}: ${error.message}`,
      });
    } else {
      created++;
    }
  }

  return NextResponse.json({
    totalRows: parsedCsv.totalRows,
    created,
    updated,
    failed: errors.length,
    errors,
  });
}
