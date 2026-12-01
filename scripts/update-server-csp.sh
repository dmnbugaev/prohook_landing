#!/bin/sh
# Правка CSP-сниппета Nginx лендинга: правильная строка CSP с mc.yandex.ru
# (счётчик Яндекс.Метрики 113582832; img-src, connect-src, script-src).
#
# История: первый вариант скрипта делал построчные замены s|'self'|…| внутри
# строки add_header — а весь CSP это ОДНА строка, и замена задевала ПЕРВОЕ
# вхождение (чужую директиву default-src). Инцидент 30.11.2026, сниппет
# чинился вручную. Теперь скрипт записывает сниппет ЦЕЛИКОМ из heredoc —
# переносимо (BSD/GNU sed) и идемпотентно.
#
# Счётчик включается кодом только после согласия посетителя на
# аналитические cookie (152-ФЗ); CSP должен пропускать его заранее —
# запросы без согласия из браузера не уходят.
#
# Запуск на сервере (нужен sudo-пароль admin):
#   scp -P 22222 scripts/update-server-csp.sh admin@5.63.158.22:/tmp/
#   ssh -t -p 22222 admin@5.63.158.22 'sudo sh /tmp/update-server-csp.sh'
#
# Что делает: бэкап сниппета, полная перезапись из heredoc ниже, nginx -t
# и только при успехе — reload. Откат: восстановить файл из $BACKUP.
set -eu

SNIPPET=/etc/nginx/snippets/prohook-landing-security-headers.conf
BACKUP="${SNIPPET}.bak-$(date +%Y%m%d-%H%M%S)"

if [ ! -f "$SNIPPET" ]; then
    echo "Сниппет не найден: $SNIPPET" >&2
    exit 1
fi

# Идемпотентность: правильное состояние — ничего не делать.
if grep -q "connect-src 'self' https://mc.yandex.ru; script-src 'self' 'unsafe-inline' https://mc.yandex.ru" "$SNIPPET" &&
    ! grep -q "default-src 'self' https://mc.yandex.ru" "$SNIPPET"; then
    echo "CSP уже содержит mc.yandex.ru корректно — правка не требуется."
    exit 0
fi

cp "$SNIPPET" "$BACKUP"
echo "Бэкап: $BACKUP"

cat > "$SNIPPET" <<'EOF'
# Security-заголовки лендинга (прохук.рф).
# ВАЖНО: add_header наследуется location'ом только если в нём нет СВОИХ
# add_header — поэтому сниппет включается и на уровне server{}, и в каждом
# location, который задаёт Cache-Control (иначе CSP/HSTS теряются на HTML).
# mc.yandex.ru — счётчик Яндекс.Метрики 113582832 (под согласием, 152-ФЗ):
# script-src (tag.js), img-src (пиксели), connect-src (watch/hit).
add_header Content-Security-Policy "default-src 'self'; img-src 'self' data: https://mc.yandex.ru; style-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self' https://mc.yandex.ru; script-src 'self' 'unsafe-inline' https://mc.yandex.ru; frame-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'" always;
add_header X-Frame-Options "DENY" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=(), usb=()" always;
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
EOF

echo "=== обновлённый сниппет ==="
cat "$SNIPPET"

if ! nginx -t; then
    echo "nginx -t провален — откатываю правку." >&2
    cp "$BACKUP" "$SNIPPET"
    nginx -t
    exit 1
fi

systemctl reload nginx
echo "Nginx перезагружен. Проверка: curl -sI https://xn--j1ahceql.xn--p1ai/ | grep -i content-security"
