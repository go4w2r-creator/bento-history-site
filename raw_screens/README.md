# Куда класть исходники (скриншоты и фото)

Папка: `raw_screens/` внутри проекта `bento-history-site`.

## Как разложить
- По подпапкам категорий (предпочтительно):
  `raw_screens/<категория>/имя-файла.jpg`
- Или в корень `raw_screens/` с префиксом категории в имени:
  `bento_min_утро.jpg`, `reviews_отзыв-1.png`, `pp_bez_sahara_фейхоа.webp`
- Файлы без категории попадут в `public/media/_unsorted/` с пометкой
  «не опубликовано» — их нужно переложить/переименовать и запустить скрипт снова.

## Категории
`bento_min` · `bento_art` · `bento_xl` · `cake_to_go` · `tiramisu` · `pp_bez_sahara` · `reviews` · `process`

## Форматы
JPG, PNG, WebP, BMP. Исходники не изменяются и не удаляются.
HEIC не поддерживается — пересохрани в JPG.

## Запуск
```bash
cd ~/projects/bento-history-site
python3 scripts/process_media.py              # обработать новое
python3 scripts/process_media.py --force      # переобработать всё
python3 scripts/process_media.py --trim off   # если фото уже чистое, без UI
```
Результат: `public/media/<категория>/<slug>-4x5.webp`, `-4x5-thumb.webp`,
`-1x1.webp`, `-1x1-thumb.webp` и общий `public/media/manifest.json`.
