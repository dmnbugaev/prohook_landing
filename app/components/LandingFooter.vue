<!-- Подвал лендинга: возрастная маркировка 18+ с предупреждением о вреде
     никотина, оговорка «не публичная оферта», контакты владельца,
     копирайт с автоматически обновляемым годом, реквизиты продавца
     (короткое и полное наименование, ИНН, ОГРНИП), ссылки на юридические
     страницы основного сайта и кнопка «Файлы cookie» (согласие на
     аналитику — только на клиенте, без JavaScript не показывается).
     Юридический срез: 436-ФЗ и 15-ФЗ ст. 19 (маркировка и предупреждение),
     ЗоЗПП ст. 8–10 и 149-ФЗ ст. 10 (реквизиты и контакты продавца);
     формулировки предупреждения и оговорки — дословно по образцу
     AgeMarquee/LegalNotice и /information основного сайта. -->
<script setup lang="ts">
import { legalLinks, prohookContacts, sellerRequisites } from "~/config/links";

// Год копирайта вычисляется и на сервере, и на клиенте одинаково
// (значение совпадает, кроме полуночи 31 декабря — редкий кейс,
// за которым следит перегенерация).
const year = new Date().getFullYear();
</script>

<template>
  <footer class="footer">
    <div class="footer__age">
      <span class="footer__badge" aria-hidden="true">18+</span>
      <div class="footer__age-texts">
        <p class="footer__age-text">
          Информация на сайте предназначена для лиц старше 18 лет.
        </p>
        <p class="footer__age-text">
          Курение убивает. Никотин вызывает зависимость и вредит здоровью.
        </p>
      </div>
    </div>
    <p class="footer__note caption">
      Сайт носит информационно-справочный характер и не является публичной
      офертой. Продажа и оплата — только в магазинах сети после проверки
      возраста.
    </p>
    <p class="footer__contacts">
      <a :href="prohookContacts.phoneHref">{{ prohookContacts.phone }}</a>
      <span aria-hidden="true"> · </span>
      <a :href="`mailto:${prohookContacts.email}`">{{
        prohookContacts.email
      }}</a>
    </p>
    <p class="footer__requisites caption">
      © {{ year }} ПроХук · {{ sellerRequisites.shortName }}<br />
      <span
        >{{ sellerRequisites.legalName }}<br />
        ИНН {{ sellerRequisites.inn }} · ОГРНИП
        {{ sellerRequisites.ogrnip }}</span
      >
    </p>
    <nav class="footer__legal" aria-label="Юридическая информация">
      <a
        v-for="link in legalLinks"
        :key="link.href"
        :href="link.href"
        target="_blank"
        rel="noopener noreferrer"
        >{{ link.title }}</a
      >
      <ClientOnly>
        <LandingCookieLink />
      </ClientOnly>
    </nav>
    <p class="footer__disclaimer caption">
      Instagram принадлежит компании Meta, признанной экстремистской
      организацией, деятельность которой запрещена на территории РФ.
    </p>
  </footer>
</template>

<style scoped>
.footer {
  display: grid;
  justify-items: center;
  gap: var(--space-4);
  padding: var(--space-6) 0 var(--space-8);
  border-top: 1px solid var(--ink);
  text-align: center;
}
/* Жёлтый круглый бейдж — фирменный паттерн age-marquee основного сайта. */
.footer__badge {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--accent);
  color: var(--ink);
  border: 1px solid var(--ink);
  font-size: 10px;
  font-weight: var(--weight-extrabold);
  line-height: 1;
}
.footer__age {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  text-align: left;
}
.footer__age-texts {
  display: grid;
  gap: 4px;
}
.footer__age-text {
  font-size: 13px;
  line-height: 18px;
  color: var(--text-secondary);
  max-width: 34ch;
}
.footer__note {
  font-size: 12px;
  line-height: 17px;
  max-width: 46ch;
}
.footer__contacts {
  font-size: 13px;
}
.footer__contacts a {
  font-weight: var(--weight-medium);
  text-decoration: none;
}
@media (hover: hover) and (pointer: fine) {
  /* Паттерн text-link основного сайта: подчёркивание при наведении. */
  .footer__contacts a:hover {
    text-decoration: underline;
    text-decoration-thickness: 2px;
  }
}
.footer__requisites {
  font-size: 13px;
}
.footer__requisites span {
  font-size: 12px;
}
.footer__legal {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-2) var(--space-4);
}
.footer__legal a {
  font-size: 13px;
  font-weight: var(--weight-medium);
  text-decoration: none;
}
@media (hover: hover) and (pointer: fine) {
  /* Паттерн text-link основного сайта: подчёркивание при наведении. */
  .footer__legal a:hover {
    text-decoration: underline;
    text-decoration-thickness: 2px;
  }
}
.footer__disclaimer {
  font-size: 11px;
  line-height: 16px;
  max-width: 46ch;
}
</style>
