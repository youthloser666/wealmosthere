export interface PreweddingPhotoItem {
  id: string;
  src: string;
  alt: string;
  label: string;
}

const TOTAL_PREWEDDING_PHOTOS = 15;

export const PREWEDDING_GALLERY_IMAGES: readonly PreweddingPhotoItem[] =
  Array.from({ length: TOTAL_PREWEDDING_PHOTOS }, (_, index) => {
    const num = String(index + 1).padStart(2, "0");
    return {
      id: num,
      src: `/images/gallery/gallery-${num}.webp`,
      alt: `Galeri Prewedding Nisa & Reyfaldi ${num}`,
      label: `${num} / ${String(TOTAL_PREWEDDING_PHOTOS).padStart(2, "0")}`,
    };
  });
