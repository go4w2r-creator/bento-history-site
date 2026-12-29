# HANDOFF — bento-history-site

1. **Текущий этап:** Этап 4.2 — хотфикс пустых секций и шага 04, смена Hero/og-cover. Завершён, без коммита/push.

2. **Корневая причина (3 связанных регресса с Этапа 3):**
   - `web/js/constructor.js`: не импортированы `DELIVERY_MODES`, `TIME_SLOTS` и не инициализированы поля `state` → `ReferenceError` в `initConstructor()` (строка `DELIVERY_MODES.map`); `main.js` без try/catch обрывался на `initConstructor()`, поэтому не выполнялись `initMedia()`, `initYear()`, `initCertificate()` и главное — `initReveal()` → все `.reveal` секции оставались `opacity: 0` (пустые бежевые экраны).
   - После починки импортов всплыл второй `ReferenceError`: функция `flavorComplete()` вызывалась, но не была объявлена → `syncFlavorMode()` обрывал инициализацию до `renderSummary()` и `loadMonth()` → пустой календарь/доставка/время.
   - `WIZARD_STEPS` (7 шагов: sponge/cream/filling) не совпадал с разметкой `index.html` (5 шагов: format/flavor/decor/date/summary) → пустые экраны визарда и неверная нумерация.

3. **Исправлено:**
   - `web/js/constructor.js`: добавлены импорты, поля `state`, `flavorComplete()`, 5 шагов по HTML, `stepSelected()` для flavor/date, подсказка builder-bar «Осталось выбрать: вкус, дату» (динамически), try/catch в `loadMonth()`.
   - `web/js/main.js`: `safeInit()` вокруг всех независимых блоков, `initReveal()` порог 0.01 + страховка таймером 1200 мс; в `web/index.html` + `web/css/base.css` добавлен inline `.reveal-fallback` (1500 мс) на случай сбоя ES-модуля.
   - `web/sw.js`: `bh-v5`, network-first для статики, старые кэши чистит `activate` + `clients.claim`.
   - Hero + `hero:true` в `public/media/manifest.json`: `bento_min/s-dnem-rozhdeniya-mamochka-4x5.webp` (светлый классический бенто; `object-position: center 46%`); `public/media/og-cover.jpg` перегенерирован 1200×630 / 123 КБ; шаг 04 — заголовок «Получение» + бейдж «Свободно», `.step__head` с переносом; `docs/handoff.md` актуализирован.

4. **Проверка (без push):**
   - `node --check` всех `web/js/*.js` и `web/sw.js` — OK; `node scripts/build_pages.mjs` — OK (203 файла медиа).
   - Runtime jsdom + реальные ES-модули для `web/` и `docs/`: 0 ошибок, reveal 38/38, шаг 4 из 5, календарь «Декабрь 2026» (31 день / 2 свободных), выбор даты, «Самовывоз/Доставка» + поле улицы, 5 окон времени, «К итогу» активна.
   - Release-check: абсолютных `/...` путей нет, JSON-LD валиден, `docs/` синхронна.

5. **Открытые риски:**
   - `public/media/**` в `.gitignore` (генерируется из `raw_screens/`); при `process_media.py --force` флаг `hero:true` вернётся на `lyubov` (префикс `hero_` в исходнике) — нужно зафиксировать выбор в пайплайне или не перезаписывать флаг вручную.
   - Живая проверка на Yandex Browser 360–430px после выкладки не проводилась (нет headless-браузера в Termux).

6. **Следующий шаг:**
   - Согласовать коммит 4.2 и выкладку на GitHub Pages (push только по явной команде), затем проверить на телефоне обновление SW (`bh-v5`) и шаг 04.
