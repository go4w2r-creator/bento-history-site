# Bento_history — сайт-визитка и конструктор заказов (bentohistory.ru)

Домашний кондитер Елена Шахрай, г. Чехов. Бренд Bento_history.
Этап: 2 (лендинг) → далее конструктор, API, админка, деплой на VPS.

## Стек и команды
- Фронтенд: статический HTML5 + CSS3 + vanilla JS (ES-модули), без сборщика — `web/`.
- Бэкенд (этап 4): Node 24 + Express + `node:sqlite`; раздаёт `web/` и `public/`.
- Медиа: Python 3 + Pillow — `scripts/process_media.py`.
- Предпросмотр: `node scripts/dev_server.mjs` → http://localhost:5173 (web/ + `/media` из public/media).
- Обработка фото: `python3 scripts/process_media.py` (`--force`, `--trim off`, `--category`).
- Проверки: `node --check web/js/*.js`, `python3 -m py_compile scripts/process_media.py`.

## Архитектура
- `web/` — лендинг: `index.html`, `css/` (fonts, base, components, sections), `js/` (config, data, gallery, main), `assets/` (шрифты, favicon, SVG).
- `public/media/` — результат медиа-пайплайна + `manifest.json` (единственный источник фото для галереи).
- `raw_screens/<категория>/` — исходники (read-only, в git не попадают).
- `server/` — будущий API; `server/modules/` — заглушки payments (ФНС «Мой налог») и delivery (Яндекс Доставка).
- `data/` — SQLite/JSON-база (в git не попадает).
- Детали: `docs/architecture.md`, план — `docs/roadmap.md`, инварианты — `docs/invariants.md`.

## Специфика
- Mobile-first: 85% трафика со смартфонов; проверять ширину 360px.
- Стиль: тёплый минимализм, палитра и шрифты — в `docs/invariants.md`; без неона, дешёвых рамок и визуального шума.
- Цены, контакты, ссылки — из `docs/invariants.md` и `web/js/config.js` / `web/js/data.js`; не выдумывать отзывы, сроки и условия доставки.
- Секреты — только в `.env` (в git не коммитить); `.env.example` — без реальных значений.
- Галерея сама подхватывает новые фото из `public/media/manifest.json` после прогона `process_media.py`.
- Тексты на сайте — по-русски, «вы» с маленькой буквы в обращении к гостю (тёплый, но не панибратский тон).
