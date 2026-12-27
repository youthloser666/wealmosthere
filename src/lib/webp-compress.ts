import type { DispocamFilterId } from "@/lib/dispocam-filters";
import { renderFilteredFrame } from "@/lib/dispocam-webgl";

export type SupportedCaptureMime = "image/webp" | "image/jpeg";

export interface CompressedWebpResult {
  blob: Blob;
  width: number;
  height: number;
  bytes: number;
  qualityUsed: number;
  filterId: DispocamFilterId;
  mimeType: SupportedCaptureMime;
}

export const MAX_EDGE_PX = 2400;
export const MIN_TARGET_BYTES = 512_000; // 500 KB preferred floor
export const WEBP_MAX_BYTES = 1_020_000; // ~1.00 MB (strictly <= 1_048_576 DB limit)
export const JPEG_MAX_BYTES = 950_000; // Headroom for Cloudinary JPEG -> WebP conversion

const PROBE_QUALITY = 0.94;
const HIGH_QUALITY = 0.98;
const STEP_DOWN_QUALITIES = [0.88, 0.82, 0.76, 0.7, 0.62, 0.52] as const;
const EMERGENCY_SCALE = 0.75;

/**
 * Option A orientation rule: live selfie preview acts like a natural mirror
 * while captured and stored photos remain un-mirrored (text reads normally).
 */
export function shouldMirrorLivePreview(
  facingMode: "environment" | "user"
): boolean {
  return facingMode === "user";
}

export function computeScaledDimensions(
  width: number,
  height: number,
  maxEdge = MAX_EDGE_PX
): { width: number; height: number } {
  if (width <= 0 || height <= 0) {
    throw new Error("Invalid image dimensions");
  }
  const longest = Math.max(width, height);
  if (longest <= maxEdge) {
    return { width, height };
  }
  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function encodeCanvasBlob(
  canvas: HTMLCanvasElement,
  mimeType: SupportedCaptureMime,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error(`Browser gagal mengompresi gambar ke ${mimeType}`));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality
    );
  });
}

/**
 * Adaptive quality selector targeting ~500 KB - 1 MB without artificial padding.
 */
export async function selectAdaptiveEncodedBlob(
  encodeAtQuality: (quality: number) => Promise<Blob>,
  options: { minTargetBytes: number; maxBytes: number }
): Promise<{ blob: Blob; qualityUsed: number }> {
  const { minTargetBytes, maxBytes } = options;

  const probe = await encodeAtQuality(PROBE_QUALITY);
  if (probe.size >= minTargetBytes && probe.size <= maxBytes) {
    return { blob: probe, qualityUsed: PROBE_QUALITY };
  }

  if (probe.size < minTargetBytes) {
    const high = await encodeAtQuality(HIGH_QUALITY);
    if (high.size <= maxBytes) {
      return { blob: high, qualityUsed: HIGH_QUALITY };
    }
    return { blob: probe, qualityUsed: PROBE_QUALITY };
  }

  let smallest = probe;
  let smallestQuality: number = PROBE_QUALITY;

  for (const q of STEP_DOWN_QUALITIES) {
    const candidate = await encodeAtQuality(q);
    if (candidate.size < smallest.size) {
      smallest = candidate;
      smallestQuality = q;
    }
    if (candidate.size <= maxBytes) {
      return { blob: candidate, qualityUsed: q };
    }
  }

  return { blob: smallest, qualityUsed: smallestQuality };
}

/**
 * Captures the current live video frame (un-mirrored normal orientation),
 * optionally applies the selected DNG film filter, detects real native WebP
 * encoding (falling back to JPEG on iOS Safari to prevent ~3.7 MB PNG bloat),
 * and adaptively encodes targeting ~500 KB - 1 MB.
 */
export async function captureAndCompressVideoFrame(
  video: HTMLVideoElement,
  filterId: DispocamFilterId = "none"
): Promise<CompressedWebpResult> {
  const sourceWidth = video.videoWidth;
  const sourceHeight = video.videoHeight;

  if (!sourceWidth || !sourceHeight) {
    throw new Error("Kamera belum siap. Tunggu sejenak lalu coba lagi.");
  }

  let { width, height } = computeScaledDimensions(
    sourceWidth,
    sourceHeight,
    MAX_EDGE_PX
  );
  let canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  if (filterId === "none") {
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas context tidak tersedia");
    }
    ctx.drawImage(video, 0, 0, width, height);
  } else {
    renderFilteredFrame(
      video,
      canvas,
      filterId,
      width,
      height,
      Math.floor(Math.random() * 1000) + 1
    );
  }

  // Detect real browser WebP encoder support (iOS WebKit silently emits lossless PNG)
  const webpProbe = await encodeCanvasBlob(canvas, "image/webp", PROBE_QUALITY);
  const supportsWebp = webpProbe.type === "image/webp";
  const mimeType: SupportedCaptureMime = supportsWebp
    ? "image/webp"
    : "image/jpeg";
  const maxBytes = supportsWebp ? WEBP_MAX_BYTES : JPEG_MAX_BYTES;

  let cachedProbeUsed = false;
  let result = await selectAdaptiveEncodedBlob(
    async (quality) => {
      if (supportsWebp && quality === PROBE_QUALITY && !cachedProbeUsed) {
        cachedProbeUsed = true;
        return webpProbe;
      }
      return encodeCanvasBlob(canvas, mimeType, quality);
    },
    { minTargetBytes: MIN_TARGET_BYTES, maxBytes }
  );

  // One emergency dimension downscale if ultra-detailed grain scene still exceeds cap
  if (result.blob.size > maxBytes) {
    const nextWidth = Math.max(1, Math.round(width * EMERGENCY_SCALE));
    const nextHeight = Math.max(1, Math.round(height * EMERGENCY_SCALE));
    const scaledCanvas = document.createElement("canvas");
    scaledCanvas.width = nextWidth;
    scaledCanvas.height = nextHeight;
    const scaledCtx = scaledCanvas.getContext("2d");
    if (scaledCtx) {
      scaledCtx.drawImage(canvas, 0, 0, nextWidth, nextHeight);
      canvas = scaledCanvas;
      width = nextWidth;
      height = nextHeight;
      result = await selectAdaptiveEncodedBlob(
        (quality) => encodeCanvasBlob(canvas, mimeType, quality),
        { minTargetBytes: MIN_TARGET_BYTES, maxBytes }
      );
    }
  }

  return {
    blob: result.blob,
    width,
    height,
    bytes: result.blob.size,
    qualityUsed: result.qualityUsed,
    filterId,
    mimeType,
  };
}
