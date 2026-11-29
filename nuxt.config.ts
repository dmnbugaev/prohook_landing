// Лендинг-маршрутизатор ПроХук: самостоятельное статическое приложение
// (nuxt generate), без бэкенда — только самодостаточные ресурсы и один
// внешний сервис: счётчик Яндекс Метрики (тот же, что на основном сайте).
// CSP строже основного сайта: никаких 'unsafe-eval'; mc.yandex.ru разрешён
// только в script-src, img-src и connect-src и грузится исключительно после
// согласия на аналитические cookie (app/plugins/yandex-metrika.client.ts).
// frame-src остаётся 'self': скрытый iframe Метрики (запрос кросс-сайтового
// идентификатора) блокируется, в консоли будет ошибка CSP — на учёт
// просмотров это не влияет, решение владельца.
// Продакшн отдаёт статику Nginx, а не Nitro: та же политика продублирована
// в сниппете /etc/nginx/snippets/prohook-landing-security-headers.conf
// (DEPLOY.md §5.1) — менять в обоих местах.
// 'unsafe-inline' для script-src обязателен: Nuxt передаёт состояние SSR
// inline-скриптом; для style-src — Vue-стили. См. тот же подход в
// ProHook_WebSite/nuxt.config.ts (docs/COMPLIANCE.md).
const contentSecurityPolicy = [
  "default-src 'self'",
  "img-src 'self' data: https://mc.yandex.ru",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "connect-src 'self' https://mc.yandex.ru",
  "script-src 'self' 'unsafe-inline' https://mc.yandex.ru",
  "frame-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

export default defineNuxtConfig({
  compatibilityDate: "2026-09-27",
  runtimeConfig: {
    public: {
      // Канонический домен лендинга (кириллический; в canonical/OG
      // сериализуется в punycode — см. app/config/site.ts).
      // Переменная окружения: NUXT_PUBLIC_SITE_URL.
      siteUrl: "https://прохук.рф",
      // Яндекс.Метрика: auto — грузить счётчик (после согласия) только в
      // production-сборке на публичном домене; 0 — никогда; 1 — всегда
      // (локальные проверки интеграции с заглушкой mc.yandex.ru).
      // Переменная окружения: NUXT_PUBLIC_METRIKA_ENABLED.
      metrikaEnabled: "auto",
    },
  },
  devtools: { enabled: false },
  components: [{ path: "~/components", pathPrefix: false }],
  // Клиентские route rules не используются; манифест убирает шумный
  // dev-fetch /_nuxt/builds/meta/dev.json (как в основном сайте).
  experimental: { appManifest: false },
  css: ["~/assets/css/main.css"],
  nitro: {
    // Статическая генерация: единственная страница пререндерится в HTML
    // (nuxt generate), отдаётся Nginx'ом без серверного рантайма.
    routeRules: {
      "/**": {
        headers: {
          "Content-Security-Policy": contentSecurityPolicy,
          "X-Frame-Options": "DENY",
          "X-Content-Type-Options": "nosniff",
          "Referrer-Policy": "strict-origin-when-cross-origin",
          "Permissions-Policy":
            "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
          "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
        },
      },
    },
  },
  app: {
    head: {
      htmlAttrs: { lang: "ru", class: "js-enter" },
      title: "ПроХук — официальный сайт: ресурсы сети магазинов",
      meta: [
        {
          name: "description",
          content:
            "ПроХук — сеть специализированных магазинов в Саратове, Энгельсе и Москве. Официальный сайт с каталогом, Telegram, ВКонтакте, адреса магазинов и контакты.",
        },
        {
          name: "robots",
          content: "index, follow",
        },
      ],
      link: [{ rel: "icon", type: "image/png", href: "/brand/favicon.png" }],
    },
  },
});
