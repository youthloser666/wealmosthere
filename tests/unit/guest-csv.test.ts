import { describe, expect, it } from "vitest";
import {
  MAX_CSV_IMPORT_ROWS,
  VENUE_MAPS_URL,
  buildGuestsCsvExport,
  buildPersonalInviteUrl,
  buildWhatsAppShareUrl,
  escapeCsvCell,
  normalizePublicBaseUrl,
  parseGuestCsv,
} from "@/lib/guest-csv";
import {
  adminGuestCreateSchema,
  adminGuestUpdateSchema,
} from "@/lib/validators";
import type { AdminGuest } from "@/lib/supabase/types";

describe("guest-csv helpers & WhatsApp URL builder", () => {
  it("parses Indonesian and English CSV header aliases with phone normalization", () => {
    const csv = [
      "nama,no_hp,grup,kuota",
      "Budi Santoso,0812-3456-7890,Kampus,7",
      "\"Sari, M.Psi\",+6285711112222,Kantor,",
      ",08111111111,Teman,5",
      "Duplikat Budi,6281234567890,Kampus,5",
      "Nomor Salah,123,Teman,5",
    ].join("\n");

    const parsed = parseGuestCsv(csv, 5);
    expect(parsed.tooManyRows).toBe(false);
    expect(parsed.totalRows).toBe(5);
    expect(parsed.validRows).toEqual([
      {
        row: 1,
        displayName: "Budi Santoso",
        phoneNormalized: "6281234567890",
        groupLabel: "Kampus",
        quotaLimit: 7,
      },
      {
        row: 2,
        displayName: "Sari, M.Psi",
        phoneNormalized: "6285711112222",
        groupLabel: "Kantor",
        quotaLimit: 5,
      },
    ]);
    expect(parsed.errors).toHaveLength(3);
    expect(parsed.errors.map((e) => e.row)).toEqual([3, 4, 5]);
  });

  it("rejects CSV batches exceeding MAX_CSV_IMPORT_ROWS (500)", () => {
    const lines = ["name,phone"];
    for (let i = 0; i <= MAX_CSV_IMPORT_ROWS; i++) {
      lines.push(`Guest ${i},0812${String(i).padStart(7, "0")}`);
    }
    const parsed = parseGuestCsv(lines.join("\n"));
    expect(parsed.tooManyRows).toBe(true);
    expect(parsed.validRows).toHaveLength(0);
  });

  it("escapes CSV cells and neutralizes spreadsheet formula injection", () => {
    expect(escapeCsvCell("=CMD()")).toBe("'=CMD()");
    expect(escapeCsvCell("+SUM(A1:A2)")).toBe("'+SUM(A1:A2)");
    expect(escapeCsvCell("-1+1")).toBe("'-1+1");
    expect(escapeCsvCell("@evil")).toBe("'@evil");
    expect(escapeCsvCell('Budi, "VIP"')).toBe('"Budi, ""VIP"""');
  });

  it("builds UTF-8 BOM CSV export matching guest & RSVP fields", () => {
    const guests: AdminGuest[] = [
      {
        id: "g1",
        displayName: "=Formula Name",
        phoneNormalized: "6281234567890",
        groupLabel: "Kampus, ITB",
        inviteToken: "tok1234567",
        quotaLimit: 5,
        quotaUsed: 2,
        rsvpStatus: "hadir",
        attendingCount: 2,
        waStatus: "sent",
        waSentAt: "2026-12-15T00:00:00Z",
      },
    ];

    const csv = buildGuestsCsvExport(guests, "https://wealmosthere.vercel.app/");
    expect(csv.startsWith("\uFEFFNama,No HP,Grup,Link Undangan,RSVP")).toBe(true);
    expect(csv).toContain("'=Formula Name,6281234567890,\"Kampus, ITB\",https://wealmosthere.vercel.app/i/tok1234567,hadir,2,sent,2,5");
  });

  it("normalizes non-local domains to https and keeps localhost http", () => {
    expect(normalizePublicBaseUrl("http://wealmosthere.vercel.app/")).toBe(
      "https://wealmosthere.vercel.app"
    );
    expect(normalizePublicBaseUrl("wealmosthere.vercel.app")).toBe(
      "https://wealmosthere.vercel.app"
    );
    expect(normalizePublicBaseUrl("http://localhost:3000/")).toBe(
      "http://localhost:3000"
    );
    expect(normalizePublicBaseUrl("http://127.0.0.1:3000")).toBe(
      "http://127.0.0.1:3000"
    );
  });

  it("builds valid personal link and pre-filled wa.me share URL with Maps link", () => {
    const link = buildPersonalInviteUrl("http://wealmosthere.vercel.app/", "abc123def4");
    expect(link).toBe("https://wealmosthere.vercel.app/i/abc123def4");

    const waUrl = buildWhatsAppShareUrl("6281234567890", "Budi Santoso", link);
    expect(waUrl.startsWith("https://wa.me/6281234567890?text=")).toBe(true);
    const decoded = decodeURIComponent(waUrl.split("?text=")[1] ?? "");
    expect(decoded).toContain("Budi Santoso");
    expect(decoded).toContain(link);
    expect(decoded).toContain(VENUE_MAPS_URL);
  });

  it("normalizes http non-local invite URLs inside CSV export", () => {
    const guests: AdminGuest[] = [
      {
        id: "g2",
        displayName: "Ani",
        phoneNormalized: "6281234567891",
        groupLabel: null,
        inviteToken: "tok999",
        quotaLimit: 5,
        quotaUsed: 0,
        rsvpStatus: "pending",
        attendingCount: 0,
        waStatus: "pending",
        waSentAt: null,
      },
    ];
    const csv = buildGuestsCsvExport(guests, "http://wealmosthere.vercel.app");
    expect(csv).toContain("https://wealmosthere.vercel.app/i/tok999");
  });

  it("validates adminGuestCreateSchema and adminGuestUpdateSchema", () => {
    expect(
      adminGuestCreateSchema.parse({
        displayName: "Budi",
        phone: "08123456789",
      })
    ).toEqual({
      displayName: "Budi",
      phone: "08123456789",
      quotaLimit: 5,
    });

    expect(adminGuestUpdateSchema.safeParse({}).success).toBe(false);
    expect(
      adminGuestUpdateSchema.safeParse({ waStatus: "sent", quotaLimit: 8 }).success
    ).toBe(true);
  });
});
