/**
 * Проверка согласия на аналитические cookie и подключения счётчика Метрики
 * к статической сборке лендинга (с утверждениями; при расхождении — не нулевой
 * код выхода).
 *
 * Что проверяется:
 *   1. без решения — баннер показан, счётчик не грузится, cookie нет;
 *   2. «Принять» — cookie согласия, tag.js вставлен один раз, init с нужными
 *      опциями, баннер скрыт;
 *   3. повторный заход с согласием — без баннера, счётчик грузится сразу;
 *   4. отзыв через «Файлы cookie» → «×» — перезагрузка, cookie согласия
 *      «отказ», счётчик не грузится, идентификаторы _ym_* удалены;
 *   5. «×» при первом визите — отказ без загрузки счётчика;
 *   6. без JavaScript — ни баннера, ни счётчика в статическом HTML;
 *   7. консоль без ошибок гидратации; axe (WCAG 2 A/AA) без нарушений.
 *
 * Сеть до mc.yandex.ru перекрывается заглушкой — реальный счётчик не
 * загрязняется. Чтобы счётчик грузился на локальном хосте, сборка должна быть
 * сделана с принудительным режимом:
 *
 *   NUXT_PUBLIC_METRIKA_ENABLED=1 npm run generate
 *   python3 -m http.server 4173 -d .output/public &
 *   node tests/consent-check.mjs [--base http://127.0.0.1:4173]
 *
 * Playwright и axe — из node_modules основного сайта. Скриншоты баннера:
 * test-artifacts/consent-*.png
 */
import assert from "node:assert/strict";
import pkg from "../../ProHook_WebSite/node_modules/@playwright/test/index.js";
const { chromium } = pkg;
import AxeBuilder from "../../ProHook_WebSite/node_modules/@axe-core/playwright/dist/index.js";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const base = process.argv.includes("--base")
  ? process.argv[process.argv.indexOf("--base") + 1]
  : "http://127.0.0.1:4173";

const COUNTER = "113582832";
const TAG_SRC = `https://mc.yandex.ru/metrika/tag.js?id=${COUNTER}`;
const consentCookie = async (context) => {
  const cookie = (await context.cookies()).find(
    (item) => item.name === "prohook-consent",
  );
  if (!cookie) return null;
  return JSON.parse(decodeURIComponent(cookie.value));
};
/** Очередь официального загрузчика: ym.a = [[id, method, ...args], ...]. */
const ymQueue = (page) => page.evaluate(() => window.ym?.a ?? null);
const consentBanner = (page) =>
  page.getByRole("region", { name: "Использование файлов cookie" });

const browser = await chromium.launch();
await mkdir(path.join(root, "test-artifacts"), { recursive: true });
const report = { base, checks: [], console: [] };
let failed = 0;
async function check(name, fn) {
  try {
    const details = await fn();
    report.checks.push({ name, ok: true, ...(details ?? {}) });
    console.log(`✔ ${name}`);
  } catch (error) {
    failed += 1;
    report.checks.push({ name, ok: false, error: String(error).slice(0, 600) });
    console.log(
      `✖ ${name}\n    ${String(error).split("\n").slice(0, 6).join("\n    ")}`,
    );
  }
}

/** Контекст с заглушкой Метрики и сбором консоли. */
async function newContext(options = {}) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    locale: "ru-RU",
    ...options,
  });
  const metrika = { requests: [], stubs: [] };
  await context.route("**://mc.yandex.ru/**", async (route) => {
    metrika.requests.push(route.request().url());
    metrika.stubs.push(route.request().url());
    await route.fulfill({
      status: 200,
      contentType: "application/javascript",
      body: "/* stub: real counter is never reached */",
    });
  });
  const watch = (page) => {
    page.on("console", (msg) => {
      if (msg.type() === "error" || msg.type() === "warning")
        report.console.push(`${msg.type()}: ${msg.text().slice(0, 240)}`);
    });
    page.on("pageerror", (err) =>
      report.console.push(`pageerror: ${String(err).slice(0, 240)}`),
    );
  };
  return { context, metrika, watch };
}

