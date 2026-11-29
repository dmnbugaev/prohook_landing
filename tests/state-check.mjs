/**
 * Проверка интерактивных состояний: hover на карточке, фокус с
 * клавиатуры, prefers-reduced-motion. Скриншоты: test-artifacts/state-*.png
 *
 * Запуск: node tests/state-check.mjs [--base http://127.0.0.1:4173]
 */
import pkg from "../../ProHook_WebSite/node_modules/@playwright/test/index.js";
const { chromium } = pkg;
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const base = process.argv.includes("--base")
  ? process.argv[process.argv.indexOf("--base") + 1]
  : "http://127.0.0.1:4173";

await mkdir(path.join(root, "test-artifacts"), { recursive: true });
const browser = await chromium.launch();
const out = {};

// 1. Hover на вторичной карточке (Telegram).
const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
});
const page = await context.newPage();
await page.goto(base + "/", { waitUntil: "networkidle" });
await page.waitForTimeout(1600);
await page.locator("nav a.link").nth(1).hover();
await page.waitForTimeout(300);
await page.screenshot({
  path: path.join(root, "test-artifacts", "state-hover.png"),
  clip: { x: 380, y: 180, width: 520, height: 560 },
});

// 2. Клавиатурный фокус: 4 Tab — третья карточка, скриншот фокуса.
await page.keyboard.press("Escape");
for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
const focused = await page.evaluate(() => {
  const el = document.activeElement;
  return {
    tag: el?.tagName,
    text: el?.textContent?.slice(0, 40),
    hasOutline: getComputedStyle(el).outlineStyle !== "none",
  };
});
out.focus = focused;
await page.screenshot({
  path: path.join(root, "test-artifacts", "state-focus.png"),
  clip: { x: 380, y: 180, width: 520, height: 560 },
});

// 3. Таб-порядок: порядок фокусируемых элементов.
await page.keyboard.press("Escape");
out.tabOrder = await page.evaluate(() => {
  const els = [
    ...document.querySelectorAll(
      'a[href], button, [tabindex]:not([tabindex="-1"])',
    ),
  ];
  return els.map((el) => el.textContent?.trim().slice(0, 30) ?? el.tagName);
});
await context.close();

// 4. prefers-reduced-motion: элементы видимы сразу, без анимации.
const contextRm = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  reducedMotion: "reduce",
});
const pageRm = await contextRm.newPage();
await pageRm.goto(base + "/", { waitUntil: "domcontentloaded" });
out.reducedMotion = await pageRm.evaluate(() => {
  const el = document.querySelector(".landing__title");
  const style = getComputedStyle(el);
  return {
    opacity: style.opacity,
    animationName: style.animationName,
    transform: style.transform,
  };
});
await pageRm.screenshot({
  path: path.join(root, "test-artifacts", "state-reduced-motion.png"),
  fullPage: true,
});
await contextRm.close();

await browser.close();
console.log(JSON.stringify(out, null, 2));
