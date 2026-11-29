#!/bin/sh
# Правка CSP-сниппета Nginx лендинга: добавляет mc.yandex.ru (счётчик
# Яндекс.Метрики 113582832) в script-src, img-src и connect-src.
#
# Счётчик включается кодом только после согласия посетителя на
# аналитические cookie (152-ФЗ); CSP должен пропускать его заранее —
# запросы без согласия из браузера не уходят.
#
# Запуск на сервере vapeserver (нужен sudo-пароль admin):
#
#   scp -P 22222 scripts/update-server-csp.sh admin@5.63.158.22:/tmp/
#   ssh -t -p 22222 admin@5.63.158.22 'sh /tmp/update-server-csp.sh'
#
# Что делает: бэкап сниппета, замена трёх директив, nginx -t и только при
# успехе — reload. Согласие на запуск даёт владелец (интерактивный sudo).
set -eu

SNIPPET=/etc/nginx/snippets/prohook-landing-security-headers.conf
BACKUP="${SNIPPET}.bak-$(date +%Y%m%d-%H%M%S)"

if [ ! -f "$SNIPPET" ]; then
    echo "Сниппет не найден: $SNIPPET" >&2
    exit 1
fi
if grep -q "mc.yandex.ru" "$SNIPPET"; then
    echo "mc.yandex.ru уже есть в CSP — правка не требуется."
    exit 0
fi

cp "$SNIPPET" "$BACKUP"
echo "Бэкап: $BACKUP"

# По одной директиве, только если host ещё не упомянут в ней.
sed -i.bak-tmp \
    -e "/img-src /s/data:/data: https:\/\/mc.yandex.ru/" \
    -e "/connect-src /s/'self'/'self' https:\/\/mc.yandex.ru/" \
    -e "/script-src /s/'unsafe-inline'/'unsafe-inline' https:\/\/mc.yandex.ru/" \
    "$SNIPPET"
rm -f "${SNIPPET}.bak-tmp"

echo "=== обновлённый сниппет ==="
cat "$SNIPPET"

if ! nginx -t 2>&1; then
    echo "nginx -t провален — откатываю правку." >&2
    cp "$BACKUP" "$SNIPPET"
    nginx -t
    exit 1
fi

sudo systemctl reload nginx
echo "Nginx перезагружен. Проверка: curl -sI https://прохук.рф/ | grep -i content-security"
