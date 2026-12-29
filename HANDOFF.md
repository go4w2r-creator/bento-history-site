# HANDOFF — bento-history-site

1. **Текущий этап:** Этап 5 — финальная полировка визуала, фото, адреса, уборка ручного аплоада и jsdom-страховка. Завершён, без коммита/push.

2. **Сделано:**
   - Hero + `hero:true`: `bento_min/vetochka-tsvetov-4x5.webp` (светлый кремовый бенто в белой коробочке с цветочками на льняной ткани и бечёвке); `object-position: center 44%` в `web/css/sections.css`; `public/media/og-cover.jpg` и `docs/media/og-cover.jpg` перегенерированы 1200×630 / 86 КБ.
   - `MENU_PHOTOS` (`web/js/main.js`): `bento_min` → `s-dnem-rozhdeniya-mamochka-4x5.webp`, `bento_xl` → `belyy-s-yagodami-4x5.webp` (целый торт; кандидаты XL: `belyy-s-yagodami`, `dvuhyarusnyy-s-vishney`, `klubnika-s-belym-kremom`, `klubnichnaya-polyana`, `razrez-s-klubnikoy`, `s-klubnikoy-i-foto`), `cake_to_go` → `bento_min/lyubov-4x5.webp` (1 стаканчик), `cake_to_go_mini` без изменений.
   - `public/media/manifest.json` (+ `docs/media/manifest.json`): `tiramisu/v-bokalah` (стеклянные ножки бокалов, соседствовал с `mini-nabor-6-sht`) снят с показа (`published: false`); `bento_min/lyubov` и `bento_min/lyubimoy-mame` переведены в `cake_to_go` без смены путей файлов.
   - Убран ручной аплоад референса (`web/index.html`, `web/js/constructor.js`, `web/css/sections.css`): вместо кнопки/инпута — спокойная подсказка про отправку фото в чат; «Хочу похожий →» показывает плашку «Ориентир из галереи выбран» + «Убрать» и продолжает вшивать фото в PNG-визитку.
   - Адрес самовывоза «…ул. Мира, 7, подъезд 3» и пометка «Время встречи и готовность заказа Елена подтвердит в чате» в `web/js/config.js` и всех выводах (`web/index.html`, `data.js`, `order-card.js`, `certificate.js`, JSON-LD, `docs/invariants.md`); `#cal-tomorrow-hint` и бейдж Hero обновлены.
   - Одна `#scroll-top` вместо дублирующих CSS/JS-отступов (`--scroll-top-offset`), `padding-bottom` у `.builder`/`.step` на ≤979px; `web/sw.js` → `bh-v6`.
   - `.opencode/skills/release-check/SKILL.md`: обязательный пункт runtime-проверки `docs/`; добавлен `scripts/runtime_check.mjs`.

3. **Проверка:**
   - `node --check` всех `web/js/*.js`, `web/sw.js`, `scripts/runtime_check.mjs` — OK; `node scripts/build_pages.mjs` — OK (203 файла медиа).
   - `node scripts/runtime_check.mjs` (jsdom + реальные модули `docs/`): `ok: true`, 0 console/page errors, reveal 38/38, календарь 31 день / 5 окон, 2 способа получения, 7 карточек меню, 1 `#scroll-top`, 0 `input[type=file]`, «Можно забрать завтра», адрес с подъездом 3.
   - Отдельно проверен флоу «Хочу похожий →»: плашка появляется, «Убрать» скрывает её, 0 ошибок. `git status`: 24 изменённых файла + `scripts/runtime_check.mjs`, без push.

4. **Открытые проблемы / баги:**
   - `public/media/**` в `.gitignore`; при `process_media.py --force` флаг `hero:true` и правки категорий/публикации в манифесте надо подтверждать вручную.
   - В живом Yandex Browser возможна встроенная браузерная кнопка «наверх» рядом с `#scroll-top` — сайт контролирует только свою кнопку.

5. **Следующий шаг:**
   - Согласовать коммит Этапа 5 и выкладку на GitHub Pages (push только по явной команде).
   - Проверить на телефоне обновление SW (`bh-v6`), кроп Hero и отсутствие перекрытия кнопок шагов `builder-bar`.
