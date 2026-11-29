# Развёртывание лендинга «Прохук» и переезд основного сайта на web.прохук.рф

> ✅ **Миграция ВЫПОЛНЕНА 29.11.2026** на сервере `vapeserver`
> (admin@5.63.158.22:22222). Отличия от плана, обнаруженные по месту:
>
> - WebSocket-`map $http_upgrade $connection_upgrade` объявлялся в старом
>   `sites-enabled/prohook` и используется конфигами `bunker*` — он перенесён
>   в новый конфиг лендинга `xn--j1ahceql.xn--p1ai.conf` (не удалять).
> - На корневом домене сохранён `location ^~ /app/` → NestJS :3007 —
>   Telegram Mini App продолжает работать на `прохук.рф/app/`.
> - Security-заголовки лендинга вынесены в сниппет
>   `/etc/nginx/snippets/prohook-landing-security-headers.conf` и включаются
>   `include`'ом в каждом location со своим `add_header` (Cache-Control),
>   иначе nginx-наследование заголовков теряет CSP/HSTS на HTML.
> - На `web.*` nginx НЕ дублирует заголовки Nitro (в §5.2 плана дубль HSTS).
> - `.env` основного сайта: добавлена строка
>   `NUXT_PUBLIC_SITE_URL=https://web.xn--j1ahceql.xn--p1ai`, сервис
>   `prohook.service` перезапущен; canonical/sitemap уже отдают web.*.
> - Сертификаты: корневой (apex+www, до 06.01.2027) существовал; для
>   `web.*` выпущен новый (до 27.02.2027), автопродление certbot'ом.
> - Бэкап до правок: `/root/nginx-backup-20261129`; откат лендинга —
>   вернуть симлинк `sites-enabled/prohook` (старый proxy-конфиг остался
>   в `sites-available/prohook`), §7 ниже.
> - TTL DNS-записей — 86400 (не снижался: обе записи уже указывали на
>   этот сервер, переезда IP не было).

Целевая схема:

| Домен (кириллица) | Домен (punycode)            | Что находится                                                     |
| ----------------- | --------------------------- | ----------------------------------------------------------------- |
| `прохук.рф`       | `xn--j1ahceql.xn--p1ai`     | **Лендинг** — статика из `ProHook_Landing/.output/public`         |
| `web.прохук.рф`   | `web.xn--j1ahceql.xn--p1ai` | **Основной сайт** — Nuxt-приложение `ProHook_WebSite` (SSR, Node) |

Везде ниже используется punycode-форма: Nginx, certbot, DNS-панели и
заголовки `Host` работают с ASCII-доменами. Кириллическая запись —
только для пользователя.

---

## 1. Сборка лендинга

```bash
cd ProHook_Landing
npm ci          # или npm install
npm run generate   # → .output/public (статические файлы)
```

Артефакт — каталог `.output/public` (index.html, `_nuxt/*`, `brand/*`,
`og-image.png`, `robots.txt`, `sitemap.xml`, шрифты). Ведёт себя как
обычный статический сайт: node-процесс не нужен.

Проверка перед выкладкой:

```bash
python3 -m http.server 4173 -d .output/public   # локальный просмотр
node tests/visual-check.mjs --base http://127.0.0.1:4173
```

## 2. DNS

Пока TTL записей — 300 с (сократить за сутки до миграции, после —
вернуть обычный).

```
xn--j1ahceql.xn--p1ai.      300  IN  A      <IP сервера>
web.xn--j1ahceql.xn--p1ai.  300  IN  A      <IP сервера>
# если есть IPv6 — такие же AAAA-записи
```

Оба имени указывают на один сервер: Nginx разруливает по `server_name`.
Поддомен `web` можно создать заранее — до миграции он не используется.

## 3. SSL-сертификаты

После появления DNS-записей:

```bash
sudo certbot certonly --nginx \
  -d xn--j1ahceql.xn--p1ai \
  --cert-name xn--j1ahceql.xn--p1ai

sudo certbot certonly --nginx \
  -d web.xn--j1ahceql.xn--p1ai \
  --cert-name web.xn--j1ahceql.xn--p1ai
```

- Оба сертификата выпускаются **заранее**, до переключения — окно простоя
  не тратится на выпуск.
