"use client";

import { useState } from "react";
import { Eye, EyeOff, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { AdminPhoto } from "@/lib/supabase/types";

interface PhotoModerationTabProps {
  photos: AdminPhoto[];
  onPhotoVisibilityChanged: (photoId: string, nextVisible: boolean) => void;
  onPhotoDeleted: (photoId: string) => void;
}

export function PhotoModerationTab({
  photos,
  onPhotoVisibilityChanged,
  onPhotoDeleted,
}: PhotoModerationTabProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminPhoto | null>(null);

  const handleToggleVisibility = async (photo: AdminPhoto) => {
    const nextVisible = !photo.isVisible;
    setBusyId(photo.id);
    try {
      const res = await fetch(`/api/admin/photos/${photo.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isVisible: nextVisible }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message ?? "Gagal mengubah status foto.");
      }
      onPhotoVisibilityChanged(photo.id, nextVisible);
      toast.success(
        nextVisible
          ? "Foto ditampilkan kembali."
          : "Foto disembunyikan dari Wall of Fame."
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengubah visibilitas.");
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const target = confirmDelete;
    setBusyId(target.id);
    try {
      const res = await fetch(`/api/admin/photos/${target.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message ?? "Gagal menghapus foto.");
      }
      onPhotoDeleted(target.id);
      toast.success("Foto dihapus permanen.");
      setConfirmDelete(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus foto.");
    } finally {
      setBusyId(null);
    }
  };

  if (photos.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-[#c59b4e]/25 bg-[#10140e] p-6 text-center text-xs text-[#f4f1ea]/60">
        Belum ada foto Dispocam yang diunggah tamu.
      </p>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        {photos.map((photo) => (
          <div
            key={photo.id}
            className="overflow-hidden rounded-2xl border border-[#c59b4e]/30 bg-[#10140e]"
          >
            <div className="relative aspect-[3/4] bg-black">
              <img
                src={photo.secureUrl}
                alt={photo.caption ?? photo.uploaderName}
                className={`h-full w-full object-cover ${
                  photo.isVisible ? "" : "opacity-35 grayscale"
                }`}
              />
              <Badge
                variant={photo.isVisible ? "default" : "destructive"}
                className="absolute left-2 top-2"
              >
                {photo.isVisible ? "Tampil" : "Tersembunyi"}
              </Badge>
            </div>
            <div className="space-y-2 p-2.5">
              <p className="truncate font-serif text-xs font-bold">
                {photo.uploaderName}
              </p>
              {photo.caption && (
                <p className="line-clamp-2 text-[11px] text-[#f4f1ea]/70">
                  {photo.caption}
                </p>
              )}
              <div className="flex gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant={photo.isVisible ? "outline" : "default"}
                  onClick={() => void handleToggleVisibility(photo)}
                  disabled={busyId === photo.id}
                  className="h-8 flex-1 px-2 text-[11px]"
                >
                  {photo.isVisible ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" /> Hide
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" /> Tampil
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={() => setConfirmDelete(photo)}
                  disabled={busyId === photo.id}
                  aria-label={`Hapus permanen foto ${photo.uploaderName}`}
                  className="h-8 px-2.5"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Dialog
        open={Boolean(confirmDelete)}
        onOpenChange={(open) => !open && setConfirmDelete(null)}
      >
        <DialogContent className="max-w-[380px]">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg text-red-200">
              Hapus Foto Permanen?
            </DialogTitle>
            <DialogDescription>
              Foto dari{" "}
              <strong className="text-[#f4f1ea]">
                {confirmDelete?.uploaderName}
              </strong>{" "}
              akan dihapus dari Wall of Fame dan dari penyimpanan Cloudinary.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setConfirmDelete(null)}
              disabled={busyId === confirmDelete?.id}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => void handleConfirmDelete()}
              disabled={busyId === confirmDelete?.id}
            >
              {busyId === confirmDelete?.id ? "Menghapus..." : "Hapus Permanen"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
