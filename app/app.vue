<script setup lang="ts">
// SEO-метаданные лендинга. Канонический адрес — punycode-форма
// (один домен — одна каноническая запись, как в основном сайте).
// JSON-LD: только проверяемые сведения о продавце — те же правила,
// что в ProHook_WebSite/shared/seo/schema.ts (без товарной разметки).
import { prohookContacts } from "~/config/links";
import { SITE_URL_ASCII } from "~/config/site";

const title = "ПроХук — официальный сайт: ресурсы сети магазинов";
const description =
  "ПроХук — сеть специализированных магазинов в Саратове, Энгельсе и Москве. Официальный сайт с каталогом, Telegram, ВКонтакте, адреса магазинов и контакты.";
const ogImage = `${SITE_URL_ASCII}og-image.png`;

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE_URL_ASCII}#organization`,
  name: "ПроХук",
  description:
    "Сеть розничных магазинов. Сайт — справочный каталог; продажа осуществляется только в магазинах после проверки совершеннолетия.",
  url: SITE_URL_ASCII,
  logo: `${SITE_URL_ASCII}brand/mark.webp`,
  email: prohookContacts.email,
  telephone: prohookContacts.phone,
  sameAs: [
    prohookContacts.vk,
    prohookContacts.telegram,
    prohookContacts.instagram,
  ],
  contactPoint: {
    "@type": "ContactPoint",
    telephone: prohookContacts.phone,
    contactType: "customer service",
    availableLanguage: ["Russian"],
  },
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL_ASCII}#website`,
  name: "ПроХук",
  inLanguage: "ru-RU",
  url: SITE_URL_ASCII,
  publisher: { "@id": `${SITE_URL_ASCII}#organization` },
};

useHead({
  title,
  link: [{ rel: "canonical", href: SITE_URL_ASCII }],
  meta: [
    { name: "description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: "ПроХук" },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: SITE_URL_ASCII },
    { property: "og:locale", content: "ru_RU" },
    { property: "og:image", content: ogImage },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    {
      property: "og:image:alt",
      content: "Фирменная метка ПроХук на жёлтом фоне",
    },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: ogImage },
  ],
  script: [
    {
      type: "application/ld+json",
      innerHTML: JSON.stringify(organizationSchema),
    },
    {
      type: "application/ld+json",
      innerHTML: JSON.stringify(websiteSchema),
    },
  ],
});
</script>

<template>
  <NuxtPage />
  <!-- Баннер согласия на аналитические cookie — только на клиенте:
       пререндеренный HTML не знает о решении посетителя. -->
  <ClientOnly>
    <LandingCookieConsent />
  </ClientOnly>
</template>
