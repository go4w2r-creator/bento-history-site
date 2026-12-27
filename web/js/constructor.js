// Интерактивный конструктор заказа + «визитка заказа» для MAX / Telegram.
import { CONFIG, escapeHtml, formatPrice, icon } from './config.js';
import { CREAMS, EXTRAS, FILLINGS, FORMATS, SPONGES } from './data.js';
import { fetchSlots, formatLongDate, monthTitle } from './slots.js';

const MAX_REF_BYTES = 8 * 1024 * 1024;
const INSCRIPTION_MAX = 40;
const STORAGE_KEY = 'bh_orders';
const STEP_LABELS = {
  format: 'формат',
  sponge: 'бисквит',
  cream: 'крем',
  filling: 'начинка',
  date: 'дата',
};

const state = {
  format: 'bento_min',
  sponge: null,
  cream: null,
  filling: null,
  date: null,
  inscription: '',
  referenceName: '',
  extras: new Set(),
};

const today = new Date();
today.setHours(0, 0, 0, 0);
const cal = {
  year: today.getFullYear(),
  month: today.getMonth() + 1,
  maxYear: new Date(today.getFullYear(), today.getMonth() + 4, 1).getFullYear(),
  maxMonth: ((today.getMonth() + 4) % 12) + 1,
  days: new Map(),
};

let refObjectUrl = null;
let lastOrderText = '';
let toastTimer = null;

const dom = {};

function pad(n) {
  return String(n).padStart(2, '0');
}

function byId(list, id) {
  return list.find((item) => item.id === id) || null;
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function showToast(text) {
  if (!dom.toast) return;
  dom.toast.textContent = text;
  dom.toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => dom.toast.classList.remove('is-visible'), 2600);
}

// ---------- Разметка карточек ----------
function formatOption(f) {
  const checked = state.format === f.id;
  return `<label class="option option--format${checked ? ' is-selected' : ''}${f.tone === 'sage' ? ' option--sage' : ''}">
    <input class="sr-only" type="radio" name="format" value="${f.id}" ${checked ? 'checked' : ''}>
    <span class="option__media">${icon(f.icon)}</span>
    ${f.badge ? `<span class="badge ${f.tone === 'sage' ? 'badge--sage' : ''} option__badge">${escapeHtml(f.badge)}</span>` : ''}
    <span class="option__name">${escapeHtml(f.name)}</span>
    <span class="option__meta">${escapeHtml(f.meta)}</span>
    <span class="option__price">${formatPrice(f.price)}</span>
  </label>`;
}

function choiceOption(item, name) {
  const checked = state[name] === item.id;
  return `<label class="option option--choice${checked ? ' is-selected' : ''}${item.tone === 'sage' ? ' option--sage' : ''}">
    <input class="sr-only" type="radio" name="${name}" value="${item.id}" ${checked ? 'checked' : ''}>
    <span class="option__media option__media--sm">${icon(item.icon)}</span>
    <span class="option__body">
      <span class="option__name">${escapeHtml(item.name)}</span>
      <span class="option__meta">${escapeHtml(item.meta)}</span>
    </span>
    ${item.badge ? `<span class="badge badge--sage option__badge">${escapeHtml(item.badge)}</span>` : ''}
  </label>`;
}

function extraOption(ex) {
  const checked = state.extras.has(ex.id);
  return `<label class="option option--extra${checked ? ' is-selected' : ''}">
    <input class="sr-only" type="checkbox" name="extras" value="${ex.id}" ${checked ? 'checked' : ''}>
    <span class="option__media option__media--sm">${icon(ex.icon)}</span>
    <span class="option__body">
      <span class="option__name">${escapeHtml(ex.name)}</span>
      <span class="option__meta">${escapeHtml(ex.meta)}</span>
    </span>
    <span class="option__price">+${formatPrice(ex.price)}</span>
    <span class="option__check" aria-hidden="true">${icon('check')}</span>
  </label>`;
}

