"use client";

import { useCallback, useMemo, useState, useEffect } from "react";
import {
  Download,
  FileSpreadsheet,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GuestFormDialog } from "@/components/admin/GuestFormDialog";
import { CsvImportDialog } from "@/components/admin/CsvImportDialog";
import { GuestManagerTab } from "@/components/admin/GuestManagerTab";
import { PhotoModerationTab } from "@/components/admin/PhotoModerationTab";
import { WishModerationTab } from "@/components/admin/WishModerationTab";
import type {
  AdminGuest,
  AdminPhoto,
  AdminSummary,
  AdminWish,
} from "@/lib/supabase/types";

type AdminTab = "guests" | "photos" | "wishes";

function computeSummary(
  guests: AdminGuest[],
  photos: AdminPhoto[],
  wishes: AdminWish[]
): AdminSummary {
  return {
    totalGuests: guests.length,
    waSentCount: guests.filter((g) => g.waStatus === "sent").length,
    rsvpHadirCount: guests.filter((g) => g.rsvpStatus === "hadir").length,
    totalAttendingHeadcount: guests.reduce(
      (sum, g) => sum + (g.rsvpStatus === "hadir" ? g.attendingCount : 0),
      0
    ),
    totalWishes: wishes.length,
    totalPhotos: photos.length,
    hiddenPhotos: photos.filter((p) => !p.isVisible).length,
  };
}

