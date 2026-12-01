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

async function optimizeImages(projectRoot = root) {
  const imageRoot = path.join(projectRoot, "img");
  const files = await walk(imageRoot);
  const runtimeFiles = (await fs.readdir(projectRoot))
    .filter(file => /\.(html|css|js|webmanifest)$/.test(file) && file !== "offline-assets.js");
  const runtime = (await Promise.all(runtimeFiles.map(file => fs.readFile(path.join(projectRoot, file), "utf8")))).join("\n");
  const outputs = new Map();
  const originals = new Map();
  const remove = new Set();
  const exists = file => fs.access(file).then(() => true, () => false);
  let converted = 0, resized = 0;

  async function plan(source, target, data) {
    if (outputs.has(target)) throw new Error("Multiple source images have the same WebP name: " + target);
    originals.set(source, await fs.readFile(source));
    if (await exists(target)) originals.set(target, await fs.readFile(target));
    outputs.set(target, data);
    if (source !== target) remove.add(source);
  }

  // Backup names are authoring files, not website resources. Keep referenced files.
  for (const file of files) {
    if (/^(orig_|old[-_])/i.test(path.basename(file)) && !runtime.includes(path.basename(file))) {
      originals.set(file, await fs.readFile(file));
      remove.add(file);
    }
  }

  // iOS needs a PNG touch icon even when its replacement was exported as WebP.
  const touchPng = path.join(imageRoot, "pwa", "apple-touch-icon.png");
  const touchWebp = path.join(imageRoot, "pwa", "apple-touch-icon.webp");
  const touchSources = files.filter(file => file === touchPng || file === touchWebp);
  if (touchSources.length) {
    const dated = await Promise.all(touchSources.map(async file => ({ file, time: (await fs.stat(file)).mtimeMs })));
    dated.sort((a, b) => b.time - a.time);
    const source = dated[0].file;
    const original = await fs.readFile(source);
    const meta = await sharp(original).metadata();
    if (source !== touchPng || meta.width !== 180 || meta.height !== 180 || meta.orientation > 1) {
      await plan(source, touchPng, await sharp(original).rotate()
        .resize(180, 180, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png({ compressionLevel: 9 }).toBuffer());
      resized++;
    }
    if (touchSources.includes(touchWebp) && !runtime.includes("apple-touch-icon.webp")) {
      originals.set(touchWebp, await fs.readFile(touchWebp));
      remove.add(touchWebp);
    }
  }

  // Convert replacements before inspecting old WebP files with the same names.
  const candidates = files.filter(file => /\.(png|jpe?g|webp)$/i.test(file) &&
    !remove.has(file) && !touchSources.includes(file));
  candidates.sort((a, b) => Number(/\.webp$/i.test(a)) - Number(/\.webp$/i.test(b)));
  for (const file of candidates) {
    if (outputs.has(file)) continue;
    const webp = /\.webp$/i.test(file);
    const original = await fs.readFile(file);
    const meta = await sharp(original).metadata();
    const parts = path.relative(imageRoot, file).split(path.sep);
    const qr = parts.includes("qr");
    const iconSize = parts[0] === "pwa" && path.basename(file).match(/^icon-(192|512)\./)?.[1];
    const maxSize = iconSize ? Number(iconSize) : parts.some(part => part === "gifts" || part === "products") ? 768 : 1080;
    if (webp && (qr || (meta.width <= maxSize && meta.height <= maxSize))) continue;
    let image = sharp(original).rotate();
    if (!qr) image = image.resize({ width: maxSize, height: maxSize, fit: iconSize ? "contain" : "inside", withoutEnlargement: !iconSize });
    const output = await image.webp(qr ? { lossless: true, effort: 6 } : { quality: 90, alphaQuality: 100, effort: 6 }).toBuffer();
    if (webp && output.length >= original.length) continue;
    await plan(file, webp ? file : file.replace(/\.(png|jpe?g)$/i, ".webp"), output);
    if (webp) resized++;
    else converted++;
  }

  // Nothing is removed or overwritten until every source has decoded successfully.
  let backup = null;
  if (originals.size) {
    const backupRoot = path.join(projectRoot, ".tools", "image-originals");
    await fs.mkdir(backupRoot, { recursive: true });
    backup = await fs.mkdtemp(path.join(backupRoot, "run-"));
    for (const [file, data] of originals) {
      const target = path.join(backup, path.relative(projectRoot, file));
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.writeFile(target, data);
    }
    for (const [file, data] of outputs) await fs.writeFile(file, data);
    for (const file of remove) await fs.unlink(file);
  }
  return { converted, resized, archived: remove.size, backup };
}

if (require.main === module) {
  optimizeImages().then(result => {
    console.log(`Advent images: ${result.converted} converted, ${result.resized} resized, ${result.archived} sources archived.`);
    if (result.backup) console.log("Originals: " + path.relative(root, result.backup));
  }).catch(error => { console.error(error); process.exitCode = 1; });
}
module.exports = { optimizeImages };
