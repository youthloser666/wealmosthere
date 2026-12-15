"use client";

import { useState } from "react";
import { Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { CsvImportResult } from "@/lib/supabase/types";

interface CsvImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImported: () => void;
}

const SAMPLE_CSV = `nama,no_hp,grup,kuota\nBudi Santoso,081234567890,Kampus,5\nSiti Aminah,+6285712345678,Kantor,5`;

export function CsvImportDialog({
  open,
  onOpenChange,
  onImported,
}: CsvImportDialogProps) {
  const [csvText, setCsvText] = useState("");
  const [defaultQuota, setDefaultQuota] = useState("5");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<CsvImportResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    setResult(null);
    setErrorMessage(null);
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setResult(null);

    if (!csvText.trim()) {
      setErrorMessage("Pilih file CSV atau tempel isi CSV terlebih dahulu.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/guests/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          csvText,
          defaultQuota: Number(defaultQuota) || 5,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message ?? "Gagal mengimpor CSV.");
      }
      const summary = json as CsvImportResult;
      setResult(summary);
      toast.success(
        `Import selesai: ${summary.created} baru, ${summary.updated} diperbarui.`
      );
      onImported();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Gagal import CSV.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[400px]">
        <DialogHeader>
          <DialogTitle className="font-serif text-lg text-[#f0d891]">
            Import Tamu Massal (CSV)
          </DialogTitle>
          <DialogDescription>
            Kolom yang didukung: <code>nama</code>/<code>name</code>,{" "}
            <code>no_hp</code>/<code>phone</code>, <code>grup</code>, dan{" "}
            <code>kuota</code>. Nomor HP yang sudah ada akan diperbarui tanpa mengubah link undangannya.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleImport(e)} className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#c59b4e]/50 px-3 py-1.5 text-xs text-[#f0d891] hover:bg-[#c59b4e]/10">
              <Upload className="h-3.5 w-3.5" />
              Pilih File .CSV
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => void handleFileChange(e)}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={() => {
                setCsvText(SAMPLE_CSV);
                setResult(null);
                setErrorMessage(null);
              }}
              className="text-[11px] text-[#c59b4e] underline"
            >
              Isi Contoh CSV
            </button>
          </div>

          <Textarea
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder={SAMPLE_CSV}
            rows={5}
            className="font-mono text-xs"
          />

          <div className="flex items-center gap-3">
            <label className="text-xs text-[#f4f1ea]/75">
              Kuota Default:
            </label>
            <Input
              type="number"
              min={0}
              max={100}
              value={defaultQuota}
              onChange={(e) => setDefaultQuota(e.target.value)}
              className="w-24"
            />
          </div>

          {errorMessage && (
            <p className="rounded-lg border border-red-400/40 bg-red-950/60 px-3 py-2 text-xs text-red-200">
              {errorMessage}
            </p>
          )}

          {result && (
            <div className="space-y-2 rounded-xl border border-[#c59b4e]/35 bg-[#10140e] p-3 text-xs">
              <p className="font-semibold text-[#f0d891]">
                Ringkasan Import ({result.totalRows} baris):
              </p>
              <p className="text-[#f4f1ea]/85">
                Dibuat: <strong>{result.created}</strong> &bull; Diperbarui:{" "}
                <strong>{result.updated}</strong> &bull; Gagal:{" "}
                <strong className={result.failed > 0 ? "text-red-300" : ""}>
                  {result.failed}
                </strong>
              </p>
              {result.errors.length > 0 && (
                <ul className="max-h-28 space-y-1 overflow-y-auto border-t border-[#f4f1ea]/10 pt-2 text-[11px] text-red-200">
                  {result.errors.map((err, idx) => (
                    <li key={`${err.row}-${idx}`}>
                      Baris {err.row}: {err.reason}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <DialogFooter className="pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Tutup
            </Button>
            <Button type="submit" variant="gold" size="sm" disabled={submitting}>
              {submitting ? "Mengimpor..." : "Mulai Import"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
