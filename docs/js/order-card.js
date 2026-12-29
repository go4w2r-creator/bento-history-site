// Генерация PNG-карточки заказа на <canvas> (палитра сайта: #FAF7F2, #2B2623, #C98A6B).
// Используется в визитке заказа для «Поделиться» (navigator.share) и скачивания.
import { CONFIG, formatFromPrice, formatPrice } from './config.js';
import { formatLongDate } from './slots.js';

const W = 1080;
const H = 1350;

const C = {
  bg: '#FAF7F2',
  paper: '#FFFDF9',
  ink: '#2B2623',
  inkSoft: '#4A423D',
  muted: '#8A7F76',
  line: '#EADFD3',
  caramel: '#C98A6B',
  caramelDark: '#B07154',
  caramelSoft: '#F3E2D6',
  sage: '#6C8160',
};

const DISPLAY = '"Cormorant Garamond", Georgia, "Times New Roman", serif';
const BODY = '"Manrope", system-ui, -apple-system, "Segoe UI", sans-serif';

async function loadFonts() {
  if (!document.fonts || !document.fonts.load) return;
  const wanted = [
    '600 76px "Cormorant Garamond"',
    'italic 600 62px "Cormorant Garamond"',
    'italic 500 46px "Cormorant Garamond"',
    '600 46px "Cormorant Garamond"',
    '700 20px "Manrope"',
    '600 27px "Manrope"',
    '500 27px "Manrope"',
    '500 16px "Manrope"',
  ];
  try {
    await Promise.all(wanted.map((f) => document.fonts.load(f, 'Bento history 0123456789 ₽')));
    await document.fonts.ready;
  } catch {
    // останутся системные шрифты
  }
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function wrapLines(ctx, text, maxWidth, maxLines = Infinity) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const word of words) {
    const next = cur ? `${cur} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth || !cur) {
      cur = next;
    } else {
      lines.push(cur);
      cur = word;
    }
  }
  if (cur) lines.push(cur);
  if (!lines.length) return [''];
  if (lines.length <= maxLines) return lines;
  // Лишние строки сворачиваем в последнюю с многоточием, чтобы не вылезти за макет
  const kept = lines.slice(0, maxLines);
  let last = `${kept[maxLines - 1]} ${lines.slice(maxLines).join(' ')}`;
  while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
    last = last.slice(0, -1).trimEnd();
  }
  kept[maxLines - 1] = `${last}…`;
  return kept;
}

function drawCoverImage(ctx, img, x, y, w, h, r) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (iw - sw) / 2;
  const sy = (ih - sh) / 2;
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  ctx.clip();
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
}

function buildRows(order) {
  const creamColor = order.creamColor || { name: 'Молочный', hex: '#F5EBDD' };
  const inscriptionColor = order.inscriptionColor || { name: 'Графит', hex: '#2B2623' };
  const rows = [
    { label: 'Формат', value: `${order.format.name} · ${order.format.meta}${order.format.id === 'tort' ? '' : ` — ${formatFromPrice(order.format.price, order.format.priceSuffix || '')}`}` },
    ...(order.tortWeight
      ? [{ label: 'Вес торта', value: `${order.tortWeight.label}${order.tortWeight.id === 'other' ? ' (уточнить в чате)' : ''} — ${formatFromPrice(order.tortWeight.price, order.tortWeight.suffix)}` }]
      : []),
    ...(order.readyFlavor
      ? [
        { label: 'Вкус', value: order.readyFlavor.name },
        ...(order.creamColorChosen ? [{ label: 'Цвет крема', value: creamColor.name, swatch: creamColor.hex }] : []),
      ]
      : [
        { label: 'Бисквит', value: order.sponge.name },
        { label: 'Крем', value: `${order.cream.name} · ${creamColor.name.toLowerCase()}`, swatch: creamColor.hex },
        { label: 'Начинка', value: order.filling.name },
      ]),
    { label: 'Дата', value: formatLongDate(order.date) },
    { label: 'Получение', value: order.deliveryMode === 'pickup'
      ? `Самовывоз — ${CONFIG.pickupAddressShort}`
      : (order.delivery || 'Доставка') },
    { label: 'Время', value: order.timeSlot || 'Уточнить в чате' },
  ];
  if (order.deliveryMode === 'delivery' && order.address) {
    rows.push({ label: 'Адрес', value: order.address });
  }
  if (order.inscription) {
    rows.push({
      label: 'Надпись',
      value: `«${order.inscription}» · ${inscriptionColor.name.toLowerCase()}`,
      swatch: inscriptionColor.hex,
    });
  }
  if (order.extras.length) {
    rows.push({ label: 'Допы', value: order.extras.map((e) => `${e.name} (+${formatPrice(e.price)})`).join(', ') });
  }
  if (order.referenceName) rows.push({ label: 'Референс', value: 'прикреплён к заказу' });
  return rows;
}

function drawCard(ctx, order, refImage) {
  // Фон и мягкие цветовые пятна
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  let g = ctx.createRadialGradient(W - 40, 40, 20, W - 40, 40, 520);
  g.addColorStop(0, 'rgba(201, 138, 107, .22)');
  g.addColorStop(1, 'rgba(201, 138, 107, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  g = ctx.createRadialGradient(40, H - 20, 20, 40, H - 20, 460);
  g.addColorStop(0, 'rgba(108, 129, 96, .16)');
  g.addColorStop(1, 'rgba(108, 129, 96, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Карточка
  const pad = 54;
  ctx.save();
  ctx.shadowColor = 'rgba(74, 50, 35, .16)';
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 18;
  roundRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 44);
  ctx.fillStyle = C.paper;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 44);
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Акцентная полоса сверху
  ctx.save();
  roundRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 44);
  ctx.clip();
  const bar = ctx.createLinearGradient(pad, 0, W - pad, 0);
  bar.addColorStop(0, C.caramel);
  bar.addColorStop(0.55, '#E2B596');
  bar.addColorStop(1, C.sage);
  ctx.fillStyle = bar;
  ctx.fillRect(pad, pad, W - pad * 2, 12);
  ctx.restore();

  const left = 108;
  const right = W - 108;
  const textAlign = ctx.textAlign;

  // Бренд
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.font = `600 64px ${DISPLAY}`;
  const bentoW = ctx.measureText('Bento').width;
  ctx.fillStyle = C.ink;
  ctx.fillText('Bento', left, 176);
  ctx.font = `italic 600 64px ${DISPLAY}`;
  ctx.fillStyle = C.caramelDark;
  ctx.fillText('history', left + bentoW, 176);

  // Референс (миниатюра) или пометка города
  if (refImage) {
    const s = 132;
    const rx = right - s;
    const ry = 108;
    ctx.save();
    ctx.shadowColor = 'rgba(74, 50, 35, .18)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    roundRect(ctx, rx, ry, s, s, 22);
    ctx.fillStyle = C.caramelSoft;
    ctx.fill();
    ctx.restore();
    drawCoverImage(ctx, refImage, rx, ry, s, s, 22);
    roundRect(ctx, rx, ry, s, s, 22);
    ctx.strokeStyle = 'rgba(255, 253, 249, .9)';
    ctx.lineWidth = 4;
    ctx.stroke();
  } else {
    ctx.textAlign = 'right';
    ctx.font = `700 20px ${BODY}`;
    ctx.fillStyle = C.muted;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '3px';
    ctx.fillText('Г. ЧЕХОВ', right, 140);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  }

  // Ярлык и номер
  ctx.textAlign = 'left';
  ctx.font = `700 20px ${BODY}`;
  ctx.fillStyle = C.caramelDark;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '4px';
  ctx.fillText('ВИЗИТКА ЗАКАЗА', left, 236);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.font = `600 78px ${DISPLAY}`;
  ctx.fillStyle = C.ink;
  ctx.fillText(order.number, left, 322);

  // Пунктирная линия
  ctx.save();
  ctx.strokeStyle = 'rgba(43, 38, 35, .18)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(left, 362);
  ctx.lineTo(right, 362);
  ctx.stroke();
  ctx.restore();

  // Строки заказа с автоподбором размера под высоту
  const rows = buildRows(order);
  const valueMax = 600;
  const rowsTop = 404;
  const rowsBottomLimit = 1046;
  const sizes = [
    [27, 19, 20, 36],
    [25, 18, 16, 33],
    [23, 17, 12, 30],
    [21, 16, 8, 27],
    [19, 15, 5, 25],
    [17, 14, 4, 22],
    [16, 13, 3, 20],
  ];
  let layout = null;
  for (const [vf, lf, rg, lh] of sizes) {
    ctx.font = `500 ${vf}px ${BODY}`;
    const items = rows.map((row) => ({ ...row, lines: wrapLines(ctx, row.value, valueMax, 3) }));
    const height = items.reduce((sum, it) => sum + Math.max(lh * it.lines.length + rg, 58), 0);
    layout = { items, vf, lf, rg, lh };
    if (rowsTop + height <= rowsBottomLimit) break;
  }

  let y = rowsTop;
  for (const item of layout.items) {
    const { vf, lf, rg, lh } = layout;
    const blockH = Math.max(lh * item.lines.length + rg, 58);
    ctx.textAlign = 'left';
    ctx.font = `700 ${lf}px ${BODY}`;
    ctx.fillStyle = C.muted;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '1.5px';
    ctx.fillText(item.label.toUpperCase(), left, y + vf - 2);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

    ctx.textAlign = 'right';
    ctx.font = `500 ${vf}px ${BODY}`;
    ctx.fillStyle = C.ink;
    item.lines.forEach((line, i) => {
      ctx.fillText(line, right, y + vf - 2 + i * lh);
    });
    // Кружок-образец цвета крема/надписи перед значением
    if (item.swatch && item.lines.length === 1) {
      const tw = ctx.measureText(item.lines[0]).width;
      const r = Math.max(8, vf * 0.42);
      const cx = right - tw - r - 14;
      const cy = y + vf - 2 - vf * 0.33;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = item.swatch;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(43, 38, 35, .22)';
      ctx.stroke();
    }

    y += blockH;
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(left, y - rg / 2);
    ctx.lineTo(right, y - rg / 2);
    ctx.stroke();
  }

  // Итог
  const totalY = 1150;
  ctx.save();
  ctx.strokeStyle = 'rgba(43, 38, 35, .18)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(left, totalY - 76);
  ctx.lineTo(right, totalY - 76);
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.font = `700 22px ${BODY}`;
  ctx.fillStyle = C.muted;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '4px';
  ctx.fillText('ИТОГО', left, totalY + 6);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

  ctx.textAlign = 'right';
  ctx.font = `600 82px ${DISPLAY}`;
  ctx.fillStyle = C.caramelDark;
  ctx.fillText(formatFromPrice(order.total), right, totalY + 16);

  // Единая пометка про подтверждение
  ctx.textAlign = 'center';
  ctx.font = `500 17px ${BODY}`;
  ctx.fillStyle = C.muted;
  ctx.fillText('Готовность, время и точную стоимость с учётом декора Елена подтвердит в чате', W / 2, 1202);

  // Подвал
  ctx.textAlign = 'center';
  ctx.font = `600 21px ${BODY}`;
  ctx.fillStyle = C.inkSoft;
  ctx.fillText(`Елена Шахрай · Bento_history · ${CONFIG.pickupAddressShort}`, W / 2, 1236);
  ctx.font = `500 19px ${BODY}`;
  ctx.fillStyle = C.muted;
  ctx.fillText('+7 969 116-22-33 · bentohistory.ru', W / 2, 1268);
  ctx.textAlign = textAlign;
}

/**
 * Рисует PNG-карточку заказа.
 * @param {object} order — заказ из buildOrder()
 * @param {{ refImage?: HTMLImageElement|null }} [opts]
 * @returns {Promise<Blob>}
 */
export async function renderOrderCardBlob(order, { refImage = null } = {}) {
  await loadFonts();
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D недоступен');
  drawCard(ctx, order, refImage);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Не удалось собрать PNG'));
    }, 'image/png');
  });
}

export function orderCardFilename(order) {
  return `Bento_history-${order.number}.png`;
}

// Общие помощники для других canvas-генераторов (сертификат)
export { roundRect, wrapLines, loadFonts, drawCoverImage };
export const PALETTE = C;
export const CARD_FONTS = { DISPLAY, BODY };