// ---------- Сводка заказа ----------
function calcTotal() {
  const fmt = byId(FORMATS, state.format);
  let total = fmt ? fmt.price : 0;
  for (const ex of EXTRAS) if (state.extras.has(ex.id)) total += ex.price;
  return total;
}

function renderSummary() {
  const rows = [];
  const fmt = byId(FORMATS, state.format);
  const sponge = byId(SPONGES, state.sponge);
  const cream = byId(CREAMS, state.cream);
  const filling = byId(FILLINGS, state.filling);

  rows.push(fmt
    ? { label: 'Формат', value: `${fmt.name} · ${fmt.meta}`, price: fmt.price }
    : { label: 'Формат', value: 'не выбран', missing: 'format' });
  rows.push(sponge
    ? { label: 'Бисквит', value: sponge.name }
    : { label: 'Бисквит', value: 'не выбран', missing: 'sponge' });
  rows.push(cream
    ? { label: 'Крем', value: cream.name }
    : { label: 'Крем', value: 'не выбран', missing: 'cream' });
  rows.push(filling
    ? { label: 'Начинка', value: filling.name }
    : { label: 'Начинка', value: 'не выбрана', missing: 'filling' });
  rows.push(state.date
    ? { label: 'Дата', value: formatLongDate(state.date) }
    : { label: 'Дата', value: 'не выбрана', missing: 'date' });
  if (state.inscription.trim()) {
    rows.push({ label: 'Надпись', value: `«${state.inscription.trim()}»` });
  }
  if (state.referenceName) rows.push({ label: 'Референс', value: 'прикреплён' });
  for (const ex of EXTRAS) {
    if (state.extras.has(ex.id)) rows.push({ label: 'Доп', value: ex.name, price: ex.price });
  }

  dom.summaryRows.innerHTML = rows
    .map((r) => `<div class="summary-row${r.missing ? ' is-missing' : ''}">
        <span class="summary-row__label">${escapeHtml(r.label)}</span>
        <span class="summary-row__value">${escapeHtml(r.value)}${r.price ? `<b>${formatPrice(r.price)}</b>` : ''}</span>
      </div>`)
    .join('');
  dom.summaryTotal.textContent = formatPrice(calcTotal());

  // мобильная плашка в конструкторе
  if (dom.builderBarTotal) dom.builderBarTotal.textContent = formatPrice(calcTotal());
  if (dom.builderBarHint) {
    const missing = [];
    if (!sponge) missing.push('бисквит');
    if (!cream) missing.push('крем');
    if (!filling) missing.push('начинка');
    if (!state.date) missing.push('дату');
    dom.builderBarHint.textContent = missing.length ? `Осталось выбрать: ${missing.join(', ')}` : 'Всё готово — оформляем!';
  }
}

function syncSelections() {
  dom.form.querySelectorAll('.option').forEach((label) => {
    const input = label.querySelector('input');
    label.classList.toggle('is-selected', Boolean(input && input.checked));
  });
}

function clearStepInvalid(stepName) {
  const step = dom.form.querySelector(`[data-step="${stepName}"]`);
  if (step) step.classList.remove('is-invalid');
  if (!dom.form.querySelector('.step.is-invalid')) dom.error.hidden = true;
}

// ---------- Референс ----------
function renderReferencePreview() {
  if (!dom.refPreview) return;
  if (!state.referenceName || !refObjectUrl) {
    dom.refPreview.innerHTML = '';
    dom.refPreview.hidden = true;
    return;
  }
  dom.refPreview.hidden = false;
  dom.refPreview.innerHTML = `<div class="ref-preview">
    <img class="ref-preview__img" src="${refObjectUrl}" alt="Выбранный референс">
    <div class="ref-preview__text">
      <strong>${escapeHtml(state.referenceName)}</strong>
      <span>Прикрепите это фото в чат MAX или Telegram при отправке визитки.</span>
    </div>
    <button class="ref-preview__remove" type="button" data-ref-remove aria-label="Убрать референс">${icon('close')}</button>
  </div>`;
}

