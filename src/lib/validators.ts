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

export const guestImportRowSchema = z.object({
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(6).max(32),
  group: z.string().trim().max(80).optional().nullable(),
  quota_limit: z.coerce.number().int().min(0).max(100).optional(),
});
