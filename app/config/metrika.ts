/**
 * Счётчик Яндекс Метрики ПроХук — тот же номер, что на основном сайте
 * (ProHook_WebSite/shared/analytics/metrika.ts), где он главный.
 *
 * Один счётчик на прохук.рф и все его поддомены: код не привязан к хосту,
 * Метрика ставит идентификатор посетителя на .прохук.рф, а адреса, между
 * которыми переходы считаются внутренними, задаются в настройках счётчика.
 */

export const METRIKA_COUNTER_ID = "113582832";
/**
 * Хост скрипта и приёма данных — единственный внешний хост лендинга
 * (РФ). Должен быть перечислен в CSP: script-src, img-src, connect-src
 * (nuxt.config.ts и сниппет Nginx на сервере — DEPLOY.md).
 */
export const METRIKA_HOST = "https://mc.yandex.ru";

export type MetrikaMode = "auto" | "0" | "1";

export interface MetrikaDecisionInput {
  /** NUXT_PUBLIC_METRIKA_ENABLED: auto | 0 | 1. */
  setting: string | undefined;
  /** Production-сборка. */
  prod: boolean;
  /** Имя хоста, с которого открыт сайт. */
  hostname: string;
}

// Петлевой адрес IPv4 целиком (127.0.0.1, 127.0.0.2, …), а не только 127.0.0.1.
const LOOPBACK_IPV4 = /^127(?:\.\d{1,3}){3}$/;

/**
 * Локальный хост — dev-сервер или локальный просмотр сборки. Учитываются
 * и поддомены localhost (web.localhost — тот же локальный запуск, а не
 * публичный адрес). IPv6-хост приходит в двух формах: в квадратных
 * скобках (window.location.hostname) и без.
 */
export function isLocalHostname(hostname: string): boolean {
  const host = hostname
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, "");
  return (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host === "::1" ||
    LOOPBACK_IPV4.test(host)
  );
}

/**
 * Решение о загрузке счётчика не привязано к домену: счётчик одинаково
 * работает на корневом домене и на любом его поддомене. Согласие
 * посетителя — отдельное условие (плагин yandex-metrika.client).
 */
export function resolveMetrika(input: MetrikaDecisionInput): boolean {
  // NUXT_PUBLIC_METRIKA_ENABLED="1"/"0" приходит из env как number —
  // Nuxt приводит числовые значения переменных окружения.
  const setting = String(input.setting ?? "auto").trim() as MetrikaMode;
  if (setting === "1") return true;
  if (setting === "0") return false;
  // auto: только production-сборка на публичном домене — dev-сервер и
  // локальный просмотр статики не отправляют данных в счётчик.
  return input.prod && !isLocalHostname(input.hostname);
}
