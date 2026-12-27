import { describe, expect, it } from "vitest";
import { PREWEDDING_GALLERY_IMAGES } from "@/lib/prewedding-gallery";

describe("PREWEDDING_GALLERY_IMAGES", () => {
  it("provides 15 unique WebP prewedding gallery items", () => {
    expect(PREWEDDING_GALLERY_IMAGES).toHaveLength(15);

    const ids = new Set(PREWEDDING_GALLERY_IMAGES.map((item) => item.id));
    expect(ids.size).toBe(15);

    for (const item of PREWEDDING_GALLERY_IMAGES) {
      expect(item.src).toMatch(/^\/images\/gallery\/gallery-\d{2}\.webp$/);
      expect(item.label).toBe(`${item.id} / 15`);
    }
  });
});
