export type DispocamFilterId = "none" | "filter-1" | "filter-2" | "filter-3";

export interface DispocamFilterOption {
  id: DispocamFilterId;
  label: string;
  sourceName: string | null;
}

export const DISPOCAM_FILTER_OPTIONS: readonly DispocamFilterOption[] = [
  { id: "none", label: "NO FILTER", sourceName: null },
  { id: "filter-1", label: "FILTER 1", sourceName: "Dazz8.dng" },
  { id: "filter-2", label: "FILTER 2", sourceName: "Dazz9.dng" },
  { id: "filter-3", label: "FILTER 3", sourceName: "GR OUTDOOR II.dng" },
];

export function getFilterOption(id: DispocamFilterId): DispocamFilterOption {
  return (
    DISPOCAM_FILTER_OPTIONS.find((option) => option.id === id) ??
    DISPOCAM_FILTER_OPTIONS[0]
  );
}

export type CurvePoint = readonly [number, number];
export type HslBandTuple = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

export interface GrainParams {
  amount: number;
  size: number;
  roughness: number;
}

export interface VignetteParams {
  amount: number;
  midpoint: number;
  feather: number;
}

export interface LightroomPresetParams {
  id: Exclude<DispocamFilterId, "none">;
  label: string;
  sourceName: string;
  temperature: number;
  tint: number;
  exposure: number;
  contrast: number;
  highlights: number;
  shadows: number;
  whites: number;
  blacks: number;
  dehaze: number;
  vibrance: number;
  saturation: number;
  parametricShadows: number;
  parametricDarks: number;
  parametricLights: number;
  parametricHighlights: number;
  parametricSplits: readonly [number, number, number];
  curveRgb: readonly CurvePoint[];
  curveRed: readonly CurvePoint[];
  curveGreen: readonly CurvePoint[];
  curveBlue: readonly CurvePoint[];
  hslHue: HslBandTuple;
  hslSat: HslBandTuple;
  hslLum: HslBandTuple;
  redHue: number;
  redSat: number;
  greenHue: number;
  greenSat: number;
  blueHue: number;
  blueSat: number;
  shadowHue: number;
  shadowSat: number;
  highlightHue: number;
  highlightSat: number;
  balance: number;
  grain: GrainParams;
  vignette: VignetteParams;
}

const LINEAR_CURVE: readonly CurvePoint[] = [
  [0, 0],
  [255, 255],
];

/**
 * Verbatim XMP crs:* parameters extracted from the couple's 3 Lightroom Mobile DNGs.
 */
export const DISPOCAM_PRESETS: Record<
  Exclude<DispocamFilterId, "none">,
  LightroomPresetParams
