# Bento_history — сайт-визитка и конструктор заказов

Премиальный, но тёплый сайт домашнего кондитера Елены Шахрай (бренд Bento_history, г. Чехов):
лендинг, галерея работ и конструктор заказов с оформлением «визитка как заказ» в MAX.

## Быстрый старт (Termux / локально)
```bash
cd ~/projects/bento-history-site
node scripts/dev_server.mjs            # http://localhost:5173
```
Страница откроется сразу; реальные фото подтянутся из `public/media/manifest.json`, когда они появятся.

## Обработка фото
```bash
pip install -r requirements.txt        # Pillow (один раз)
# положить скриншоты в raw_screens/<категория>/ (см. raw_screens/README.md)
python3 scripts/process_media.py       # WebP 4:5 и 1:1 + миниатюры + manifest.json
```

## Демо на GitHub Pages
```bash
node scripts/build_pages.mjs           # собирает статику в docs/ (web + media + .nojekyll)
# Settings → Pages → Source: Deploy from a branch → main / docs
```
На `*.github.io` API относительный (`./api`), поэтому календарь работает на локальном расписании.

## Документация
- `AGENTS.md` — стек, команды, правила для агента.
- `docs/invariants.md` — бренд, цены, контакты, что нельзя ломать.
- `docs/architecture.md` — структура, API, модули-заглушки, деплой.
- `docs/roadmap.md` — этапы работ.
- `docs/handoff.md` — текущее состояние.
