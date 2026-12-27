"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Minus, Plus, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import {
  parseAttendingCount,
  RSVP_COUNT_MAX,
  RSVP_COUNT_MIN,
  sanitizeAttendingCountInput,
  stepAttendingCount,
} from "@/lib/rsvp-count";
import {
  WISHES_PER_PAGE,
  getVisiblePageNumbers,
  getWishPageSlice,
} from "@/lib/wishes-pagination";
import type { RsvpStatus, WishEntry } from "@/lib/supabase/types";

interface WishesRsvpSectionProps {
  token: string | null;
  guestName: string | null;
  initialRsvpStatus: RsvpStatus;
  initialAttendingCount: number;
  initialWishes: WishEntry[];
}

export function WishesRsvpSection({
  token,
  guestName,
  initialRsvpStatus,
  initialAttendingCount,
  initialWishes,
}: WishesRsvpSectionProps) {
  const [wishes, setWishes] = useState<WishEntry[]>(initialWishes);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(initialWishes.length >= 50);
  const [loadingMore, setLoadingMore] = useState(false);

  const [rsvpStatus, setRsvpStatus] = useState<"hadir" | "tidak_hadir">(
    initialRsvpStatus === "tidak_hadir" ? "tidak_hadir" : "hadir"
  );
  const [attendingCountInput, setAttendingCountInput] = useState(() =>
    String(
      parseAttendingCount(
        String(initialAttendingCount > 0 ? initialAttendingCount : RSVP_COUNT_MIN)
      )
    )
  );
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      toast.error("Buka tautan undangan pribadi dari WhatsApp untuk mengirim ucapan.");
      return;
    }

    const trimmed = message.trim();
    if (!trimmed) {
      toast.error("Tulis ucapan terlebih dahulu.");
      return;
    }

    const resolvedAttendingCount = parseAttendingCount(attendingCountInput);
    setAttendingCountInput(String(resolvedAttendingCount));

    setSubmitting(true);
    try {
      const res = await fetch("/api/wishes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          message: trimmed,
          rsvpStatus,
          attendingCount: rsvpStatus === "hadir" ? resolvedAttendingCount : 0,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message ?? "Gagal mengirim ucapan.");
      }

      if (json.wish) {
        setWishes((prev) => [json.wish as WishEntry, ...prev]);
        setCurrentPage(1);
      }
      setMessage("");
      toast.success("Terima kasih! Ucapan dan RSVP kamu telah tersimpan.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengirim ucapan.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoadMore = async (): Promise<boolean> => {
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/wishes?limit=50&offset=${wishes.length}`);
      const json = await res.json();
      if (res.ok && Array.isArray(json.wishes)) {
        const nextItems = json.wishes as WishEntry[];
        if (nextItems.length > 0) {
          setWishes((prev) => [...prev, ...nextItems]);
        }
        setHasMore(Boolean(json.hasMore));
        return nextItems.length > 0;
      }
      return false;
    } finally {
      setLoadingMore(false);
    }
  };

  const { page: safePage, totalPages, items: visibleWishes } = getWishPageSlice(
    wishes,
    currentPage,
    WISHES_PER_PAGE
  );
  const pageNumbers = getVisiblePageNumbers(safePage, totalPages);

  const handleNextPage = async () => {
    if (safePage < totalPages) {
      setCurrentPage(safePage + 1);
      return;
    }
    if (hasMore && !loadingMore) {
      const loaded = await handleLoadMore();
      if (loaded) {
        setCurrentPage(safePage + 1);
      }
    }
  };

  return (
    <section
      id="wishes"
      className="bg-[#0b0e0a] px-5 py-12 text-[#f4f1ea]"
    >
      <div className="mb-6 text-center">
        <p className="font-serif text-[11px] tracking-[0.26em] uppercase text-[#c59b4e]">
          RSVP &amp; UCAPAN
        </p>
        <h2 className="mt-1 font-display-script text-[36px] leading-tight">
          Doa &amp; Konfirmasi
        </h2>
      </div>

      {token && guestName ? (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="space-y-4 rounded-3xl border border-[#c59b4e]/35 bg-[#11150f] p-5"
        >
          <div>
            <label className="mb-1.5 block font-serif text-xs text-[#f4f1ea]/75">
              Nama Tamu
            </label>
            <Input value={guestName} readOnly disabled />
          </div>

          <div>
            <label className="mb-2 block font-serif text-xs text-[#f4f1ea]/75">
              Konfirmasi Kehadiran
            </label>
            <RadioGroup
              value={rsvpStatus}
              onValueChange={(val) =>
                setRsvpStatus(val === "tidak_hadir" ? "tidak_hadir" : "hadir")
              }
              className="grid grid-cols-2 gap-2.5"
            >
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#c59b4e]/30 bg-[#151a12] px-3 py-2.5 text-sm">
                <RadioGroupItem value="hadir" />
                <span>Hadir</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#c59b4e]/30 bg-[#151a12] px-3 py-2.5 text-sm">
                <RadioGroupItem value="tidak_hadir" />
                <span>Tidak Hadir</span>
              </label>
            </RadioGroup>
          </div>

          {rsvpStatus === "hadir" && (
            <div>
              <label
                htmlFor="rsvp-attending-count"
                className="mb-1.5 block font-serif text-xs text-[#f4f1ea]/75"
              >
                Jumlah Tamu Hadir
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Kurangi jumlah tamu"
                  disabled={parseAttendingCount(attendingCountInput) <= RSVP_COUNT_MIN}
                  onClick={() =>
                    setAttendingCountInput(
                      String(stepAttendingCount(attendingCountInput, -1))
                    )
                  }
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#c59b4e]/35 bg-[#151a12] text-[#f0d891] transition-colors hover:bg-[#c59b4e]/20 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <Input
                  id="rsvp-attending-count"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={attendingCountInput}
                  onChange={(e) =>
                    setAttendingCountInput(
                      sanitizeAttendingCountInput(e.target.value)
                    )
                  }
                  onBlur={() =>
                    setAttendingCountInput(
                      String(parseAttendingCount(attendingCountInput))
                    )
                  }
                  placeholder="1"
                  className="text-center tabular-nums"
                />
                <button
                  type="button"
                  aria-label="Tambah jumlah tamu"
                  disabled={parseAttendingCount(attendingCountInput) >= RSVP_COUNT_MAX}
                  onClick={() =>
                    setAttendingCountInput(
                      String(stepAttendingCount(attendingCountInput, 1))
                    )
                  }
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#c59b4e]/35 bg-[#151a12] text-[#f0d891] transition-colors hover:bg-[#c59b4e]/20 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block font-serif text-xs text-[#f4f1ea]/75">
              Ucapan &amp; Doa
            </label>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={500}
              placeholder="Tulis doa dan ucapan terbaik untuk Nisa & Reyfaldi..."
            />
            <p className="mt-1 text-right text-[11px] text-[#f4f1ea]/50">
              {message.length}/500
            </p>
          </div>

          <Button
            type="submit"
            variant="gold"
            size="lg"
            disabled={submitting}
            className="w-full"
          >
            <Send className="h-4 w-4" />
            {submitting ? "Mengirim..." : "Kirim Ucapan & RSVP"}
          </Button>
        </form>
      ) : (
        <div className="rounded-2xl border border-[#c59b4e]/30 bg-[#11150f] p-5 text-center font-serif text-sm text-[#f4f1ea]/75">
          Gunakan link undangan pribadi dari WhatsApp untuk mengisi konfirmasi
          kehadiran dan mengirim ucapan.
        </div>
      )}

      {/* Public Wishes Feed */}
      <div className="mt-7 space-y-3">
        {wishes.length === 0 ? (
          <p className="py-6 text-center font-serif text-sm text-[#f4f1ea]/60">
            Belum ada ucapan tertulis.
          </p>
        ) : (
          visibleWishes.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-[#c59b4e]/25 bg-[#10140e] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif text-sm font-bold text-[#f0d891]">
                  {item.authorName}
                </h3>
                <Badge
                  variant={item.rsvpStatus === "hadir" ? "default" : "outline"}
                >
                  {item.rsvpStatus === "hadir"
                    ? `Hadir (${item.attendingCount})`
                    : "Berhalangan"}
                </Badge>
              </div>
              <p className="mt-2 whitespace-pre-line font-serif text-sm leading-relaxed text-[#f4f1ea]/90">
                {item.message}
              </p>
            </article>
          ))
        )}

        {(totalPages > 1 || hasMore) && (
          <nav
            aria-label="Navigasi halaman ucapan"
            className="flex flex-wrap items-center justify-center gap-1.5 pt-3"
          >
            <button
              type="button"
              aria-label="Halaman sebelumnya"
              disabled={safePage <= 1 || loadingMore}
              onClick={() => setCurrentPage(Math.max(1, safePage - 1))}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#c59b4e]/35 bg-[#151a12] text-[#f0d891] transition-colors hover:border-[#c59b4e]/70 hover:bg-[#c59b4e]/15 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {pageNumbers.map((entry, idx) =>
              entry === "ellipsis" ? (
                <span
                  key={`ellipsis-${idx}`}
                  aria-hidden="true"
                  className="px-1 font-serif text-xs text-[#f4f1ea]/50"
                >
                  …
                </span>
              ) : (
                <button
                  key={entry}
                  type="button"
                  aria-current={entry === safePage ? "page" : undefined}
                  disabled={loadingMore}
                  onClick={() => setCurrentPage(entry)}
                  className={`flex h-9 min-w-[36px] items-center justify-center rounded-xl border px-2 font-serif text-xs tabular-nums transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    entry === safePage
                      ? "border-[#c59b4e] bg-[#c59b4e] font-bold text-[#0b0e0a]"
                      : "border-[#c59b4e]/35 bg-[#151a12] text-[#f4f1ea]/80 hover:border-[#c59b4e]/70 hover:text-[#f4f1ea]"
                  }`}
                >
                  {entry}
                </button>
              )
            )}

            <button
              type="button"
              aria-label="Halaman berikutnya"
              disabled={loadingMore || (safePage >= totalPages && !hasMore)}
              onClick={() => void handleNextPage()}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#c59b4e]/35 bg-[#151a12] text-[#f0d891] transition-colors hover:border-[#c59b4e]/70 hover:bg-[#c59b4e]/15 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </nav>
        )}
      </div>
    </section>
  );
}
