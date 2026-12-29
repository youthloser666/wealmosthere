"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Globe,
  MessageCircle,
  Monitor,
  SkipForward,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  advanceAfterSend,
  advanceAfterSkip,
  createWaBlastQueue,
  getQueueProgress,
  undoLastSent,
  type WaBlastQueueState,
} from "@/lib/wa-blast-queue";
import {
  buildPersonalInviteUrl,
  buildWhatsAppInvitationText,
  buildWhatsAppTargetUrl,
  openWhatsAppTarget,
  type WhatsAppDeliveryTarget,
} from "@/lib/whatsapp-share";
import type { AdminGuest } from "@/lib/supabase/types";

interface WaBlastQueueDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  guests: AdminGuest[];
  seedGuests: AdminGuest[];
  inviteBaseUrl: string;
  deliveryTarget: WhatsAppDeliveryTarget;
  onDeliveryTargetChange: (target: WhatsAppDeliveryTarget) => void;
  onGuestUpdated: (guest: AdminGuest) => void;
}

export function WaBlastQueueDialog({
  open,
  onOpenChange,
  guests,
  seedGuests,
  inviteBaseUrl,
  deliveryTarget,
  onDeliveryTargetChange,
  onGuestUpdated,
}: WaBlastQueueDialogProps) {
  const [queueState, setQueueState] = useState<WaBlastQueueState>({
    queueIds: [],
    sentIds: [],
    skippedIds: [],
  });
  const [busy, setBusy] = useState(false);
  const wasOpenRef = useRef(false);

  // Seed queue strictly when opening so live PATCH updates do not reset progress
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setQueueState(createWaBlastQueue(seedGuests));
    }
    wasOpenRef.current = open;
  }, [open, seedGuests]);

  const guestsById = useMemo(
    () => new Map(guests.map((guest) => [guest.id, guest])),
    [guests]
  );

  const progress = useMemo(() => getQueueProgress(queueState), [queueState]);
  const currentGuest = progress.currentGuestId
    ? guestsById.get(progress.currentGuestId) ?? null
    : null;

  const progressPercent =
    progress.totalInSession > 0
      ? Math.round(
          ((progress.sentCount + progress.skippedCount) /
            progress.totalInSession) *
            100
        )
      : 100;

  const inviteUrl = currentGuest
    ? buildPersonalInviteUrl(inviteBaseUrl, currentGuest.inviteToken)
    : "";
  const messagePreview = currentGuest
    ? buildWhatsAppInvitationText(currentGuest.displayName, inviteUrl)
    : "";

  const handleSendAndAdvance = async () => {
    if (!currentGuest || busy) return;

    // Launch protocol handler or named WA Web window synchronously inside click stack
    const targetUrl = buildWhatsAppTargetUrl(
      currentGuest.phoneNormalized,
      currentGuest.displayName,
      inviteUrl,
      deliveryTarget
    );
    openWhatsAppTarget(targetUrl, deliveryTarget);

    setBusy(true);
    try {
      const res = await fetch(`/api/admin/guests/${currentGuest.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ waStatus: "sent" }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message ?? "Gagal menandai WA Terkirim.");
      }

      onGuestUpdated(json.guest as AdminGuest);
      setQueueState((prev) => advanceAfterSend(prev, currentGuest.id));
      toast.success(
        `${currentGuest.displayName} dibuka & ditandai Terkirim.`
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan status Terkirim. Tamu tetap di antrean."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSkip = () => {
    if (!currentGuest || busy) return;
    setQueueState((prev) => advanceAfterSkip(prev, currentGuest.id));
  };

  const handleUndo = async () => {
    if (busy || queueState.sentIds.length === 0) return;
    const lastSentId = queueState.sentIds[queueState.sentIds.length - 1];
    const targetGuest = guestsById.get(lastSentId);

    setBusy(true);
    try {
      const res = await fetch(`/api/admin/guests/${lastSentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ waStatus: "pending" }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message ?? "Gagal membatalkan status WA.");
      }

      onGuestUpdated(json.guest as AdminGuest);
      setQueueState((prev) => undoLastSent(prev).nextState);
      toast.success(
        `${targetGuest?.displayName ?? "Tamu"} dikembalikan ke Pending.`
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal melakukan Undo status WA."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[410px]">
        <DialogHeader>
          <DialogTitle className="font-serif text-lg text-[#f0d891]">
            Mode Blast WA
          </DialogTitle>
          <DialogDescription>
            {deliveryTarget === "desktop"
              ? "Membuka langsung di 1 aplikasi WhatsApp Desktop (0 tab browser baru)."
              : "Menggunakan 1 tab WA Web tetap (tidak menumpuk tab baru)."}
          </DialogDescription>
        </DialogHeader>

        {/* Inline Target Mode Toggle */}
        <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#c59b4e]/30 bg-[#0d110b] p-1 text-[11px]">
          <button
            type="button"
            onClick={() => onDeliveryTargetChange("desktop")}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 font-medium transition-colors ${
              deliveryTarget === "desktop"
                ? "bg-[#c59b4e] text-[#070807]"
                : "text-[#f4f1ea]/70 hover:text-[#f4f1ea]"
            }`}
          >
            <Monitor className="h-3.5 w-3.5" /> WA Desktop
          </button>
          <button
            type="button"
            onClick={() => onDeliveryTargetChange("web")}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 font-medium transition-colors ${
              deliveryTarget === "web"
                ? "bg-[#c59b4e] text-[#070807]"
                : "text-[#f4f1ea]/70 hover:text-[#f4f1ea]"
            }`}
          >
            <Globe className="h-3.5 w-3.5" /> WA Web (1 Tab)
          </button>
        </div>

        {/* Progress Bar & Counters */}
        <div className="space-y-2 rounded-2xl border border-[#c59b4e]/20 bg-[#0f130d] p-3 text-xs">
          <div className="flex items-center justify-between text-[11px] text-[#f4f1ea]/75">
            <span>
              {progress.totalInSession === 0
                ? "Antrean 0 / 0"
                : progress.isComplete
                  ? `Selesai ${progress.totalInSession} / ${progress.totalInSession}`
                  : `Antrean ${progress.currentIndex} / ${progress.totalInSession}`}
            </span>
            <span className="tabular-nums text-[#f0d891]">
              {progressPercent}%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1f261b]">
            <div
              className="h-full bg-[#c59b4e] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="grid grid-cols-3 gap-2 pt-1 text-center text-[11px]">
            <div>
              <p className="text-[#f4f1ea]/55">Terkirim</p>
              <p className="font-semibold tabular-nums text-emerald-300">
                {progress.sentCount}
              </p>
            </div>
            <div>
              <p className="text-[#f4f1ea]/55">Dilewati</p>
              <p className="font-semibold tabular-nums text-[#f4f1ea]/85">
                {progress.skippedCount}
              </p>
            </div>
            <div>
              <p className="text-[#f4f1ea]/55">Sisa</p>
              <p className="font-semibold tabular-nums text-[#f0d891]">
                {progress.remainingCount}
              </p>
            </div>
          </div>
        </div>

        {!progress.isComplete && currentGuest ? (
          <div className="space-y-3">
            <div className="rounded-2xl border border-[#c59b4e]/30 bg-[#10140e] p-3.5 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="font-serif text-base font-bold text-[#f4f1ea]">
                  {currentGuest.displayName}
                </p>
                {currentGuest.groupLabel && (
                  <Badge variant="outline" className="text-[10px]">
                    {currentGuest.groupLabel}
                  </Badge>
                )}
              </div>
              <p className="mt-0.5 text-[#f4f1ea]/70">
                {currentGuest.phoneNormalized} &bull;{" "}
                <span className="font-mono text-[10px] text-[#c59b4e]">
                  /i/{currentGuest.inviteToken}
                </span>
              </p>
              <pre className="mt-3 max-h-28 overflow-y-auto whitespace-pre-line rounded-xl border border-[#f4f1ea]/10 bg-[#070807] p-2.5 font-serif text-[11px] leading-relaxed text-[#f4f1ea]/80">
                {messagePreview}
              </pre>
            </div>

            <Button
              type="button"
              variant="gold"
              size="lg"
              disabled={busy}
              onClick={() => void handleSendAndAdvance()}
              className="w-full"
            >
              <MessageCircle className="h-4 w-4" />
              {busy ? "Menyimpan status..." : "Kirim WA & Lanjut"}
            </Button>

            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={handleSkip}
                className="flex-1 text-xs"
              >
                <SkipForward className="h-3.5 w-3.5" /> Lewati
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={busy || queueState.sentIds.length === 0}
                onClick={() => void handleUndo()}
                className="flex-1 text-xs"
              >
                <Undo2 className="h-3.5 w-3.5" /> Undo Terakhir
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3 rounded-2xl border border-[#c59b4e]/25 bg-[#10140e] p-5 text-center">
            <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-300" />
            <p className="font-serif text-base font-semibold text-[#f4f1ea]">
              {progress.sentCount === 0 && progress.skippedCount === 0
                ? "Semua tamu pada filter ini sudah terkirim."
                : "Semua tamu pada antrean ini selesai diproses!"}
            </p>
            {(progress.sentCount > 0 || progress.skippedCount > 0) && (
              <div className="flex justify-center gap-2 text-xs">
                <Badge variant="gold">Terkirim: {progress.sentCount}</Badge>
                <Badge variant="outline">Dilewati: {progress.skippedCount}</Badge>
              </div>
            )}
            <div className="flex gap-2 pt-2">
              {queueState.sentIds.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => void handleUndo()}
                  className="flex-1 text-xs"
                >
                  <Undo2 className="h-3.5 w-3.5" /> Undo Terakhir
                </Button>
              )}
              <Button
                type="button"
                variant="gold"
                size="sm"
                onClick={() => onOpenChange(false)}
                className="flex-1 text-xs"
              >
                Tutup
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
