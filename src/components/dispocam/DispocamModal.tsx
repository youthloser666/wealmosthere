"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Check, RefreshCw, RotateCcw, Upload } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DISPOCAM_FILTER_OPTIONS,
  applyFilterToImageData,
  getFilterOption,
  type DispocamFilterId,
} from "@/lib/dispocam-filters";
import { createDispocamRenderer } from "@/lib/dispocam-webgl";
import {
  captureAndCompressVideoFrame,
  computeScaledDimensions,
  shouldMirrorLivePreview,
  type CompressedWebpResult,
} from "@/lib/webp-compress";
import {
  resolvePostUploadCameraState,
  type PostUploadCameraState,
} from "@/lib/dispocam-session";
import type { WallPhoto } from "@/lib/supabase/types";

export { resolvePostUploadCameraState, type PostUploadCameraState };

interface DispocamModalProps {
  token: string | null;
  quotaLimit: number;
  quotaUsed: number;
  onQuotaChange: (nextUsed: number, nextLimit: number) => void;
  onUploaded?: (photo: WallPhoto) => void;
}

export function DispocamModal({
  token,
  quotaLimit,
  quotaUsed,
  onQuotaChange,
  onUploaded,
}: DispocamModalProps) {
  const [open, setOpen] = useState(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [selectedFilter, setSelectedFilter] = useState<DispocamFilterId>("none");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [captured, setCaptured] = useState<CompressedWebpResult | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const selectedFilterRef = useRef<DispocamFilterId>(selectedFilter);
  selectedFilterRef.current = selectedFilter;

  const remaining = Math.max(0, quotaLimit - quotaUsed);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(
    async (mode: "environment" | "user") => {
      stopCamera();
      setCameraError(null);

      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          "Peramban atau perangkat ini tidak mendukung akses kamera langsung."
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 2560 },
            height: { ideal: 1920 },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch (err) {
        const name = err instanceof Error ? err.name : "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          setCameraError(
            "Izin kamera ditolak. Aktifkan izin kamera pada pengaturan browser untuk memotret dengan Dispocam."
          );
        } else {
          setCameraError(
            "Kamera tidak dapat diakses. Pastikan tidak sedang dipakai aplikasi lain."
          );
        }
      }
    },
    [stopCamera]
  );

  useEffect(() => {
    if (open && !captured) {
      void startCamera(facingMode);
    } else if (!open) {
      stopCamera();
    }
    return () => {
      if (!open) stopCamera();
    };
  }, [open, captured, facingMode, startCamera, stopCamera]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // Live filtered preview loop (WebGL primary, automatic 2D Canvas fallback).
  // Completely paused when NO FILTER is selected for 0% GPU overhead.
  const filterPreviewActive =
    open && !captured && !cameraError && selectedFilter !== "none";

  useEffect(() => {
    if (!filterPreviewActive) return;

    const canvas = previewCanvasRef.current;
    if (!canvas) return;

    const glRenderer = createDispocamRenderer(canvas);
    const fallbackCtx = glRenderer ? null : canvas.getContext("2d");
    let rafId = 0;
    let active = true;

    const renderLoop = (now: number) => {
      if (!active) return;

      const video = videoRef.current;
      const filterId = selectedFilterRef.current;
      if (
        video &&
        filterId !== "none" &&
        video.readyState >= 2 &&
        video.videoWidth > 0 &&
        video.videoHeight > 0
      ) {
        const maxEdge = glRenderer ? 720 : 360;
        const { width, height } = computeScaledDimensions(
          video.videoWidth,
          video.videoHeight,
          maxEdge
        );
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
        }

        const grainSeed = Math.floor(now / 125);
        if (glRenderer) {
          glRenderer.render(video, filterId, grainSeed);
        } else if (fallbackCtx) {
          fallbackCtx.drawImage(video, 0, 0, width, height);
          const imageData = fallbackCtx.getImageData(0, 0, width, height);
          applyFilterToImageData(imageData, filterId, grainSeed);
          fallbackCtx.putImageData(imageData, 0, 0);
        }
      }

      rafId = window.requestAnimationFrame(renderLoop);
    };

    rafId = window.requestAnimationFrame(renderLoop);

    return () => {
      active = false;
      window.cancelAnimationFrame(rafId);
      glRenderer?.dispose();
    };
  }, [filterPreviewActive]);

  const handleOpenClick = () => {
    if (!token) {
      toast.error("Buka tautan undangan pribadi dari WhatsApp untuk memakai Dispocam.");
      return;
    }
    if (remaining <= 0) {
      toast.error("Kuota foto Dispocam kamu sudah habis.");
      return;
    }
    setOpen(true);
  };

  const handleCapture = async () => {
    if (!videoRef.current) return;
    try {
      const result = await captureAndCompressVideoFrame(
        videoRef.current,
        selectedFilter
      );
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(URL.createObjectURL(result.blob));
      setCaptured(result);
      stopCamera();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengambil foto.");
    }
  };

  const handleRetake = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setCaptured(null);
    setConfirmOpen(false);
  };

  const handleUploadConfirmed = async () => {
    if (!token || !captured) return;
    setUploading(true);
    try {
      const signRes = await fetch("/api/dispocam/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });

      const signJson = await signRes.json();
      if (!signRes.ok) {
        throw new Error(signJson.error?.message ?? "Kuota foto tidak mencukupi.");
      }

      const filename =
        captured.mimeType === "image/webp" ? "dispocam.webp" : "dispocam.jpg";
      const formData = new FormData();
      formData.append("file", captured.blob, filename);
      formData.append("api_key", signJson.apiKey);
      formData.append("timestamp", String(signJson.timestamp));
      formData.append("signature", signJson.signature);
      formData.append("folder", signJson.folder);
      formData.append("tags", signJson.tags);
      formData.append("allowed_formats", signJson.allowedFormats);
      if (signJson.format) {
        formData.append("format", signJson.format);
      }

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${signJson.cloudName}/image/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      const uploadJson = await uploadRes.json();
      if (!uploadRes.ok || !uploadJson.secure_url || !uploadJson.public_id) {
        throw new Error(
          uploadJson.error?.message ??
            "Gagal mengunggah foto ke penyimpanan media."
        );
      }

      const commitRes = await fetch("/api/dispocam/commit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          cloudinaryPublicId: uploadJson.public_id,
          secureUrl: uploadJson.secure_url,
          bytes: uploadJson.bytes ?? captured.bytes,
          caption: caption.trim() || null,
        }),
      });

      const commitJson = await commitRes.json();
      if (!commitRes.ok) {
        throw new Error(commitJson.error?.message ?? "Gagal menyimpan foto.");
      }

      onQuotaChange(commitJson.quota.used, commitJson.quota.limit);
      if (commitJson.photo && onUploaded) {
        onUploaded(commitJson.photo);
      }

      const nextState = resolvePostUploadCameraState(
        commitJson.quota.used,
        commitJson.quota.limit
      );
      setConfirmOpen(false);
      setCaption("");
      handleRetake();

      if (nextState.shouldStayOpen) {
        toast.success(
          `Foto berhasil diunggah! Sisa kuota: ${nextState.remaining}/${commitJson.quota.limit}. Kamera siap memotret lagi.`
        );
      } else {
        stopCamera();
        if (nextState.shouldResetFilter) {
          setSelectedFilter("none");
        }
        setOpen(false);
        toast.success(
          `Foto terakhir berhasil diunggah! Kuota Dispocam kamu (${commitJson.quota.limit}/${commitJson.quota.limit}) sudah habis.`
        );
      }
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Upload gagal. Periksa koneksi internet dan coba lagi."
      );
      setConfirmOpen(false);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div id="dispocam" className="bg-[#0b0e0a] px-6 py-12 text-center">
      <div className="rounded-3xl border border-[#c59b4e]/35 bg-gradient-to-b from-[#131811] to-[#080a07] p-6 shadow-xl">
        <p className="font-serif text-[11px] tracking-[0.26em] uppercase text-[#c59b4e]">
          LIVE DISPOCAM
        </p>
        <h2 className="mt-1 font-display-script text-[36px] leading-tight text-[#f4f1ea]">
          Snap Our Moment
        </h2>
        <p className="mt-2 font-serif text-sm leading-relaxed text-[#f4f1ea]/80">
          Abadikan momen spesial langsung dari kamera HP kamu dan tampilkan
          otomatis di Wall of Fame.
        </p>

        <div className="mt-4 flex justify-center">
          {token ? (
            <Badge variant={remaining > 0 ? "gold" : "destructive"}>
              Sisa Kuota Foto: {remaining} / {quotaLimit}
            </Badge>
          ) : (
            <Badge variant="outline">
              Buka via link WA pribadi untuk memotret
            </Badge>
          )}
        </div>

        <Button
          type="button"
          variant="gold"
          size="lg"
          onClick={handleOpenClick}
          disabled={Boolean(token) && remaining <= 0}
          className="mt-5 w-full"
        >
          <Camera className="h-4 w-4" />
          {remaining <= 0 && token
            ? "Kuota Foto Habis"
            : "Buka Kamera Dispocam"}
        </Button>
      </div>

      {/* Live Camera Modal */}
      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            handleRetake();
            setSelectedFilter("none");
            stopCamera();
          }
          setOpen(nextOpen);
        }}
      >
        <DialogContent className="max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg">
              Dispocam — Sisa Kuota {remaining}/{quotaLimit}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Kamera Dispocam
            </DialogDescription>
          </DialogHeader>

          {!captured ? (
            <div className="space-y-4">
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-[#c59b4e]/40 bg-black">
                {cameraError ? (
                  <div className="flex h-full flex-col items-center justify-center p-5 text-center text-sm text-[#f4f1ea]/85">
                    <p>{cameraError}</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-4"
                      onClick={() => void startCamera(facingMode)}
                    >
                      Coba Akses Kamera Lagi
                    </Button>
                  </div>
                ) : (
                  <>
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      autoPlay
                      className={`h-full w-full object-cover ${
                        shouldMirrorLivePreview(facingMode) ? "-scale-x-100" : ""
                      }`}
                    />
                    <canvas
                      ref={previewCanvasRef}
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${
                        shouldMirrorLivePreview(facingMode) ? "-scale-x-100" : ""
                      } ${selectedFilter === "none" ? "hidden" : "block"}`}
                    />
                  </>
                )}
              </div>

              <div
                role="radiogroup"
                aria-label="Pilih filter kamera"
                className="grid grid-cols-4 gap-1.5"
              >
                {DISPOCAM_FILTER_OPTIONS.map((option) => {
                  const active = option.id === selectedFilter;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setSelectedFilter(option.id)}
                      className={`min-h-[38px] rounded-xl border px-1.5 py-2 text-[10px] font-semibold tracking-[0.06em] transition-colors ${
                        active
                          ? "border-[#c59b4e] bg-[#c59b4e] text-[#0b0e0a]"
                          : "border-[#c59b4e]/35 bg-[#131811] text-[#f4f1ea]/80 hover:border-[#c59b4e]/70 hover:text-[#f4f1ea]"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setFacingMode((m) =>
                      m === "environment" ? "user" : "environment"
                    )
                  }
                >
                  <RefreshCw className="h-4 w-4" />
                  Putar Kamera
                </Button>
                <Button
                  type="button"
                  variant="gold"
                  onClick={() => void handleCapture()}
                  disabled={Boolean(cameraError)}
                  className="flex-1"
                >
                  <Camera className="h-4 w-4" />
                  Ambil Foto
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-[#c59b4e]/40 bg-black">
                {previewUrl && (
                  <img
                    src={previewUrl}
                    alt="Hasil foto Dispocam"
                    className="h-full w-full object-cover"
                  />
                )}
                <span className="absolute bottom-2.5 right-2.5 rounded-full bg-black/75 px-2.5 py-1 text-[11px] text-[#f0d891]">
                  {captured.filterId !== "none"
                    ? `${getFilterOption(captured.filterId).label} • `
                    : ""}
                  {captured.mimeType === "image/webp" ? "WebP" : "JPEG"} •{" "}
                  {captured.bytes >= 1_048_576
                    ? `${(captured.bytes / 1_048_576).toFixed(2)} MB`
                    : `${Math.round(captured.bytes / 1024)} KB`}
                </span>
              </div>

              <Input
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                maxLength={140}
                placeholder="Tulis caption singkat (opsional, maks 140 huruf)"
              />

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleRetake}
                  className="flex-1"
                >
                  <RotateCcw className="h-4 w-4" />
                  Ulangi
                </Button>
                <Button
                  type="button"
                  variant="gold"
                  onClick={() => setConfirmOpen(true)}
                  className="flex-1"
                >
                  <Upload className="h-4 w-4" />
                  Kirim Foto
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog before consuming quota */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-[360px]">
          <DialogHeader>
            <DialogTitle className="font-serif">Konfirmasi Upload Foto</DialogTitle>
            <DialogDescription>
              Mengunggah foto ini akan memakai 1 kuota foto kamu (sisa akan
              menjadi {Math.max(0, remaining - 1)} dari {quotaLimit}) dan
              langsung tampil di Wall of Fame.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={uploading}
              onClick={() => setConfirmOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="gold"
              disabled={uploading}
              onClick={() => void handleUploadConfirmed()}
            >
              <Check className="h-4 w-4" />
              {uploading ? "Mengunggah..." : "Ya, Unggah Sekarang"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
