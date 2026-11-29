<!-- Шапка лендинга: фирменная метка и название бренда по центру,
     минимальное оформление (референс — brand-link основного сайта). -->
<template>
  <header class="header">
    <p class="header__brand" data-enter>
      <img
        src="/brand/mark.webp"
        width="44"
        height="44"
        alt="Логотип ПроХук"
        class="header__mark"
      />
      <span class="header__text">
        <span class="header__name">ПроХук</span>
        <span class="caption header__tagline"
          >Сеть специализированных магазинов</span
        >
      </span>
    </p>
  </header>
</template>

<style scoped>
.header {
  display: flex;
  justify-content: center;
}
.header__brand {
  display: flex;
  align-items: center;
  gap: 14px;
  margin: 0;
}
.header__mark {
  width: 44px;
  height: 44px;
  flex-shrink: 0;
}
.header__text {
  display: grid;
  gap: 2px;
}
.header__name {
  font-size: 22px;
  font-weight: var(--weight-extrabold);
  letter-spacing: -0.04em;
  line-height: 1.1;
}
.header__tagline {
  font-size: 12px;
  line-height: 16px;
}
@media (max-width: 767px) {
  .header__mark {
    width: 38px;
    height: 38px;
  }
  .header__name {
    font-size: 20px;
  }
  .header__tagline {
    font-size: 11px;
    line-height: 14px;
  }
}
</style>
