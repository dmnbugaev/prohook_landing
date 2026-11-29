<!-- Диагональная стрелка «наружу»: точная копия UiArrow основного сайта.
     Наследует currentColor и размер шрифта, сдвигается при наведении
     на родительскую ссылку. -->
<template>
  <svg class="ui-arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path
      d="M4.6 11.4 11.4 4.6M5.4 4.6h6v6"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
</template>
<style scoped>
.ui-arrow {
  display: inline-block;
  width: 0.8em;
  height: 0.8em;
  flex: none;
  vertical-align: -0.06em;
  transition: transform var(--duration-fast) ease;
}
a:hover .ui-arrow {
  transform: translate(1px, -1px);
}
</style>
