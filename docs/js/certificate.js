// Электронный подарочный сертификат: форма, PNG-открытка 1080×1350 на canvas и отправка.
import { CONFIG, escapeHtml, formatPrice } from './config.js';
import { CERT_AMOUNTS } from './data.js';
import {
  CARD_FONTS, PALETTE as C, loadFonts, roundRect, wrapLines,
} from './order-card.js';

const W = 1080;
const H = 1350;
const { DISPLAY, BODY } = CARD_FONTS;

const state = {
  amount: CERT_AMOUNTS[0],
  name: '',
  wish: '',
  number: '',
};

let dom = {};
let certBlob = null;
let certFile = null;
let certUrl = null;
let renderTimer = null;
let renderSeq = 0;
let lastFocus = null;
let toastTimer = null;

function makeCertNumber() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(-2);
  const rnd = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, '0');
  return `CERT-${mm}${yy}-${rnd}`;
}

function certText() {
  const lines = [
    'Подарочный сертификат Bento_history',
    `Номер: ${state.number}`,
    `Номинал: ${formatPrice(state.amount)}`,
  ];
  if (state.name.trim()) lines.push(`Для кого: ${state.name.trim()}`);
  if (state.wish.trim()) lines.push(`Пожелание: «${state.wish.trim()}»`);
  lines.push(`Самовывоз: ${CONFIG.pickupAddress}`);
  lines.push(CONFIG.pickupConfirmNote);
  lines.push('+7 969 116-22-33 · bentohistory.ru');
  return lines.join('\n');
}

function showToast(text) {
  if (!dom.toast) return;
  dom.toast.textContent = text;
  dom.toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => dom.toast.classList.remove('is-visible'), 2600);
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // пробуем запасной способ ниже
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

function wrapByChars(text, maxChars, maxLines) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const word of words) {
    const next = cur ? `${cur} ${word}` : word;
    if (next.length <= maxChars || !cur) cur = next;
    else {
      lines.push(cur);
      cur = word;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const rest = lines.slice(maxLines - 1).join(' ');
    lines.length = maxLines - 1;
    lines.push(`${rest.slice(0, maxChars - 1).trimEnd()}…`);
  }
  return lines.length ? lines : [];
}

