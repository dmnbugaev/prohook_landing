/**
 * Одноразовая генерация public/og-image.png (1200×630) в фирменном
 * стиле: светлая подложка, жёлтый круг и чёрная метка «ПроХук» —
 * та же композиция, что в hero-арте основного сайта.
 *
 * Запуск (sharp берётся из node_modules основного сайта):
 *   node scripts/gen-og-image.mjs
 */
import sharp from "../../ProHook_WebSite/node_modules/sharp/dist/index.cjs";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const svg = `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#f5f5f5"/>
  <circle cx="600" cy="268" r="200" fill="#fffe00"/>
  <text x="600" y="560" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="64" letter-spacing="-2" fill="#000000">ПроХук</text>
  <text x="600" y="604" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="26" fill="#595959">официальные ресурсы сети · прохук.рф</text>
</svg>`;

const markSource = await readFile(
  path.join(root, "public/brand/mark.webp"),
);
// Исходник 160×160 — масштабируем до 300×300 (центр композиции 600, 268).
const mark = await sharp(markSource).resize(300, 300).png().toBuffer();

const png = await sharp(Buffer.from(svg))
  .composite([{ input: mark, top: 118, left: 450 }])
  .png()
  .toBuffer();

await writeFile(path.join(root, "public/og-image.png"), png);
console.log("og-image.png готов:", (png.length / 1024).toFixed(1), "KiB");