function resetReference() {
  if (refObjectUrl) URL.revokeObjectURL(refObjectUrl);
  refObjectUrl = null;
  state.referenceName = '';
  if (dom.refInput) dom.refInput.value = '';
  renderReferencePreview();
  renderSummary();
}

// ---------- Календарь ----------
function calKey() {
  return `${cal.year}-${pad(cal.month)}`;
}

function atMaxMonth() {
  return cal.year * 12 + cal.month >= cal.maxYear * 12 + cal.maxMonth;
}

function updateCalNav() {
  const atMin = cal.year === today.getFullYear() && cal.month === today.getMonth() + 1;
  dom.calPrev.disabled = atMin;
  dom.calNext.disabled = atMaxMonth();
  dom.calMonth.textContent = monthTitle(cal.year, cal.month);
}

async function loadMonth() {
  const reqKey = calKey();
  updateCalNav();
  dom.calGrid.innerHTML = '<p class="calendar__loading">Загружаем свободные даты…</p>';
  const data = await fetchSlots(cal.year, cal.month);
  if (reqKey !== calKey()) return; // пользователь уже переключил месяц
  cal.days = new Map(data.days.map((d) => [d.date, d]));
  dom.calTomorrow.hidden = !data.tomorrowAvailable;
  renderCalendar();
}