function drawCertificate(ctx) {
  const { amount, number } = state;
  const name = state.name.trim() || 'Получателю';
  const wish = state.wish.trim();

  // Фон и мягкие пятна
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  let g = ctx.createRadialGradient(W - 30, 30, 20, W - 30, 30, 560);
  g.addColorStop(0, 'rgba(201, 138, 107, .26)');
  g.addColorStop(1, 'rgba(201, 138, 107, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  g = ctx.createRadialGradient(30, H - 10, 20, 30, H - 10, 500);
  g.addColorStop(0, 'rgba(108, 129, 96, .18)');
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
  const center = W / 2;

  // Бренд
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'center';
  ctx.font = `600 64px ${DISPLAY}`;
  const bentoW = ctx.measureText('Bento').width;
  ctx.font = `italic 600 64px ${DISPLAY}`;
  const historyW = ctx.measureText('history').width;
  const brandX = center - (bentoW + historyW) / 2;
  ctx.textAlign = 'left';
  ctx.font = `600 64px ${DISPLAY}`;
  ctx.fillStyle = C.ink;
  ctx.fillText('Bento', brandX, 178);
  ctx.font = `italic 600 64px ${DISPLAY}`;
  ctx.fillStyle = C.caramelDark;
  ctx.fillText('history', brandX + bentoW, 178);

  // Ярлык
  ctx.textAlign = 'center';
  ctx.font = `700 22px ${BODY}`;
  ctx.fillStyle = C.caramelDark;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '5px';
  ctx.fillText('ПОДАРОЧНЫЙ СЕРТИФИКАТ', center, 252);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

  // Номинал в рамке
  const boxX = left;
  const boxY = 300;
  const boxW = right - left;
  const boxH = 270;
  roundRect(ctx, boxX, boxY, boxW, boxH, 36);
  ctx.fillStyle = '#FBF3EA';
  ctx.fill();
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = `700 19px ${BODY}`;
  ctx.fillStyle = C.muted;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '4px';
  ctx.fillText('НОМИНАЛ', center, boxY + 62);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.font = `600 150px ${DISPLAY}`;
  ctx.fillStyle = C.caramelDark;
  ctx.fillText(formatPrice(amount), center, boxY + 212);

  // Кому
  ctx.font = `700 19px ${BODY}`;
  ctx.fillStyle = C.muted;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '4px';
  ctx.fillText('ДЛЯ КОГО', center, 646);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

  // Имя получателя с автоподбором размера
  let nameSize = 92;
  ctx.font = `italic 600 ${nameSize}px ${DISPLAY}`;
  while (ctx.measureText(name).width > boxW && nameSize > 44) {
    nameSize -= 4;
    ctx.font = `italic 600 ${nameSize}px ${DISPLAY}`;
  }
  ctx.fillStyle = state.name.trim() ? C.ink : C.muted;
  ctx.fillText(name, center, 736);

  // Декоративный разделитель
  ctx.strokeStyle = 'rgba(43, 38, 35, .18)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(center - 110, 786);
  ctx.lineTo(center + 110, 786);
  ctx.stroke();
  ctx.setLineDash([]);

  // Пожелание
  if (wish) {
    const lines = wrapByChars(wish, 30, 4);
    let size = lines.length <= 2 ? 46 : lines.length === 3 ? 40 : 35;
    const lineH = Math.round(size * 1.28);
    let y = 850;
    ctx.font = `italic 500 ${size}px ${DISPLAY}`;
    // подгоняем по ширине
    while (size > 24 && lines.some((l) => ctx.measureText(l).width > boxW)) {
      size -= 2;
      ctx.font = `italic 500 ${size}px ${DISPLAY}`;
    }
    ctx.fillStyle = C.inkSoft;
    for (const line of lines) {
      ctx.fillText(line, center, y);
      y += Math.round(size * 1.28);
    }
    void lineH;
  } else {
    ctx.font = `italic 500 42px ${DISPLAY}`;
    ctx.fillStyle = C.muted;
    ctx.fillText('Сладкий повод для добрых слов', center, 866);
  }

  // Подвал: номер, контакты
  ctx.font = `700 20px ${BODY}`;
  ctx.fillStyle = C.caramelDark;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '3px';
  ctx.fillText(number, center, 1142);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

  ctx.font = `600 22px ${BODY}`;
  ctx.fillStyle = C.inkSoft;
  ctx.fillText(`Елена Шахрай · Bento_history · ${CONFIG.pickupAddressShort}`, center, 1214);
  ctx.font = `500 19px ${BODY}`;
  ctx.fillStyle = C.muted;
  ctx.fillText('+7 969 116-22-33 · время встречи и готовность подтвердим в чате', center, 1250);
}

async function renderCertificateBlob() {
  await loadFonts();
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D недоступен');
  drawCertificate(ctx);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Не удалось собрать PNG'));
    }, 'image/png');
  });
}

function resetCertCard() {
  if (certUrl) URL.revokeObjectURL(certUrl);
  certUrl = null;
  certBlob = null;
  certFile = null;
}

function applyCertActions(blob) {
  resetCertCard();
  certBlob = blob;
  certUrl = URL.createObjectURL(blob);
  const filename = `Bento_history-${state.number}.png`;
  certFile = new File([blob], filename, { type: 'image/png' });

  let canShareFiles = false;
  if (typeof navigator.share === 'function' && typeof navigator.canShare === 'function') {
    try { canShareFiles = navigator.canShare({ files: [certFile] }); } catch { canShareFiles = false; }
  }

  if (dom.previewImg) dom.previewImg.src = certUrl;
  if (dom.preview) dom.preview.hidden = false;
  // «Поделиться файлом» — только если браузер умеет, «Скачать сертификат» доступна всегда
  if (dom.share) dom.share.hidden = !canShareFiles;
  if (dom.download) {
    dom.download.href = certUrl;
    dom.download.download = filename;
    dom.download.hidden = false;
  }
  if (dom.status) {
    dom.status.classList.remove('is-error');
    dom.status.textContent = 'Открытка готова. Нажмите «Отправить в Telegram» или «Написать в MAX» — останется вставить текст в чат.';
  }
}

async function refreshCertificate() {
  const seq = ++renderSeq;
  if (dom.status) {
    dom.status.classList.remove('is-error');
    dom.status.textContent = 'Обновляем открытку…';
  }
  try {
    const blob = await renderCertificateBlob();
    if (seq !== renderSeq || dom.modal?.hidden) return;
    applyCertActions(blob);
  } catch {
    if (seq !== renderSeq) return;
    if (dom.status) {
      dom.status.textContent = 'Не удалось собрать открытку — попробуйте ещё раз.';
      dom.status.classList.add('is-error');
    }
  }
}

