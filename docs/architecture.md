# Bento_history — Архитектура

## Структура
```
bento-history-site/
├── web/                  # фронтенд без сборщика (статика)
│   ├── index.html
│   ├── css/              # fonts.css, base.css, components.css, sections.css
│   ├── js/               # config.js, data.js, gallery.js, main.js
│   └── assets/           # fonts/*.woff2, favicon.svg, hero-bento.svg
├── public/
│   ├── media/            # результат process_media.py + manifest.json
│   └── uploads/          # референсы клиентов (этап 3+)
├── raw_screens/          # исходники по категориям (read-only)
├── scripts/
│   ├── process_media.py  # медиа-пайплайн
│   ├── build_pages.mjs   # сборка статики для GitHub Pages в docs/
│   └── dev_server.mjs    # локальный предпросмотр (web/ + /media)
├── server/               # этап 4: Express API + SQLite
│   ├── index.mjs
│   ├── db.mjs
│   ├── modules/payments.mjs   # заглушка ФНС «Мой налог»
│   └── modules/delivery.mjs   # заглушка Яндекс Доставки
├── data/                 # SQLite-база и бэкапы (не в git)
└── docs/
```

## Фронтенд (этап 2–3)
- Один `index.html` + CSS-слои (`fonts`, `base`, `components`, `sections`) и ES-модули.
- `js/config.js` — контакты, ссылки MAX/Telegram, телефон, флаги будущих API.
- `js/data.js` — цены, форматы, категории галереи, тексты FAQ (единый источник для лендинга и конструктора).
- `js/gallery.js` — загрузка `media/manifest.json`, фильтры, лайтбокс; hero берёт первое опубликованное фото бенто, если оно есть.
- `js/main.js` — шапка, мобильное меню, reveal-анимации, FAQ, год.
- Конструктор (этап 3) — отдельный модуль `js/constructor.js`, монтируется в секцию `#constructor`; календарь тянет `GET /api/slots`.

## Медиа-пайплайн
- `raw_screens/<категория>/*` → `public/media/<категория>/<slug>-{4x5,1x1}{,-thumb}.webp` + `manifest.json`.
- Запись manifest: `id`, `category`, `published`, `source`, `title`, `trim`, `variants{4x5,1x1}`, `processedAt`; опционально `hero:true` / `about:true` (префиксы `hero_` / `about_` у имени исходника; обрезка UI для них выключена).
- Исходники не изменяются; повторный запуск пропускает готовое; удалённые/перенесённые исходники вычищаются.

## API (этап 4, префикс `/api`)
| Метод | Путь | Назначение |
|---|---|---|
| GET | `/api/slots?month=YYYY-MM` | свободные даты, лимиты, флаг «есть окошко на завтра» |
| POST | `/api/orders` | создать заказ из конструктора (валидация цен на сервере) |
| GET | `/api/orders/:id` | статус заказа по номеру |
| POST | `/api/uploads` | референс (jpg/png/webp ≤ 10 МБ → WebP ≤ 1600px) |
| GET | `/api/reviews` | опубликованные отзывы |
| POST | `/api/admin/login` | вход Елены (пароль из `.env`, httpOnly cookie) |
| CRUD | `/api/admin/slots`, `/api/admin/orders/:id/status`, `/api/admin/reviews`, `/api/admin/media` | админка |

## Данные (SQLite, `data/bento.sqlite`)
- `slots(date PK, is_open, limit_count, note)` — окошки; занятость считается по `orders`.
- `orders(id, number, created_at, status, customer_name, phone, contact_channel, format_id, sponge, cream, filling, date, inscription, reference_path, extras_json, total, comment, delivery_json, payment_json, receipt_url)`.
- `reviews(id, author, text, rating, published, created_at, media_id)`.
- `media(id, category, slug, title, published, variants_json, created_at)` — синхронизируется с manifest.
- Статусы: `new → in_progress → out_for_delivery → done`.

## Модули-заглушки (`server/modules/`)
```js
// payments.mjs — ФНС «Мой налог» (чек самозанятого)
export async function createPayment(order) { /* → {paymentId, status:'stub', payUrl:null} */ }
export async function getPaymentStatus(paymentId) { /* → {status} */ }
export async function registerReceipt(order) { /* → {receiptId, receiptUrl, status:'stub'} */ }
export async function refund(paymentId) { /* → {status:'stub'} */ }

// delivery.mjs — Яндекс Доставка
export async function calculateDelivery(order) { /* → {price, etaMinutes, tariff, status:'stub'} */ }
export async function createDelivery(order) { /* → {deliveryId, trackingUrl, status:'stub'} */ }
export async function getDeliveryStatus(deliveryId) { /* → {status, updatedAt} */ }
export async function cancelDelivery(deliveryId) { /* → {ok:true} */ }
```
Провайдер выбирается через `.env` (`PAYMENTS_PROVIDER=stub`, `DELIVERY_PROVIDER=stub`); реальные ключи добавляются без изменения вызовов.

## Переменные окружения (`.env`)
`PORT`, `SITE_URL`, `ADMIN_PASSWORD` (временно `admin1234`, на проде сменить), `SESSION_SECRET`,
`PHONE`, `MAX_URL`, `TELEGRAM_URL`, `DELIVERY_ADDRESS`, `PAYMENTS_PROVIDER`, `FNS_API_TOKEN`, `DELIVERY_PROVIDER`, `YANDEX_DELIVERY_TOKEN`.

## Деплой (этап 6)
- VPS Ubuntu: Node 24, Nginx (reverse proxy → `127.0.0.1:3000`, статика `/media` и `/uploads` из `public/`), systemd-юнит `bento-history`, Certbot/Let's Encrypt для `bentohistory.ru` и `www`.
- `data/` и `.env` — только на сервере, бэкап SQLite + `public/media` по cron.
- Обновление: `git pull` → перезапуск сервиса; миграции — через бэкап.
