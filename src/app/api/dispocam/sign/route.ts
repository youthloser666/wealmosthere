import { NextResponse } from "next/server";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  createCloudinaryUploadSignature,
  getCloudinaryConfig,
} from "@/lib/cloudinary";
import { normalizeInviteToken } from "@/lib/normalize";
import { dispocamSignSchema } from "@/lib/validators";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Format JSON tidak valid." } },
      { status: 400 }
    );
  }

  const parsed = dispocamSignSchema.safeParse(body);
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

  const token = normalizeInviteToken(parsed.data.token);
  const supabase = getSupabaseServerClient();

  const { data: guest, error } = await supabase
    .from("guests")
    .select("id, quota_limit, quota_used")
    .eq("invite_token", token)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Gagal memeriksa kuota tamu." } },
      { status: 500 }
    );
  }

  if (!guest) {
    return NextResponse.json(
      { error: { code: "INVALID_TOKEN", message: "Undangan tidak ditemukan." } },
      { status: 404 }
    );
  }

  if (guest.quota_used >= guest.quota_limit) {
    return NextResponse.json(
      {
        error: {
          code: "QUOTA_EXHAUSTED",
          message: "Kuota foto Dispocam kamu sudah habis.",
        },
      },
      { status: 409 }
    );
  }

  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = "wealmosthere/dispocam";
  const tags = `dispocam,guest_${guest.id}`;
  const allowedFormats = "webp,jpg,jpeg";
  const format = "webp";

  const signature = createCloudinaryUploadSignature(
    {
      allowed_formats: allowedFormats,
      folder,
      format,
      tags,
      timestamp,
    },
    apiSecret
  );

  return NextResponse.json({
    cloudName,
    apiKey,
    timestamp,
    signature,
    folder,
    tags,
    allowedFormats,
    format,
  });
}