function scheduleRefresh() {
  clearTimeout(renderTimer);
  renderTimer = setTimeout(refreshCertificate, 180);
}

function renderAmounts() {
  if (!dom.amounts) return;
  dom.amounts.innerHTML = CERT_AMOUNTS.map((value) => `<button class="chip${value === state.amount ? ' is-active' : ''}" type="button"
    data-cert-amount="${value}" aria-pressed="${value === state.amount}">${escapeHtml(formatPrice(value))}</button>`).join('');
}

function updateLinks() {
  const text = certText();
  if (dom.telegram) dom.telegram.href = `${CONFIG.telegramUrl}?text=${encodeURIComponent(text)}`;
}

function openCertificate() {
  if (!dom.modal) return;
  lastFocus = document.activeElement;
  if (!state.number) state.number = makeCertNumber();
  renderAmounts();
  updateLinks();
  dom.modal.hidden = false;
  requestAnimationFrame(() => dom.modal.classList.add('is-open'));
  document.body.classList.add('is-locked');
  dom.modal.querySelector('.order-card')?.focus({ preventScroll: true });
  refreshCertificate();
}

function closeCertificate() {
  if (!dom.modal || dom.modal.hidden) return;
  dom.modal.classList.remove('is-open');
  dom.modal.hidden = true;
  document.body.classList.remove('is-locked');
  clearTimeout(renderTimer);
  resetCertCard();
  if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({ preventScroll: true });
}

export function initCertificate() {
  dom = {
    modal: document.getElementById('cert-modal'),
    open: document.getElementById('cert-open'),
    amounts: document.getElementById('cert-amounts'),
    name: document.getElementById('cert-name'),
    wish: document.getElementById('cert-wish'),
    preview: document.getElementById('cert-preview'),
    previewImg: document.getElementById('cert-preview-img'),
    status: document.getElementById('cert-status'),
    share: document.getElementById('cert-share'),
    download: document.getElementById('cert-download'),
    copy: document.getElementById('cert-copy'),
    max: document.getElementById('cert-max'),
    telegram: document.getElementById('cert-telegram'),
    toast: document.getElementById('toast'),
  };
  if (!dom.modal || !dom.open) return;

  dom.open.addEventListener('click', openCertificate);
  dom.modal.addEventListener('click', (e) => {
    if (e.target.closest('[data-close-cert]')) closeCertificate();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !dom.modal.hidden) closeCertificate();
  });

  dom.amounts?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cert-amount]');
    if (!btn) return;
    state.amount = Number(btn.dataset.certAmount) || CERT_AMOUNTS[0];
    renderAmounts();
    updateLinks();
    scheduleRefresh();
  });

  dom.name?.addEventListener('input', () => {
    state.name = dom.name.value.slice(0, 30);
    updateLinks();
    scheduleRefresh();
  });
  dom.wish?.addEventListener('input', () => {
    state.wish = dom.wish.value.slice(0, 70);
    updateLinks();
    scheduleRefresh();
  });

  dom.share?.addEventListener('click', async () => {
    if (!certFile) return;
    try {
      await navigator.share({
        files: [certFile],
        title: 'Подарочный сертификат Bento_history',
        text: certText(),
      });
      if (dom.status) {
        dom.status.classList.remove('is-error');
        dom.status.textContent = 'Открытка отправлена. Приятного подарка!';
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      if (dom.status) {
        dom.status.textContent = 'Не удалось открыть «Поделиться» — скачайте PNG или отправьте открытку в MAX / Telegram.';
        dom.status.classList.add('is-error');
      }
    }
  });

  dom.copy?.addEventListener('click', async () => {
    const ok = await copyText(certText());
    showToast(ok ? 'Текст сертификата скопирован' : 'Не удалось скопировать текст');
  });

  dom.max?.addEventListener('click', async (e) => {
    e.preventDefault();
    const ok = await copyText(certText());
    if (dom.status) {
      dom.status.classList.toggle('is-error', !ok);
      dom.status.textContent = ok
        ? 'Текст сертификата скопирован — нажмите «Вставить» в чате.'
        : 'Не удалось скопировать автоматически — нажмите «Скопировать текст» и вставьте в чат MAX.';
    }
    if (ok) showToast('Текст сертификата скопирован — нажмите «Вставить» в чате');
    window.location.href = CONFIG.maxUrl;
  });
}
