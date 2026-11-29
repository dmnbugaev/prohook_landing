<!-- Кнопка «Файлы cookie» в юридическом меню подвала: повторно открывает
     баннер согласия (дать или отозвать согласие на аналитику) — как в
     основном сайте. Отдельный компонент внутри <ClientOnly>: обращение к
     состоянию согласия только на клиенте (см. composables/useConsentSettings.ts). -->
<script setup lang="ts">
const { openSettings } = useConsentSettings();
</script>

<template>
  <button type="button" class="cookie-link" @click="openSettings()">
    Файлы cookie
  </button>
</template>

<style scoped>
.cookie-link {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  font-size: 13px;
  font-weight: var(--weight-medium);
  text-decoration: none;
  cursor: pointer;
}
@media (hover: hover) and (pointer: fine) {
  /* Паттерн text-link основного сайта: подчёркивание при наведении. */
  .cookie-link:hover {
    text-decoration: underline;
    text-decoration-thickness: 2px;
  }
}
</style>
