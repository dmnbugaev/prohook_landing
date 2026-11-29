<script setup lang="ts">
// Страница-маршрутизатор: центрированная колонка — шапка, заголовок
// первого экрана и блок крупных ссылок, прижатый подвал.
// Каскадные шаги появления (--enter-step) согласованы между блоками:
// шапка 0, надзаголовок 1, заголовок 2, интро 3, ссылки — с 4-го.
</script>

<template>
  <div class="page">
    <a class="skip-link" href="#navigation">Перейти к ссылкам</a>
    <div class="page__column">
      <LandingHeader />
    </div>
    <main class="landing page__column">
      <p class="landing__eyebrow" data-enter style="--enter-step: 1">
        <span class="landing__dot" aria-hidden="true"></span>
        ПроХук / Официальные ресурсы
      </p>
      <h1 class="landing__title" data-enter style="--enter-step: 2">
        ПроХук.<br />
        Официальные ресурсы.
      </h1>
      <p class="landing__intro" data-enter style="--enter-step: 3">
        Сеть специализированных магазинов в Саратове, Энгельсе и Москве.
        Выберите, куда перейти:
      </p>
      <div
        id="navigation"
        class="landing__navigation"
        data-enter
        style="--enter-step: 4"
      >
        <LandingNavigation />
      </div>
    </main>
    <div class="page__column page__column--footer">
      <LandingFooter />
    </div>
  </div>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;
  padding-top: var(--space-8);
}
.page__column {
  width: min(520px, calc(100% - var(--space-8)));
  margin-inline: auto;
}
/* Подвал прижат к нижней кромке окна: между ссылками и подвалом —
   свободное пространство на высоких экранах. */
.page__column--footer {
  margin-top: auto;
}
.landing {
  flex: 1;
  padding-bottom: var(--space-16);
}
/* Надзаголовок «■ ПроХук / …» — фирменный паттерн первого экрана
   основного сайта: жёлтый квадратик с чёрной обводкой. */
.landing__eyebrow {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: var(--space-12);
  font-size: 13px;
  font-weight: var(--weight-medium);
}
.landing__dot {
  width: 9px;
  height: 9px;
  border: 1px solid var(--ink);
  background: var(--accent);
  flex-shrink: 0;
}
.landing__title {
  margin-top: var(--space-3);
  font-size: clamp(38px, 10vw, 52px);
}
.landing__intro {
  margin-top: var(--space-4);
  color: var(--text-secondary);
  max-width: 40ch;
}
.landing__navigation {
  margin-top: var(--space-6);
}
@media (max-width: 767px) {
  .page {
    padding-top: var(--space-6);
  }
  .landing__eyebrow {
    margin-top: var(--space-8);
  }
  .landing__title {
    font-size: clamp(34px, 9.5vw, 44px);
  }
  .landing {
    padding-bottom: var(--space-12);
  }
}
</style>
