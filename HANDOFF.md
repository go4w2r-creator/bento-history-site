# HANDOFF — bento-history-site

1. **Текущий этап:** Этап 5.1 — точечный фикс 3 проблем с живой проверки на телефоне. Завершён, без коммита/push.

2. **Сделано:**
   - Автоскролл: причина не в JS-инициализации (`showStep(0,{scroll:false})`, `scrollToConstructor()` только из `onWantSimilar` по клику), а в восстановлении позиции браузером / якоре `#constructor` при `scroll-behavior: smooth`. Добавлен `history.scrollRestoration='manual'` в `web/index.html` (`<head>`), guard `booted` в `scrollToConstructor()` (`web/js/constructor.js`), `{preventScroll:true}` для `ta.focus()` и `burger.focus()` (`web/js/constructor.js`, `web/js/main.js`).
   - Стрелки: `#scroll-top` и `.gallery__arrow` скрыты на `@media (max-width: 979px), (hover: none)`, стрелки галереи показываются только при `@media (min-width: 980px) and (hover: hover)` (`web/css/components.css`).
   - Чистый текст заказа (`web/js/constructor.js`, `web/js/order-card.js`): для готового вкуса — только «Готовый вкус» (+ «Цвет крема» при явном выборе `state.creamColorChosen`), без Бисквит/Крем/Начинка; самовывоз одной строкой «Получение: Самовывоз — г. Чехов, ул. Мира, 7, подъезд 3»; завтра — «Срочный заказ (можно забрать завтра)»; в конце одна строка «Готовность, время и точную стоимость с учётом декора Елена подтвердит в чате.».Та же чистка в `#order-lines` и PNG-визитке.
   - `scripts/runtime_check.mjs`: проверка 0 вызовов `scrollTo`/`scrollIntoView` при инициализации + UI-флоу готового вкуса без дублей в тексте TG и с одной строкой подтверждения.
   - `web/sw.js` → `bh-v7`; `docs/` пересобрана (`node scripts/build_pages.mjs`).

3. **Проверка:**
   - `node --check` всех `web/js/*.js`, `web/sw.js`, `scripts/runtime_check.mjs` — OK; сборка `docs/` — OK (203 файла медиа), абсолютных путей от `/` нет.
   - `node scripts/runtime_check.mjs`: `ok: true`, `initScrollCalls: []`, 0 ошибок, reveal 38/38, календарь 31 день / 5 окон, `confirmLines: 1`, пример TG-текста в отчёте проверки.
   - `git status`: 13 изменённых файлов (`web/`, `docs/`, `scripts/runtime_check.mjs`, `HANDOFF.md`), без push.

4. **Открытые проблемы / баги:**
   - `public/media/**` в `.gitignore`; при `process_media.py --force` правки `hero:true`/категорий в манифесте надо подтверждать вручную.
   - При открытии по ссылке с явным `#constructor` браузер перейдёт к конструктору по якорю (это ожидаемо).

5. **Следующий шаг:**
   - Живая проверка на телефоне после обновления SW (`bh-v7`): Hero наверху, нет `#scroll-top` и стрелок галереи, текст заказа без дублей.
   - Согласовать коммит Этапа 5.1 и выкладку на GitHub Pages (push только по явной команде).
