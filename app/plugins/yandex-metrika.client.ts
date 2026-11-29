/**
 * Яндекс.Метрика 113582832 — единая точка интеграции на лендинге (только
 * клиент). Тот же способ подключения, что в основном сайте
 * (ProHook_WebSite/app/plugins/yandex-metrika.client.ts).
 *
 * - подключается ТОЛЬКО с согласия на аналитические cookie (баннер,
 *   cookie prohook-consent; 152-ФЗ): без решения счётчик не грузится и
 *   не отправляет ничего, при согласии в середине сеанса — подключается
 *   в момент клика; при отказе не грузится никогда;
 * - скрипт tag.js вставляется один раз (защита от повторной загрузки —
 *   и официальная проверка document.scripts, и флаг загрузки);
 * - страницы одна, маршрутизации нет: первичный просмотр учитывается
 *   самой init, уходы по ссылкам на ресурсы сети фиксируются встроенным
 *   trackLinks (отчёт о внешних переходах);
 * - noscript-пикселя нет: статика не знает о решении посетителя, а без
 *   JavaScript согласие дать нельзя — для таких посетителей аналитика
 *   не собирается вовсе;
 * - режим загрузки (auto/0/1) — resolveMetrika(); в dev и на localhost
 *   (включая локальный просмотр сборки) счётчик не грузится.
 */
import {
  METRIKA_COUNTER_ID,
  METRIKA_HOST,
  resolveMetrika,
} from "~/config/metrika";

/** Очередь официального загрузчика: ym.a = [[id, method, ...args], ...]. */
interface Ym {
  (...args: unknown[]): void;
  a?: unknown[][];
  l?: number;
}

export default defineNuxtPlugin((nuxtApp) => {
  const config = nuxtApp.$config.public;
  const enabled = resolveMetrika({
    setting: config.metrikaEnabled,
    prod: process.env.NODE_ENV === "production",
    hostname: window.location.hostname,
  });
  if (!enabled) return;

  const { analyticsAllowed } = useConsentSettings();
  const counterId = METRIKA_COUNTER_ID;
  const scriptSrc = `${METRIKA_HOST}/metrika/tag.js?id=${counterId}`;
  let loaded = false;

  function loadCounter() {
    if (loaded) return;
    loaded = true;

    // Официальный загрузчик (адаптирован): очередь ym.a работает ещё до
    // загрузки tag.js, повторная вставка скрипта исключена.
    const host = window as unknown as { ym?: Ym };
    if (!host.ym) {
      const queue: unknown[][] = [];
      const ym: Ym = (...args: unknown[]) => {
        queue.push(args);
      };
      ym.a = queue;
      host.ym = ym;
    }
    host.ym.l = Date.now();
    const alreadyInserted = Array.from(document.scripts).some(
      (script) => script.src === scriptSrc,
    );
    if (!alreadyInserted) {
      const firstScript = document.getElementsByTagName("script")[0];
      const script = document.createElement("script");
      script.async = true;
      script.src = scriptSrc;
      if (firstScript?.parentNode) {
        firstScript.parentNode.insertBefore(script, firstScript);
      } else {
        document.head.appendChild(script);
      }
    }

    host.ym(Number(counterId), "init", {
      webvisor: true,
      clickmap: true,
      referrer: document.referrer,
      url: location.href,
      accurateTrackBounce: true,
      trackLinks: true,
    });
  }

  if (analyticsAllowed.value) {
    loadCounter();
    return;
  }

  // Согласие ещё не получено: ждём решения баннера (при отказе счётчик
  // не подключается; при отзыве composable удаляет cookie Метрики и
  // перезагружает страницу).
  watch(analyticsAllowed, (allowed) => {
    if (allowed) loadCounter();
  });
});
