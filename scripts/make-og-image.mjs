// Placeholder OGP image (1200×630). Run: node scripts/make-og-image.mjs
// Replace public/og-image.png with final artwork whenever it's ready.
import sharp from "sharp";

const W = 1200;
const H = 630;
const icon = await sharp("store/icon2.png")
  .resize(360, 360, { kernel: "lanczos3" })
  .png()
  .toBuffer();

const text = Buffer.from(`
<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" fill="none" stroke="#E5E1D8"/>
  <text x="560" y="270" font-family="Yu Mincho, YuMincho, Noto Serif JP, serif" font-size="56" fill="#2C2C2A" letter-spacing="4">ポケットメモリアル</text>
  <text x="564" y="345" font-family="Yu Mincho, YuMincho, Noto Serif JP, serif" font-size="32" fill="#5C6B57" letter-spacing="4">スマホでできる、静かなお墓参り</text>
  <text x="564" y="400" font-family="Yu Gothic, YuGothic, Noto Sans JP, sans-serif" font-size="24" fill="#8A877F" letter-spacing="3">ログイン不要・端末の中だけで完結</text>
</svg>`);

await sharp({ create: { width: W, height: H, channels: 4, background: "#FAF8F5" } })
  .composite([
    { input: icon, left: 140, top: 135 },
    { input: text, left: 0, top: 0 },
  ])
  .png()
  .toFile("public/og-image.png");

console.log("public/og-image.png written");
