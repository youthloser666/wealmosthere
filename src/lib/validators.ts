import { z } from "zod";

export const inviteTokenSchema = z
  .string()
  .trim()
  .min(4)
  .max(64)
  .regex(/^[a-zA-Z0-9_-]+$/, "Invalid token format");

export const dispocamSignSchema = z.object({
  token: inviteTokenSchema,
});

export const dispocamCommitSchema = z.object({
  token: inviteTokenSchema,
  cloudinaryPublicId: z.string().trim().min(1).max(255),
  secureUrl: z.string().trim().url().max(1000),
  bytes: z.number().int().positive().max(1_048_576),
  caption: z
    .string()
    .trim()
    .max(140)
    .optional()
    .nullable(),
});

export const wishSubmitSchema = z
  .object({
    token: inviteTokenSchema,
    message: z
      .string()
      .trim()
      .min(1, "Ucapan tidak boleh kosong")
      .max(500, "Ucapan maksimal 500 karakter"),
    rsvpStatus: z.enum(["hadir", "tidak_hadir"]),
    attendingCount: z.number().int().min(0).max(20),
  })
  .superRefine((val, ctx) => {
    if (val.rsvpStatus === "hadir" && val.attendingCount < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Jumlah tamu hadir minimal 1 orang",
        path: ["attendingCount"],
      });
    }
  });

export const adminLoginSchema = z.object({
  pin: z.string().trim().min(1).max(64),
});

export const adminPhotoVisibilitySchema = z.object({
  isVisible: z.boolean(),
});

export const uuidParamSchema = z.string().uuid("ID tidak valid.");

export const guestImportRowSchema = z.object({
  name: z.string().trim().min(1, "Nama tidak boleh kosong").max(120),
  phone: z.string().trim().min(6, "Nomor HP minimal 6 karakter").max(32),
  group: z.string().trim().max(80).optional().nullable(),
  quota_limit: z.coerce.number().int().min(0).max(100).optional(),
});

export const adminGuestCreateSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Nama tamu wajib diisi.")
    .max(120, "Nama tamu maksimal 120 karakter."),
  phone: z
    .string()
    .trim()
    .min(6, "Nomor WhatsApp tidak valid.")
    .max(32, "Nomor WhatsApp terlalu panjang."),
  groupLabel: z
    .string()
    .trim()
    .max(80, "Label grup maksimal 80 karakter.")
    .optional()
    .nullable(),
  quotaLimit: z.coerce
    .number()
    .int("Kuota harus bilangan bulat.")
    .min(0, "Kuota minimal 0.")
    .max(100, "Kuota maksimal 100.")
    .default(5),
});

export const adminGuestUpdateSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(1, "Nama tamu wajib diisi.")
      .max(120, "Nama tamu maksimal 120 karakter.")
      .optional(),
    phone: z
      .string()
      .trim()
      .min(6, "Nomor WhatsApp tidak valid.")
      .max(32, "Nomor WhatsApp terlalu panjang.")
      .optional(),
    groupLabel: z
      .string()
      .trim()
      .max(80, "Label grup maksimal 80 karakter.")
      .optional()
      .nullable(),
    quotaLimit: z.coerce
      .number()
      .int("Kuota harus bilangan bulat.")
      .min(0, "Kuota minimal 0.")
      .max(100, "Kuota maksimal 100.")
      .optional(),
    waStatus: z.enum(["pending", "sent", "failed"]).optional(),
  })
  .refine(
    (data) =>
      data.displayName !== undefined ||
      data.phone !== undefined ||
      data.groupLabel !== undefined ||
      data.quotaLimit !== undefined ||
      data.waStatus !== undefined,
    { message: "Minimal satu field harus diperbarui." }
  );

export const adminCsvImportSchema = z.object({
  csvText: z.string().trim().min(1, "Data CSV tidak boleh kosong."),
  defaultQuota: z.coerce
    .number()
    .int("Kuota default harus bilangan bulat.")
    .min(0)
    .max(100)
    .default(5),
});
