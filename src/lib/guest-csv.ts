import Papa from "papaparse";
import { normalizePhoneNumber } from "@/lib/normalize";
import { guestImportRowSchema } from "@/lib/validators";
import type { AdminGuest } from "@/lib/supabase/types";

import {
  buildPersonalInviteUrl,
  normalizePublicBaseUrl,
} from "@/lib/whatsapp-share";

export {
  VENUE_MAPS_URL,
  buildPersonalInviteUrl,
  buildWhatsAppShareUrl,
  normalizePublicBaseUrl,
} from "@/lib/whatsapp-share";

export const MAX_CSV_IMPORT_ROWS = 500;

export interface ParsedGuestCsvRow {
  row: number;
  displayName: string;
  phoneNormalized: string;
  groupLabel: string | null;
  quotaLimit: number;
}

export interface ParsedGuestCsvResult {
  totalRows: number;
  validRows: ParsedGuestCsvRow[];
  errors: Array<{ row: number; reason: string }>;
  tooManyRows: boolean;
}

function getColumnValue(
  normalizedRecord: Record<string, unknown>,
  aliases: string[]
): unknown {
  for (const alias of aliases) {
    const val = normalizedRecord[alias];
    if (val !== undefined && val !== null && String(val).trim() !== "") {
      return val;
    }
  }
  return undefined;
}

/**
 * Parses CSV guest lists with flexible Indonesian/English column aliases.
 */
export function parseGuestCsv(
  csvText: string,
  defaultQuota = 5
): ParsedGuestCsvResult {
  const cleaned = csvText.replace(/^\uFEFF/, "").trim();
  if (!cleaned) {
    return { totalRows: 0, validRows: [], errors: [], tooManyRows: false };
  }

  const parsedCsv = Papa.parse<Record<string, unknown>>(cleaned, {
    header: true,
    skipEmptyLines: "greedy",
  });

  const rows = parsedCsv.data ?? [];
  if (rows.length > MAX_CSV_IMPORT_ROWS) {
    return {
      totalRows: rows.length,
      validRows: [],
      errors: [
        {
          row: 0,
          reason: `Jumlah baris (${rows.length}) melebihi batas maksimal ${MAX_CSV_IMPORT_ROWS} per import.`,
        },
      ],
      tooManyRows: true,
    };
  }

  const errors: Array<{ row: number; reason: string }> = [];
  if (parsedCsv.errors.length > 0) {
    for (const err of parsedCsv.errors) {
      errors.push({
        row: (err.row ?? 0) + 1,
        reason: err.message,
      });
    }
  }

  const seenPhones = new Set<string>();
  const validRows: ParsedGuestCsvRow[] = [];

  rows.forEach((rawRow, idx) => {
    const rowNum = idx + 1;
    const normalizedRecord: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(rawRow)) {
      normalizedRecord[key.trim().toLowerCase().replace(/\s+/g, "_")] = value;
    }

    const nameVal = getColumnValue(normalizedRecord, [
      "name",
      "nama",
      "display_name",
      "nama_tamu",
    ]);
    const phoneVal = getColumnValue(normalizedRecord, [
      "phone",
      "no_hp",
      "nomor_hp",
      "whatsapp",
      "no_wa",
      "hp",
    ]);
    const groupVal = getColumnValue(normalizedRecord, [
      "group",
      "grup",
      "kelompok",
      "group_label",
      "kategori",
    ]);
    const quotaVal = getColumnValue(normalizedRecord, [
      "quota_limit",
      "quota",
      "kuota",
      "kuota_foto",
    ]);

    const parsed = guestImportRowSchema.safeParse({
      name: typeof nameVal === "string" || typeof nameVal === "number" ? String(nameVal) : "",
      phone: typeof phoneVal === "string" || typeof phoneVal === "number" ? String(phoneVal) : "",
      group: groupVal !== undefined ? String(groupVal) : null,
      quota_limit: quotaVal !== undefined ? quotaVal : undefined,
    });

    if (!parsed.success) {
      errors.push({
        row: rowNum,
        reason: parsed.error.issues[0]?.message ?? "Format baris tidak valid.",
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

    validRows.push({
      row: rowNum,
      displayName: parsed.data.name,
      phoneNormalized,
      groupLabel: parsed.data.group ? parsed.data.group : null,
      quotaLimit: parsed.data.quota_limit ?? defaultQuota,
    });
  });

  return {
    totalRows: rows.length,
    validRows,
    errors,
    tooManyRows: false,
  };
}

/**
 * Escapes CSV cells per RFC-4180 and neutralizes spreadsheet formula injection.
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Builds a UTF-8 BOM CSV export matching dashboard guest & RSVP records.
 */
export function buildGuestsCsvExport(
  guests: AdminGuest[],
  inviteBaseUrl: string
): string {
  const cleanBase = normalizePublicBaseUrl(inviteBaseUrl);
  const header = [
    "Nama",
    "No HP",
    "Grup",
    "Link Undangan",
    "RSVP",
    "Jumlah Hadir",
    "Status WA",
    "Kuota Dipakai",
    "Batas Kuota",
  ].join(",");

  const lines = guests.map((g) =>
    [
      escapeCsvCell(g.displayName),
      escapeCsvCell(g.phoneNormalized),
      escapeCsvCell(g.groupLabel ?? ""),
      escapeCsvCell(buildPersonalInviteUrl(cleanBase, g.inviteToken)),
      escapeCsvCell(g.rsvpStatus),
      escapeCsvCell(g.rsvpStatus === "hadir" ? g.attendingCount : 0),
      escapeCsvCell(g.waStatus),
      escapeCsvCell(g.quotaUsed),
      escapeCsvCell(g.quotaLimit),
    ].join(",")
  );

  return `\uFEFF${[header, ...lines].join("\r\n")}`;
}