> = {
  "filter-1": {
    id: "filter-1",
    label: "FILTER 1",
    sourceName: "Dazz8.dng",
    temperature: 12,
    tint: 13,
    exposure: -0.03,
    contrast: 29,
    highlights: -24,
    shadows: -20,
    whites: 7,
    blacks: 3,
    dehaze: 0,
    vibrance: 1,
    saturation: -15,
    parametricShadows: 6,
    parametricDarks: 13,
    parametricLights: -11,
    parametricHighlights: -27,
    parametricSplits: [25, 50, 75],
    curveRgb: [
      [0, 8],
      [57, 63],
      [126, 127],
      [198, 199],
      [255, 255],
    ],
    curveRed: [
      [0, 0],
      [22, 11],
      [66, 51],
      [116, 124],
      [181, 194],
      [255, 255],
    ],
    curveGreen: [
      [0, 0],
      [22, 12],
      [65, 51],
      [116, 124],
      [181, 193],
      [255, 255],
    ],
    curveBlue: [
      [0, 0],
      [22, 12],
      [66, 51],
      [118, 124],
      [181, 193],
      [255, 255],
    ],
    hslHue: [-10, 0, -11, 21, 12, -7, 16, 13],
    hslSat: [22, -13, -9, 15, 19, -5, 0, -10],
    hslLum: [3, -12, 19, 20, 2, 13, -1, 25],
    redHue: 45,
    redSat: -10,
    greenHue: 100,
    greenSat: -5,
    blueHue: -14,
    blueSat: -10,
    shadowHue: 117,
    shadowSat: 12,
    highlightHue: 29,
    highlightSat: 4,
    balance: 51,
    grain: { amount: 24, size: 54, roughness: 61 },
    vignette: { amount: 0, midpoint: 50, feather: 50 },
  },
  "filter-2": {
    id: "filter-2",
    label: "FILTER 2",
    sourceName: "Dazz9.dng",
    temperature: 9,
    tint: -4,
    exposure: 0.01,
    contrast: 40,
    highlights: -31,
    shadows: -8,
    whites: 7,
    blacks: 9,
    dehaze: 6,
    vibrance: -4,
    saturation: 2,
    parametricShadows: 0,
    parametricDarks: 0,
    parametricLights: 0,
    parametricHighlights: 0,
    parametricSplits: [25, 50, 75],
    curveRgb: [
      [0, 0],
      [187, 192],
      [255, 255],
    ],
    curveRed: LINEAR_CURVE,
    curveGreen: LINEAR_CURVE,
    curveBlue: LINEAR_CURVE,
    hslHue: [0, 0, -24, 9, 0, 0, 0, 0],
    hslSat: [0, -9, 14, -18, 0, -4, 0, 0],
    hslLum: [0, 9, 0, -6, 0, 0, 0, 0],
    redHue: 0,
    redSat: 0,
    greenHue: 0,
    greenSat: 0,
    blueHue: 0,
    blueSat: 0,
    shadowHue: 31,
    shadowSat: 19,
    highlightHue: 180,
    highlightSat: 1,
    balance: 0,
    grain: { amount: 32, size: 76, roughness: 75 },
    vignette: { amount: -5, midpoint: 47, feather: 50 },
  },
  "filter-3": {
    id: "filter-3",
    label: "FILTER 3",
    sourceName: "GR OUTDOOR II.dng",
    temperature: 20,
    tint: 5,
    exposure: -0.53,
    contrast: 24,
    highlights: 13,
    shadows: -21,
    whites: 30,
    blacks: 58,
    dehaze: 0,
    vibrance: 33,
    saturation: -15,
    parametricShadows: 0,
    parametricDarks: 0,
    parametricLights: 0,
    parametricHighlights: 0,
    parametricSplits: [25, 50, 75],
    curveRgb: LINEAR_CURVE,
    curveRed: LINEAR_CURVE,
    curveGreen: LINEAR_CURVE,
    curveBlue: LINEAR_CURVE,
    hslHue: [0, 0, 0, 14, 0, 0, 0, 0],
    hslSat: [0, -15, 0, 38, 0, 5, 0, 0],
    hslLum: [0, 21, 0, 0, 0, 0, 0, 0],
    redHue: 0,
    redSat: 0,
    greenHue: 0,
    greenSat: 0,
    blueHue: 0,
    blueSat: 0,
    shadowHue: 224,
    shadowSat: 18,
    highlightHue: 0,
    highlightSat: 0,
    balance: 0,
    grain: { amount: 0, size: 25, roughness: 50 },
    vignette: { amount: -29, midpoint: 50, feather: 50 },
  },
};

export interface BakedLut3D {
  size: number;
  width: number;
  height: number;
  data: Uint8Array;
}

