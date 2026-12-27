# Handoff — Bento_history (максимум 30 строк)

## Текущее состояние (2026-12-27)
- Этап 1 закрыт: медиа-пайплайн `scripts/process_media.py` проверен (обрезка UI, 4:5/1:1, WebP+миниатюры, manifest, пропуск готового, чистка устаревших записей); тестовые файлы удалены.
- Контракт проекта: `AGENTS.md`, `README.md`, `docs/{invariants,architecture,roadmap,handoff}.md`, `.env.example`; `.env` создан локально (пароль админки временный `admin1234`, в git не попадает).
- Шрифты Cormorant Garamond + Manrope (variable woff2, cyrillic+latin, ~158 КБ) лежат в `web/assets/fonts/`.
- Этап 2 (лендинг): в работе — статический `web/` (HTML/CSS/JS без сборщика), предпросмотр `node scripts/dev_server.mjs` (порт 5173).

## Решения
- Фронтенд без сборщика (быстро на Termux, лёгкий деплой); бэкенд позже — Node 24 + Express + `node:sqlite`.
- Галерея читает `media/manifest.json`; hero подставляет первое фото бенто, пока фото нет — SVG-иллюстрация.
- MAX: кнопка ведёт на https://max.ru/ + копирование текста визитки заказа; резерв — Telegram https://t.me/bento_history.
- Цены и состав зафиксированы в `web/js/data.js` и `docs/invariants.md`.

## Проверки
- `python3 scripts/process_media.py` — 0 обработано, 0 ошибок (после чистки).
- `node --check web/js/*.js` — по факту готовности этапа 2.

## Следующие шаги
- Доделать и проверить этап 2 (360px, 768px, 1280px; доступность; без внешних CDN).
- Этап 3: конструктор + карточка заказа; этап 4: API; этап 5: админка; этап 6: VPS/деплой.

## Открытые вопросы
- Скриншоты работ от Елены (ждутся в `raw_screens/<категория>/`).
- Сроки изготовления и условия доставки для FAQ; deep-link профиля MAX.
