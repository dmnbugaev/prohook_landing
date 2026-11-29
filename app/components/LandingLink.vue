<script setup lang="ts">
// Крупная карточка-ссылка основного блока навигации. Язык взаимодействия —
// из дизайн-системы основного сайта: при наведении жёлтая подложка и
// жёсткая тень (button--primary:hover), при нажатии — сдвиг вниз.
// Hover-эффекты ограничены устройствами с курсором, как в основном
// проекте (чтобы состояние не «залипало» на тач-устройствах).
import type { LandingLinkConfig } from "~/config/links";

defineProps<LandingLinkConfig>();
</script>

<template>
  <a
    :href="href"
    class="link"
    :class="{ 'link--primary': primary }"
    :target="external ? '_blank' : undefined"
    :rel="external ? 'noopener noreferrer' : undefined"
  >
    <span class="link__icon">
      <LandingIcon :name="icon" />
    </span>
    <span class="link__body">
      <span class="link__title">{{ title }}</span>
      <span v-if="description" class="link__description">{{
        description
      }}</span>
    </span>
    <LandingArrow class="link__arrow" />
    <span class="sr-only">
      {{ external ? "Откроется в новой вкладке" : "" }}
    </span>
  </a>
</template>

<style scoped>
.link {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-4);
  width: 100%;
  min-height: 76px;
  padding: var(--space-3) var(--space-4);
  background: var(--background);
  border: 2px solid var(--ink);
  border-radius: var(--radius-card);
  text-decoration: none;
  transition:
    background var(--duration-fast),
    box-shadow var(--duration-fast),
    transform var(--duration-fast);
}
/* Главная ссылка (официальный сайт) — фирменный жёлтый, как
   button--primary в дизайн-системе. */
.link--primary {
  background: var(--accent);
}
.link__icon {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border: 1px solid var(--ink);
  border-radius: 50%;
  background: var(--background);
  flex-shrink: 0;
}
.link__body {
  display: grid;
  gap: 2px;
  min-width: 0;
}
.link__title {
  font-size: 17px;
  font-weight: var(--weight-semibold);
  letter-spacing: -0.015em;
  line-height: 1.3;
}
.link__description {
  font-size: 13px;
  line-height: 18px;
  color: var(--text-secondary);
  overflow-wrap: anywhere;
}
.link__arrow {
  font-size: 20px;
  color: var(--ink);
}
@media (hover: hover) and (pointer: fine) {
  .link:hover {
    background: var(--accent);
    box-shadow: var(--shadow-button-hover);
    transform: translate(-1px, -1px);
  }
}
/* Нажатие — как button:active основного сайта. */
.link:active {
  transform: translateY(1px);
  box-shadow: none;
}
@media (max-width: 479px) {
  .link {
    min-height: 72px;
    gap: var(--space-3);
    padding: var(--space-3);
  }
  .link__icon {
    width: 44px;
    height: 44px;
  }
}
</style>