// 1. Без решения: баннер показан, счётчик не грузится.
{
  const { context, metrika, watch } = await newContext();
  const page = await context.newPage();
  watch(page);
  await page.goto(base + "/", { waitUntil: "networkidle" });

  await check("без решения: баннер показан", async () => {
    await consentBanner(page).waitFor({ state: "visible" });
    assert.equal(await consentBanner(page).count(), 1);
  });
  await check("без решения: счётчик не грузится и cookie нет", async () => {
    assert.equal(await page.locator('script[src*="mc.yandex.ru"]').count(), 0);
    assert.equal(metrika.requests.length, 0);
    assert.equal(await ymQueue(page), null);
    assert.equal(await consentCookie(context), null);
    assert.equal(
      (await context.cookies()).some((item) => item.name.startsWith("_ym_")),
      false,
    );
  });
  await check(
    "без решения: в пререндере нет ни баннера, ни счётчика",
    async () => {
      const html = await (await fetch(base + "/")).text();
      assert.equal(html.includes("mc.yandex.ru"), false);
      assert.equal(html.includes("Использование файлов cookie"), false);
      assert.equal(html.includes("Файлы cookie"), false);
    },
  );
  await page.screenshot({
    path: path.join(root, "test-artifacts", "consent-desktop.png"),
  });

  // 2. «Принять».
  await check("«Принять»: согласие сохранено, баннер скрыт", async () => {
    await consentBanner(page).getByRole("button", { name: "Принять" }).click();
    await consentBanner(page).waitFor({ state: "detached" });
    const cookie = await consentCookie(context);
    assert.deepEqual(
      { v: cookie.v, analytics: cookie.analytics },
      { v: 1, analytics: true },
    );
    assert.equal(typeof cookie.ts, "number");
  });
  await check(
    "«Принять»: tag.js вставлен один раз, init с нужными опциями",
    async () => {
      await page
        .waitForFunction(() => (window.ym?.a?.length ?? 0) > 0)
        .catch(() => {});
      const srcs = await page.evaluate(() =>
        Array.from(document.scripts)
          .map((script) => script.src)
          .filter((src) => src.includes("mc.yandex.ru")),
      );
      assert.deepEqual(srcs, [TAG_SRC]);
      assert.deepEqual(
        metrika.requests.filter((url) => url.startsWith(TAG_SRC)),
        [TAG_SRC],
      );
      const queue = await ymQueue(page);
      assert.equal(queue.length, 1);
      const [id, method, options] = queue[0];
      assert.equal(id, Number(COUNTER));
      assert.equal(method, "init");
      assert.equal(options.webvisor, true);
      assert.equal(options.clickmap, true);
      assert.equal(options.accurateTrackBounce, true);
      assert.equal(options.trackLinks, true);
      assert.equal(options.url, base + "/");
      assert.equal("ecommerce" in options, false);
      assert.equal("ssr" in options, false);
    },
  );
  await context.close();
}

// 3. Повторный заход с согласием: без баннера, счётчик сразу.
{
  const { context, metrika, watch } = await newContext();
  await context.addCookies([
    {
      name: "prohook-consent",
      value: encodeURIComponent(
        JSON.stringify({ v: 1, analytics: true, ts: 1 }),
      ),
      domain: "127.0.0.1",
      path: "/",
    },
  ]);
  const page = await context.newPage();
  watch(page);
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await check("с согласием: баннера нет", async () => {
    await page.waitForTimeout(600);
    assert.equal(await consentBanner(page).count(), 0);
  });
  await check("с согласием: счётчик грузится сразу, один раз", async () => {
    const srcs = await page.evaluate(() =>
      Array.from(document.scripts)
        .map((script) => script.src)
        .filter((src) => src.includes("mc.yandex.ru")),
    );
    assert.deepEqual(srcs, [TAG_SRC]);
    assert.equal(
      metrika.requests.filter((url) => url.startsWith(TAG_SRC)).length,
      1,
    );
    const queue = await ymQueue(page);
    assert.equal(queue.filter((call) => call[1] === "init").length, 1);
  });

  // 4. Отзыв: «Файлы cookie» → «×» → перезагрузка без счётчика.
  await check(
    "отзыв: «Файлы cookie» открывает баннер, фокус на нём",
    async () => {
      const link = page.getByRole("button", { name: "Файлы cookie" });
      assert.equal(await link.count(), 1);
      await link.click();
      await consentBanner(page).waitFor({ state: "visible" });
      const focused = await page.evaluate(() =>
        document.activeElement?.getAttribute("aria-label"),
      );
      assert.equal(focused, "Использование файлов cookie");
    },
  );
  await check(
    "отзыв: «×» сохраняет отказ и перезагружает страницу без счётчика",
    async () => {
      // Идентификатор Метрики, как его ставит tag.js на корневом домене
      // (на 127.0.0.1 атрибут Domain недопустим — host-only).
      await context.addCookies([
        { name: "_ym_uid", value: "1.2", domain: "127.0.0.1", path: "/" },
      ]);
      const reload = page.waitForEvent("load");
      await consentBanner(page)
        .getByRole("button", { name: "Закрыть (без аналитики)" })
        .click();
      await reload;
      await page.waitForLoadState("networkidle");
      const cookie = await consentCookie(context);
      assert.equal(cookie.analytics, false);
      await page.waitForTimeout(600);
      assert.equal(await consentBanner(page).count(), 0);
      assert.equal(
        await page.locator('script[src*="mc.yandex.ru"]').count(),
        0,
      );
      assert.equal(
        metrika.requests.filter((url) => url.startsWith(TAG_SRC)).length,
        1,
        "после отзыва новых загрузок быть не должно",
      );
      assert.equal(
        (await context.cookies()).some((item) => item.name.startsWith("_ym_")),
        false,
        "идентификаторы _ym_* удалены",
      );
    },
  );
  await context.close();
}

