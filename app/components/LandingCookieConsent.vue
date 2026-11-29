<script setup lang="ts">
/**
 * Баннер согласия на аналитические файлы cookie (152-ФЗ) — копия баннера
 * основного сайта (CookieConsent.vue) на токенах лендинга: краткое
 * уведомление, «Принять» (включить аналитику) и «×» (закрыть —
 * сохраняется отказ, аналитика не подключается).
 *
 * Повторно открывается кнопкой «Файлы cookie» в подвале тем же
 * интерфейсом — «Принять» даёт/возвращает согласие, «×» отзывает
 * (удаление идентификаторов Метрики и перезагрузка — см.
 * composables/useConsentSettings.ts). Категории и юридические
 * формулировки — политика основного сайта, /privacy#cookies.
 *
 * Рендерится только на клиенте (см. app.vue): пререндеренный HTML не
 * знает о решении посетителя.
 */
import { WEB_BASE } from "~/config/site";

const { needsDecision, settingsOpen, saveConsent } = useConsentSettings();
const visible = computed(() => needsDecision.value || settingsOpen.value);
const panel = ref<HTMLElement | null>(null);

// Повторное открытие из подвала: переносим фокус на баннер — клик ушёл
// с нижней части страницы.
watch(settingsOpen, (open) => {
  if (!open) return;
  void nextTick(() => panel.value?.focus());
});
</script>

<template>
  <div
    v-if="visible"
    ref="panel"
    class="consent"
    role="region"
    aria-label="Использование файлов cookie"
    tabindex="-1"
  >
    <div class="consent__body">
      <svg
        class="consent__icon"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <path
          d="M8.5 8.5v.01M12 12v.01M7.5 14v.01M11 17v.01M16 15.5v.01"
          stroke="currentColor"
          stroke-width="3"
          stroke-linecap="round"
        />
      </svg>
      <p class="consent__text">
        Мы используем файлы cookie: запоминаем ваше решение, а аналитические
        (Яндекс Метрика) включаем только с вашего согласия.
        <a
          :href="`${WEB_BASE}/privacy#cookies`"
          target="_blank"
          rel="noopener noreferrer"
          >Подробнее</a
        ><span class="sr-only"> (откроется в новой вкладке)</span>.
      </p>
    </div>
    <div class="consent__actions">
      <button type="button" class="consent__accept" @click="saveConsent(true)">
        Принять
      </button>
      <button
        type="button"
        class="consent__close"
        aria-label="Закрыть (без аналитики)"
        @click="saveConsent(false)"
      >
        <span aria-hidden="true">×</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.consent {
  position: fixed;
  z-index: 40;
  /* Ширина колонки страницы; на узких экранах — с полями. */
  left: 0;
  right: 0;
  bottom: var(--space-6);
  margin-inline: auto;
  width: min(520px, calc(100% - var(--space-8)));
  display: flex;
  align-items: center;
  gap: var(--space-4);
  padding: var(--space-4) var(--space-4) var(--space-4) var(--space-6);
  border: 1px solid var(--ink);
  border-radius: var(--radius-card);
  background: var(--background);
  box-shadow: var(--shadow-dialog);
  max-height: calc(100vh - 48px);
  max-height: calc(100dvh - 48px);
  overflow-y: auto;
  animation: consent-enter var(--duration-panel) ease-out;
}
.consent__body {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex: 1;
  min-width: 0;
}
.consent__icon {
  flex-shrink: 0;
}
.consent__text {
  flex: 1;
  font-size: var(--font-caption);
  line-height: 20px;
}
.consent__text a {
  font-weight: var(--weight-semibold);
  text-decoration: underline;
}
.consent__actions {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  gap: var(--space-2);
}
/* Кнопки — паттерн button/button--primary и icon-button основного сайта. */
.consent__accept {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 8px 18px;
  border: 2px solid var(--ink);
  border-radius: var(--radius-control);
  background: var(--accent);
  color: var(--ink);
  font: inherit;
  font-size: var(--font-caption);
  font-weight: var(--weight-semibold);
  line-height: 20px;
  white-space: nowrap;
  cursor: pointer;
  transition:
    box-shadow var(--duration-fast),
    transform var(--duration-fast);
}
.consent__close {
  display: grid;
  place-items: center;
  min-width: 44px;
  min-height: 44px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: var(--radius-control);
  background: transparent;
  color: var(--ink);
  font: inherit;
  font-size: 32px;
  line-height: 1;
  cursor: pointer;
}
@media (hover: hover) and (pointer: fine) {
  .consent__accept:hover {
    box-shadow: var(--shadow-button-hover);
    transform: translate(-1px, -1px);
  }
}
.consent__accept:active {
  transform: translateY(1px);
  box-shadow: none;
}
@keyframes consent-enter {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
@media (max-width: 479px) {
  /* Узкий экран: текст над кнопками. */
  .consent {
    flex-direction: column;
    align-items: stretch;
    gap: var(--space-3);
    padding: var(--space-4);
  }
  .consent__actions {
    justify-content: space-between;
  }
}
</style>
