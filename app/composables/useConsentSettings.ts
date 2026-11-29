/**
 * Согласие на аналитические файлы cookie: общее состояние для баннера
 * (LandingCookieConsent), ссылки «Файлы cookie» в подвале и плагина
 * Метрики. Схема и кодирование cookie — config/consent.ts.
 *
 * Лендинг статический: HTML пререндерится один раз, не зная о решении
 * посетителя. Поэтому решение читается из document.cookie при первом
 * обращении на клиенте, а всё, что его показывает, живёт внутри
 * <ClientOnly> — в пререндерном HTML нет ни баннера, ни счётчика. Без
 * JavaScript согласие дать нельзя, и аналитика для таких посетителей не
 * собирается вовсе.
 */
import {
  buildConsent,
  buildConsentCookie,
  readConsent,
  registrableDomain,
  type ConsentState,
} from "~/config/consent";

export function useConsentSettings() {
  const decision = useState<ConsentState | null>(
    "cookie-consent-decision",
    () => null,
  );
  // Клиент: восстанавливаем решение из cookie при каждом обращении, пока
  // оно не прочитано, — состояние пререндера (null в payload страницы) не
  // должно перекрывать решение посетителя.
  if (import.meta.client && decision.value === null) {
    decision.value = readConsent(document.cookie);
  }
  /** Решение не принято (или не соответствует текущей схеме) — показать баннер. */
  const needsDecision = computed(() => decision.value === null);
  const analyticsAllowed = computed(() => decision.value?.analytics === true);
  /** Повторное открытие баннера по кнопке «Файлы cookie» в подвале. */
  const settingsOpen = useState("cookie-consent-settings", () => false);

  /**
   * Отзыв ранее данного согласия: удаляем установленные Метрикой
   * идентификаторы (_ym_*) и перезагружаем страницу — загруженный tag.js
   * не имеет документированного способа полной остановки, а после
   * перезагрузки плагин видит отказ и не подключает счётчик вовсе.
   *
   * Метрика ставит идентификаторы на корневой домен (.прохук.рф), поэтому
   * для удаления нужен тот же атрибут Domain: cookie без атрибута удаляет
   * только host-only-вариант и оставил бы идентификатор в браузере.
   */
  function purgeMetrikaCookies() {
    if (typeof document === "undefined") return;
    const names = document.cookie
      .split(";")
      .map((part) => part.split("=")[0]?.trim())
      .filter((name): name is string => !!name && name.startsWith("_ym_"));
    const domain = registrableDomain(window.location.hostname);
    for (const name of names) {
      if (domain) {
        document.cookie = `${name}=; Max-Age=0; Path=/; Domain=${domain}`;
      }
      document.cookie = `${name}=; Max-Age=0; Path=/`;
    }
  }

  function saveConsent(analytics: boolean) {
    const previous = decision.value;
    const state = buildConsent(analytics);
    if (typeof document !== "undefined") {
      document.cookie = buildConsentCookie(state, {
        secure: window.location.protocol === "https:",
      });
    }
    decision.value = state;
    settingsOpen.value = false;
    if (previous?.analytics && !analytics) {
      purgeMetrikaCookies();
      window.location.reload();
    }
  }

  function openSettings() {
    settingsOpen.value = true;
  }

  return {
    decision,
    needsDecision,
    analyticsAllowed,
    settingsOpen,
    saveConsent,
    openSettings,
  };
}
