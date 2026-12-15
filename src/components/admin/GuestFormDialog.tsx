"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { AdminGuest } from "@/lib/supabase/types";

interface GuestFormDialogProps {
  open: boolean;
  guest: AdminGuest | null;
  onOpenChange: (open: boolean) => void;
  onSaved: (guest: AdminGuest, mode: "create" | "edit") => void;
}

export function GuestFormDialog({
  open,
  guest,
  onOpenChange,
  onSaved,
}: GuestFormDialogProps) {
  const isEdit = Boolean(guest);
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [groupLabel, setGroupLabel] = useState("");
  const [quotaLimit, setQuotaLimit] = useState("5");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMessage(null);
    if (guest) {
      setDisplayName(guest.displayName);
      setPhone(guest.phoneNormalized);
      setGroupLabel(guest.groupLabel ?? "");
      setQuotaLimit(String(guest.quotaLimit));
    } else {
      setDisplayName("");
      setPhone("");
      setGroupLabel("");
      setQuotaLimit("5");
    }
  }, [open, guest]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const parsedQuota = Number(quotaLimit);
    if (!Number.isInteger(parsedQuota) || parsedQuota < (guest?.quotaUsed ?? 0) || parsedQuota > 100) {
      setErrorMessage(
        `Kuota foto harus bilangan bulat antara ${guest?.quotaUsed ?? 0} dan 100.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = guest ? `/api/admin/guests/${guest.id}` : "/api/admin/guests";
      const method = guest ? "PATCH" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: displayName.trim(),
          phone: phone.trim(),
          groupLabel: groupLabel.trim() || null,
          quotaLimit: parsedQuota,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message ?? "Gagal menyimpan data tamu.");
      }

      const saved = json.guest as AdminGuest;
      toast.success(isEdit ? "Data tamu diperbarui." : "Tamu baru ditambahkan.");
      onSaved(saved, isEdit ? "edit" : "create");
      onOpenChange(false);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[400px]">
        <DialogHeader>
          <DialogTitle className="font-serif text-lg text-[#f0d891]">
            {isEdit ? "Edit Data Tamu" : "Tambah Tamu Baru"}
          </DialogTitle>
          <DialogDescription>
            Nomor WhatsApp otomatis dinormalisasi ke format internasional (`62...`) dan tautan unik dibuat otomatis.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs text-[#f4f1ea]/75">
              Nama Tamu *
            </label>
            <Input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Contoh: Budi Santoso & Partner"
              required
              maxLength={120}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#f4f1ea]/75">
              Nomor WhatsApp *
            </label>
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Contoh: 081234567890"
              required
              maxLength={32}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-[#f4f1ea]/75">
                Grup / Kategori
              </label>
              <Input
                value={groupLabel}
                onChange={(e) => setGroupLabel(e.target.value)}
                placeholder="Kampus / Keluarga"
                maxLength={80}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-[#f4f1ea]/75">
                Kuota Foto {guest ? `(Min ${guest.quotaUsed})` : ""}
              </label>
              <Input
                type="number"
                min={guest?.quotaUsed ?? 0}
                max={100}
                value={quotaLimit}
                onChange={(e) => setQuotaLimit(e.target.value)}
                required
              />
            </div>
          </div>

          {errorMessage && (
            <p className="rounded-lg border border-red-400/40 bg-red-950/60 px-3 py-2 text-xs text-red-200">
              {errorMessage}
            </p>
          )}

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Batal
            </Button>
            <Button type="submit" variant="gold" size="sm" disabled={submitting}>
              {submitting ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Tambah Tamu"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