const HSL_CENTERS = [0, 30, 60, 120, 180, 240, 275, 315] as const;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number): number {
  const x = clamp01(c);
  return x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Fritsch-Carlson monotone cubic Hermite spline evaluator for Lightroom point curves.
 */
export function evaluateMonotoneCurve(
  points: readonly CurvePoint[],
  x: number
): number {
  const clampedX = clamp01(x);
  const n = points.length;
  if (n === 0) return clampedX;
  if (n === 1) return clamp01(points[0][1] / 255);

  const xs = points.map((p) => p[0] / 255);
  const ys = points.map((p) => p[1] / 255);

  if (clampedX <= xs[0]) return clamp01(ys[0]);
  if (clampedX >= xs[n - 1]) return clamp01(ys[n - 1]);

  if (n === 2) {
    const t = (clampedX - xs[0]) / Math.max(1e-6, xs[1] - xs[0]);
    return clamp01(ys[0] + t * (ys[1] - ys[0]));
  }

  const dx = new Array<number>(n - 1);
  const dy = new Array<number>(n - 1);
  const slopes = new Array<number>(n - 1);
  for (let i = 0; i < n - 1; i += 1) {
    dx[i] = Math.max(1e-6, xs[i + 1] - xs[i]);
    dy[i] = ys[i + 1] - ys[i];
    slopes[i] = dy[i] / dx[i];
  }

  const tangents = new Array<number>(n);
  tangents[0] = slopes[0];
  tangents[n - 1] = slopes[n - 2];
  for (let i = 1; i < n - 1; i += 1) {
    if (slopes[i - 1] * slopes[i] <= 0) {
      tangents[i] = 0;
    } else {
      tangents[i] = (slopes[i - 1] + slopes[i]) * 0.5;
    }
  }

  for (let i = 0; i < n - 1; i += 1) {
    if (Math.abs(slopes[i]) < 1e-6) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
    } else {
      const a = tangents[i] / slopes[i];
      const b = tangents[i + 1] / slopes[i];
      const sumSq = a * a + b * b;
      if (sumSq > 9) {
        const tau = 3 / Math.sqrt(sumSq);
        tangents[i] = tau * a * slopes[i];
        tangents[i + 1] = tau * b * slopes[i];
      }
    }
  }

  let seg = n - 2;
  for (let i = 0; i < n - 1; i += 1) {
    if (clampedX <= xs[i + 1]) {
      seg = i;
      break;
    }
  }

  const h = dx[seg];
  const t = (clampedX - xs[seg]) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + t;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;

  return clamp01(
    h00 * ys[seg] + h10 * h * tangents[seg] + h01 * ys[seg + 1] + h11 * h * tangents[seg + 1]
  );
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) * 0.5;
  const d = max - min;

  if (d < 1e-6) return [0, 0, l];

  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) {
    h = (g - b) / d + (g < b ? 6 : 0);
  } else if (max === g) {
    h = (b - r) / d + 2;
  } else {
    h = (r - g) / d + 4;
  }
  return [h * 60, s, l];
}

function hueToRgb(p: number, q: number, t: number): number {
  let u = t;
  if (u < 0) u += 1;
  if (u > 1) u -= 1;
  if (u < 1 / 6) return p + (q - p) * 6 * u;
  if (u < 0.5) return q;
  if (u < 2 / 3) return p + (q - p) * (2 / 3 - u) * 6;
  return p;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const sat = clamp01(s);
  const lum = clamp01(l);
  if (sat < 1e-6) return [lum, lum, lum];

  const hue = (((h % 360) + 360) % 360) / 360;
  const q = lum < 0.5 ? lum * (1 + sat) : lum + sat - lum * sat;
  const p = 2 * lum - q;
  return [
    hueToRgb(p, q, hue + 1 / 3),
    hueToRgb(p, q, hue),
    hueToRgb(p, q, hue - 1 / 3),
  ];
}

function angularDist(a: number, b: number): number {
  const diff = Math.abs(a - b) % 360;
  return diff > 180 ? 360 - diff : diff;
}

