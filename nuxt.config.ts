// Лендинг-маршрутизатор ПроХук: самостоятельное статическое приложение
// (nuxt generate), без бэкенда и внешних сервисов — только самодостаточные
// ресурсы. CSP поэтому заметно строже основного сайта: никаких
// 'unsafe-eval', сторонних скриптов и трекеров нет.
// 'unsafe-inline' для script-src обязателен: Nuxt передаёт состояние SSR
// inline-скриптом; для style-src — Vue-стили. См. тот же подход в
// ProHook_WebSite/nuxt.config.ts (docs/COMPLIANCE.md).
const contentSecurityPolicy = [
  "default-src 'self'",
  "img-src 'self' data:",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "connect-src 'self'",
  "script-src 'self' 'unsafe-inline'",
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
