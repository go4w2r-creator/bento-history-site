# Handoff — Bento_history (максимум 30 строк)

## Текущее состояние (2026-12-27)
- Этап 1 закрыт: медиа-пайплайн `scripts/process_media.py` (обрезка UI, 4:5/1:1, WebP+миниатюры, manifest, пропуск готового, чистка устаревших записей).
- Контракт: `AGENTS.md`, `README.md`, `docs/{invariants,architecture,roadmap,handoff}.md`, `.env.example`; `.env` локально (временный пароль админки `admin1234`, в git не попадает).
- Этапы 2–3 готовы: лендинг `web/index.html` + CSS (`fonts/base/components/sections`) + JS-модули (`config/data/slots/gallery/constructor/main`) + SVG-ассеты (`icons`, `hero-bento`, `favicon`), шрифты локально в `web/assets/fonts/`.
- Предпросмотр: `node scripts/dev_server.mjs` → http://localhost:5173 (слушает `0.0.0.0`, печатает LAN-адреса).

## Решения
- Фронтенд без сборщика; бэкенд позже — Node 24 + Express + `node:sqlite`.
- Галерея читает `media/manifest.json`; пока файла нет — пустое состояние и SVG-иллюстрация в hero.
- Конструктор: 6 шагов, календарь через `GET /api/slots` (таймаут 1.5 с), при 404/ошибке — локальное расписание (со «завтра» + 120 дней, лимит 2).
- Визитка заказа: номер `BH-DDMM-XXXX` на клиенте, текст копируется в буфер, кнопки MAX (https://max.ru/) и Telegram; заказ сохраняется в `localStorage` (`bh_orders`).
- Референс: превью на клиенте до 8 МБ, файл в чат отправляется вручную (загрузка на сервер — позже).

## Проверки
- `node --check web/js/*.js scripts/dev_server.mjs` — OK.
- `curl`: `/`, css, js, svg, woff2 → 200; `/media/manifest.json` и `/api/slots` → 404 (ожидаемо, fallback работает); `/../.env` → 404.
- Не проверено: визуал на реальном телефоне (360/768/1280), поведение с реальным `manifest.json`.

## Следующие шаги
- Проверить вёрстку на телефоне; закинуть скриншоты работ в `raw_screens/<категория>/` и прогнать `process_media.py`.
- Этап 4: API (слоты, заказы, загрузка референса, заглушки `server/modules/{payments,delivery}.mjs`); этап 5: админка; этап 6: VPS/деплой.

## Открытые вопросы
- Скриншоты работ и отзывов от Елены; сроки изготовления и условия доставки для FAQ; deep-link профиля MAX.