// 5. «×» при первом визите — отказ без загрузки счётчика.
{
  const { context, metrika } = await newContext();
  const page = await context.newPage();
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await consentBanner(page)
    .getByRole("button", { name: "Закрыть (без аналитики)" })
    .click();
  await check(
    "«×» при первом визите: отказ без загрузки счётчика",
    async () => {
      await consentBanner(page).waitFor({ state: "detached" });
      assert.equal((await consentCookie(context)).analytics, false);
      assert.equal(metrika.requests.length, 0);
      await page.reload({ waitUntil: "networkidle" });
      await page.waitForTimeout(600);
      assert.equal(await consentBanner(page).count(), 0);
      assert.equal(metrika.requests.length, 0);
    },
  );
  await context.close();
}

// 6. Без JavaScript: ни баннера, ни счётчика.
{
  const { context, metrika } = await newContext({
    javaScriptEnabled: false,
  });
  const page = await context.newPage();
  await page.goto(base + "/", { waitUntil: "load" });
  await check(
    "без JavaScript: ни баннера, ни счётчика, ни cookie",
    async () => {
      assert.equal(await page.getByText("Файлы cookie").count(), 0);
      assert.equal(await page.getByText("Яндекс Метрика").count(), 0);
      assert.equal(metrika.requests.length, 0);
      assert.equal((await context.cookies()).length, 0);
    },
  );
  await context.close();
}

// 7. Мобильный вид баннера + axe.
{
  const { context } = await newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await consentBanner(page).waitFor({ state: "visible" });
  await page.waitForTimeout(1200); // завершение анимаций входа
  await page.screenshot({
    path: path.join(root, "test-artifacts", "consent-mobile.png"),
  });
  await check(
    "баннер на 390px: кнопки в пределах экрана и не уже 44px",
    async () => {
      for (const name of ["Принять", "Закрыть (без аналитики)"]) {
        const box = await consentBanner(page)
          .getByRole("button", { name })
          .boundingBox();
        assert.ok(box.x >= 0 && box.x + box.width <= 390, name);
        assert.ok(box.height >= 44, `${name}: высота ${box.height}`);
      }
    },
  );
  await check(
    "axe (WCAG 2 A/AA, 2.1 AA): без нарушений с баннером",
    async () => {
      const axe = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      assert.deepEqual(
        axe.violations.map((violation) => violation.id),
        [],
      );
    },
  );
  await context.close();
}

// Консоль: ошибок и предупреждений быть не должно (в т.ч. гидратации).
await check("консоль без ошибок и предупреждений", async () => {
  assert.deepEqual(report.console, []);
});

await browser.close();
await writeFile(
  path.join(root, "test-artifacts", "consent-report.json"),
  JSON.stringify(report, null, 2),
);
console.log(
  `\n${report.checks.filter((item) => item.ok).length}/${report.checks.length} проверок пройдено`,
);
process.exit(failed ? 1 : 0);