function applyCalibration(
  r: number,
  g: number,
  b: number,
  preset: LightroomPresetParams
): [number, number, number] {
  if (
    preset.redHue === 0 &&
    preset.redSat === 0 &&
    preset.greenHue === 0 &&
    preset.greenSat === 0 &&
    preset.blueHue === 0 &&
    preset.blueSat === 0
  ) {
    return [r, g, b];
  }

  // Approximate Lightroom camera primary calibration via smooth 3x3 basis mixing
  const rh = (preset.redHue / 100) * 0.22;
  const gh = (preset.greenHue / 100) * 0.22;
  const bh = (preset.blueHue / 100) * 0.22;

  let rr = 1 - Math.abs(rh) * 0.35;
  let rg = rh > 0 ? rh : 0;
  let rb = rh < 0 ? -rh : 0;

  let gr = gh < 0 ? -gh : 0;
  let gg = 1 - Math.abs(gh) * 0.35;
  let gb = gh > 0 ? gh : 0;

  let br = bh > 0 ? bh : 0;
  let bg = bh < 0 ? -bh : 0;
  let bb = 1 - Math.abs(bh) * 0.35;

  // Normalize rows so neutral grays remain neutral
  const rSum = rr + rg + rb;
  const gSum = gr + gg + gb;
  const bSum = br + bg + bb;
  rr /= rSum;
  rg /= rSum;
  rb /= rSum;
  gr /= gSum;
  gg /= gSum;
  gb /= gSum;
  br /= bSum;
  bg /= bSum;
  bb /= bSum;

  let nr = rr * r + rg * g + rb * b;
  let ng = gr * r + gg * g + gb * b;
  let nb = br * r + bg * g + bb * b;

  const avg = (nr + ng + nb) / 3;
  const rs = 1 + (preset.redSat / 100) * 0.35;
  const gs = 1 + (preset.greenSat / 100) * 0.35;
  const bs = 1 + (preset.blueSat / 100) * 0.35;
  const [h] = rgbToHsl(nr, ng, nb);
  const wR = Math.max(0, 1 - angularDist(h, 0) / 70);
  const wG = Math.max(0, 1 - angularDist(h, 120) / 80);
  const wB = Math.max(0, 1 - angularDist(h, 240) / 80);
  const satMult = Math.max(0.2, 1 + (rs - 1) * wR + (gs - 1) * wG + (bs - 1) * wB);

  nr = avg + (nr - avg) * satMult;
  ng = avg + (ng - avg) * satMult;
  nb = avg + (nb - avg) * satMult;

  return [clamp01(nr), clamp01(ng), clamp01(nb)];
}

function applyToneShift(x: number, preset: LightroomPresetParams): number {
  let y = x;

  // Blacks / Whites endpoint shaping
  const blackLift = (preset.blacks / 100) * 0.14;
  const whitePush = (preset.whites / 100) * 0.12;
  y = y + blackLift * Math.pow(1 - y, 2.2) + whitePush * Math.pow(y, 2.2);

  // Shadows / Highlights localized recovery (tapers cleanly at 0 and 1 endpoints)
  const shadowMask =
    smoothstep(0.0, 0.14, y) * Math.pow(1 - smoothstep(0.05, 0.58, y), 1.3);
  const highlightMask =
    (1 - smoothstep(0.86, 1.0, y)) * Math.pow(smoothstep(0.42, 0.95, y), 1.3);
  y += (preset.shadows / 100) * 0.22 * shadowMask;
  y += (preset.highlights / 100) * 0.18 * highlightMask;

  // Mild dehaze approximation via mid-low contrast push
  if (preset.dehaze !== 0) {
    const dh = (preset.dehaze / 100) * 0.18;
    y = y + dh * (y - 0.5) * (1 - Math.abs(2 * y - 1) * 0.4);
  }

  // Contrast S-curve
  if (preset.contrast !== 0) {
    const c = (preset.contrast / 100) * 0.55;
    const s = y * y * (3 - 2 * y);
    y = y + c * (s - y);
  }

  // Parametric curve zones
  const [s1, s2, s3] = preset.parametricSplits.map((v) => v / 100);
  const pShad = Math.pow(1 - smoothstep(0, s1 + 0.18, y), 1.5);
  const pDark = Math.exp(-Math.pow((y - s1) / 0.18, 2));
  const pLight = Math.exp(-Math.pow((y - s3) / 0.18, 2));
  const pHigh = Math.pow(smoothstep(s2, 1, y), 1.5);

  y += (preset.parametricShadows / 100) * 0.1 * pShad;
  y += (preset.parametricDarks / 100) * 0.09 * pDark;
  y += (preset.parametricLights / 100) * 0.09 * pLight;
  y += (preset.parametricHighlights / 100) * 0.1 * pHigh;

  return clamp01(y);
}

