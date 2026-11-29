<!-- Основной блок навигации: список крупных карточек-ссылок.
     Данные приходят из единой типизированной конфигурации (config/links.ts),
     компонент их не дублирует. -->
<script setup lang="ts">
import { landingLinks } from "~/config/links";
</script>

<template>
  <nav class="navigation" aria-label="Официальные ресурсы ПроХук">
    <ul class="navigation__list">
      <li
        v-for="(link, index) in landingLinks"
        :key="link.href"
        data-enter
        :style="{ '--enter-step': index + 4 }"
      >
        <LandingLink v-bind="link" />
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.navigation__list {
  display: grid;
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}
@media (max-width: 479px) {
  .navigation__list {
    gap: var(--space-2);
  }
}
</style>
