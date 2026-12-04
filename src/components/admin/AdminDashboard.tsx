"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, EyeOff, Lock, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface AdminSummary {
  totalGuests: number;
  waSentCount: number;
  rsvpHadirCount: number;
  totalAttendingHeadcount: number;
  totalPhotos: number;
  hiddenPhotos: number;
}

interface AdminGuest {
  id: string;
  displayName: string;
  groupLabel: string | null;
  inviteToken: string;
  quotaLimit: number;
  quotaUsed: number;
  rsvpStatus: string;
  attendingCount: number;
  waStatus: string;
}

interface AdminPhoto {
  id: string;
  uploaderName: string;
  secureUrl: string;
  caption: string | null;
  isVisible: boolean;
  bytes: number;
  createdAt: string;
}

export function AdminDashboard({
  initiallyAuthenticated,
}: {
  initiallyAuthenticated: boolean;
}) {
  const [authenticated, setAuthenticated] = useState(initiallyAuthenticated);
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [guests, setGuests] = useState<AdminGuest[]>([]);
  const [photos, setPhotos] = useState<AdminPhoto[]>([]);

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
      setSummary(json.summary);
      setGuests(json.guests ?? []);
      setPhotos(json.photos ?? []);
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

  const togglePhotoVisibility = async (photo: AdminPhoto) => {
    const nextVisible = !photo.isVisible;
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
      setPhotos((prev) =>
        prev.map((p) => (p.id === photo.id ? { ...p, isVisible: nextVisible } : p))
      );
      setSummary((prev) =>
        prev
          ? {
              ...prev,
              hiddenPhotos: prev.hiddenPhotos + (nextVisible ? -1 : 1),
            }
          : prev
      );
      toast.success(
        nextVisible ? "Foto ditampilkan kembali." : "Foto disembunyikan dari Wall of Fame."
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengubah visibilitas.");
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
    <main className="h-full space-y-6 overflow-y-auto bg-[#070807] px-5 py-8 text-[#f4f1ea]">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] tracking-[0.2em] uppercase text-[#c59b4e]">
            HOST PANEL
          </p>
          <h1 className="font-serif text-xl font-bold">Moderasi &amp; Rekap</h1>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void loadOverview()}
          disabled={loading}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {summary && (
        <div className="grid grid-cols-2 gap-2.5">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-[#f4f1ea]/65">Tamu / WA Terkirim</p>
              <p className="mt-1 font-serif text-xl font-bold text-[#f0d891]">
                {summary.waSentCount} / {summary.totalGuests}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-[#f4f1ea]/65">RSVP Hadir (Orang)</p>
              <p className="mt-1 font-serif text-xl font-bold text-[#f0d891]">
                {summary.rsvpHadirCount} ({summary.totalAttendingHeadcount})
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-[#f4f1ea]/65">Foto Dispocam</p>
              <p className="mt-1 font-serif text-xl font-bold">
                {summary.totalPhotos}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-[#f4f1ea]/65">Foto Disembunyikan</p>
              <p className="mt-1 font-serif text-xl font-bold">
                {summary.hiddenPhotos}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Photo Moderation */}
      <section className="space-y-3">
        <h2 className="font-serif text-base font-semibold text-[#f0d891]">
          Moderasi Wall of Fame
        </h2>
        {photos.length === 0 ? (
          <p className="text-sm text-[#f4f1ea]/65">Belum ada foto Dispocam.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {photos.map((photo) => (
              <div
                key={photo.id}
                className="overflow-hidden rounded-2xl border border-[#c59b4e]/30 bg-[#10140e]"
              >
                <div className="relative aspect-[3/4] bg-black">
                  <img
                    src={photo.secureUrl}
                    alt={photo.uploaderName}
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
                  <Button
                    type="button"
                    size="sm"
                    variant={photo.isVisible ? "destructive" : "outline"}
                    onClick={() => void togglePhotoVisibility(photo)}
                    className="w-full"
                  >
                    {photo.isVisible ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" /> Sembunyikan
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" /> Tampilkan
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Guest List Summary */}
      <section className="space-y-3">
        <h2 className="font-serif text-base font-semibold text-[#f0d891]">
          Daftar Tamu ({guests.length})
        </h2>
        <div className="space-y-2">
          {guests.map((guest) => (
            <div
              key={guest.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-[#c59b4e]/20 bg-[#10140e] px-3.5 py-2.5 text-xs"
            >
              <div className="min-w-0">
                <p className="truncate font-serif font-bold text-[#f4f1ea]">
                  {guest.displayName}
                </p>
                <p className="text-[#f4f1ea]/60">
                  Foto {guest.quotaUsed}/{guest.quotaLimit} • WA: {guest.waStatus}
                </p>
              </div>
              <Badge
                variant={guest.rsvpStatus === "hadir" ? "gold" : "outline"}
              >
                {guest.rsvpStatus === "hadir"
                  ? `Hadir (${guest.attendingCount})`
                  : guest.rsvpStatus === "tidak_hadir"
                    ? "Tidak"
                    : "Pending"}
              </Badge>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
