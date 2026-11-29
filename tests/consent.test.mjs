// Юнит-тесты согласия на аналитические cookie и решения о загрузке счётчика.
// Запуск (Node 22.18+ — встроенное снятие типов): node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CONSENT_COOKIE_MAX_AGE,
  CONSENT_COOKIE_NAME,
  CONSENT_VERSION,
  buildConsent,
  buildConsentCookie,
  parseConsent,
  readConsent,
  registrableDomain,
} from "../app/config/consent.ts";
import {
  METRIKA_COUNTER_ID,
  isLocalHostname,
  resolveMetrika,
} from "../app/config/metrika.ts";

// ------------------------------------------------------------------ согласие

test("схема решения совпадает со схемой основного сайта", () => {
  assert.equal(CONSENT_COOKIE_NAME, "prohook-consent");
  assert.equal(CONSENT_VERSION, 1);
  assert.equal(CONSENT_COOKIE_MAX_AGE, 60 * 60 * 24 * 180);
  const state = buildConsent(true);
  assert.deepEqual(Object.keys(state).sort(), ["analytics", "ts", "v"]);
  assert.equal(state.v, 1);
  assert.equal(state.analytics, true);
  assert.equal(typeof state.ts, "number");
});

test("parseConsent читает объект, JSON и значение cookie основного сайта", () => {
  const encoded = "%7B%22v%22%3A1%2C%22analytics%22%3Atrue%2C%22ts%22%3A1%7D";
  for (const raw of [
    { v: 1, analytics: true, ts: 1 },
    '{"v":1,"analytics":true,"ts":1}',
    decodeURIComponent(encoded),
  ]) {
    assert.deepEqual(parseConsent(raw), { v: 1, analytics: true, ts: 1 });
  }
  assert.deepEqual(parseConsent('{"v":1,"analytics":false}'), {
    v: 1,
    analytics: false,
    ts: 0,
  });
});

test("parseConsent: всё вне схемы — отсутствие решения (баннер, без аналитики)", () => {
  for (const raw of [
    undefined,
    null,
    "",
    "   ",
    "not json",
    "{}",
    "[]",
    "1",
    "true",
    { v: 2, analytics: true, ts: 1 },
    { analytics: true },
    { v: 1, ts: 1 },
    { v: 1, analytics: "true", ts: 1 },
    { v: 1, analytics: 1, ts: 1 },
  ]) {
    assert.equal(parseConsent(raw), null, String(raw));
  }
});

test("readConsent находит решение среди остальных cookie", () => {
  const accepted = buildConsentCookie(buildConsent(true), {
    secure: true,
  });
  const declined = buildConsentCookie(buildConsent(false), {
    secure: false,
  });
  const header = `other=1; ${accepted}; _ym_uid=abc; second=value`;
  assert.equal(readConsent(header)?.analytics, true);
  assert.equal(readConsent(`a=b; ${declined}`)?.analytics, false);
  // Похожие имена не совпадают, битая кодировка — отсутствие решения.
  assert.equal(readConsent("xprohook-consent=%7B%22v%22%3A1%7D"), null);
  assert.equal(
    readConsent("prohook-consent=%7B%22v%22%3A1%2C%22analytics%22%3Atrue%"),
    null,
  );
  assert.equal(readConsent(""), null);
});

test("buildConsentCookie: атрибуты cookie и круговая запись-чтение", () => {
  const secure = buildConsentCookie(
    { v: 1, analytics: true, ts: 5 },
    {
      secure: true,
    },
  );
  assert.ok(secure.startsWith("prohook-consent="));
  assert.match(secure, /; Path=\//);
  assert.match(secure, /; Max-Age=15552000/);
  assert.match(secure, /; SameSite=Lax/);
  assert.match(secure, /; Secure$/);
  // Без Secure — для локального просмотра по http.
  const plain = buildConsentCookie(
    { v: 1, analytics: false, ts: 5 },
    {
      secure: false,
    },
  );
  assert.doesNotMatch(plain, /Secure/);
  assert.equal(readConsent(secure)?.analytics, true);
  assert.equal(readConsent(plain)?.analytics, false);
});

test("registrableDomain: корневой домен общий для домена и поддоменов", () => {
  assert.equal(
    registrableDomain("xn--j1ahceql.xn--p1ai"),
    "xn--j1ahceql.xn--p1ai",
  );
  assert.equal(
    registrableDomain("web.xn--j1ahceql.xn--p1ai"),
    "xn--j1ahceql.xn--p1ai",
  );
  assert.equal(registrableDomain("loyalty.прохук.рф"), "прохук.рф");
  assert.equal(registrableDomain("A.B.web.прохук.рф"), "прохук.рф");
  // IP и localhost: атрибут Domain не допускается.
  for (const host of [
    "127.0.0.1",
    "192.168.1.5",
    "localhost",
    "web.localhost",
    "[::1]",
    "::1",
    "",
  ]) {
    assert.equal(registrableDomain(host), "", host);
  }
});

// ------------------------------------------------------------------ счётчик

test("номер счётчика — тот же, что на основном сайте", () => {
  assert.equal(METRIKA_COUNTER_ID, "113582832");
});

test("isLocalHostname: локальные хосты и их поддомены", () => {
  for (const host of [
    "localhost",
    "LOCALHOST",
    "web.localhost",
    "127.0.0.1",
    "127.0.0.2",
    "[::1]",
    "::1",
    " 127.0.0.1 ",
  ]) {
    assert.equal(isLocalHostname(host), true, host);
  }
  for (const host of [
    "xn--j1ahceql.xn--p1ai",
    "web.xn--j1ahceql.xn--p1ai",
    "weblocalhost",
    "localhost.example.com",
    "127.0.0.1.example.com",
    "",
  ]) {
    assert.equal(isLocalHostname(host), false, host);
  }
});

test("resolveMetrika: домен и поддомены прохук.рф — счётчик грузится одинаково", () => {
  for (const hostname of [
    "xn--j1ahceql.xn--p1ai",
    "прохук.рф",
    "web.xn--j1ahceql.xn--p1ai",
    "www.xn--j1ahceql.xn--p1ai",
    "loyalty.xn--j1ahceql.xn--p1ai",
  ]) {
    assert.equal(
      resolveMetrika({ setting: "auto", prod: true, hostname }),
      true,
      hostname,
    );
    // В dev-сборке на том же хосте счётчик не грузится.
    assert.equal(
      resolveMetrika({ setting: "auto", prod: false, hostname }),
      false,
      hostname,
    );
  }
  // Значение по умолчанию — auto.
  assert.equal(
    resolveMetrika({
      setting: undefined,
      prod: true,
      hostname: "xn--j1ahceql.xn--p1ai",
    }),
    true,
  );
});

test("resolveMetrika: локальный просмотр сборки не шлёт данные; 0 и 1 — принудительно", () => {
  for (const hostname of ["127.0.0.1", "localhost", "web.localhost", "[::1]"]) {
    assert.equal(
      resolveMetrika({ setting: "auto", prod: true, hostname }),
      false,
      hostname,
    );
  }
  assert.equal(
    resolveMetrika({
      setting: "0",
      prod: true,
      hostname: "xn--j1ahceql.xn--p1ai",
    }),
    false,
  );
  assert.equal(
    resolveMetrika({ setting: "1", prod: false, hostname: "127.0.0.1" }),
    true,
  );
  // Nuxt приводит числовые значения env к number.
  assert.equal(
    resolveMetrika({ setting: 1, prod: false, hostname: "127.0.0.1" }),
    true,
  );
});
