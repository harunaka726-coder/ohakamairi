// Generates PWA icons from store/icon2.png. Run: node scripts/make-icons.mjs
import sharp from "sharp";

const SRC = "store/icon2.png";
const OUT = "public/icons";

const { data } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const bg = { r: data[0], g: data[1], b: data[2], alpha: 1 };
console.log("background", bg);

const square = (size) =>
  sharp(SRC).resize(size, size, { kernel: "lanczos3" }).flatten({ background: bg });

await square(512).png().toFile(`${OUT}/icon-512.png`);
await square(192).png().toFile(`${OUT}/icon-192.png`);
await square(180).png().toFile(`${OUT}/apple-touch-icon.png`);
await square(32).png().toFile(`${OUT}/favicon-32.png`);

// Maskable: keep the artwork inside the 80% safe zone, padding with stretched edges.
const inner = await square(410).png().toBuffer();
await sharp(inner)
  .extend({ top: 51, bottom: 51, left: 51, right: 51, extendWith: "copy" })
  .blur(0.3)
  .png()
  .toFile(`${OUT}/maskable-512.png`);

console.log("done");
