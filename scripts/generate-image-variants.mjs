import { readdir, stat } from "fs/promises";
import path from "path";
import sharp from "sharp";

const ROOT = path.join(process.cwd(), "images");
const WIDTHS = [480, 960, 1440];
const DIRS = ["WORKS", "logo", "ABOUT"];

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else files.push(full);
  }
  return files;
}

function variantFile(file, width) {
  const ext = path.extname(file);
  return `${file.slice(0, -ext.length)}-w${width}${ext}`;
}

async function main() {
  let created = 0;
  let skipped = 0;
  for (const folder of DIRS) {
    const dir = path.join(ROOT, folder);
    let files = [];
    try {
      files = await walk(dir);
    } catch {
      continue;
    }
    for (const file of files) {
      const ext = path.extname(file).toLowerCase();
      if (![".webp", ".jpg", ".jpeg", ".png"].includes(ext)) continue;
      if (/-w\d+\./i.test(file)) continue;
      const image = sharp(file, { failOn: "none" });
      const meta = await image.metadata();
      if (!meta.width) continue;
      for (const width of WIDTHS) {
        if (meta.width <= width) {
          skipped += 1;
          continue;
        }
        const out = variantFile(file, width);
        try {
          const existing = await stat(out);
          if (existing.isFile()) {
            skipped += 1;
            continue;
          }
        } catch {
          /* create */
        }
        await sharp(file, { failOn: "none" })
          .resize({ width, withoutEnlargement: true })
          .toFile(out);
        created += 1;
      }
    }
  }
  console.log(`variants created=${created} skipped=${skipped}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
