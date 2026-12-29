# HANDOFF — bento-history-site

1. **Текущий этап:** Этап 1 — исправление критических багов UI/медиа, фото в меню и лимит галереи. Завершён, без push.

2. **Сделано:**
   - `web/index.html`, `web/css/components.css`: добавлены блок показа галереи (`#gallery-more`, `#gallery-more-btn`, `#gallery-more-count`) и кнопка «Наверх» (`#scroll-top`, позиция выше видимых нижних панелей через `offsetHeight` + safe-area).
   - `web/js/gallery.js`: пагинация по 8 карточек (+8 за клик), счётчик «Показано X из Y», сброс лимита при смене фильтра; пустые фильтры скрываются по presence в манифесте; `loading="lazy"` + `decoding="async"` сохранены.
   - `web/js/main.js`, `web/css/sections.css`: в `MENU_PHOTOS` подставлены реальные WebP-фото в карточки меню (16:10, `object-fit: cover`, скругление 16px, бейдж поверх фото); `pp_bez_sahara` и `cake_to_go_mini` используют ближайшие кадры из манифеста.
   - `web/js/constructor.js`, `web/index.html`: подпись под полем надписи подставляет реальное название формата (`syncInscriptionNote`); подсказка под референсом заменена на «Фото-референс добавится прямо на карточку заказа (PNG)».
   - `public/media/` + `public/media/manifest.json`: 10 файлов >250 КБ пережаты до 218–249 КБ (скачок качества/размера), поля `bytes` синхронизированы.
   - `docs/HANDOFF.md` удалён; `scripts/build_pages.mjs` не копирует `.md`/`.bak` (список `GENERATED`); `*.bak` уже есть в `.gitignore` (проверено). `docs/` пересобрана `node scripts/build_pages.mjs`.

3. **Проверка:**
   - `node --check web/js/{gallery,main,constructor}.js` — OK.
   - `node scripts/build_pages.mjs` — OK: `docs/ собрана: web/ + media/ (202 файла) + .nojekyll`.
   - Release-check: абсолютных `/`-путей в `web/` нет; все 7 путей `MENU_PHOTOS` существуют в `docs/`; файлов >250 КБ в `public/media` нет; `.md` в `docs/` только проектная документация (`architecture/handoff/invariants/roadmap`), `.bak` нет.
   - `git status`: изменены `AGENTS.md`, `web/*`, `docs/*`; `D raw_screens/README.md`; `?? .opencode/`, `?? HANDOFF.md` — коммит и push не делались.

4. **Открытые проблемы:**
   - `docs/handoff.md` (старый срез) всё ещё расходится с корневым `HANDOFF.md`.
   - `.opencode/` не покрыт `.gitignore`; в статусе удалённый `raw_screens/README.md` и локальный `AGENTS.md.bak` (игнорируется).
   - Нет автоматических тестов/CI и мобильной проверки на живом телефоне (визард, PNG/share, PWA).

5. **Следующий шаг:** коммит правок по согласованию с бригадиром; затем визуальная проверка на 360–430px (кнопка «Наверх» вместе с mobile-bar/builder-bar, первые 8 карточек + «Показать ещё», фото в меню).