/**
 * Deterministic Lightroom PV2012 pixel transform mapping sRGB [0..1] -> sRGB [0..1].
 */
export function transformPixelByPreset(
  rIn: number,
  gIn: number,
  bIn: number,
  preset: LightroomPresetParams
): [number, number, number] {
  // 1. Linear White Balance (incremental Temp/Tint) + Exposure
  const evGain = Math.pow(2, preset.exposure);
  const tempShift = (preset.temperature / 100) * 0.24;
  const tintShift = (preset.tint / 100) * 0.14;

  let lr = srgbToLinear(clamp01(rIn)) * evGain * (1 + tempShift + tintShift * 0.35);
  let lg = srgbToLinear(clamp01(gIn)) * evGain * (1 - tintShift * 0.7);
  let lb = srgbToLinear(clamp01(bIn)) * evGain * (1 - tempShift + tintShift * 0.35);

  let r = linearToSrgb(lr);
  let g = linearToSrgb(lg);
  let b = linearToSrgb(lb);

  // 2. Luminance-preserving basic tone + parametric curve
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const targetLum = applyToneShift(lum, preset);
  const deltaLum = targetLum - lum;
  if (lum > 1e-4) {
    const ratio = targetLum / lum;
    const blend = 0.55;
    r = clamp01(r * (1 + (ratio - 1) * blend) + deltaLum * (1 - blend));
    g = clamp01(g * (1 + (ratio - 1) * blend) + deltaLum * (1 - blend));
    b = clamp01(b * (1 + (ratio - 1) * blend) + deltaLum * (1 - blend));
  } else {
    r = targetLum;
    g = targetLum;
    b = targetLum;
  }

  // 3. Per-channel curves then master RGB curve (preserves master lifted black point)
  r = evaluateMonotoneCurve(preset.curveRed, r);
  g = evaluateMonotoneCurve(preset.curveGreen, g);
  b = evaluateMonotoneCurve(preset.curveBlue, b);

  r = evaluateMonotoneCurve(preset.curveRgb, r);
  g = evaluateMonotoneCurve(preset.curveRgb, g);
  b = evaluateMonotoneCurve(preset.curveRgb, b);

  // 4. Camera calibration primaries
  [r, g, b] = applyCalibration(r, g, b, preset);

  // 5. 8-band smooth HSL Color Mixer + Vibrance + Saturation
  let [h, s, l] = rgbToHsl(r, g, b);
  if (s > 0.005) {
    let hueDelta = 0;
    let satDelta = 0;
    let lumDelta = 0;
    let weightSum = 0;

    for (let i = 0; i < HSL_CENTERS.length; i += 1) {
      const dist = angularDist(h, HSL_CENTERS[i]);
      const radius = 50;
      if (dist < radius) {
        const w = Math.pow(Math.cos((dist / radius) * (Math.PI * 0.5)), 2);
        hueDelta += preset.hslHue[i] * w;
        satDelta += preset.hslSat[i] * w;
        lumDelta += preset.hslLum[i] * w;
        weightSum += w;
      }
    }

    if (weightSum > 1e-4) {
      const norm = Math.max(1, weightSum);
      const bandStrength = smoothstep(0.02, 0.2, s);
      h = (h + (hueDelta / norm) * 0.28 * bandStrength + 360) % 360;
      s = clamp01(s * (1 + ((satDelta / norm) / 100) * 0.72));
      l = clamp01(l + ((lumDelta / norm) / 100) * 0.16 * bandStrength);
    }
  }

  // Vibrance boosts muted colors more than already-saturated tones
  if (preset.vibrance !== 0) {
    const vib = (preset.vibrance / 100) * 0.65;
    s = clamp01(s + vib * s * (1 - s));
  }

  if (preset.saturation !== 0) {
    s = clamp01(s * (1 + preset.saturation / 100));
  }

  [r, g, b] = hslToRgb(h, s, l);

  // 6. Split Toning / Color Grading
  if (preset.shadowSat > 0 || preset.highlightSat > 0) {
    const finalLum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const pivot = clamp01(0.5 - (preset.balance / 100) * 0.35);
    const shWeight =
      (1 - smoothstep(0.0, pivot + 0.22, finalLum)) *
      (preset.shadowSat / 100) *
      0.28;
    const hiWeight =
      smoothstep(Math.max(0, pivot - 0.22), 1.0, finalLum) *
      (preset.highlightSat / 100) *
      0.28;

    if (shWeight > 0) {
      const [sr, sg, sb] = hslToRgb(preset.shadowHue, 1, 0.5);
      r = r + (sr - 0.5) * shWeight * 1.6;
      g = g + (sg - 0.5) * shWeight * 1.6;
      b = b + (sb - 0.5) * shWeight * 1.6;
    }

    if (hiWeight > 0) {
      const [hr, hg, hb] = hslToRgb(preset.highlightHue, 1, 0.5);
      r = r + (hr - 0.5) * hiWeight * 1.6;
      g = g + (hg - 0.5) * hiWeight * 1.6;
      b = b + (hb - 0.5) * hiWeight * 1.6;
    }
  }

  return [clamp01(r), clamp01(g), clamp01(b)];
}