- Основной сайт уже отдаёт `Strict-Transport-Security: max-age=31536000;
includeSubDomains`, поэтому сертификат для `web.*` обязан быть рабочим
  к моменту первого обращения.
- Автопродление уже настроено certbot'ом (добавить оба `--cert-name`
  в таймер не требуется — certbot продлевает все сертификаты).

## 4. Размещение файлов на сервере

```bash
# статика лендинга
sudo mkdir -p /var/www/prohook-landing
sudo rsync -a --delete .output/public/ /var/www/prohook-landing/

# основной сайт — как сейчас (пример: /srv/prohook-web, процесс на 127.0.0.1:3000)
```

Обновление лендинга в будущем — повторный `rsync` (атомарность: rsync
сначала пишет, потом удаляет лишнее; для полного zero-downtime —
`--delay-updates` или выпуск через симлинк-каталог с датой).

## 5. Конфигурация Nginx

Файлы: `/etc/nginx/sites-available/xn--j1ahceql.xn--p1ai.conf` и
`web.xn--j1ahceql.xn--p1ai.conf`. Оригинальная конфигурация основного
сайта должна быть сохранена в git/бэкапе до правок.

### 5.1. Лендинг — прохук.рф

```nginx
# /etc/nginx/sites-available/xn--j1ahceql.xn--p1ai.conf
server {
    listen 80;
    listen [::]:80;
    server_name xn--j1ahceql.xn--p1ai www.xn--j1ahceql.xn--p1ai;
    return 301 https://xn--j1ahceql.xn--p1ai$request_uri;
}

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name xn--j1ahceql.xn--p1ai;

    ssl_certificate     /etc/letsencrypt/live/xn--j1ahceql.xn--p1ai/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/xn--j1ahceql.xn--p1ai/privkey.pem;

    root /var/www/prohook-landing;
    index index.html;

    # --- Безопасность (сборка их уже предполагает; при статике
    # заголовки нужно ставить именно на Nginx) ---
    add_header Content-Security-Policy "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self'; script-src 'self' 'unsafe-inline'; frame-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'" always;
    add_header X-Frame-Options "DENY" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=(), usb=()" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # --- Кэш ---
    # HTML — всегда свежий (копирайтный год и содержимое страницы)
    location = /index.html { add_header Cache-Control "no-cache" always; }
    location = /           { add_header Cache-Control "no-cache" always; }
    # Хэшированные ассеты сборки и шрифты — на год, immutable.
    # Собственные ассеты лендинга тоже живут под /_nuxt/ — редиректить
    # этот префикс нельзя; старые пути прежних сборок основного сайта
    # вне поисковой выдачи и безвредно отдадут 404.
    location /_nuxt/       { add_header Cache-Control "public, max-age=31536000, immutable" always; }
    location /fonts/       { add_header Cache-Control "public, max-age=31536000, immutable" always; }
    location /brand/       { add_header Cache-Control "public, max-age=31536000, immutable" always; }
    location = /og-image.png { add_header Cache-Control "public, max-age=604800" always; }

    # --- Старые внутренние URL основного сайта ---
    # Всё, что было страницами/API основного сайта на корневом домене,
    # уезжает на web.прохук.рф с сохранением пути (301 — SEO переезжает
    # вместе со страницами; на новом домене canonical уже правильные).
    location ~ ^/(?:about|stores|contacts|information|partners|privacy|personal-data|login|register|account|search|reserve|catalog|product)(?:/|$) {
        return 301 https://web.xn--j1ahceql.xn--p1ai$request_uri;
    }
    location /api/ {
        return 301 https://web.xn--j1ahceql.xn--p1ai$request_uri;
    }

    # --- Сжатие ---
    gzip on;
    gzip_comp_level 5;
    gzip_min_length 1024;
    gzip_types text/html text/css application/javascript application/json image/svg+xml application/xml;
    # при наличии brotli: brotli on; brotli_types ... (быстрее и меньше gzip)

    location / {
        try_files $uri $uri/ =404;
    }
}
```

Примечание: Nuxt кладёт 200.html/404.html в корень сборки — для SPA-фоллбэка
они не нужны (лендинг одностраничный), но и не мешают.

### 5.2. Основной сайт — web.прохук.рф

