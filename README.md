# ПроХук — лендинг-маршрутизатор (прохук.рф)

Одностраничный сайт-навигатор по официальным ресурсам сети магазинов
«ПроХук». Самостоятельное Nuxt-приложение, не зависящее от основного
сайта (`ProHook_WebSite`), разворачивается как статика.

## Технологии

- Nuxt 4 + Vue 3 (Composition API, `<script setup>`), TypeScript
- Обычный CSS с дизайн-токенами основного сайта (без Tailwind — его нет
  в основном проекте)
- Шрифт Golos Text Variable (`@fontsource-variable/golos-text`)
- Иконки: линейный набор 24×24 + фирменные глифы соцсетей из
  `ProHook_WebSite/app/components/common/SocialIcon.vue`
- Бэкенд не требуется: сборка — статические файлы (`nuxt generate`)

## Структура

```
app/
  app.vue               # SEO-метаданные (OG, canonical, JSON-LD)
  assets/css/
    tokens.css          # дизайн-токены (копия значений основного сайта)
    main.css            # базовые стили + анимация входа
  components/
    LandingHeader.vue   # шапка: метка и название бренда
    LandingNavigation.vue  # <nav> со списком ссылок
    LandingLink.vue     # карточка-ссылка (hover/active/focus)
    LandingArrow.vue    # диагональная стрелка (копия UiArrow)
    LandingIcon.vue     # единый набор иконок
    LandingFooter.vue   # 18+, копирайт, реквизиты, юридические ссылки
  config/
    site.ts             # домены (кириллический + punycode)
    links.ts            # ЕДИНСТВЕННЫЙ источник ссылок и контактов
  pages/
    index.vue           # страница-маршрутизатор
public/
  brand/                # логотипы и favicon (копии из основного сайта)
  robots.txt, sitemap.xml
scripts/gen-og-image.mjs  # генерация public/og-image.png
tests/                  # Playwright-проверки (см. ниже)
```

Все ссылки и контактные данные собраны в `app/config/links.ts` и взяты
из основного сайта (`shared/content/prohook.ts`, `shared/content/legal.ts`)
— менять только там, а не в компонентах.

## Команды

```bash
npm install          # установка зависимостей
npm run dev          # dev-сервер на 127.0.0.1:3000
npm run generate     # статическая сборка в .output/public
npm run typecheck    # vue-tsc
npm run format       # prettier
```

## Проверки

Требуют установленного Playwright-браузера Chromium. Скрипты берут
Playwright и axe из `node_modules` основного сайта
(`ProHook_WebSite/node_modules`), как и sharp в `scripts/gen-og-image.mjs`.

```bash
# 1. Собрать и поднять статику на 127.0.0.1:4173
npm run generate
python3 -m http.server 4173 -d .output/public &

# 2. Скриншоты 390/768/1440 + axe-аудит (test-artifacts/)
node tests/visual-check.mjs

# 3. Hover, клавиатурный фокус, prefers-reduced-motion
node tests/state-check.mjs

# 4. Lighthouse (Chrome for Testing должен быть установлен)
npx lighthouse http://127.0.0.1:4173/ --output=json --output-path=/tmp/lh.json
```

## Результаты аудита (фактические, локальная статика)

| Категория      | Desktop (preset=desktop) | Mobile (default throttling, gzip) |
|----------------|--------------------------|-----------------------------------|
| Performance    | 100                      | 98                                |
| Accessibility  | 100                      | 100                               |
| Best Practices | 100                      | 100                               |
| SEO            | 100                      | 100                               |

FCP 0.6 s, LCP 0.6 s, CLS 0, TBT 0 (desktop); FCP 1.8 s, LCP 1.9 s на
симуляции slow-4G. axe (WCAG 2 A/AA, 2.1 AA): 0 нарушений. Консоль
браузера и гидратация: без ошибок и предупреждений. Примечание: баллы
Performance выше 98 на mobile требуют gzip/brotli и cache-заголовков на
Nginx — они заложены в `DEPLOY.md`.

## Развёртывание

Инструкция по production-развёртыванию (Nginx, DNS, SSL, переезд
основного сайта на `web.прохук.рф`, перенаправления, откат) —
**`DEPLOY.md`**.