const lutCache = new Map<string, BakedLut3D>();

/**
 * Memoized 17×17×17 RGBA 3D LUT laid out as a 289×17 2D strip (row=g, col=b*size+r).
 */
export function bakePresetLut(
  filterId: Exclude<DispocamFilterId, "none">,
  size = 17
): BakedLut3D {
  const key = `${filterId}:${size}`;
  const cached = lutCache.get(key);
  if (cached) return cached;

  const preset = DISPOCAM_PRESETS[filterId];
  const width = size * size;
  const height = size;
  const data = new Uint8Array(width * height * 4);
  const denom = Math.max(1, size - 1);

  for (let bIdx = 0; bIdx < size; bIdx += 1) {
    const b = bIdx / denom;
    for (let gIdx = 0; gIdx < size; gIdx += 1) {
      const g = gIdx / denom;
      for (let rIdx = 0; rIdx < size; rIdx += 1) {
        const r = rIdx / denom;
        const [or, og, ob] = transformPixelByPreset(r, g, b, preset);
        const col = bIdx * size + rIdx;
        const offset = (gIdx * width + col) * 4;
        data[offset] = Math.round(or * 255);
        data[offset + 1] = Math.round(og * 255);
        data[offset + 2] = Math.round(ob * 255);
        data[offset + 3] = 255;
      }
    }
  }

  const lut: BakedLut3D = { size, width, height, data };
  lutCache.set(key, lut);
  return lut;
}