export function AdminDashboard({
  initiallyAuthenticated,
}: {
  initiallyAuthenticated: boolean;
}) {
  const [authenticated, setAuthenticated] = useState(initiallyAuthenticated);
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>("guests");

  const [inviteBaseUrl, setInviteBaseUrl] = useState("");
  const [guests, setGuests] = useState<AdminGuest[]>([]);
  const [photos, setPhotos] = useState<AdminPhoto[]>([]);
  const [wishes, setWishes] = useState<AdminWish[]>([]);

  const [guestDialogOpen, setGuestDialogOpen] = useState(false);
  const [editingGuest, setEditingGuest] = useState<AdminGuest | null>(null);
  const [csvImportOpen, setCsvImportOpen] = useState(false);

  const summary = useMemo(
    () => computeSummary(guests, photos, wishes),
    [guests, photos, wishes]
  );

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview");
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message ?? "Gagal memuat data.");
      }
      setInviteBaseUrl(json.inviteBaseUrl ?? "");
      setGuests(json.guests ?? []);
      setPhotos(json.photos ?? []);
      setWishes(json.wishes ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memuat data admin.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authenticated) {
      void loadOverview();
    }
  }, [authenticated, loadOverview]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message ?? "PIN salah.");
      }
      setAuthenticated(true);
      setPin("");
      toast.success("Login admin berhasil.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal masuk.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } finally {
      setAuthenticated(false);
      setGuests([]);
      setPhotos([]);
      setWishes([]);
      toast.success("Sesi admin diakhiri.");
    }
  };

  const handleGuestSaved = (saved: AdminGuest, mode: "create" | "edit") => {
    if (mode === "create") {
      setGuests((prev) => [saved, ...prev]);
    } else {
      setGuests((prev) => prev.map((g) => (g.id === saved.id ? saved : g)));
    }
  };

  const handleGuestDeleted = (deletedId: string, removedPhotoIds: string[]) => {
    const removedSet = new Set(removedPhotoIds);
    setGuests((prev) => prev.filter((g) => g.id !== deletedId));
    setWishes((prev) => prev.filter((w) => w.guestId !== deletedId));
    if (removedSet.size > 0) {
      setPhotos((prev) => prev.filter((p) => !removedSet.has(p.id)));
    }
  };

  if (!authenticated) {
    return (
      <main className="flex h-full flex-col justify-center overflow-y-auto bg-[#070807] px-6 py-12">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-serif text-xl text-[#f0d891]">
              <Lock className="h-5 w-5" />
              Host Admin — WeAlmostHere
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => void handleLogin(e)} className="space-y-4">
              <Input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Masukkan PIN Host"
                autoFocus
              />
              <Button
                type="submit"
                variant="gold"
                className="w-full"
                disabled={loading || !pin}
              >
                {loading ? "Memverifikasi..." : "Masuk Dashboard"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="h-full space-y-5 overflow-y-auto bg-[#070807] px-4 py-6 text-[#f4f1ea]">
      {/* Header & Session Controls */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] tracking-[0.22em] uppercase text-[#c59b4e]">
            HOST PANEL
          </p>
          <h1 className="truncate font-serif text-lg font-bold">
            Kelola Undangan &amp; Moderasi
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadOverview()}
            disabled={loading}
            aria-label="Refresh data"
            className="h-8 px-2.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void handleLogout()}
            className="h-8 px-2.5 text-xs text-red-200 hover:bg-red-950/60"
          >
            <LogOut className="h-3.5 w-3.5" /> Keluar
          </Button>
        </div>
      </div>

      {/* Live Summary Metrics */}
      <div className="grid grid-cols-2 gap-2.5">
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] text-[#f4f1ea]/65">WA Terkirim / Tamu</p>
            <p className="mt-0.5 font-serif text-lg font-bold text-[#f0d891]">
              {summary.waSentCount} / {summary.totalGuests}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] text-[#f4f1ea]/65">RSVP Hadir (Orang)</p>
            <p className="mt-0.5 font-serif text-lg font-bold text-[#f0d891]">
              {summary.rsvpHadirCount} ({summary.totalAttendingHeadcount})
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] text-[#f4f1ea]/65">Foto / Disembunyikan</p>
            <p className="mt-0.5 font-serif text-lg font-bold">
              {summary.totalPhotos} / {summary.hiddenPhotos}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] text-[#f4f1ea]/65">Ucapan Masuk</p>
            <p className="mt-0.5 font-serif text-lg font-bold">
              {summary.totalWishes}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Bulk Toolbar */}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="gold"
          size="sm"
          onClick={() => {
            setEditingGuest(null);
            setGuestDialogOpen(true);
          }}
          className="h-9 flex-1 text-xs"
        >
          <Plus className="h-3.5 w-3.5" /> Tambah Tamu
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setCsvImportOpen(true)}
          className="h-9 px-3 text-xs"
        >
          <FileSpreadsheet className="h-3.5 w-3.5" /> Import CSV
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          asChild
          className="h-9 px-3 text-xs"
        >
          <a href="/api/admin/guests/export" download="wealmosthere-guests-rsvp.csv">
            <Download className="h-3.5 w-3.5" /> Export
          </a>
        </Button>
      </div>

      {/* 3-Tab Navigation */}
      <div className="grid grid-cols-3 gap-1.5 rounded-full border border-[#c59b4e]/30 bg-[#10140e] p-1 text-xs">
        {(
          [
            ["guests", `Tamu (${guests.length})`],
            ["photos", `Foto (${photos.length})`],
            ["wishes", `Ucapan (${wishes.length})`],
          ] as const
        ).map(([tabKey, label]) => (
          <button
            key={tabKey}
            type="button"
            onClick={() => setActiveTab(tabKey)}
            className={`rounded-full py-2 font-serif font-medium transition-colors ${
              activeTab === tabKey
                ? "bg-[#c59b4e] text-[#070807] font-semibold"
                : "text-[#f4f1ea]/75 hover:text-[#f4f1ea]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Active Tab Content */}
      {activeTab === "guests" && (
        <GuestManagerTab
          guests={guests}
          inviteBaseUrl={inviteBaseUrl}
          onEditGuest={(guest) => {
            setEditingGuest(guest);
            setGuestDialogOpen(true);
          }}
          onGuestUpdated={(updated) =>
            setGuests((prev) =>
              prev.map((g) => (g.id === updated.id ? updated : g))
            )
          }
          onGuestDeleted={handleGuestDeleted}
        />
      )}

      {activeTab === "photos" && (
        <PhotoModerationTab
          photos={photos}
          onPhotoVisibilityChanged={(photoId, nextVisible) =>
            setPhotos((prev) =>
              prev.map((p) =>
                p.id === photoId ? { ...p, isVisible: nextVisible } : p
              )
            )
          }
          onPhotoDeleted={(photoId) =>
            setPhotos((prev) => prev.filter((p) => p.id !== photoId))
          }
        />
      )}

      {activeTab === "wishes" && (
        <WishModerationTab
          wishes={wishes}
          onWishDeleted={(wishId) =>
            setWishes((prev) => prev.filter((w) => w.id !== wishId))
          }
        />
      )}

      <GuestFormDialog
        open={guestDialogOpen}
        guest={editingGuest}
        onOpenChange={setGuestDialogOpen}
        onSaved={handleGuestSaved}
      />

      <CsvImportDialog
        open={csvImportOpen}
        onOpenChange={setCsvImportOpen}
        onImported={() => void loadOverview()}
      />
    </main>
  );
}
