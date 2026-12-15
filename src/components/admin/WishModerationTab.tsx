"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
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
import type { AdminWish } from "@/lib/supabase/types";

interface WishModerationTabProps {
  wishes: AdminWish[];
  onWishDeleted: (wishId: string) => void;
}

export function WishModerationTab({
  wishes,
  onWishDeleted,
}: WishModerationTabProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminWish | null>(null);

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const target = confirmDelete;
    setBusyId(target.id);
    try {
      const res = await fetch(`/api/admin/wishes/${target.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message ?? "Gagal menghapus ucapan.");
      }
      onWishDeleted(target.id);
      toast.success("Ucapan tamu dihapus.");
      setConfirmDelete(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus ucapan.");
    } finally {
      setBusyId(null);
    }
  };

  if (wishes.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-[#c59b4e]/25 bg-[#10140e] p-6 text-center text-xs text-[#f4f1ea]/60">
        Belum ada ucapan &amp; RSVP yang masuk.
      </p>
    );
  }

  return (
    <>
      <div className="space-y-2.5">
        {wishes.map((wish) => (
          <div
            key={wish.id}
            className="rounded-2xl border border-[#c59b4e]/25 bg-[#10140e] p-3.5 text-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-serif text-sm font-bold text-[#f0d891]">
                  {wish.authorName}
                </p>
                <p className="mt-0.5 text-[10px] text-[#f4f1ea]/50">
                  {new Date(wish.createdAt).toLocaleString("id-ID")}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <Badge
                  variant={wish.rsvpStatus === "hadir" ? "gold" : "destructive"}
                >
                  {wish.rsvpStatus === "hadir"
                    ? `Hadir (${wish.attendingCount})`
                    : "Tidak Hadir"}
                </Badge>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setConfirmDelete(wish)}
                  aria-label={`Hapus ucapan ${wish.authorName}`}
                  className="h-7 px-2 text-red-300 hover:bg-red-950/60 hover:text-red-200"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
            <p className="mt-2 whitespace-pre-wrap leading-relaxed text-[#f4f1ea]/90">
              {wish.message}
            </p>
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
              Hapus Ucapan Tamu?
            </DialogTitle>
            <DialogDescription>
              Ucapan dari{" "}
              <strong className="text-[#f4f1ea]">
                {confirmDelete?.authorName}
              </strong>{" "}
              akan dihapus permanen dari daftar ucapan publik.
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
              {busyId === confirmDelete?.id ? "Menghapus..." : "Hapus Ucapan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