function renderCalendar() {
  const { year, month } = cal;
  const daysInMonth = new Date(year, month, 0).getDate();
  const offset = (new Date(year, month - 1, 1).getDay() + 6) % 7; // неделя с понедельника
  const cells = [];
  for (let i = 0; i < offset; i += 1) cells.push('<span class="cal-cell cal-cell--empty" aria-hidden="true"></span>');

  for (let d = 1; d <= daysInMonth; d += 1) {
    const date = new Date(year, month - 1, d);
    const iso = `${year}-${pad(month)}-${pad(d)}`;
    const info = cal.days.get(iso);
    const disabled = !info || !info.open || info.left <= 0;
    const selected = state.date === iso;
    const isToday = iso === `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
    const statusText = disabled
      ? 'занято'
      : info.left === 1 ? 'свободно 1 окошко' : `свободно ${info.left}`;
    const cls = ['cal-cell'];
    if (disabled) cls.push('is-disabled');
    if (selected) cls.push('is-selected');
    if (isToday) cls.push('is-today');
    const human = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' }).format(date);
    cells.push(`<button class="${cls.join(' ')}" type="button" data-date="${iso}"
        ${disabled ? 'disabled' : ''} aria-pressed="${selected}"
        aria-label="${human}: ${statusText}">
        <span class="cal-cell__num">${d}</span>
        <span class="cal-cell__dot" aria-hidden="true"></span>
      </button>`);
  }
  dom.calGrid.innerHTML = cells.join('');
}

function selectDate(iso) {
  state.date = iso;
  dom.calSelected.innerHTML = `Выбрано: <strong>${escapeHtml(formatLongDate(iso))}</strong>`;
  dom.calSelected.classList.add('is-chosen');
  clearStepInvalid('date');
  renderCalendar();
  renderSummary();
}

// ---------- Визитка заказа ----------
function buildOrder() {
  const now = new Date();
  const number = `${CONFIG.orderPrefix}-${pad(now.getDate())}${pad(now.getMonth() + 1)}-${Math.floor(1000 + Math.random() * 9000)}`;
  const fmt = byId(FORMATS, state.format);
  const extras = EXTRAS.filter((e) => state.extras.has(e.id));
  return {
    number,
    createdAt: now.toISOString(),
    format: fmt,
    sponge: byId(SPONGES, state.sponge),
    cream: byId(CREAMS, state.cream),
    filling: byId(FILLINGS, state.filling),
    extras,
    date: state.date,
    inscription: state.inscription.trim(),
    referenceName: state.referenceName,
    total: fmt.price + extras.reduce((sum, e) => sum + e.price, 0),
  };
}

function buildOrderText(order) {
  const lines = [
    'Здравствуйте, Елена! Хочу оформить заказ Bento_history.',
    `Заказ № ${order.number}`,
    '',
    `Формат: ${order.format.name} (${order.format.meta}) — ${formatPrice(order.format.price)}`,
    `Бисквит: ${order.sponge.name}`,
    `Крем: ${order.cream.name}`,
    `Начинка: ${order.filling.name}`,
    `Дата: ${formatLongDate(order.date)}`,
  ];
  if (order.inscription) lines.push(`Надпись: «${order.inscription}»`);
  if (order.extras.length) {
    lines.push(`Допы: ${order.extras.map((e) => `${e.name} (+${formatPrice(e.price)})`).join(', ')}`);
  }
  if (order.referenceName) lines.push('Референс: пришлю фото в чат');
  lines.push(`Итого: ${formatPrice(order.total)}`);
  return lines.join('\n');
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // переходим к резервному способу
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, ta.value.length);
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

function saveOrder(order) {
  try {
    const prev = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    const list = Array.isArray(prev) ? prev : [];
    list.unshift({ ...order, text: buildOrderText(order) });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 20)));
  } catch {
    // localStorage недоступен — не мешаем оформлению
  }
}

function renderOrderCard(order, text) {
  dom.orderNumber.textContent = order.number;
  dom.orderTotal.textContent = formatPrice(order.total);
  const rows = [
    ['Формат', `${order.format.name} · ${order.format.meta}`, order.format.price],
    ['Бисквит', order.sponge.name],
    ['Крем', order.cream.name],
    ['Начинка', order.filling.name],
    ['Дата', formatLongDate(order.date)],
  ];
  if (order.inscription) rows.push(['Надпись', `«${order.inscription}»`]);
  for (const ex of order.extras) rows.push(['Доп', ex.name, ex.price]);
  if (order.referenceName) rows.push(['Референс', 'пришлю фото в чат']);
  dom.orderLines.innerHTML = rows
    .map(([label, value, price]) => `<div class="order-line">
        <dt>${escapeHtml(label)}</dt>
        <dd>${escapeHtml(value)}${price ? ` <span>${formatPrice(price)}</span>` : ''}</dd>
      </div>`)
    .join('');
  dom.orderCopyStatus.textContent = 'Копируем текст заказа…';
  dom.orderCopyStatus.classList.remove('is-error');
  return text;
}

async function openOrderModal(order) {
  lastOrderText = buildOrderText(order);
  renderOrderCard(order, lastOrderText);
  // Telegram: личный чат Елены с уже подставленным текстом заказа
  if (dom.orderTelegram) {
    dom.orderTelegram.href = `${CONFIG.telegramUrl}?text=${encodeURIComponent(lastOrderText)}`;
  }
  dom.orderModal.hidden = false;
  requestAnimationFrame(() => dom.orderModal.classList.add('is-open'));
  document.body.classList.add('is-locked');
  dom.orderModal.querySelector('.order-card')?.focus({ preventScroll: true });

  const ok = await copyText(lastOrderText);
  if (ok) {
    dom.orderCopyStatus.textContent = 'Текст заказа уже скопирован — вставьте его в чат MAX или Telegram.';
  } else {
    dom.orderCopyStatus.textContent = 'Скопируйте текст кнопкой ниже и отправьте его в MAX или Telegram.';
    dom.orderCopyStatus.classList.add('is-error');
  }
}

function closeOrderModal() {
  if (!dom.orderModal || dom.orderModal.hidden) return;
  dom.orderModal.classList.remove('is-open');
  dom.orderModal.hidden = true;
  document.body.classList.remove('is-locked');
  dom.submit?.focus({ preventScroll: true });
}

// ---------- Валидация и отправка ----------
function validate() {
  const missing = [];
  if (!byId(FORMATS, state.format)) missing.push('format');
  if (!byId(SPONGES, state.sponge)) missing.push('sponge');
  if (!byId(CREAMS, state.cream)) missing.push('cream');
  if (!byId(FILLINGS, state.filling)) missing.push('filling');
  if (!state.date) missing.push('date');
  return missing;
}

function onSubmit(e) {
  e.preventDefault();
  dom.form.querySelectorAll('.step').forEach((s) => s.classList.remove('is-invalid'));
  const missing = validate();
  if (missing.length) {
    missing.forEach((step) => dom.form.querySelector(`[data-step="${step}"]`)?.classList.add('is-invalid'));
    dom.error.hidden = false;
    dom.error.textContent = `Осталось выбрать: ${missing.map((m) => STEP_LABELS[m]).join(', ')}. Шаги подсвечены выше.`;
    const first = dom.form.querySelector(`[data-step="${missing[0]}"]`);
    first?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
    first?.querySelector('input:not([disabled])')?.focus({ preventScroll: true });
    return;
  }
  dom.error.hidden = true;
  const order = buildOrder();
  saveOrder(order);
  openOrderModal(order);
}

// ---------- Внешний выбор формата (клик «Собрать» в меню) ----------
export function selectFormat(id) {
  if (!dom.form || !byId(FORMATS, id)) return;
  state.format = id;
  dom.form.querySelectorAll('input[name="format"]').forEach((input) => {
    input.checked = input.value === id;
  });
  clearStepInvalid('format');
  syncSelections();
  renderSummary();
}

// ---------- Инициализация ----------
export function initConstructor() {
  dom.form = document.getElementById('builder-form');
  if (!dom.form) return;

  dom.formatOptions = document.getElementById('format-options');
  dom.spongeOptions = document.getElementById('sponge-options');
  dom.creamOptions = document.getElementById('cream-options');
  dom.fillingOptions = document.getElementById('filling-options');
  dom.extrasOptions = document.getElementById('extras-options');
  dom.inscription = document.getElementById('inscription');
  dom.inscriptionCount = document.getElementById('inscription-count');
  dom.refInput = document.getElementById('reference-input');
  dom.refPreview = document.getElementById('reference-preview');
  dom.calPrev = document.getElementById('cal-prev');
  dom.calNext = document.getElementById('cal-next');
  dom.calMonth = document.getElementById('cal-month');
  dom.calTomorrow = document.getElementById('cal-tomorrow');
  dom.calGrid = document.getElementById('cal-grid');
  dom.calSelected = document.getElementById('cal-selected');
  dom.summaryRows = document.getElementById('summary-rows');
  dom.summaryTotal = document.getElementById('summary-total');
  dom.submit = document.getElementById('builder-submit');
  dom.error = document.getElementById('builder-error');
  dom.builderBarTotal = document.getElementById('builder-bar-total');
  dom.builderBarHint = document.getElementById('builder-bar-hint');
  dom.toast = document.getElementById('toast');
  dom.orderModal = document.getElementById('order-modal');
  dom.orderNumber = document.getElementById('order-number');
  dom.orderLines = document.getElementById('order-lines');
  dom.orderTotal = document.getElementById('order-total');
  dom.orderCopy = document.getElementById('order-copy');
  dom.orderCopyStatus = document.getElementById('order-copy-status');
  dom.orderMax = document.getElementById('order-max');
  dom.orderTelegram = document.getElementById('order-telegram');

  dom.formatOptions.innerHTML = FORMATS.map(formatOption).join('');
  dom.spongeOptions.innerHTML = SPONGES.map((s) => choiceOption(s, 'sponge')).join('');
  dom.creamOptions.innerHTML = CREAMS.map((c) => choiceOption(c, 'cream')).join('');
  dom.fillingOptions.innerHTML = FILLINGS.map((f) => choiceOption(f, 'filling')).join('');
  dom.extrasOptions.innerHTML = EXTRAS.map(extraOption).join('');
  if (dom.orderMax) dom.orderMax.href = CONFIG.maxUrl;

  // Выбор вариантов
  dom.form.addEventListener('change', (e) => {
    const t = e.target;
    if (!t || !t.name) return;
    if (t.name === 'format') state.format = t.value;
    else if (t.name === 'sponge') state.sponge = t.value;
    else if (t.name === 'cream') state.cream = t.value;
    else if (t.name === 'filling') state.filling = t.value;
    else if (t.name === 'extras') {
      if (t.checked) state.extras.add(t.value);
      else state.extras.delete(t.value);
    } else if (t.name === 'reference') {
      handleReference(t);
      return;
    } else {
      return;
    }
    if (t.type === 'radio') clearStepInvalid(t.name);
    syncSelections();
    renderSummary();
  });

  // Надпись
  dom.inscription.addEventListener('input', () => {
    state.inscription = dom.inscription.value.slice(0, INSCRIPTION_MAX);
    if (dom.inscription.value !== state.inscription) dom.inscription.value = state.inscription;
    dom.inscriptionCount.textContent = `${state.inscription.length}/${INSCRIPTION_MAX}`;
    renderSummary();
  });

  // Референс
  function handleReference(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Референс должен быть изображением');
      input.value = '';
      return;
    }
    if (file.size > MAX_REF_BYTES) {
      showToast('Файл больше 8 МБ — выберите изображение поменьше');
      input.value = '';
      return;
    }
    if (refObjectUrl) URL.revokeObjectURL(refObjectUrl);
    refObjectUrl = URL.createObjectURL(file);
    state.referenceName = file.name;
    renderReferencePreview();
    renderSummary();
  }

  dom.refPreview.addEventListener('click', (e) => {
    if (e.target.closest('[data-ref-remove]')) resetReference();
  });

  // Календарь
  dom.calGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-date]');
    if (!btn || btn.disabled) return;
    selectDate(btn.dataset.date);
  });
  dom.calPrev.addEventListener('click', () => {
    if (dom.calPrev.disabled) return;
    cal.month -= 1;
    if (cal.month < 1) { cal.month = 12; cal.year -= 1; }
    loadMonth();
  });
  dom.calNext.addEventListener('click', () => {
    if (dom.calNext.disabled) return;
    cal.month += 1;
    if (cal.month > 12) { cal.month = 1; cal.year += 1; }
    loadMonth();
  });

  // Отправка
  dom.form.addEventListener('submit', onSubmit);

  // Визитка заказа
  dom.orderModal.addEventListener('click', (e) => {
    if (e.target.closest('[data-close-order]')) closeOrderModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && dom.orderModal && !dom.orderModal.hidden) closeOrderModal();
  });
  // MAX: сначала копируем текст заказа, затем прямой переход по ссылке профиля
  // (без target=_blank, чтобы Android сразу открыл приложение MAX)
  dom.orderMax?.addEventListener('click', async (e) => {
    e.preventDefault();
    const ok = await copyText(lastOrderText);
    dom.orderCopyStatus.textContent = ok
      ? 'Текст заказа скопирован — вставьте его в чат с Еленой в MAX.'
      : 'Скопируйте текст кнопкой ниже и вставьте его в чат с Еленой в MAX.';
    dom.orderCopyStatus.classList.toggle('is-error', !ok);
    window.location.href = CONFIG.maxUrl;
  });
  dom.orderCopy.addEventListener('click', async () => {
    const ok = await copyText(lastOrderText);
    dom.orderCopyStatus.textContent = ok
      ? 'Текст заказа скопирован — вставьте его в чат MAX или Telegram.'
      : 'Не удалось скопировать автоматически. Выделите текст в поле ниже и скопируйте вручную.';
    dom.orderCopyStatus.classList.toggle('is-error', !ok);
    if (ok) showToast('Текст заказа скопирован');
  });

  renderSummary();
  loadMonth();
}
