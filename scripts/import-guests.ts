import fs from "node:fs";
import path from "node:path";
import Papa from "papaparse";
import { getSupabaseServerClient } from "../src/lib/supabase/server";
import { generateInviteToken, normalizePhoneNumber } from "../src/lib/normalize";
import { guestImportRowSchema } from "../src/lib/validators";

interface CliArgs {
  file: string;
  defaultQuota: number;
  dryRun: boolean;
}

function parseArgs(argv: string[]): CliArgs {
  let file = "";
  let defaultQuota = 5;
  let dryRun = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--file" && argv[i + 1]) {
      file = argv[++i];
    } else if (arg === "--default-quota" && argv[i + 1]) {
      defaultQuota = Math.max(0, Number(argv[++i]) || 5);
    } else if (arg === "--dry-run") {
      dryRun = true;
    }
  }

  if (!file) {
    throw new Error(
      "Usage: bun run scripts/import-guests.ts --file <path.csv|json> [--default-quota 5] [--dry-run]"
    );
  }

  return { file, defaultQuota, dryRun };
}

function readGuestRows(filePath: string): Array<Record<string, unknown>> {
  const absolute = path.resolve(process.cwd(), filePath);
  const raw = fs.readFileSync(absolute, "utf8");

  if (absolute.toLowerCase().endsWith(".json")) {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error("JSON guest file must be an array of objects.");
    }
    return parsed as Array<Record<string, unknown>>;
  }

  const parsedCsv = Papa.parse<Record<string, unknown>>(raw, {
    header: true,
    skipEmptyLines: true,
  });

  if (parsedCsv.errors.length > 0) {
    throw new Error(
      `CSV parse error on row ${parsedCsv.errors[0].row}: ${parsedCsv.errors[0].message}`
    );
  }

  return parsedCsv.data;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const rawRows = readGuestRows(args.file);
  const baseUrl = (
    process.env.PUBLIC_INVITE_BASE_URL ??
    process.env.NEXT_PUBLIC_APP_URL ??
    "http://localhost:3000"
  ).replace(/\/$/, "");

  const seenPhones = new Set<string>();
  const validEntries: Array<{
    displayName: string;
    phoneNormalized: string;
    groupLabel: string | null;
    quotaLimit: number;
  }> = [];
  const errors: Array<{ row: number; reason: string }> = [];

  rawRows.forEach((rawRow, idx) => {
    const rowNum = idx + 1;
    const candidate = {
      name: rawRow.name,
      phone: rawRow.phone,
      group: rawRow.group || null,
      quota_limit:
        rawRow.quota_limit === "" || rawRow.quota_limit == null
          ? undefined
          : rawRow.quota_limit,
    };

    const parsed = guestImportRowSchema.safeParse(candidate);
    if (!parsed.success) {
      errors.push({
        row: rowNum,
        reason: parsed.error.issues[0]?.message ?? "Invalid row format",
      });
      return;
    }

    const phoneNormalized = normalizePhoneNumber(parsed.data.phone);
    if (!phoneNormalized) {
      errors.push({
        row: rowNum,
        reason: `Nomor HP tidak valid: ${parsed.data.phone}`,
      });
      return;
    }

    if (seenPhones.has(phoneNormalized)) {
      errors.push({
        row: rowNum,
        reason: `Duplikat nomor HP di file: ${phoneNormalized}`,
      });
      return;
    }
    seenPhones.add(phoneNormalized);

    validEntries.push({
      displayName: parsed.data.name,
      phoneNormalized,
      groupLabel: parsed.data.group ?? null,
      quotaLimit: parsed.data.quota_limit ?? args.defaultQuota,
    });
  });

  if (args.dryRun) {
    console.log(
      JSON.stringify(
        {
          mode: "dry-run",
          totalRows: rawRows.length,
          validCount: validEntries.length,
          errorCount: errors.length,
          errors,
          samplePreview: validEntries.slice(0, 5).map((entry) => ({
            ...entry,
            previewUrl: `${baseUrl}/i/${generateInviteToken()}`,
          })),
        },
        null,
        2
      )
    );
    return;
  }

  const supabase = getSupabaseServerClient();
  const { data: existingRows, error: fetchError } = await supabase
    .from("guests")
    .select("id, phone_normalized, invite_token, quota_used");

  if (fetchError) {
    throw new Error(`Failed reading existing guests: ${fetchError.message}`);
  }

  const existingByPhone = new Map(
    (existingRows ?? []).map((row) => [row.phone_normalized as string, row])
  );
  const usedTokens = new Set(
    (existingRows ?? []).map((row) => row.invite_token as string)
  );

  let inserted = 0;
  let updated = 0;

  for (const entry of validEntries) {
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
          row: 0,
          reason: `Update failed (${entry.phoneNormalized}): ${error.message}`,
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
        row: 0,
        reason: `Insert failed (${entry.phoneNormalized}): ${error.message}`,
      });
    } else {
      inserted++;
    }
  }

  console.log(
    JSON.stringify(
      {
        mode: "commit",
        totalRows: rawRows.length,
        inserted,
        updated,
        errorCount: errors.length,
        errors,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