```nginx
# /etc/nginx/sites-available/web.xn--j1ahceql.xn--p1ai.conf
server {
    listen 80;
    listen [::]:80;
    server_name web.xn--j1ahceql.xn--p1ai;
    return 301 https://web.xn--j1ahceql.xn--p1ai$request_uri;
}

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name web.xn--j1ahceql.xn--p1ai;

    ssl_certificate     /etc/letsencrypt/live/web.xn--j1ahceql.xn--p1ai/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/web.xn--j1ahceql.xn--p1ai/privkey.pem;

    # --- Заголовки безопасности — те же, что сейчас ставит Nitro
    # (nuxt.config.ts routeRules). После переезда Nginx может оставить
    # их в Nitro — тогда эти add_header убрать, чтобы не дублировать.
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    location / {
        proxy_pass http://127.0.0.1:3000;   # текущий порт основного сайта
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
        proxy_set_header X-Forwarded-Host web.xn--j1ahceql.xn--p1ai;
        proxy_read_timeout 60s;
    }
}
```

Проверить и включить:

```bash
sudo nginx -t
sudo ln -sf /etc/nginx/sites-available/xn--j1ahceql.xn--p1ai.conf      /etc/nginx/sites-enabled/
sudo ln -sf /etc/nginx/sites-available/web.xn--j1ahceql.xn--p1ai.conf  /etc/nginx/sites-enabled/
sudo systemctl reload nginx
```

### 5.3. Порядок переключения (одна операция, ~5 минут)

1. Убедиться, что DNS `web` уже резолвится, сертификаты выпущены.
2. Выложить статику лендинга в `/var/www/prohook-landing`.
3. Положить оба конфига Nginx, `nginx -t`, `reload`.
4. Остановить (или перенаправить) текущий server block основного сайта
   на корневом домене, чтобы `прохук.рф` больше не проксировал старый
   сайт (это делает новый конфиг лендинга — старый удалить/disable).
5. Обновить переменную окружения основного сайта
   `NUXT_PUBLIC_SITE_URL=https://web.прохук.рф` (canonical, sitemap,
   JSON-LD читают её из runtimeConfig) и перезапустить процесс.
6. Прогнать чек-лист (§6).

## 6. Чек-лист после переезда

```bash
# Редиректы старых URL (каждый должен отдать 301 на web.*)
curl -sI https://xn--j1ahceql.xn--p1ai/contacts     | grep -i location
curl -sI https://xn--j1ahceql.xn--p1ai/catalog/vapes | grep -i location
curl -sI https://xn--j1ahceql.xn--p1ai/api/catalog-meta | grep -i location

# Лендинг
curl -sI https://xn--j1ahceql.xn--p1ai/ | grep -iE "content-security|cache-control"
curl -s https://xn--j1ahceql.xn--p1ai/robots.txt
curl -s https://xn--j1ahceql.xn--p1ai/sitemap.xml

# Основной сайт на новом домене
curl -sI https://web.xn--j1ahceql.xn--p1ai/ | head
curl -s https://web.xn--j1ahceql.xn--p1ai/sitemap.xml | head -3
curl -s https://web.xn--j1ahceql.xn--p1ai/ | grep -o "<link rel=\"canonical\"[^>]*>" | head -1
```

В браузере вручную:

- [ ] Лендинг открывается, все 6 кнопок ведут на рабочие адреса.
- [ ] Основной сайт: каталог открывается, товары грузятся (`/api/*`),
      поиск, карточка товара.
- [ ] Age gate 18+ подтверждается и запоминается.
- [ ] Согласие на cookies принимается и «Настройки» сохраняются.
- [ ] Вход/регистрация (сессия) работает; выход тоже.
- [ ] Яндекс.Метрика: хиты видны в отчёте «Вебвизор/Текущие посетители»
      (счётчик 113582832; проверять с домена web.*). Перед проверкой —
      в настройках счётчика (Настройки → Счётчик) добавить `web.прохук.рф`
      в «Дополнительные адреса сайтов»; если включено «Принимать данные
      только с указанных адресов сайтов» — отметить «Включая поддомены».
      Подробности: `ProHook_WebSite/YANDEX_METRIKA_SETUP.md` §10.
- [ ] Яндекс.Вебмастер: домен добавлен, sitemap подан.
- [ ] Яндекс.Карты на `/contacts`: карта загружается (ключ карт
      ограничен по referrer'у — если ключ привязан к домену, выпустить
      новый для web.прохук.рф и обновить
      `NUXT_PUBLIC_YANDEX_MAPS_API_KEY`).
