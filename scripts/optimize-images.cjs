const fs = require("node:fs/promises");
const path = require("node:path");
const sharp = require("sharp");
const root = path.resolve(__dirname, "..");

async function walk(dir) {
  const files = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(file));
    else files.push(file);
  }
  return files;
}

async function main() {
  let before = 0, after = 0, resized = 0;
  for (const file of await walk(path.join(root, "img"))) {
    if (!file.endsWith(".webp")) continue;
    const original = await fs.readFile(file);
    before += original.length;
    const meta = await sharp(original).metadata();
    const maxSize = /[\\/](gifts|products)[\\/]/.test(file) ? 768 : 1080;
    // Leave already optimized assets untouched on subsequent runs.
    if (!/[\\/]qr[\\/]/.test(file) && (meta.width > maxSize || meta.height > maxSize)) {
      const output = await sharp(original).resize({ width: maxSize, height: maxSize, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 90, alphaQuality: 100, effort: 6 }).toBuffer();
      if (output.length < original.length) { await fs.writeFile(file, output); resized++; }
    }
    after += (await fs.stat(file)).size;
  }
  console.log(`Advent images: ${resized} resized; ${(before / 1048576).toFixed(2)} → ${(after / 1048576).toFixed(2)} MiB.`);
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
