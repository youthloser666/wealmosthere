"use client";

import Link from "next/link";
import { useRealtimeWallPhotos } from "@/lib/use-realtime-wall-photos";
import type { WallPhoto } from "@/lib/supabase/types";

interface WallOfFameSectionProps {
  initialPhotos: WallPhoto[];
  injectedPhoto?: WallPhoto | null;
  guestId?: string | null;
}

export function WallOfFameSection({
  initialPhotos,
  injectedPhoto,
  guestId,
}: WallOfFameSectionProps) {
  const photos = useRealtimeWallPhotos(initialPhotos, injectedPhoto, guestId);
  const isPrivateScope = guestId !== undefined;

  return (
    <section
      id="wall-of-fame"
      className="bg-[#070807] px-5 py-12 text-[#f4f1ea]"
    >
      <div className="mb-6 flex flex-col items-center text-center">
        <p className="font-serif text-[11px] tracking-[0.26em] uppercase text-[#c59b4e]">
          {isPrivateScope ? "Galeri Kamu" : "Wall Of Fame"}
        </p>
        <h2 className="mt-1 font-display-script text-[36px] leading-tight">
          {isPrivateScope ? "Foto Dispocam Kamu" : "Kenangan Tamu"}
        </h2>
        {isPrivateScope && (
          <Link
            href="/"
            className="mt-2 font-serif text-xs text-[#c59b4e]/85 underline underline-offset-4 transition-colors hover:text-[#f0d891]"
          >
            Lihat foto seluruh tamu di halaman utama →
          </Link>
        )}
      </div>

      {photos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#c59b4e]/35 bg-[#0f130d] px-5 py-10 text-center font-serif text-sm text-[#f4f1ea]/70">
          {isPrivateScope
            ? "Belum ada foto Dispocam dari undanganmu. Yuk abadikan momen spesialmu lewat kamera di atas!"
            : "Belum ada foto Dispocam. Jadilah tamu pertama yang mengabadikan momen!"}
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
