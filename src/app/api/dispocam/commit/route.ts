import { NextResponse } from "next/server";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  deleteCloudinaryAsset,
  getCloudinaryConfig,
  isValidCloudinaryDispocamUrl,
} from "@/lib/cloudinary";
import { normalizeInviteToken } from "@/lib/normalize";
import { dispocamCommitSchema } from "@/lib/validators";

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

  const parsed = dispocamCommitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Data upload tidak valid.",
        },
      },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Database belum dikonfigurasi." } },
      { status: 503 }
    );
  }

  const { cloudName } = getCloudinaryConfig();
  if (!isValidCloudinaryDispocamUrl(parsed.data.secureUrl, cloudName)) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "URL gambar harus berupa file WebP/JPEG dari Cloudinary yang valid.",
        },
      },
      { status: 400 }
    );
  }

  const token = normalizeInviteToken(parsed.data.token);
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase.rpc("record_dispocam_photo", {
    p_invite_token: token,
    p_cloudinary_public_id: parsed.data.cloudinaryPublicId,
    p_secure_url: parsed.data.secureUrl,
    p_bytes: parsed.data.bytes,
    p_caption: parsed.data.caption ?? null,
  });

  if (error) {
    if (error.code === "P0002" || error.message.includes("INVALID_TOKEN")) {
      await deleteCloudinaryAsset(parsed.data.cloudinaryPublicId);
      return NextResponse.json(
        { error: { code: "INVALID_TOKEN", message: "Undangan tidak ditemukan." } },
        { status: 404 }
      );
    }

    if (error.code === "P0001" || error.message.includes("QUOTA_EXHAUSTED")) {
      await deleteCloudinaryAsset(parsed.data.cloudinaryPublicId);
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

    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Gagal menyimpan metadata foto." } },
      { status: 500 }
    );
  }

  return NextResponse.json(data, { status: 201 });
}
