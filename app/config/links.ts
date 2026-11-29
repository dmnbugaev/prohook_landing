/**
 * Все ссылки и контакты лендинга — единственный источник правды
 * (KISS/DRY: компоненты не дублируют данные). Данные взяты из
 * основного сайта ProHook_WebSite: shared/content/prohook.ts и
 * shared/content/legal.ts — не придумывать свои значения.
 */

import { WEB_BASE } from "./site";

/** Контакты сети (ProHook_WebSite → shared/content/prohook.ts). */
export const prohookContacts = {
  phone: "+7 (8452) 94-67-44",
  phoneHref: "tel:+78452946744",
  email: "prohooksar@mail.ru",
  vk: "https://vk.ru/prohook64",
  telegram: "https://t.me/prohooksar",
  instagram: "https://www.instagram.com/pro.hook.official/",
} as const;

/** Сведения о продавце для подвала (ProHook_WebSite → legal.ts). */
export const sellerRequisites = {
  legalName: "Индивидуальный предприниматель Гуева Кристина Эдуардовна",
  shortName: "ИП Гуева К. Э.",
  inn: "644910846228",
  ogrnip: "325645700077318",
} as const;

/** Имена иконок LandingIcon (фирменный набор основного сайта). */
export type LandingIconName =
  "site" | "telegram" | "vk" | "contact" | "stores" | "instagram";

export interface LandingLinkConfig {
  /** Иконка из набора LandingIcon. */
  icon: LandingIconName;
  /** Понятное название раздела. */
  title: string;
  /** Краткое нейтральное описание под названием. */
  description?: string;
  /** Адрес перехода. */
  href: string;
  /** Внешняя ссылка — target="_blank" + rel="noopener noreferrer". */
  external?: boolean;
  /** Первая, главная ссылка (официальный сайт) — жёлтая карточка. */
  primary?: boolean;
}

/**
 * Основной блок навигации. Только реально существующие ресурсы:
 * раздела «Вакансии» в проекте нет — пункт не добавлен.
 */
export const landingLinks: readonly LandingLinkConfig[] = [
  {
    icon: "site",
    title: "Основной сайт",
    description: "Каталог товаров, наличие и цены",
    href: WEB_BASE,
    external: true,
    primary: true,
  },
  {
    icon: "telegram",
    title: "Telegram",
    description: "Официальный канал",
    href: prohookContacts.telegram,
    external: true,
  },
  {
    icon: "vk",
    title: "ВКонтакте",
    description: "Официальное сообщество",
    href: prohookContacts.vk,
    external: true,
  },
  {
    icon: "instagram",
    title: "Instagram",
    description: "Официальный аккаунт",
    href: prohookContacts.instagram,
    external: true,
  },
  {
    icon: "contact",
    title: "Связаться с нами",
    description: prohookContacts.phone,
    href: `${WEB_BASE}/contacts`,
    external: true,
  },
  {
    icon: "stores",
    title: "Адреса магазинов",
    description: "Саратов, Энгельс и Москва",
    href: `${WEB_BASE}/stores`,
    external: true,
  },
] as const;

/**
 * Юридические страницы основного сайта для подвала (все три существуют
 * в ProHook_WebSite: /information, /privacy, /personal-data).
 */
export const legalLinks: readonly { title: string; href: string }[] = [
  { title: "Информация о сайте", href: `${WEB_BASE}/information` },
  {
    title: "Политика обработки персональных данных",
    href: `${WEB_BASE}/privacy`,
  },
  {
    title: "Согласие на обработку персональных данных",
    href: `${WEB_BASE}/personal-data`,
  },
] as const;
