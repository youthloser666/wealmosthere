import type { DispocamFilterId } from "@/lib/dispocam-filters";
import { renderFilteredFrame } from "@/lib/dispocam-webgl";

export interface CompressedWebpResult {
  blob: Blob;
  width: number;
  height: number;
  bytes: number;
  qualityUsed: number;
  filterId: DispocamFilterId;
}

const MAX_EDGE_PX = 1600;
const TARGET_MAX_BYTES = 307_200; // 300 KB target for fast venue cellular uploads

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

function canvasToWebpBlob(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Browser failed to encode WebP image"));
          return;
        }
        resolve(blob);
      },
      "image/webp",
      quality
    );
  });
}

/**
 * Captures the current live video frame, optionally applies the selected DNG film filter,
 * scales down to <= 1600px, and iteratively encodes to WebP keeping size <= 300 KB when possible.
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

  const { width, height } = computeScaledDimensions(sourceWidth, sourceHeight);
  const canvas = document.createElement("canvas");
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

  const qualities = [0.8, 0.72, 0.65];
  let chosenBlob: Blob | null = null;
  let chosenQuality = qualities[0];

  for (const q of qualities) {
    const blob = await canvasToWebpBlob(canvas, q);
    chosenBlob = blob;
    chosenQuality = q;
    if (blob.size <= TARGET_MAX_BYTES) {
      break;
    }
  }

  if (!chosenBlob) {
    throw new Error("Gagal mengompresi foto ke WebP");
  }

  return {
    blob: chosenBlob,
    width,
    height,
    bytes: chosenBlob.size,
    qualityUsed: chosenQuality,
    filterId,
  };
}
