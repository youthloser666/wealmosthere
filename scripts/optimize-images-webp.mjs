import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IMAGES_DIR = path.resolve(__dirname, "../public/images");
const GALLERY_DIR = path.join(IMAGES_DIR, "gallery");

async function exists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const results = [];

  // 1. bg.png -> compact 540x960 repeating parchment tile
  const bgSrc = path.join(IMAGES_DIR, "bg.png");
  const bgDest = path.join(IMAGES_DIR, "bg.webp");
  if (await exists(bgSrc)) {
    const beforeBytes = (await fs.stat(bgSrc)).size;
    await sharp(bgSrc)
      .extract({ left: 0, top: 0, width: 1341, height: 2384 })
      .resize(540, 960)
      .flatten({ background: "#d7cebd" })
      .webp({ quality: 78, effort: 6 })
      .toFile(bgDest);
    const afterBytes = (await fs.stat(bgDest)).size;
    results.push({ name: "bg", beforeBytes, afterBytes });
  }

  // 2. cover-frame.png -> alpha-preserving WebP
  const frameSrc = path.join(IMAGES_DIR, "cover-frame.png");
  const frameDest = path.join(IMAGES_DIR, "cover-frame.webp");
  if (await exists(frameSrc)) {
    const beforeBytes = (await fs.stat(frameSrc)).size;
    await sharp(frameSrc)
      .webp({ quality: 88, alphaQuality: 100, effort: 6 })
      .toFile(frameDest);
    const afterBytes = (await fs.stat(frameDest)).size;
    results.push({ name: "cover-frame", beforeBytes, afterBytes });
  }

  // 3. 9:16 editorial & cover photos
  const editorialFiles = [
    "cover-couple",
    "cover-date-bg",
    "quote-bg",
    "couple-bg",
    "schedule-bg",
    "story-bg",
  ];

  for (const base of editorialFiles) {
    const src = path.join(IMAGES_DIR, `${base}.jpg`);
    const dest = path.join(IMAGES_DIR, `${base}.webp`);
    if (await exists(src)) {
      const beforeBytes = (await fs.stat(src)).size;
      await sharp(src).rotate().webp({ quality: 80, effort: 6 }).toFile(dest);
      const afterBytes = (await fs.stat(dest)).size;
      results.push({ name: base, beforeBytes, afterBytes });
    }
  }

  // 4. Gallery 01..15 -> max width 720px WebP
  for (let i = 1; i <= 15; i++) {
    const num = String(i).padStart(2, "0");
    const src = path.join(GALLERY_DIR, `gallery-${num}.jpg`);
    const dest = path.join(GALLERY_DIR, `gallery-${num}.webp`);
    if (await exists(src)) {
      const beforeBytes = (await fs.stat(src)).size;
      await sharp(src)
        .rotate()
        .resize({ width: 720, withoutEnlargement: true })
        .webp({ quality: 78, effort: 6 })
        .toFile(dest);
      const afterBytes = (await fs.stat(dest)).size;
      results.push({ name: `gallery/gallery-${num}`, beforeBytes, afterBytes });
    }
  }

  let totalBefore = 0;
  let totalAfter = 0;
  for (const row of results) {
    totalBefore += row.beforeBytes;
    totalAfter += row.afterBytes;
    console.log(
      `${row.name}: ${(row.beforeBytes / 1024).toFixed(1)} KB -> ${(
        row.afterBytes / 1024
      ).toFixed(1)} KB`
    );
  }

  const savedPct =
    totalBefore > 0 ? ((1 - totalAfter / totalBefore) * 100).toFixed(1) : "0.0";
  console.log(
    `TOTAL (${results.length} files): ${(totalBefore / 1024 / 1024).toFixed(
      2
    )} MB -> ${(totalAfter / 1024 / 1024).toFixed(2)} MB (-${savedPct}%)`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
