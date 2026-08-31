// Optimizes source art from /IMG into /public/img.
// - SVG placeholders are copied through as-is.
// - Raster sources are resized + converted per TARGETS below (requires sharp).
// - NEVER upscales: output width is capped at the source width.
// - NEVER blocks the build: missing sharp or missing sources only warn.
import { existsSync } from "node:fs";
import { mkdir, readdir, copyFile } from "node:fs/promises";
import path from "node:path";

const SRC = "IMG";
const OUT = path.join("public", "img");

// Display-driven targets (width = largest real rendering, ~2x for retina).
const TARGETS = {
  "probe-main.png": { width: 1200, format: "webp", quality: 82 },
  "antenna-night.png": { width: 1536, format: "webp", quality: 72 },
  "control-room.png": { width: 1600, format: "webp", quality: 80 },
  "last-operator.png": { width: 1600, format: "webp", quality: 80 },
  "signal-states.png": { width: 1600, format: "webp", quality: 82 },
  "trajectory.png": { width: 1200, format: "webp", quality: 82 },
  "probe-close.png": { width: 1200, format: "webp", quality: 82 },
  "antenna-day.png": { width: 1200, format: "webp", quality: 80 },
  "punch-tape.png": { width: 1600, format: "webp", quality: 80 },
  "starfield.png": { width: 1600, format: "webp", quality: 78 },
  // og:image — scrapers still choke on webp, ship jpeg
  "og-social.png": { width: 1200, format: "jpeg", quality: 85 },
};

if (!existsSync(SRC)) {
  console.warn(`[images] ${SRC}/ not found — skipping image pipeline`);
  process.exit(0);
}

await mkdir(OUT, { recursive: true });
const files = await readdir(SRC);

// 1) SVG placeholders: straight copy
for (const f of files.filter((f) => f.endsWith(".svg"))) {
  await copyFile(path.join(SRC, f), path.join(OUT, f));
  console.log(`[images] copied ${f}`);
}

// 2) Raster sources: sharp pipeline (optional dependency)
const rasters = files.filter((f) => /\.(png|jpe?g)$/i.test(f));
if (rasters.length > 0) {
  let sharp;
  try {
    sharp = (await import("sharp")).default;
  } catch {
    console.warn(
      `[images] sharp not installed — SKIPPED raster optimization for: ${rasters.join(", ")}\n` +
        `[images] run "npm i -D sharp" to enable webp output`,
    );
    process.exit(0);
  }

  for (const f of rasters) {
    const target = TARGETS[f];
    if (!target) {
      console.warn(`[images] ${f} has no target config — skipped`);
      continue;
    }
    const img = sharp(path.join(SRC, f));
    const meta = await img.metadata();
    // hard rule: never upscale
    const width = Math.min(target.width, meta.width ?? target.width);
    if (width < target.width) {
      console.warn(
        `[images] ${f}: source ${meta.width}px < target ${target.width}px — output capped at ${width}px (no upscale)`,
      );
    }
    const ext = target.format === "jpeg" ? "jpg" : target.format;
    const outFile = path.join(OUT, f.replace(/\.(png|jpe?g)$/i, `.${ext}`));
    await img
      .resize({ width, withoutEnlargement: true })
      .toFormat(target.format, { quality: target.quality })
      .toFile(outFile);
    console.log(`[images] ${f} -> ${path.basename(outFile)} @${width}px`);
  }
}
