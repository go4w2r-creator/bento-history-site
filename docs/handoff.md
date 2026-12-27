# Handoff — Bento_history (максимум 30 строк)

## Текущее состояние (2026-12-27)
- Медиа: 50 реальных фото из Загрузок разложены в `raw_screens/<категория>/` (bento_art 13, process 13, reviews 8, bento_min 6, bento_xl 6, tiramisu 3, cake_to_go 1; pp_bez_sahara пусто), прогнан `process_media.py --force` → `public/media/` (WebP 4:5 + 1:1 + миниатюры + `manifest.json`).
- Флаги имени в `process_media.py`: `hero_` → `hero:true` (без обрезки UI), `about_` → `about:true`; префикс не попадает в `title`/`slug`. Hero — `bento_min/lyubov` («Любовь»), фото «О кондитере» — `process/elena-portret` (портрет в шоколадной футболке, ручная обрезка 4:5 по грудь; «Елена с бенто» — в галерее процесса).
- UI: бейдж «Хит» — в верхнем углу карточки, `builder-bar` скрывается при видимой `.summary-card`, tap-highlight отключён.
- Конструктор — пошаговый визард (7 шагов: формат → бисквит → крем → начинка → декор/допы → дата → итог): прогресс-бар, «← Назад», кликабельные точки посещённых шагов, автопереход через 220 мс после одиночного выбора, кнопки «Выбрать дату →»/«Пропустить», скролл к `#constructor` при смене шага. Валидация перебрасывает на первый незаполненный шаг.
- GitHub Pages: `node scripts/build_pages.mjs` собирает `docs/` (web + media + `.nojekyll`, все пути относительные). На `*.github.io` `apiBase='./api'` → календарь работает на локальном расписании.
- Шрифты и иконки локальные; бэкенда нет (этап 4+ впереди).

## Проверки
- `python3 -m py_compile scripts/process_media.py`, `node --check web/js/*.js scripts/*.mjs` — OK.
- `docs/` под префиксом `/bento-history-site/`: index, css, js, woff2, manifest.json, hero/about/review webp, icons.svg → 200.
- Отзывы (8 шт.) проверены визуально: текст сохранён, лишний UI не мешает.
- Не проверено: визард и PNG-карточка на живом телефоне (360px, `navigator.share`, шрифты на canvas, длинные надписи/допы).

## Следующие шаги
- Запушить репозиторий на GitHub и включить Pages (Source: `main` / `docs`) — ссылка для заказчицы.
- Проверить на телефоне: карточка «Фейхоа», скрытие `builder-bar` у `.summary-card`, фото в hero/about.
- Этап 4: API (слоты, заказы, загрузка референса, заглушки payments/delivery); этап 5: админка; этап 6: VPS.

## Открытые вопросы
- Сроки изготовления и условия доставки для FAQ; deep-link профиля MAX; ПП-фото для `pp_bez_sahara`.
