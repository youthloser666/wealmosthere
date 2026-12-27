import { describe, expect, it } from "vitest";
import {
  DISPOCAM_FILTER_OPTIONS,
  DISPOCAM_PRESETS,
  applyFilterToImageData,
  bakePresetLut,
  evaluateMonotoneCurve,
  sampleLutTrilinear,
  transformPixelByPreset,
} from "@/lib/dispocam-filters";

function makeSolidImageData(
  width: number,
  height: number,
  r: number,
  g: number,
  b: number
): ImageData {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = 255;
  }
  return { data, width, height, colorSpace: "srgb" } as ImageData;
}

describe("dispocam DNG film filters", () => {
  it("exposes exactly four filter options in requested order", () => {
    expect(DISPOCAM_FILTER_OPTIONS.map((o) => o.label)).toEqual([
      "NO FILTER",
      "FILTER 1",
      "FILTER 2",
      "FILTER 3",
    ]);
    expect(DISPOCAM_FILTER_OPTIONS[0].id).toBe("none");
    expect(DISPOCAM_FILTER_OPTIONS[1].sourceName).toBe("Dazz8.dng");
    expect(DISPOCAM_FILTER_OPTIONS[2].sourceName).toBe("Dazz9.dng");
    expect(DISPOCAM_FILTER_OPTIONS[3].sourceName).toBe("GR OUTDOOR II.dng");
  });

  it("evaluates monotone curves smoothly with lifted blacks on Dazz8", () => {
    expect(evaluateMonotoneCurve([[0, 0], [255, 255]], 0)).toBeCloseTo(0, 5);
    expect(evaluateMonotoneCurve([[0, 0], [255, 255]], 0.5)).toBeCloseTo(0.5, 5);
    expect(evaluateMonotoneCurve([[0, 0], [255, 255]], 1)).toBeCloseTo(1, 5);

    const lifted = evaluateMonotoneCurve(DISPOCAM_PRESETS["filter-1"].curveRgb, 0);
    expect(lifted).toBeGreaterThan(0.025);
    expect(lifted).toBeLessThan(0.045);

    const outOfBounds = evaluateMonotoneCurve(
      DISPOCAM_PRESETS["filter-1"].curveRgb,
      1.5
    );
    expect(outOfBounds).toBe(1);
  });

  it("bakes memoized 17x17x17 LUT strips with distinct preset characters", () => {
    const lut1a = bakePresetLut("filter-1");
    const lut1b = bakePresetLut("filter-1");
    const lut2 = bakePresetLut("filter-2");
    const lut3 = bakePresetLut("filter-3");

    expect(lut1a).toBe(lut1b);
    expect(lut1a.size).toBe(17);
    expect(lut1a.width).toBe(289);
    expect(lut1a.height).toBe(17);
    expect(lut1a.data.length).toBe(17 * 17 * 17 * 4);

    // FILTER 1 (Dazz8): lifts pure black luminance with subtle green shadow toning (Hue 117)
    const black1 = sampleLutTrilinear(lut1a, 0, 0, 0);
    const black1Lum = 0.2126 * black1[0] + 0.7152 * black1[1] + 0.0722 * black1[2];
    expect(black1Lum).toBeGreaterThan(0.02);
    expect(black1[1]).toBeGreaterThan(black1[0]);

    // FILTER 3 (GR OUTDOOR II): lifts blacks (+58), cool blue shadows (Hue 224), vivid greens
    const black3 = sampleLutTrilinear(lut3, 0, 0, 0);
    const black3Lum = 0.2126 * black3[0] + 0.7152 * black3[1] + 0.0722 * black3[2];
    expect(black3Lum).toBeGreaterThan(0.02);
    const shadow3 = sampleLutTrilinear(lut3, 0.06, 0.06, 0.06);
    expect(shadow3[2]).toBeGreaterThan(shadow3[0]);
    const greenOrig = [0.25, 0.55, 0.25] as const;
    const green3 = sampleLutTrilinear(lut3, greenOrig[0], greenOrig[1], greenOrig[2]);
    expect(green3[1] - green3[0]).toBeGreaterThan(greenOrig[1] - greenOrig[0]);

    // All three presets produce distinct midtone colors
    const mid1 = sampleLutTrilinear(lut1a, 0.5, 0.45, 0.4);
    const mid2 = sampleLutTrilinear(lut2, 0.5, 0.45, 0.4);
    const mid3 = sampleLutTrilinear(lut3, 0.5, 0.45, 0.4);
    expect(mid1).not.toEqual(mid2);
    expect(mid2).not.toEqual(mid3);
    expect(mid1).not.toEqual(mid3);
  });

  it("matches direct transform closely via trilinear LUT lookup", () => {
    const preset = DISPOCAM_PRESETS["filter-2"];
    const lut = bakePresetLut("filter-2");
    const sample: [number, number, number] = [0.37, 0.62, 0.29];

    const direct = transformPixelByPreset(sample[0], sample[1], sample[2], preset);
    const lookup = sampleLutTrilinear(lut, sample[0], sample[1], sample[2]);

    for (let ch = 0; ch < 3; ch += 1) {
      expect(Math.abs(direct[ch] - lookup[ch])).toBeLessThan(0.03);
    }
  });

  it("applies NO FILTER as exact no-op, vignette on FILTER 3, and grain on FILTER 1/2 only", () => {
    const noneImg = makeSolidImageData(8, 8, 120, 130, 140);
    applyFilterToImageData(noneImg, "none", 1);
    expect(noneImg.data[0]).toBe(120);
    expect(noneImg.data[1]).toBe(130);
    expect(noneImg.data[2]).toBe(140);

    // FILTER 3: corner darker than center due to vignette -29, zero grain variance on symmetric center
    const vigImg = makeSolidImageData(25, 25, 160, 160, 160);
    applyFilterToImageData(vigImg, "filter-3", 7);
    const cornerIdx = 0;
    const centerIdx = (12 * 25 + 12) * 4;
    expect(vigImg.data[cornerIdx]).toBeLessThan(vigImg.data[centerIdx] - 10);

    // FILTER 2: grain introduces variation across flat mid-gray patch
    const grainImg = makeSolidImageData(16, 16, 128, 128, 128);
    applyFilterToImageData(grainImg, "filter-2", 42);
    const values = new Set<number>();
    for (let i = 0; i < 16 * 16; i += 1) {
      values.add(grainImg.data[i * 4]);
    }
    expect(values.size).toBeGreaterThan(3);

    // FILTER 1: grain introduces variation too
    const grainImg1 = makeSolidImageData(16, 16, 128, 128, 128);
    applyFilterToImageData(grainImg1, "filter-1", 42);
    const values1 = new Set<number>();
    for (let i = 0; i < 16 * 16; i += 1) {
      values1.add(grainImg1.data[i * 4]);
    }
    expect(values1.size).toBeGreaterThan(3);
  });

  it("reduces orange/warmth bias on FILTER 2 while preserving contrast, grain, and vignette", () => {
    const tuned = DISPOCAM_PRESETS["filter-2"];
    const previous = {
      ...tuned,
      temperature: 9,
      hslHue: [0, 0, -24, 9, 0, 0, 0, 0] as const,
      shadowSat: 19,
    };

    expect(tuned.contrast).toBe(40);
    expect(tuned.grain).toEqual({ amount: 32, size: 76, roughness: 75 });
    expect(tuned.vignette).toEqual({ amount: -5, midpoint: 47, feather: 50 });

    const swatches: Array<[number, number, number]> = [
      [0.5, 0.5, 0.5],
      [0.75, 0.62, 0.42],
      [0.15, 0.15, 0.15],
    ];

    for (const [r, g, b] of swatches) {
      const prevRgb = transformPixelByPreset(r, g, b, previous);
      const nextRgb = transformPixelByPreset(r, g, b, tuned);
      const prevBias = prevRgb[0] - prevRgb[2];
      const nextBias = nextRgb[0] - nextRgb[2];
      expect(nextBias).toBeLessThan(prevBias);
    }
  });
});
