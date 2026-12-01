#!/bin/sh
# Правка CSP-сниппета Nginx лендинга: добавляет mc.yandex.ru (счётчик
# Яндекс.Метрики 113582832) в img-src, connect-src и script-src.
#
# ВАЖНО: весь CSP — ОДНА строка add_header, все директивы внутри кавычек.
# Замена по подстрокам (s|'self'|…|) внутри строки заденет ПЕРВОЕ вхождение
# — то есть чужую директиву (default-src): именно так сломался первый
# вариант этого скрипта 30.11.2026 и потребовал ручной починки сниппета.
# Поэтому здесь строка CSP заменяется ЦЕЛИКОМ на эталонную.
#
# Счётчик включается кодом только после согласия посетителя на
# аналитические cookie (152-ФЗ); CSP должен пропускать его заранее —
# запросы без согласия из браузера не уходят.
#
# Запуск на сервере (нужен sudo-пароль admin):
#   scp -P 22222 scripts/update-server-csp.sh admin@5.63.158.22:/tmp/
#   ssh -t -p 22222 admin@5.63.158.22 'sudo sh /tmp/update-server-csp.sh'
#
# Что делает: бэкап сниппета, замена строки CSP целиком, nginx -t и только
# при успехе — reload. Откат: восстановить файл из $BACKUP и reload.
set -eu

SNIPPET=/etc/nginx/snippets/prohook-landing-security-headers.conf
BACKUP="${SNIPPET}.bak-$(date +%Y%m%d-%H%M%S)"

# Эталонная строка CSP (одинарные кавычки внутри — по sed-правилу '"'"').
CORRECT='add_header Content-Security-Policy "default-src '"'"'self'"'"'; img-src '"'"'self'"'"' data: https://mc.yandex.ru; style-src '"'"'self'"'"' '"'"'unsafe-inline'"'"'; font-src '"'"'self'"'"'; connect-src '"'"'self'"'"' https://mc.yandex.ru; script-src '"'"'self'"'"' '"'"'unsafe-inline'"'"' https://mc.yandex.ru; frame-src '"'"'self'"'"'; object-src '"'"'none'"'"'; base-uri '"'"'self'"'"'; form-action '"'"'self'"'"'; frame-ancestors '"'"'none'"'"'" always;'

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
# И Spoiled-состояние 30.11.2026 (mc.yandex.ru в default-src/style-src)
# тоже правится: строка заменяется целиком.

cp "$SNIPPET" "$BACKUP"
echo "Бэкап: $BACKUP"

sed -i "/^add_header Content-Security-Policy /c\\$CORRECT" "$SNIPPET"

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
