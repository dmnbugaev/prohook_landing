/**
 * Единый источник адресов лендинга. Домен кириллический: во всех
 * машинных представлениях (canonical, OG, sitemap) используем
 * punycode-форму xn--j1ahceql.xn--p1ai — WHATWG URL сериализует хост в
 * ASCII автоматически. Одна каноническая форма исключает дубли между
 * кириллической и punycode-записью (тот же подход в основном сайте,
 * shared/seo/site.ts).
 */

export const SITE_URL = "https://прохук.рф";

/** punycode-форма основного домена (canonical, OG, sitemap). */
export const SITE_URL_ASCII = new URL(SITE_URL).href;

/** Основной сайт — каталог, наличие, юридические страницы. */
export const WEB_BASE = "https://web.прохук.рф";
