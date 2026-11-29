/**
 * Согласие на аналитические файлы cookie (152-ФЗ): схема решения и работа
 * с cookie. Копия схемы основного сайта
 * (ProHook_WebSite/shared/analytics/consent.ts) — то же имя cookie и та же
 * версия, решения совместимы между ресурсами ПроХук.
 *
 * На лендинге единственные cookie — само решение (необходимое: без него
 * баннер показывался бы при каждом заходе) и аналитические идентификаторы
 * Яндекс Метрики, которые ставятся только после согласия.
 */

export const CONSENT_COOKIE_NAME = "prohook-consent";
/** Решение о cookie переспрашивается раз в 180 дней. */
export const CONSENT_COOKIE_MAX_AGE = 60 * 60 * 24 * 180;
/**
 * Версия схемы. Изменение состава категорий (добавление новых видов
 * аналитики) инкрементирует версию — старые решения считаются
 * недействительными, баннер показывается заново.
 */
export const CONSENT_VERSION = 1;

export interface ConsentState {
  v: number;
  /** Согласие на аналитические cookie (Яндекс Метрика). */
  analytics: boolean;
  /** Момент решения (мс UNIX epoch). */
  ts: number;
}

export function buildConsent(analytics: boolean): ConsentState {
  return { v: CONSENT_VERSION, analytics, ts: Date.now() };
}

/**
 * Разбирает решение: строку Cookie-заголовка / document.cookie (кодированное
 * значение cookie), уже декодированную JSON-строку или объект (как в схеме
 * основного сайта). Всё, что не соответствует текущей версии схемы,
 * считается отсутствием решения: баннер будет показан, аналитика — не
 * подключится.
 */
export function parseConsent(raw: unknown): ConsentState | null {
  let value = raw;
  if (typeof raw === "string") {
    if (!raw) return null;
    try {
      value = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  if (record.v !== CONSENT_VERSION || typeof record.analytics !== "boolean")
    return null;
  return {
    v: CONSENT_VERSION,
    analytics: record.analytics,
    ts:
      typeof record.ts === "number" && Number.isFinite(record.ts)
        ? record.ts
        : 0,
  };
}

/** Читает решение из строки cookie (document.cookie или заголовок Cookie). */
export function readConsent(cookieHeader: string): ConsentState | null {
  const prefix = `${CONSENT_COOKIE_NAME}=`;
  const pair = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  if (!pair) return null;
  let value = pair.slice(prefix.length);
  try {
    value = decodeURIComponent(value);
  } catch {
    // Некорректная кодировка — разбираем как есть.
  }
  return parseConsent(value);
}

/** Строка для document.cookie: записывает решение (срок — 180 дней). */
export function buildConsentCookie(
  state: ConsentState,
  options: { secure: boolean },
): string {
  const value = encodeURIComponent(JSON.stringify(state));
  return `${CONSENT_COOKIE_NAME}=${value}; Path=/; Max-Age=${CONSENT_COOKIE_MAX_AGE}; SameSite=Lax${
    options.secure ? "; Secure" : ""
  }`;
}

const IPV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/;

/**
 * Домен, общий для корневого домена и всех его поддоменов
 * (web.прохук.рф → «прохук.рф») — на нём Метрика ставит идентификаторы
 * посетителя. Для IP-адресов и localhost (с поддоменами) атрибут Domain
 * не допускается — пустая строка (host-only cookie). Рассчитано на домены
 * с одноуровневой публичной суффиксной частью (.рф, .ru).
 */
export function registrableDomain(hostname: string): string {
  const host = hostname
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, "");
  if (
    !host ||
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host === "::1" ||
    IPV4.test(host)
  )
    return "";
  return host.split(".").slice(-2).join(".");
}
