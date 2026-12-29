"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  Globe,
  MessageCircle,
  Monitor,
  Pencil,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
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
import { WaBlastQueueDialog } from "@/components/admin/WaBlastQueueDialog";
import {
  buildPersonalInviteUrl,
  buildWhatsAppTargetUrl,
  openWhatsAppTarget,
  readSavedWhatsAppTarget,
  saveWhatsAppTarget,
  type WhatsAppDeliveryTarget,
} from "@/lib/whatsapp-share";
import type { AdminGuest } from "@/lib/supabase/types";

interface GuestManagerTabProps {
  guests: AdminGuest[];
  inviteBaseUrl: string;
  onEditGuest: (guest: AdminGuest) => void;
  onGuestUpdated: (guest: AdminGuest) => void;
  onGuestDeleted: (deletedId: string, removedPhotoIds: string[]) => void;
}

export function GuestManagerTab({
  guests,
  inviteBaseUrl,
  onEditGuest,
  onGuestUpdated,
  onGuestDeleted,
}: GuestManagerTabProps) {
  const [search, setSearch] = useState("");
  const [rsvpFilter, setRsvpFilter] = useState<string>("all");
  const [waFilter, setWaFilter] = useState<string>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminGuest | null>(null);
  const [deliveryTarget, setDeliveryTarget] =
    useState<WhatsAppDeliveryTarget>("desktop");
  const [blastOpen, setBlastOpen] = useState(false);

  useEffect(() => {
    setDeliveryTarget(readSavedWhatsAppTarget());
  }, []);

  const handleDeliveryTargetChange = (next: WhatsAppDeliveryTarget) => {
    setDeliveryTarget(next);
    saveWhatsAppTarget(next);
  };

  const effectiveBaseUrl =
    inviteBaseUrl ||
    (typeof window !== "undefined" ? window.location.origin : "http://localhost:3000");

  const filteredGuests = useMemo(() => {
    const query = search.trim().toLowerCase();
    return guests.filter((g) => {
      if (rsvpFilter !== "all" && g.rsvpStatus !== rsvpFilter) return false;
      if (waFilter !== "all" && g.waStatus !== waFilter) return false;
      if (!query) return true;
      return (
        g.displayName.toLowerCase().includes(query) ||
        g.phoneNormalized.includes(query) ||
        (g.groupLabel ?? "").toLowerCase().includes(query) ||
        g.inviteToken.toLowerCase().includes(query)
      );
    });
  }, [guests, search, rsvpFilter, waFilter]);

  const unsentFilteredCount = useMemo(
    () => filteredGuests.filter((g) => g.waStatus !== "sent").length,
    [filteredGuests]
  );

  const handleCopyLink = async (guest: AdminGuest) => {
    const url = buildPersonalInviteUrl(effectiveBaseUrl, guest.inviteToken);
    try {
      await navigator.clipboard.writeText(url);
      toast.success(`Tautan undangan ${guest.displayName} disalin.`);
    } catch {
      toast.info(url);
    }
  };

  const handleShareWhatsApp = (guest: AdminGuest) => {
    const url = buildPersonalInviteUrl(effectiveBaseUrl, guest.inviteToken);
    const targetUrl = buildWhatsAppTargetUrl(
      guest.phoneNormalized,
      guest.displayName,
      url,
      deliveryTarget
    );
    openWhatsAppTarget(targetUrl, deliveryTarget);
  };

  const handleToggleWaSent = async (guest: AdminGuest) => {
    const nextStatus = guest.waStatus === "sent" ? "pending" : "sent";
    setBusyId(guest.id);
    try {
      const res = await fetch(`/api/admin/guests/${guest.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ waStatus: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message ?? "Gagal memperbarui status WA.");
      }
      onGuestUpdated(json.guest as AdminGuest);
      toast.success(
        nextStatus === "sent"
          ? `WA ${guest.displayName} ditandai Terkirim.`
          : `Status WA ${guest.displayName} dikembalikan ke Pending.`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal update status WA.");
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const target = confirmDelete;
    setBusyId(target.id);
    try {
      const res = await fetch(`/api/admin/guests/${target.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message ?? "Gagal menghapus tamu.");
      }
      onGuestDeleted(target.id, (json.removedPhotoIds as string[]) ?? []);
      toast.success(`Tamu ${target.displayName} dihapus.`);
      setConfirmDelete(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus tamu.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#f4f1ea]/45" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama, no HP, grup, atau token..."
          className="pl-9"
        />
      </div>

      <div className="flex flex-wrap gap-1.5 text-[11px]">
        {(
          [
            ["all", "RSVP: Semua"],
            ["hadir", "Hadir"],
            ["tidak_hadir", "Tidak Hadir"],
            ["pending", "Pending"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setRsvpFilter(key)}
            className={`rounded-full border px-2.5 py-1 transition-colors ${
              rsvpFilter === key
                ? "border-[#c59b4e] bg-[#c59b4e]/20 text-[#f0d891]"
                : "border-[#f4f1ea]/15 text-[#f4f1ea]/65"
            }`}
          >
            {label}
          </button>
        ))}

        {(
          [
            ["all", "WA: Semua"],
            ["sent", "WA Terkirim"],
            ["pending", "WA Belum"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={`wa-${key}`}
            type="button"
            onClick={() => setWaFilter(key)}
            className={`rounded-full border px-2.5 py-1 transition-colors ${
              waFilter === key
                ? "border-[#c59b4e] bg-[#c59b4e]/20 text-[#f0d891]"
                : "border-[#f4f1ea]/15 text-[#f4f1ea]/65"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Blast WA Queue Bar & Delivery Target Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#c59b4e]/25 bg-[#10140e] p-2.5">
        <div className="flex rounded-lg border border-[#c59b4e]/25 bg-[#070807] p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => handleDeliveryTargetChange("desktop")}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors ${
              deliveryTarget === "desktop"
                ? "bg-[#c59b4e] text-[#070807]"
                : "text-[#f4f1ea]/65 hover:text-[#f4f1ea]"
            }`}
          >
            <Monitor className="h-3 w-3" /> WA Desktop
          </button>
          <button
            type="button"
            onClick={() => handleDeliveryTargetChange("web")}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors ${
              deliveryTarget === "web"
                ? "bg-[#c59b4e] text-[#070807]"
                : "text-[#f4f1ea]/65 hover:text-[#f4f1ea]"
            }`}
          >
            <Globe className="h-3 w-3" /> WA Web (1 Tab)
          </button>
        </div>

        <Button
          type="button"
          size="sm"
          variant="gold"
          onClick={() => setBlastOpen(true)}
          className="h-8 px-3 text-[11px]"
        >
          <Send className="h-3 w-3" /> Mode Blast WA ({unsentFilteredCount} belum)
        </Button>
      </div>

      {filteredGuests.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#c59b4e]/25 bg-[#10140e] p-6 text-center text-xs text-[#f4f1ea]/60">
          Tidak ada tamu yang cocok dengan filter saat ini.
        </p>
      ) : (
        <div className="space-y-2.5">
          {filteredGuests.map((guest) => (
            <div
              key={guest.id}
              className="space-y-2.5 rounded-2xl border border-[#c59b4e]/25 bg-[#10140e] p-3.5 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="truncate font-serif text-sm font-bold text-[#f4f1ea]">
                      {guest.displayName}
                    </p>
                    {guest.groupLabel && (
                      <Badge variant="outline" className="text-[10px]">
                        {guest.groupLabel}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-0.5 text-[#f4f1ea]/65">
                    {guest.phoneNormalized} &bull; Foto {guest.quotaUsed}/
                    {guest.quotaLimit}
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] text-[#c59b4e]/85">
                    /i/{guest.inviteToken}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1">
                  <Badge
                    variant={
                      guest.rsvpStatus === "hadir"
                        ? "gold"
                        : guest.rsvpStatus === "tidak_hadir"
                          ? "destructive"
                          : "outline"
                    }
                  >
                    {guest.rsvpStatus === "hadir"
                      ? `Hadir (${guest.attendingCount})`
                      : guest.rsvpStatus === "tidak_hadir"
                        ? "Tidak Hadir"
                        : "Pending"}
                  </Badge>
                  <span
                    className={`text-[10px] ${
                      guest.waStatus === "sent"
                        ? "text-emerald-300"
                        : "text-[#f4f1ea]/50"
                    }`}
                  >
                    WA: {guest.waStatus === "sent" ? "Terkirim" : guest.waStatus}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 border-t border-[#f4f1ea]/10 pt-2.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void handleCopyLink(guest)}
                  className="h-8 px-2.5 text-[11px]"
                >
                  <Copy className="h-3 w-3" /> Copy Link
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="default"
                  onClick={() => handleShareWhatsApp(guest)}
                  className="h-8 px-2.5 text-[11px]"
                >
                  <MessageCircle className="h-3 w-3" /> Share WA
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant={guest.waStatus === "sent" ? "gold" : "ghost"}
                  onClick={() => void handleToggleWaSent(guest)}
                  disabled={busyId === guest.id}
                  className="h-8 px-2.5 text-[11px]"
                >
                  <Check className="h-3 w-3" />
                  {guest.waStatus === "sent" ? "Terkirim" : "Tandai WA"}
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => onEditGuest(guest)}
                  aria-label={`Edit ${guest.displayName}`}
                  className="ml-auto h-8 px-2 text-[11px]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setConfirmDelete(guest)}
                  aria-label={`Hapus ${guest.displayName}`}
                  className="h-8 px-2 text-[11px] text-red-300 hover:bg-red-950/60 hover:text-red-200"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={Boolean(confirmDelete)}
        onOpenChange={(open) => !open && setConfirmDelete(null)}
      >
        <DialogContent className="max-w-[380px]">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg text-red-200">
              Hapus Tamu Permanen?
            </DialogTitle>
            <DialogDescription>
              Menghapus{" "}
              <strong className="text-[#f4f1ea]">
                {confirmDelete?.displayName}
              </strong>{" "}
              juga akan menghapus seluruh ucapan, RSVP, dan foto Dispocam yang pernah diunggah tamu ini.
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
              {busyId === confirmDelete?.id ? "Menghapus..." : "Ya, Hapus Tamu"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <WaBlastQueueDialog
        open={blastOpen}
        onOpenChange={setBlastOpen}
        guests={guests}
        seedGuests={filteredGuests}
        inviteBaseUrl={effectiveBaseUrl}
        deliveryTarget={deliveryTarget}
        onDeliveryTargetChange={handleDeliveryTargetChange}
        onGuestUpdated={onGuestUpdated}
      />
    </div>
  );
}