- [ ] SmartCaptcha на форме резерва: виджет показывается и проверяется.

### Cookies и CORS после смены домена

Cookies основного сайта (`prohook-age-confirmed`, `prohook-store`,
`prohook-selection`, cookie согласия, сессионные) ставятся host-only
на тот хост, с которого пришёл ответ. После переезда:

- пользователи, подтвердившие возраст на `прохук.рф`, при первом визите
  на `web.прохук.рф` подтвердят его заново — разово, не ошибка;
- CORS не требуется: основной сайт делает все API-запросы same-origin
  (`/api/*` на том же хосте), и после переезда это остаётся верным;
- если cookie-состояние хочется перенести — заранее выпустить релиз,
  где cookies ставятся с `domain: ".прохук.рф"` (за N дней до
  переключения): тогда и `прохук.рф`, и `web.прохук.рф` их читают.
  Решение принимает владелец (затрагивает приватность согласия);
- CSP основного сайта не трогать: `connect-src 'self'` покрывает
  same-origin запросы на новом домене автоматически.

### Переменные окружения основного сайта (после переезда)

| Переменная                                                                               | Значение                                                           |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `NUXT_PUBLIC_SITE_URL`                                                                   | `https://web.прохук.рф`                                            |
| `NUXT_PUBLIC_YANDEX_MAPS_API_KEY`                                                        | без изменений, если ключ не привязан к домену; иначе перевыпустить |
| `NUXT_PUBLIC_SMARTCAPTCHA_CLIENT_KEY`                                                    | без изменений                                                      |
| `NUXT_PUBLIC_METRIKA_ENABLED`                                                            | `auto` — остаётся (условие — публичный домен)                      |
| server-side (`MOYSKALD_TOKEN`, `TELEGRAM_*`, `TEYCA_API_KEY`, `SMARTCAPTCHA_SERVER_KEY`) | без изменений                                                      |

## 7. Откат

Каждый шаг обратим:

1. **Откат лендинга** (вернуть основной сайт на корневой домен):
   включить прежний server block основного сайта, отключить конфиг
   лендинга (`nginx -t && systemctl reload nginx`). Статика лендинга
   остаётся в `/var/www/prohook-landing` — к ней можно вернуться.
2. **Откат переезда основного сайта** (лендинг остаётся на корне,
   основной сайт возвращается): вернуть `NUXT_PUBLIC_SITE_URL=https://прохук.рф`,
   перезапустить; в конфиге лендинга блоки редиректов заменить на
   `location / { proxy_pass http://127.0.0.1:3000; ... }` (готовый
   файл-вариант хранить рядом: `*.conf.rollback`).
3. **DNS-откат** — вернуться к прежним записям (TTL 300 делает это
   быстрым).
4. Гарантия: Nginx-конфиги до правок сохраняются в git
   (`/etc/nginx` → `git init` или копия в `/root/nginx-backup-<date>`).

## 8. Что не входит в эту миграцию

- Перенос БД/данных основного сайта не требуется: у него нет
  собственной БД (каталог из внешнего API МойСклад, сессии в файловом
  хранилище) — процесс просто продолжает работать на своём порту.
- Яндекс.Метрика лендинга подключена 29.11.2026 (тот же счётчик 113582832,
  что на основном сайте; код в `app/plugins/yandex-metrika.client.ts`,
  решение о загрузке — `app/config/metrika.ts`): аналитические cookie —
  только после согласия через баннер (LandingCookieConsent, cookie
  `prohook-consent`, решение совместимо со схемой основного сайта);
  без решения счётчик не грузится вовсе, «×» — отказ. Ссылка «Файлы
  cookie» в подвале переоткрывает баннер; отзыв удаляет `_ym_*` (в т.ч.
  с корневого домена `.прохук.рф`) и перезагружает страницу.
  Для локальных прогонов счётчика — `NUXT_PUBLIC_METRIKA_ENABLED=1
npm run generate` и `node tests/consent-check.mjs` (сеть до
  mc.yandex.ru перекрывается заглушкой). Скрипт правки CSP на сервере —
  `scripts/update-server-csp.sh` (sudo; бэкап сниппета + `nginx -t`).
