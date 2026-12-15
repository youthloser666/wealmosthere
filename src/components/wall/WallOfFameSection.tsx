"use client";

import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { DispocamPhotoRow, WallPhoto } from "@/lib/supabase/types";

interface WallOfFameSectionProps {
  initialPhotos: WallPhoto[];
  injectedPhoto?: WallPhoto | null;
}

export function WallOfFameSection({
  initialPhotos,
  injectedPhoto,
}: WallOfFameSectionProps) {
  const [photos, setPhotos] = useState<WallPhoto[]>(initialPhotos);

  useEffect(() => {
    if (!injectedPhoto) return;
    setPhotos((prev) =>
      prev.some((p) => p.id === injectedPhoto.id) ? prev : [injectedPhoto, ...prev]
    );
  }, [injectedPhoto]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel("wall-of-fame")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "dispocam_photos",
        },
        (payload) => {
          const row = payload.new as DispocamPhotoRow;
          if (!row.is_visible) return;
          const nextItem: WallPhoto = {
            id: row.id,
            uploaderName: row.uploader_name,
            secureUrl: row.secure_url,
            caption: row.caption,
            createdAt: row.created_at,
          };
          setPhotos((prev) =>
            prev.some((item) => item.id === nextItem.id)
              ? prev
              : [nextItem, ...prev]
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "dispocam_photos",
        },
        (payload) => {
          const row = payload.new as DispocamPhotoRow;
          if (!row.is_visible) {
            setPhotos((prev) => prev.filter((item) => item.id !== row.id));
          } else {
            const restored: WallPhoto = {
              id: row.id,
              uploaderName: row.uploader_name,
              secureUrl: row.secure_url,
              caption: row.caption,
              createdAt: row.created_at,
            };
            setPhotos((prev) =>
              prev.some((item) => item.id === restored.id)
                ? prev
                : [restored, ...prev]
            );
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "dispocam_photos",
        },
        (payload) => {
          const oldRow = payload.old as { id?: string } | null;
          if (oldRow?.id) {
            setPhotos((prev) => prev.filter((item) => item.id !== oldRow.id));
          }
        }
      )
      .on("broadcast", { event: "photo_visibility" }, ({ payload }) => {
        const data = payload as { id?: string; isVisible?: boolean };
        if (!data.id) return;
        if (data.isVisible === false) {
          setPhotos((prev) => prev.filter((item) => item.id !== data.id));
        }
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, []);

  return (
    <section
      id="wall-of-fame"
      className="bg-[#070807] px-5 py-12 text-[#f4f1ea]"
    >
      <div className="mb-6 flex flex-col items-center text-center">
        <p className="font-serif text-[11px] tracking-[0.26em] uppercase text-[#c59b4e]">
          Wall Of Fame
        </p>
        <h2 className="mt-1 font-display-script text-[36px] leading-tight">
          Kenangan Tamu
        </h2>
      </div>

      {photos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#c59b4e]/35 bg-[#0f130d] px-5 py-10 text-center font-serif text-sm text-[#f4f1ea]/70">
          Belum ada foto Dispocam. Jadilah tamu pertama yang mengabadikan momen!
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {photos.map((photo) => (
            <figure
              key={photo.id}
              className="overflow-hidden rounded-2xl border border-[#c59b4e]/30 bg-[#10140e] shadow-md"
            >
              <div className="aspect-[3/4] w-full overflow-hidden bg-black">
                <img
                  src={photo.secureUrl}
                  alt={photo.caption ?? `Foto dari ${photo.uploaderName}`}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <figcaption className="px-3 py-2.5 text-left">
                <p className="truncate font-serif text-xs font-bold text-[#f0d891]">
                  {photo.uploaderName}
                </p>
                {photo.caption && (
                  <p className="mt-0.5 line-clamp-2 font-serif text-[11px] leading-snug text-[#f4f1ea]/80">
                    {photo.caption}
                  </p>
                )}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </section>
  );
}