function fetchLutNode(
  lut: BakedLut3D,
  rIdx: number,
  gIdx: number,
  bIdx: number
): [number, number, number] {
  const col = bIdx * lut.size + rIdx;
  const offset = (gIdx * lut.width + col) * 4;
  return [
    lut.data[offset] / 255,
    lut.data[offset + 1] / 255,
    lut.data[offset + 2] / 255,
  ];
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Smooth trilinear lookup into a baked 289×17 3D LUT strip.
 */
export function sampleLutTrilinear(
  lut: BakedLut3D,
  r: number,
  g: number,
  b: number
): [number, number, number] {
  const maxIdx = lut.size - 1;
  const rf = clamp01(r) * maxIdx;
  const gf = clamp01(g) * maxIdx;
  const bf = clamp01(b) * maxIdx;

  const r0 = Math.floor(rf);
  const g0 = Math.floor(gf);
  const b0 = Math.floor(bf);
  const r1 = Math.min(maxIdx, r0 + 1);
  const g1 = Math.min(maxIdx, g0 + 1);
  const b1 = Math.min(maxIdx, b0 + 1);

  const tr = rf - r0;
  const tg = gf - g0;
  const tb = bf - b0;

  const c000 = fetchLutNode(lut, r0, g0, b0);
  const c100 = fetchLutNode(lut, r1, g0, b0);
  const c010 = fetchLutNode(lut, r0, g1, b0);
  const c110 = fetchLutNode(lut, r1, g1, b0);
  const c001 = fetchLutNode(lut, r0, g0, b1);
  const c101 = fetchLutNode(lut, r1, g0, b1);
  const c011 = fetchLutNode(lut, r0, g1, b1);
  const c111 = fetchLutNode(lut, r1, g1, b1);

  const out: [number, number, number] = [0, 0, 0];
  for (let ch = 0; ch < 3; ch += 1) {
    const c00 = lerp(c000[ch], c100[ch], tr);
    const c10 = lerp(c010[ch], c110[ch], tr);
    const c01 = lerp(c001[ch], c101[ch], tr);
    const c11 = lerp(c011[ch], c111[ch], tr);
    const c0 = lerp(c00, c10, tg);
    const c1 = lerp(c01, c11, tg);
    out[ch] = lerp(c0, c1, tb);
  }
  return out;
}

function hash2d(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Pure 2D Canvas CPU fallback applying trilinear 3D LUT + Post-Crop Vignette + Film Grain.
 */
export function applyFilterToImageData(
  imageData: ImageData,
  filterId: DispocamFilterId,
  seed = 1
): void {
  if (filterId === "none") return;

  const preset = DISPOCAM_PRESETS[filterId];
  const lut = bakePresetLut(filterId, 17);
  const { data, width, height } = imageData;

  const vigAmount = preset.vignette.amount / 100;
  const vigMid = Math.max(0.15, (preset.vignette.midpoint / 100) * 0.95);
  const vigFeather = Math.max(0.18, (preset.vignette.feather / 100) * 0.85);

  const grainAmount = (preset.grain.amount / 100) * 0.16;
  const grainScale = 1 + (preset.grain.size / 100) * 1.4;
  const roughness = preset.grain.roughness / 100;

  for (let y = 0; y < height; y += 1) {
    const ny = height > 1 ? y / (height - 1) - 0.5 : 0;
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      let [r, g, b] = sampleLutTrilinear(
        lut,
        data[idx] / 255,
        data[idx + 1] / 255,
        data[idx + 2] / 255
      );

      if (vigAmount !== 0) {
        const nx = width > 1 ? x / (width - 1) - 0.5 : 0;
        const dist = Math.sqrt(nx * nx + ny * ny) * 1.4142135;
        const mask = smoothstep(vigMid - vigFeather * 0.5, vigMid + vigFeather * 0.5, dist);
        const factor = Math.max(0.15, 1 + vigAmount * mask * 1.15);
        r *= factor;
        g *= factor;
        b *= factor;
      }

      if (grainAmount > 0) {
        const gx = Math.floor(x / grainScale);
        const gy = Math.floor(y / grainScale);
        const fine = hash2d(x, y, seed) - 0.5;
        const coarse = hash2d(gx, gy, seed + 13.7) - 0.5;
        const noise = lerp(coarse, fine, 0.35 + roughness * 0.5);
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        const lumWeight = 0.55 + 0.45 * (1 - Math.abs(lum * 2 - 1));
        const delta = noise * grainAmount * lumWeight;
        r += delta;
        g += delta;
        b += delta;
      }

      data[idx] = Math.round(clamp01(r) * 255);
      data[idx + 1] = Math.round(clamp01(g) * 255);
      data[idx + 2] = Math.round(clamp01(b) * 255);
    }
  }
}
