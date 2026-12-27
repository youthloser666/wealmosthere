"use client";

import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { DispocamPhotoRow, WallPhoto } from "@/lib/supabase/types";

/**
 * Maintains a realtime-synchronized list of visible guest Dispocam photos
 * via Supabase postgres_changes and host moderation broadcast events.
 */
export function useRealtimeWallPhotos(
  initialPhotos: WallPhoto[],
  injectedPhoto?: WallPhoto | null
): WallPhoto[] {
  const [photos, setPhotos] = useState<WallPhoto[]>(initialPhotos);

  useEffect(() => {
    if (!injectedPhoto) return;
    setPhotos((prev) =>
      prev.some((p) => p.id === injectedPhoto.id)
        ? prev
        : [injectedPhoto, ...prev]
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

  return photos;
}
