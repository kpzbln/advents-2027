const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const sharp = require("sharp");
const test = require("node:test");
const { optimizeImages } = require("../scripts/optimize-images.cjs");

async function fixture(t) {
  const base = path.resolve(".tools", "image-tests");
  await fs.mkdir(base, { recursive: true });
  const root = await fs.mkdtemp(path.join(base, "case-"));
  t.after(async () => {
    assert.equal(path.dirname(root), base);
    await fs.rm(root, { recursive: true, force: true });
  });
  await fs.mkdir(path.join(root, "img", "products"), { recursive: true });
  await fs.writeFile(path.join(root, "index.html"), '<img src="img/products/photo.webp">');
  return root;
}
const exists = file => fs.access(file).then(() => true, () => false);

test("PNG replacements preserve transparency, archive both originals, and do not recompress on rerun", async t => {
  const root = await fixture(t);
  const source = path.join(root, "img/products/photo.png");
  const target = path.join(root, "img/products/photo.webp");
  const original = await sharp({ create: { width: 1200, height: 600, channels: 4, background: { r: 210, g: 25, b: 10, alpha: 0.5 } } }).png().toBuffer();
  const old = await sharp({ create: { width: 20, height: 20, channels: 3, background: "blue" } }).webp().toBuffer();
  await fs.writeFile(source, original);
  await fs.writeFile(target, old);
  const result = await optimizeImages(root);
  const meta = await sharp(await fs.readFile(target)).metadata();
  assert.equal(meta.format, "webp");
  assert.equal(meta.width, 768);
  assert.equal(meta.height, 384);
  assert.equal(meta.hasAlpha, true);
  assert.equal(await exists(source), false);
  assert.deepEqual(await fs.readFile(path.join(result.backup, "img/products/photo.png")), original);
  assert.deepEqual(await fs.readFile(path.join(result.backup, "img/products/photo.webp")), old);
  const first = await fs.readFile(target);
  assert.equal((await optimizeImages(root)).backup, null);
  assert.deepEqual(await fs.readFile(target), first);
});

test("QR conversion preserves all pixels and native resolution; rotated JPEGs respect orientation", async t => {
  const root = await fixture(t);
  await fs.mkdir(path.join(root, "img/qr"));
  const pixels = Buffer.alloc(1200 * 1200 * 3, 255);
  pixels.fill(0, 0, 1200 * 3 * 20);
  const qr = await sharp(pixels, { raw: { width: 1200, height: 1200, channels: 3 } }).png().toBuffer();
  await fs.writeFile(path.join(root, "img/qr/code.png"), qr);
  await sharp({ create: { width: 1200, height: 600, channels: 3, background: "red" } })
    .withMetadata({ orientation: 6 }).jpeg().toFile(path.join(root, "img/products/portrait.jpg"));
  await optimizeImages(root);
  const decoded = await sharp(await fs.readFile(path.join(root, "img/qr/code.webp"))).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.equal(decoded.info.width, 1200);
  assert.equal(decoded.info.height, 1200);
  assert.deepEqual(decoded.data, pixels);
  const portrait = await sharp(await fs.readFile(path.join(root, "img/products/portrait.webp"))).metadata();
  assert.equal(portrait.width, 384);
  assert.equal(portrait.height, 768);
});

test("touch icons remain PNG at 180px; only unused backup images leave the release folder", async t => {
  const root = await fixture(t);
  await fs.mkdir(path.join(root, "img/pwa"));
  const icon = await sharp({ create: { width: 512, height: 512, channels: 4, background: "green" } }).webp().toBuffer();
  await fs.writeFile(path.join(root, "img/pwa/apple-touch-icon.webp"), icon);
  await fs.writeFile(path.join(root, "img/products/old-unused.webp"), icon);
  await fs.writeFile(path.join(root, "img/products/old-used.webp"), icon);
  await fs.appendFile(path.join(root, "index.html"), '<img src="img/products/old-used.webp">');
  const result = await optimizeImages(root);
  const meta = await sharp(await fs.readFile(path.join(root, "img/pwa/apple-touch-icon.png"))).metadata();
  assert.equal(meta.format, "png");
  assert.equal(meta.width, 180);
  assert.equal(meta.height, 180);
  assert.equal(await exists(path.join(root, "img/pwa/apple-touch-icon.webp")), false);
  assert.equal(await exists(path.join(root, "img/products/old-unused.webp")), false);
  assert.equal(await exists(path.join(root, "img/products/old-used.webp")), true);
  assert.deepEqual(await fs.readFile(path.join(result.backup, "img/products/old-unused.webp")), icon);
});

test("a bad source cannot remove originals or overwrite existing WebP files", async t => {
  const root = await fixture(t);
  const original = await sharp({ create: { width: 40, height: 40, channels: 3, background: "red" } }).png().toBuffer();
  const old = Buffer.from("keep this existing file");
  await fs.writeFile(path.join(root, "img/products/photo.png"), original);
  await fs.writeFile(path.join(root, "img/products/photo.webp"), old);
  await fs.writeFile(path.join(root, "img/products/broken.png"), "not an image");
  await assert.rejects(optimizeImages(root));
  assert.deepEqual(await fs.readFile(path.join(root, "img/products/photo.png")), original);
  assert.deepEqual(await fs.readFile(path.join(root, "img/products/photo.webp")), old);
  assert.equal(await exists(path.join(root, ".tools/image-originals")), false);
});
