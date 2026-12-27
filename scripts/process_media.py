#!/usr/bin/env python3
"""Bento_history — пакетная обработка скриншотов соцсетей.

Что делает:
  1. Срезает UI соцсети (статус-бар, шапка, кнопки, подписи), оставляя чистый кадр.
  2. Кадрирует в 4:5 и 1:1 и делает лёгкую цветокоррекцию («сочность»).
  3. Сохраняет WebP + миниатюры, обновляет public/media/manifest.json.
  4. Раскладывает по категориям: из подпапки raw_screens/<категория>/
     или по префиксу имени файла (<категория>_...).

Запуск:
  python3 scripts/process_media.py                  # обработать всё новое
  python3 scripts/process_media.py --force          # переобработать всё
  python3 scripts/process_media.py --category reviews --src ~/storage/downloads/shots
  python3 scripts/process_media.py --trim off       # без обрезки UI (чистые фото)
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

try:
    from PIL import Image, ImageEnhance, ImageFilter, ImageOps, UnidentifiedImageError
except ImportError:  # pragma: no cover
    sys.exit("Нет Pillow. Установи: pip install -r requirements.txt")

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_SRC = ROOT / "raw_screens"
DEFAULT_OUT = ROOT / "public" / "media"

CATEGORIES = [
    "bento_min", "bento_art", "bento_xl", "cake_to_go",
    "tiramisu", "pp_bez_sahara", "reviews", "process",
]
UNSORTED = "_unsorted"
EXTS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
# Служебные префиксы имени: hero_ -> hero:true (кадр для первого экрана),
# about_ -> about:true (фото в блок «О кондитере»); префикс в title не попадает.
FLAG_PREFIXES = ("hero_", "about_")

# Итоговые форматы: соотношение сторон -> (ширина кадра, ширина миниатюры)
RATIOS = {"4x5": ((4, 5), 1080, 480), "1x1": ((1, 1), 1080, 480)}
WEBP_QUALITY = 82
THUMB_QUALITY = 76
WEBP_METHOD = 4

# Цветокоррекция: тёплый баланс белого, насыщенность +12%, микроконтраст
GRADE = {
    "warm_r": 1.035,
    "warm_b": 0.965,
    "saturation": 1.12,
    "contrast": 1.03,
    "sharpen_radius": 1.0,
    "sharpen_percent": 45,
    "sharpen_threshold": 3,
}

# Эвристика поиска «фотографичного» блока в скриншоте
SCREENSHOT_MIN_ASPECT = 1.55   # h/w: выше — похоже на скриншот телефона
ANALYZE_WIDTH = 160            # ширина уменьшенной копии для анализа
ROW_ACTIVE_THRESHOLD = 0.30    # доля «активных» пикселей, чтобы строка считалась фото
COL_ACTIVE_THRESHOLD = 0.25
MERGE_GAP_RATIO = 0.012        # склейка разрывов между блоками, доля высоты
MIN_BLOCK_AREA = 0.35          # блок меньше — не трогаем кадр
BG_DISTANCE = 60               # сумма |RGB - фон UI|, порог «не фон»
EDGE_DIFF = 15                 # сумма разниц с соседним пикселем, порог «деталь»

_TR = {
    "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ё": "e",
    "ж": "zh", "з": "z", "и": "i", "й": "y", "к": "k", "л": "l", "м": "m",
    "н": "n", "о": "o", "п": "p", "р": "r", "с": "s", "т": "t", "у": "u",
    "ф": "f", "х": "h", "ц": "ts", "ч": "ch", "ш": "sh", "щ": "sch",
    "ъ": "", "ы": "y", "ь": "", "э": "e", "ю": "yu", "я": "ya",
    "і": "i", "ї": "i", "є": "e", "ґ": "g",
}


def slugify(stem: str) -> str:
    """«Утро в Чехове (1)» -> «utro-v-chehove-1»."""
    text = "".join(_TR.get(ch, ch) for ch in stem.lower())
    text = re.sub(r"[^a-z0-9]+", "-", text).strip("-")
    return text or "photo"


def split_flags(stem: str) -> tuple[str, set[str]]:
    """«hero_Любовь» -> («Любовь», {"hero"})."""
    flags: set[str] = set()
    while True:
        low = stem.lower()
        for prefix in FLAG_PREFIXES:
            if low.startswith(prefix) and len(stem) > len(prefix):
                flags.add(prefix[:-1])
                stem = stem[len(prefix):]
                break
        else:
            return stem, flags


def _longest_run(flags: list[bool], max_gap: int) -> tuple[int, int] | None:
    """Самый длинный отрезок True с учётом склейки коротких разрывов."""
    runs: list[list[int]] = []
    start = None
    for i, flag in enumerate(flags + [False]):
        if flag and start is None:
            start = i
        elif not flag and start is not None:
            runs.append([start, i])
            start = None
    merged: list[list[int]] = []
    for run in runs:
        if merged and run[0] - merged[-1][1] <= max_gap:
            merged[-1][1] = run[1]
        else:
            merged.append(run)
    if not merged:
        return None
    best = max(merged, key=lambda r: r[1] - r[0])
    return best[0], best[1]


def find_content_box(img: Image.Image) -> tuple[int, int, int, int] | None:
    """Ищет самый крупный «фотографичный» прямоугольник, отсекая UI соцсети.

    Возвращает (left, top, right, bottom) в координатах исходника или None.
    Логика: фон UI берём по верхней/нижней кромке; пиксель «активен», если
    отличается от фона или имеет локальный контраст с соседом; строки/столбцы
    с высокой долей активных пикселей образуют блок фото.
    """
    w, h = img.size
    aw = min(ANALYZE_WIDTH, w)
    ah = max(1, round(h * aw / w))
    small = img.resize((aw, ah), Image.Resampling.BILINEAR)
    px = small.load()

    # Фон UI — медиана пикселей верхней и нижней кромки (по 2.5% высоты)
    band = max(1, round(ah * 0.025))
    border = [px[x, y] for y in range(band) for x in range(aw)]
    border += [px[x, y] for y in range(ah - band, ah) for x in range(aw)]
    bg = tuple(sorted(c[i] for c in border)[len(border) // 2] for i in range(3))

    def row_active(x: int, y: int) -> bool:
        # «активность в строке»: отличие от фона или контраст с правым соседом
        # (вертикальные пары не используем, иначе UI-строка над фото станет активной)
        r, g, b = px[x, y]
        if abs(r - bg[0]) + abs(g - bg[1]) + abs(b - bg[2]) > BG_DISTANCE:
            return True
        if x + 1 < aw:
            r2, g2, b2 = px[x + 1, y]
            if abs(r - r2) + abs(g - g2) + abs(b - b2) > EDGE_DIFF:
                return True
        return False

    def col_active(x: int, y: int) -> bool:
        # «активность в столбце»: отличие от фона или контраст с нижним соседом
        r, g, b = px[x, y]
        if abs(r - bg[0]) + abs(g - bg[1]) + abs(b - bg[2]) > BG_DISTANCE:
            return True
        if y + 1 < ah:
            r2, g2, b2 = px[x, y + 1]
            if abs(r - r2) + abs(g - g2) + abs(b - b2) > EDGE_DIFF:
                return True
        return False

    row_score = [sum(row_active(x, y) for x in range(aw)) / aw for y in range(ah)]
    gap = max(2, round(ah * MERGE_GAP_RATIO))
    rows = _longest_run([v >= ROW_ACTIVE_THRESHOLD for v in row_score], gap)
    if rows is None:
        return None
    y0, y1 = rows
    if (y1 - y0) / ah < MIN_BLOCK_AREA:
        return None

    # Горизонтальные границы: ищем письмо-бокс (симметричные поля слева/справа)
    col_score = [
        sum(col_active(x, y) for y in range(y0, y1)) / max(1, y1 - y0) for x in range(aw)
    ]
    cols = _longest_run([v >= COL_ACTIVE_THRESHOLD for v in col_score], gap)
    if cols is None:
        return None
    x0, x1 = cols
    left_pad, right_pad = x0 / aw, (aw - x1) / aw
    if not (left_pad >= 0.015 and right_pad >= 0.015):
        x0, x1 = 0, aw  # поле только с одной стороны — скорее часть фото, не трогаем

    sx, sy = w / aw, h / ah
    box = (
        max(0, round(x0 * sx)),
        max(0, round(y0 * sy)),
        min(w, round(x1 * sx)),
        min(h, round(y1 * sy)),
    )
    if (box[2] - box[0]) * (box[3] - box[1]) < MIN_BLOCK_AREA * w * h:
        return None
    return box


def trim_social_ui(img: Image.Image, mode: str) -> tuple[Image.Image, str]:
    """Обрезает UI соцсети. mode: auto | on | off. Возвращает (кадр, как обрезано)."""
    w, h = img.size
    if mode == "off":
        return img, "выкл"
    if mode == "auto" and h / w < SCREENSHOT_MIN_ASPECT:
        return img, "не скриншот"

    box = find_content_box(img)
    if box is None:
        return img, "блок не найден"
    area_ratio = (box[2] - box[0]) * (box[3] - box[1]) / (w * h)
    if area_ratio > 0.985:
        return img, "UI не найден"
    return img.crop(box), "UI срезан"


def crop_ratio(img: Image.Image, rw: int, rh: int) -> Image.Image:
    """Центральный кадр под соотношение rw:rh с максимальной площадью."""
    w, h = img.size
    target = rw / rh
    if w / h > target:
        nw = max(1, round(h * target))
        x = (w - nw) // 2
        return img.crop((x, 0, x + nw, h))
    nh = max(1, round(w / target))
    y = (h - nh) // 2
    return img.crop((0, y, w, y + nh))


def fit_width(img: Image.Image, width: int) -> Image.Image:
    """Уменьшает до ширины width (не увеличивает)."""
    if img.width <= width:
        return img
    height = max(1, round(img.height * width / img.width))
    return img.resize((width, height), Image.Resampling.LANCZOS)


def color_grade(img: Image.Image) -> Image.Image:
    """Лёгкая «сочность»: тёплый баланс, насыщенность +12%, микроконтраст."""
    r, g, b = img.split()
    r = r.point(lambda v: min(255, round(v * GRADE["warm_r"])))
    b = b.point(lambda v: min(255, round(v * GRADE["warm_b"])))
    img = Image.merge("RGB", (r, g, b))
    img = ImageEnhance.Color(img).enhance(GRADE["saturation"])
    img = ImageEnhance.Contrast(img).enhance(GRADE["contrast"])
    return img.filter(
        ImageFilter.UnsharpMask(
            radius=GRADE["sharpen_radius"],
            percent=GRADE["sharpen_percent"],
            threshold=GRADE["sharpen_threshold"],
        )
    )


def open_image(path: Path) -> Image.Image:
    """Открывает файл, разворачивает по EXIF и приводит к RGB."""
    with Image.open(path) as src:
        img = ImageOps.exif_transpose(src)
        img.load()
    if img.mode in ("RGBA", "LA", "PA") or (img.mode == "P" and "transparency" in img.info):
        rgba = img.convert("RGBA")
        bg = Image.new("RGB", rgba.size, (250, 247, 242))  # молочный фон сайта
        bg.paste(rgba, mask=rgba.split()[-1])
        return bg
    return img.convert("RGB")


def resolve_category(path: Path, src: Path, cli_cat: str | None) -> str:
    """Подпапка категории > --category > префикс имени файла > _unsorted."""
    rel = path.relative_to(src)
    if len(rel.parts) > 1 and rel.parts[0] in CATEGORIES:
        return rel.parts[0]
    if cli_cat:
        return cli_cat
    stem = path.stem.lower()
    for cat in CATEGORIES:
        if stem.startswith((cat + "_", cat + "-", cat + " ")):
            return cat
    return UNSORTED


def _rel_to_root(path: Path) -> str:
    try:
        return path.resolve().relative_to(ROOT).as_posix()
    except ValueError:
        return path.resolve().as_posix()


def _now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def load_manifest(path: Path) -> dict:
    if not path.exists():
        return {"generatedAt": _now(), "categories": CATEGORIES, "items": []}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        if isinstance(data, dict) and isinstance(data.get("items"), list):
            return data
    except (OSError, json.JSONDecodeError) as exc:
        print(f"! manifest.json не прочитан ({exc}) — будет создан заново")
    return {"generatedAt": _now(), "categories": CATEGORIES, "items": []}


def save_manifest(path: Path, manifest: dict) -> None:
    manifest["generatedAt"] = _now()
    tmp = path.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(path)


def process_file(
    path: Path,
    category: str,
    slug: str,
    out_root: Path,
    ratios: list[str],
    trim_mode: str,
    grade: bool,
    title_stem: str | None = None,
) -> dict:
    """Обрабатывает один исходник, возвращает запись manifest (без id/source)."""
    img = open_image(path)
    clean, trim_status = trim_social_ui(img, trim_mode)
    title = re.sub(r"\s+", " ", (title_stem or path.stem).replace("_", " ")).strip()
    variants: dict[str, dict] = {}
    for key in ratios:
        (rw, rh), full_w, thumb_w = RATIOS[key]
        frame = crop_ratio(clean, rw, rh)
        full = fit_width(frame, full_w)
        if grade:
            full = color_grade(full)
        thumb = fit_width(full, thumb_w)
        full_path = out_root / f"{slug}-{key}.webp"
        thumb_path = out_root / f"{slug}-{key}-thumb.webp"
        full.save(full_path, "WEBP", quality=WEBP_QUALITY, method=WEBP_METHOD)
        thumb.save(thumb_path, "WEBP", quality=THUMB_QUALITY, method=WEBP_METHOD)
        base = f"media/{category}/"
        variants[key] = {
            "src": base + full_path.name,
            "thumb": base + thumb_path.name,
            "width": full.width,
            "height": full.height,
            "thumbWidth": thumb.width,
            "thumbHeight": thumb.height,
            "bytes": full_path.stat().st_size,
        }
    return {
        "title": title,
        "trim": trim_status,
        "variants": variants,
        "processedAt": _now(),
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Bento_history: скриншоты -> чистые WebP 4:5 и 1:1 по категориям."
    )
    parser.add_argument("--src", type=Path, default=DEFAULT_SRC,
                        help="папка с исходниками (по умолчанию raw_screens/)")
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT,
                        help="папка медиа для сайта (по умолчанию public/media/)")
    parser.add_argument("--category", choices=CATEGORIES,
                        help="категория для файлов без подпапки и префикса")
    parser.add_argument("--trim", choices=["auto", "on", "off"], default="auto",
                        help="обрезка UI соцсети: auto (только скриншоты), on, off")
    parser.add_argument("--ratios", default="4x5,1x1",
                        help="кадры через запятую: 4x5,1x1")
    parser.add_argument("--no-color", action="store_true", help="без цветокоррекции")
    parser.add_argument("--force", action="store_true", help="переобработать существующие")
    args = parser.parse_args(argv)

    src = args.src.expanduser().resolve()
    out_root = args.out.expanduser().resolve()
    ratios = [r.strip() for r in args.ratios.split(",") if r.strip()]
    bad = [r for r in ratios if r not in RATIOS]
    if not ratios or bad:
        parser.error(f"неизвестные форматы: {', '.join(bad) or '(пусто)'}; доступны: {', '.join(RATIOS)}")
    if not src.is_dir():
        print(f"Нет папки с исходниками: {src}\nСоздай её и положи скриншоты по категориям.")
        return 2

    manifest_path = out_root / "manifest.json"
    manifest = load_manifest(manifest_path)
    by_source = {item.get("source"): item for item in manifest["items"]}
    ids = {item["id"] for item in manifest["items"]}

    files = sorted(
        p for p in src.rglob("*")
        if p.is_file() and p.suffix.lower() in EXTS and not p.name.startswith(".")
    )

    # Чистим записи, чьи исходники лежали в этой папке и были удалены/переименованы
    src_rel = _rel_to_root(src).rstrip("/") + "/"
    pruned = 0
    for item in list(manifest["items"]):
        source = item.get("source", "")
        if source.startswith(src_rel) and not (ROOT / source).exists():
            for v in item.get("variants", {}).values():
                for field in ("src", "thumb"):
                    if v.get(field):
                        (out_root / v[field].removeprefix("media/")).unlink(missing_ok=True)
            manifest["items"].remove(item)
            by_source.pop(source, None)
            ids.discard(item["id"])
            pruned += 1

    processed = skipped = 0
    errors: list[str] = []
    per_cat: dict[str, int] = {}
    unsorted_files: list[str] = []

    for path in files:
        source = _rel_to_root(path)
        category = resolve_category(path, src, args.category)
        existing = by_source.get(source)
        clean_stem, flags = split_flags(path.stem)

        if existing and not args.force:
            flags_same = all(bool(existing.get(f)) == (f in flags) for f in ("hero", "about"))
            if flags_same and all((out_root / v["src"].removeprefix("media/")).exists() for v in existing["variants"].values()):
                skipped += 1
                continue

        # id = <категория>/<slug>; при смене категории или коллизии — новый slug
        base_slug = slugify(clean_stem)
        if existing and existing.get("category") == category:
            item_id = existing["id"]
        else:
            item_id = f"{category}/{base_slug}"
            n = 2
            while item_id in ids and item_id != (existing or {}).get("id"):
                item_id = f"{category}/{base_slug}-{n}"
                n += 1

        slug = item_id.split("/", 1)[1]
        cat_dir = out_root / category
        cat_dir.mkdir(parents=True, exist_ok=True)
        try:
            entry = process_file(
                path, category, slug, cat_dir, ratios,
                "off" if flags else args.trim,  # hero_/about_ — заведомо чистые фото
                not args.no_color, title_stem=clean_stem,
            )
        except (UnidentifiedImageError, OSError, ValueError) as exc:
            errors.append(f"{source}: {exc}")
            print(f"! Ошибка: {source}: {exc}")
            continue

        if existing:
            # чистим старые файлы, если запись переехала в другую категорию/получила новый slug
            new_files = {v[f] for v in entry["variants"].values() for f in ("src", "thumb")}
            for v in existing.get("variants", {}).values():
                for field in ("src", "thumb"):
                    old_rel = v.get(field, "")
                    if old_rel and old_rel not in new_files:
                        (out_root / old_rel.removeprefix("media/")).unlink(missing_ok=True)
            manifest["items"].remove(existing)
            ids.discard(existing["id"])
        item = {
            "id": item_id,
            "category": category,
            "published": category != UNSORTED,
            "source": source,
            **{f: True for f in sorted(flags)},
            **entry,
        }
        manifest["items"].append(item)
        by_source[source] = item
        ids.add(item_id)
        processed += 1
        per_cat[category] = per_cat.get(category, 0) + 1
        if category == UNSORTED:
            unsorted_files.append(source)

    save_manifest(manifest_path, manifest)

    print(f"Исходники: {src}")
    print(f"Выход:     {out_root}")
    print(f"Обработано: {processed} · пропущено: {skipped} · удалено устаревших: {pruned} · ошибок: {len(errors)}")
    for cat in CATEGORIES + [UNSORTED]:
        if per_cat.get(cat):
            print(f"  {cat}: {per_cat[cat]}")
    if unsorted_files:
        print("⚠ Без категории (не опубликованы):")
        for s in unsorted_files:
            print(f"  - {s}")
        print("  Положи файл в raw_screens/<категория>/ или начни имя с <категория>_ и запусти снова.")
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
