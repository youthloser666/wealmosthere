import crypto from "node:crypto";

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

export function getCloudinaryConfig(): CloudinaryConfig {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Missing Cloudinary environment variables.");
  }

  return { cloudName, apiKey, apiSecret };
}

export function createCloudinaryUploadSignature(
  params: Record<string, string | number>,
  apiSecret: string
): string {
  const serialized = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");

  return crypto
    .createHash("sha1")
    .update(`${serialized}${apiSecret}`)
    .digest("hex");
}

export function isValidCloudinaryWebpUrl(
  secureUrl: string,
  cloudName: string
): boolean {
  try {
    const url = new URL(secureUrl);
    if (url.protocol !== "https:" || url.hostname !== "res.cloudinary.com") {
      return false;
    }
    if (!url.pathname.startsWith(`/${cloudName}/`)) {
      return false;
    }
    return url.pathname.toLowerCase().endsWith(".webp");
  } catch {
    return false;
  }
}

export function isValidCloudinaryDispocamUrl(
  secureUrl: string,
  cloudName: string
): boolean {
  try {
    const url = new URL(secureUrl);
    if (url.protocol !== "https:" || url.hostname !== "res.cloudinary.com") {
      return false;
    }
    if (!url.pathname.startsWith(`/${cloudName}/`)) {
      return false;
    }
    return /\.(webp|jpe?g)$/i.test(url.pathname);
  } catch {
    return false;
  }
}

export async function deleteCloudinaryAsset(publicId: string): Promise<void> {
  try {
    const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = createCloudinaryUploadSignature(
      { public_id: publicId, timestamp },
      apiSecret
    );

    const form = new URLSearchParams();
    form.set("public_id", publicId);
    form.set("timestamp", String(timestamp));
    form.set("api_key", apiKey);
    form.set("signature", signature);

    await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, {
      method: "POST",
      body: form,
    });
  } catch {
    // Best-effort cleanup for orphaned uploads after 409 quota race
  }
}
