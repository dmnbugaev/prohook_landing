/**
 * Визуальная и a11y-проверка статической сборки лендинга:
 * скриншоты на трёх разрешениях, сбор консоли/ошибок, axe-аудит.
 *
 * Запуск (Playwright и браузеры — из основного сайта):
 *   node tests/visual-check.mjs [--base http://127.0.0.1:4173]
 * Скриншоты: test-artifacts/<viewport>.png
 */
import pkg from "../../ProHook_WebSite/node_modules/@playwright/test/index.js";
const { chromium } = pkg;
import AxeBuilder from "../../ProHook_WebSite/node_modules/@axe-core/playwright/dist/index.js";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const base =
  process.argv.includes("--base")
    ? process.argv[process.argv.indexOf("--base") + 1]
    : "http://127.0.0.1:4173";

const viewports = [
  { name: "mobile-390", width: 390, height: 844 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "desktop-1440", width: 1440, height: 900 },
];

await mkdir(path.join(root, "test-artifacts"), { recursive: true });

const browser = await chromium.launch();
const report = { base, viewports: [], axe: null, console: [], pageErrors: [] };

for (const vp of viewports) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning") {
      report.console.push({ viewport: vp.name, type: msg.type(), text: msg.text() });
    }
  });
  page.on("pageerror", (err) =>
    report.pageErrors.push({ viewport: vp.name, text: String(err) }),
  );

  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(1200); // завершение анимаций входа
  await page.screenshot({
    path: path.join(root, "test-artifacts", `${vp.name}.png`),
    fullPage: true,
  });
  report.viewports.push({
    name: vp.name,
    title: await page.title(),
    h1: await page.locator("h1").first().textContent(),
    links: await page.locator("nav a.link").evaluateAll((els) =>
      els.map((el) => ({
        text: el.querySelector(".link__title")?.textContent?.trim(),
        href: el.getAttribute("href"),
        target: el.getAttribute("target"),
        rel: el.getAttribute("rel"),
      })),
    ),
  });
  await context.close();
}

// Axe-аудит на десктопном вьюпорте.
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
});
const page = await context.newPage();
await page.goto(base + "/", { waitUntil: "networkidle" });
// Ждём завершения каскадных анимаций входа (последний шаг 80ms*9 + 600ms).
await page.waitForTimeout(1600);
const axe = await new AxeBuilder({ page }).withTags([
  "wcag2a",
  "wcag2aa",
  "wcag21aa",
]).analyze();
report.axe = {
  violations: axe.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    nodes: v.nodes.map((n) => n.target.join(" ")),
    summary: v.help,
  })),
  passes: axe.passes.length,
};
await context.close();
await browser.close();

await writeFile(
  path.join(root, "test-artifacts", "report.json"),
  JSON.stringify(report, null, 2),
);
console.log(JSON.stringify(report, null, 2));
