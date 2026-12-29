// Интерактивный конструктор заказа + «визитка заказа» для MAX / Telegram.
import { CONFIG, escapeHtml, formatFromPrice, formatPrice, icon } from './config.js';
import {
  CREAMS, CREAM_COLORS, DELIVERY_MODES, EXTRAS, FILLINGS, FORMATS, INSCRIPTION_COLORS, INSCRIPTION_IDEAS,
  READY_FLAVORS, SPONGES, TIME_SLOTS, TORT_WEIGHTS,
} from './data.js';
import { fetchSlots, formatLongDate, monthTitle } from './slots.js';
import { orderCardFilename, renderOrderCardBlob } from './order-card.js';

const MAX_REF_BYTES = 8 * 1024 * 1024;
const AUTO_ADVANCE_MS = 220;
// Шаги визарда строго по разметке index.html: 1 шаг на экране, 5-й — итоговая карточка «Ваш заказ»
const WIZARD_STEPS = [
  { id: 'format', name: 'Формат' },
  { id: 'flavor', name: 'Вкус' },
  { id: 'decor', name: 'Декор и дополнения' },
  { id: 'date', name: 'Дата и получение' },
  { id: 'summary', name: 'Итог · Ваш заказ' },
];
const STEP_BY_ID = Object.fromEntries(WIZARD_STEPS.map((st, i) => [st.id, i]));
const INSCRIPTION_MAX = 40;
const STORAGE_KEY = 'bh_orders';
const STEP_LABELS = {
  format: 'формат',
  flavor: 'вкус',
  date: 'дату, получение и время',
};

const state = {
  format: 'bento_min',
  tortWeight: '1',
  readyFlavor: null,
  sponge: null,
  cream: null,
  filling: null,
  date: null,
  inscription: '',
  referenceName: '',
  extras: new Set(),
  creamColor: 'milk',
  inscriptionColor: 'graphite',
  flavorMode: 'ready',
  deliveryMode: null,
  timeSlot: null,
  address: '',
  ideasOpen: false,
  ideasCat: INSCRIPTION_IDEAS[0].id,
  step: 0,
  visited: new Set([0]),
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
let refFile = null;
let lastOrderText = '';
let lastOrder = null;
let cardBlob = null;
let cardFile = null;
let cardUrl = null;
let shareFiles = null;
let toastTimer = null;
let autoTimer = null;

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
const FORMAT_HAS_INSCRIPTION = new Set(['bento_min', 'bento_art', 'bento_xl']);
function inscriptionNoteForFormat(fmtId) {
  const fmt = FORMATS.find((f) => f.id === fmtId);
  const name = fmt ? fmt.name : 'выбранного формата';
  if (FORMAT_HAS_INSCRIPTION.has(fmtId)) return `Входит в стоимость формата «${name}»`;
  return `Надпись можно обсудить для формата «${name}» при подтверждении заказа`;
}

function formatOption(f) {
  const checked = state.format === f.id;
  return `<label class="option option--format${checked ? ' is-selected' : ''}${f.tone === 'sage' ? ' option--sage' : ''}">
    <input class="sr-only" type="radio" name="format" value="${f.id}" ${checked ? 'checked' : ''}>
    <span class="option__media">${icon(f.icon)}</span>
    ${f.badge ? `<span class="badge ${f.tone === 'sage' ? 'badge--sage' : ''} option__badge">${escapeHtml(f.badge)}</span>` : ''}
    <span class="option__name">${escapeHtml(f.name)}</span>
    <span class="option__meta">${escapeHtml(f.meta)}</span>
    <span class="option__price">${formatFromPrice(f.price, f.priceSuffix || '')}</span>
  </label>`;
}

function tortWeightOption(w) {
  const active = state.tortWeight === w.id;
  return `<button class="chip${active ? ' is-active' : ''}" type="button" data-tort-weight="${w.id}"
    aria-pressed="${active}">${escapeHtml(w.label)}<small>${escapeHtml(w.note)}</small></button>`;
}

function renderTortWeight() {
  if (dom.tortWeightOptions) {
    dom.tortWeightOptions.innerHTML = TORT_WEIGHTS.map(tortWeightOption).join('');
  }
}

function syncTortWeightVisibility() {
  const isTort = state.format === 'tort';
  if (dom.tortWeightWrap) dom.tortWeightWrap.hidden = !isTort;
  if (dom.formatNextWrap) dom.formatNextWrap.hidden = !isTort;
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

function readyFlavorOption(flavor) {
  const active = state.readyFlavor && state.readyFlavor.id === flavor.id && flavorComplete();
  return `<button class="ready-pick${active ? ' is-active' : ''}" type="button" data-ready-flavor="${escapeHtml(flavor.id)}" aria-pressed="${active}">
    <span class="ready-pick__icon">${icon(flavor.icon)}</span>
    <span class="ready-pick__body">
      <span class="ready-pick__name">${escapeHtml(flavor.name)}</span>
      <span class="ready-pick__meta">${escapeHtml(flavor.composition)}</span>
    </span>
    <span class="ready-pick__check" aria-hidden="true">${icon('check')}</span>
  </button>`;
}

function deliveryOption(mode) {
  const checked = state.deliveryMode === mode.id;
  return `<label class="option option--choice option--delivery${checked ? ' is-selected' : ''}">
    <input class="sr-only" type="radio" name="deliveryMode" value="${mode.id}" ${checked ? 'checked' : ''}>
    <span class="option__body">
      <span class="option__name">${escapeHtml(mode.name)}</span>
      <span class="option__meta">${escapeHtml(mode.meta)}</span>
    </span>
  </label>`;
}

function timeOption(slot) {
  const checked = state.timeSlot === slot.id;
  return `<label class="option option--choice option--time${checked ? ' is-selected' : ''}">
    <input class="sr-only" type="radio" name="timeSlot" value="${slot.id}" ${checked ? 'checked' : ''}>
    <span class="option__body">
      <span class="option__name">${escapeHtml(slot.name)}</span>
    </span>
  </label>`;
}

function syncDeliveryVisibility() {
  if (!dom.addressWrap) return;
  const isDelivery = state.deliveryMode === 'delivery';
  dom.addressWrap.hidden = !isDelivery;
  if (!isDelivery) {
    state.address = '';
    if (dom.addressInput) dom.addressInput.value = '';
  }
  if (dom.deliveryNote) {
    dom.deliveryNote.textContent = isDelivery
      ? 'Доставка по Чехову и району. Стоимость и адрес уточним при подтверждении.'
      : `Самовывоз: ${CONFIG.pickupAddress}. ${CONFIG.pickupConfirmNote}. Доставка: стоимость уточним при подтверждении.`;
  }
}

function flavorComplete() {
  return Boolean(byId(SPONGES, state.sponge) && byId(CREAMS, state.cream) && byId(FILLINGS, state.filling));
}

function syncFlavorMode() {
  if (dom.readyFlavors) {
    dom.readyFlavors.querySelectorAll('[data-ready-flavor]').forEach((btn) => {
      const active = state.readyFlavor && state.readyFlavor.id === btn.dataset.readyFlavor && flavorComplete();
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }
  if (dom.flavorCustomPanel) {
    const open = state.flavorMode === 'custom';
    dom.flavorCustomPanel.hidden = !open;
    if (dom.flavorCustomToggle) {
      dom.flavorCustomToggle.setAttribute('aria-expanded', String(open));
      dom.flavorCustomToggle.textContent = open ? 'Скрыть «Свой вкус»' : 'Собрать свой вкус';
    }
  }
  if (dom.flavorStatus) {
    if (state.readyFlavor && flavorComplete()) {
      dom.flavorStatus.textContent = `Выбран готовый вкус: ${state.readyFlavor.name}. Можно перейти дальше или собрать свой вариант.`;
    } else if (flavorComplete()) {
      dom.flavorStatus.textContent = 'Свой вкус собран: бисквит, крем и начинка выбраны.';
    } else {
      const missing = [];
      if (!state.sponge) missing.push('бисквит');
      if (!state.cream) missing.push('крем');
      if (!state.filling) missing.push('начинку');
      dom.flavorStatus.textContent = missing.length ? `Осталось выбрать: ${missing.join(', ')}.` : 'Выберите готовый вкус или соберите свой.';
    }
  }
}

// ---------- Сводка заказа ----------
function currentBasePrice() {
  const fmt = byId(FORMATS, state.format);
  if (fmt && fmt.id === 'tort') {
    return (byId(TORT_WEIGHTS, state.tortWeight) || TORT_WEIGHTS[0]).price;
  }
  return fmt ? fmt.price : 0;
}

function calcTotal() {
  let total = currentBasePrice();
  for (const ex of EXTRAS) if (state.extras.has(ex.id)) total += ex.price;
  return total;
}

function renderSummary() {
  const rows = [];
  const fmt = byId(FORMATS, state.format);
  const sponge = byId(SPONGES, state.sponge);
  const cream = byId(CREAMS, state.cream);
  const filling = byId(FILLINGS, state.filling);
  const delivery = byId(DELIVERY_MODES, state.deliveryMode);
  const timeSlot = byId(TIME_SLOTS, state.timeSlot);

  rows.push(fmt
    ? { label: 'Формат', value: `${fmt.name} · ${fmt.meta}`, price: fmt.id === 'tort' ? null : fmt.price }
    : { label: 'Формат', value: 'не выбран', missing: 'format' });
  if (state.format === 'tort') {
    const w = byId(TORT_WEIGHTS, state.tortWeight) || TORT_WEIGHTS[0];
    rows.push({
      label: 'Вес торта',
      value: w.id === 'other' ? `${w.label} (уточнить в чате)` : w.label,
      price: w.price,
      priceSuffix: w.suffix || '',
    });
  }
  if (state.readyFlavor) rows.push({ label: 'Вкус', value: `Готовый: ${state.readyFlavor.name}` });
  rows.push(sponge
    ? { label: 'Бисквит', value: sponge.name }
    : { label: 'Бисквит', value: 'не выбран', missing: 'flavor' });
  const creamColor = byId(CREAM_COLORS, state.creamColor) || CREAM_COLORS[0];
  const inscriptionColor = byId(INSCRIPTION_COLORS, state.inscriptionColor) || INSCRIPTION_COLORS[0];
  rows.push(cream
    ? { label: 'Крем', value: `${cream.name} · ${creamColor.name.toLowerCase()}` }
    : { label: 'Крем', value: 'не выбран', missing: 'flavor' });
  rows.push(filling
    ? { label: 'Начинка', value: filling.name }
    : { label: 'Начинка', value: 'не выбрана', missing: 'flavor' });
  rows.push(state.date
    ? { label: 'Дата', value: formatLongDate(state.date) }
    : { label: 'Дата', value: 'не выбрана', missing: 'date' });
  rows.push(delivery
    ? { label: 'Получение', value: delivery.name }
    : { label: 'Получение', value: 'не выбрано', missing: 'date' });
  rows.push(timeSlot
    ? { label: 'Время', value: timeSlot.name }
    : { label: 'Время', value: 'не выбрано', missing: 'date' });
  if (state.deliveryMode === 'delivery' && state.address.trim()) {
    rows.push({ label: 'Адрес/ориентир', value: state.address.trim() });
  }
  if (state.inscription.trim()) {
    rows.push({ label: 'Надпись', value: `«${state.inscription.trim()}» · ${inscriptionColor.name.toLowerCase()}` });
  }
  if (state.referenceName) rows.push({ label: 'Референс', value: 'прикреплён' });
  for (const ex of EXTRAS) {
    if (state.extras.has(ex.id)) rows.push({ label: 'Доп', value: ex.name, price: ex.price, exact: true });
  }

  dom.summaryRows.innerHTML = rows
    .map((r) => `<div class="summary-row${r.missing ? ' is-missing' : ''}">
        <span class="summary-row__label">${escapeHtml(r.label)}</span>
        <span class="summary-row__value">${escapeHtml(r.value)}${r.price ? `<b>${r.exact ? `+${formatPrice(r.price)}` : formatFromPrice(r.price, r.priceSuffix || '')}</b>` : ''}</span>
      </div>`)
    .join('');
  dom.summaryTotal.textContent = formatFromPrice(calcTotal());

  if (dom.wizardToSummary) dom.wizardToSummary.disabled = !(state.date && state.deliveryMode && state.timeSlot);

  // мобильная плашка в конструкторе
  if (dom.builderBarTotal) dom.builderBarTotal.textContent = formatFromPrice(calcTotal());
  if (dom.builderBarHint) {
    const missing = [];
    if (!sponge || !cream || !filling) missing.push('вкус');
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

// ---------- Live-превью бенто, цвета и идеи надписи ----------
function renderSwatches() {
  if (dom.creamColors) {
    dom.creamColors.innerHTML = CREAM_COLORS.map((c) => `<button class="swatch${c.id === state.creamColor ? ' is-selected' : ''}" type="button"
      data-cream-color="${c.id}" style="--sw:${c.hex}" title="${escapeHtml(c.name)}"
      aria-label="Крем: ${escapeHtml(c.name)}" aria-pressed="${c.id === state.creamColor}"></button>`).join('');
  }
  if (dom.inscriptionColors) {
    dom.inscriptionColors.innerHTML = INSCRIPTION_COLORS.map((c) => `<button class="swatch${c.id === state.inscriptionColor ? ' is-selected' : ''}${c.id === 'white' ? ' swatch--white' : ''}" type="button"
      data-inscription-color="${c.id}" style="--sw:${c.hex}" title="${escapeHtml(c.name)}"
      aria-label="Надпись: ${escapeHtml(c.name)}" aria-pressed="${c.id === state.inscriptionColor}"></button>`).join('');
  }
}

function syncInscriptionNote() {
  if (!dom.inscriptionNote) return;
  dom.inscriptionNote.textContent = inscriptionNoteForFormat(state.format);
}

function wrapInscription(text, maxChars) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const word of words) {
    const next = cur ? `${cur} ${word}` : word;
    if (next.length <= maxChars || !cur) cur = next;
    else { lines.push(cur); cur = word; }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 4);
}

function renderBentoPreview() {
  if (!dom.bpTop || !dom.bpText) return;
  const creamColor = byId(CREAM_COLORS, state.creamColor) || CREAM_COLORS[0];
  const textColor = byId(INSCRIPTION_COLORS, state.inscriptionColor) || INSCRIPTION_COLORS[0];
  dom.bpTop.setAttribute('fill', creamColor.hex);

  const raw = state.inscription.trim();
  const placeholder = !raw;
  const text = raw || 'Ваша надпись';
  // Подбираем размер и перенос, чтобы фраза до 40 символов красиво легла на торт
  let fontSize = 22;
  let maxChars = 12;
  if (text.length > 12) { fontSize = 19; maxChars = 14; }
  if (text.length > 28) { fontSize = 16; maxChars = 17; }
  let lines = wrapInscription(text, maxChars);
  if (lines.length > 3) {
    fontSize = 14;
    lines = wrapInscription(text, 20);
  }
  const lineH = Math.round(fontSize * 1.12);
  const startY = 124 - ((lines.length - 1) * lineH) / 2 + fontSize * 0.32;
  const fill = placeholder ? '#A99E94' : textColor.hex;

  // Собираем tspan через DOM API (innerHTML на SVG <g> ненадёжен в мобильных браузерах)
  const SVG_NS = 'http://www.w3.org/2000/svg';
  while (dom.bpText.firstChild) dom.bpText.removeChild(dom.bpText.firstChild);
  dom.bpText.setAttribute('font-size', String(fontSize));
  dom.bpText.setAttribute('fill', fill);
  dom.bpText.setAttribute('fill-opacity', placeholder ? '.75' : '1');
  dom.bpText.setAttribute('text-anchor', 'middle');
  dom.bpText.setAttribute('transform', 'translate(0 0)');
  lines.forEach((line, i) => {
    const tspan = document.createElementNS(SVG_NS, 'tspan');
    tspan.setAttribute('x', '180');
    tspan.setAttribute('y', (startY + i * lineH).toFixed(1));
    tspan.setAttribute('fill', fill);
    tspan.setAttribute('text-anchor', 'middle');
    tspan.textContent = line;
    dom.bpText.appendChild(tspan);
  });
}

function renderIdeas() {
  if (!dom.ideasChips || !dom.ideasList) return;
  dom.ideasChips.innerHTML = INSCRIPTION_IDEAS.map((cat) => `<button class="chip${cat.id === state.ideasCat ? ' is-active' : ''}" type="button"
    data-idea-cat="${cat.id}" aria-pressed="${cat.id === state.ideasCat}">${escapeHtml(cat.label)}</button>`).join('');
  const cat = INSCRIPTION_IDEAS.find((c) => c.id === state.ideasCat) || INSCRIPTION_IDEAS[0];
  dom.ideasList.innerHTML = cat.items
    .map((phrase) => `<button class="idea" type="button" data-idea="${escapeHtml(phrase)}">${escapeHtml(phrase)}</button>`)
    .join('');
}

function applyInscription(value) {
  const text = String(value).slice(0, INSCRIPTION_MAX);
  state.inscription = text;
  if (dom.inscription) dom.inscription.value = text;
  if (dom.inscriptionCount) dom.inscriptionCount.textContent = `${text.length}/${INSCRIPTION_MAX}`;
  renderBentoPreview();
  renderSummary();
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
  refFile = null;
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
  try {
    const data = await fetchSlots(cal.year, cal.month);
    if (reqKey !== calKey()) return; // пользователь уже переключил месяц
    cal.days = new Map(data.days.map((d) => [d.date, d]));
    dom.calTomorrow.hidden = !data.tomorrowAvailable;
    renderCalendar();
  } catch (err) {
    console.error('Не удалось загрузить даты:', err);
    dom.calGrid.innerHTML = '';
    if (dom.calTomorrow) dom.calTomorrow.hidden = true;
  }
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

function tomorrowISO() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function selectDate(iso) {
  state.date = iso;
  dom.calSelected.innerHTML = `Выбрано: <strong>${escapeHtml(formatLongDate(iso))}</strong>`;
  dom.calSelected.classList.add('is-chosen');
  if (dom.calTomorrowHint) dom.calTomorrowHint.hidden = iso !== tomorrowISO();
  clearStepInvalid('date');
  renderCalendar();
  renderSummary();
  // Не автопереходим: на этом же шаге нужно выбрать способ получения и время.
}

// ---------- Пошаговый визард ----------
function scrollToBuilder() {
  // Скроллим к самому визарду (полоска шагов + активная карточка), а не к интро секции
  const target = document.querySelector('.wizard') || document.getElementById('constructor');
  if (!target) return;
  const header = document.querySelector('.header');
  const headerH = header ? header.getBoundingClientRect().height : 68;
  const top = target.getBoundingClientRect().top + window.scrollY - headerH - 8;
  window.scrollTo({ top: Math.max(0, top), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

function stepSelected(id) {
  if (id === 'format') return Boolean(byId(FORMATS, state.format));
  if (id === 'flavor') return flavorComplete();
  if (id === 'date') return Boolean(state.date && state.deliveryMode && state.timeSlot);
  return true; // decor и summary необязательны/итог
}

function renderWizardDots() {
  if (!dom.wizardDots) return;
  dom.wizardDots.innerHTML = WIZARD_STEPS.map((st, i) => {
    const current = i === state.step;
    const visited = state.visited.has(i);
    const done = visited && !current;
    const disabled = !visited && i > state.step;
    const cls = ['wizard__dot'];
    if (current) cls.push('is-current');
    else if (done) cls.push('is-done');
    return `<button class="${cls.join(' ')}" type="button" data-wizard-dot="${i}"
      aria-label="Шаг ${i + 1}: ${escapeHtml(st.name)}" aria-current="${current ? 'step' : 'false'}"
      ${disabled ? 'disabled' : ''}>${i + 1}</button>`;
  }).join('');
}

function showStep(index, { scroll = true } = {}) {
  const idx = Math.max(0, Math.min(WIZARD_STEPS.length - 1, index));
  clearTimeout(autoTimer);
  state.step = idx;
  state.visited.add(idx);
  const cur = WIZARD_STEPS[idx];
  dom.form.querySelectorAll('[data-step]').forEach((el) => {
    el.hidden = el.dataset.step !== cur.id;
  });
  if (dom.wizardCount) dom.wizardCount.textContent = `Шаг ${idx + 1} из ${WIZARD_STEPS.length}`;
  if (dom.wizardName) dom.wizardName.textContent = cur.name;
  if (dom.wizardFill) dom.wizardFill.style.width = `${((idx + 1) / WIZARD_STEPS.length) * 100}%`;
  if (dom.wizardBack) dom.wizardBack.disabled = idx === 0;
  if (dom.builderBarNext) dom.builderBarNext.textContent = idx === WIZARD_STEPS.length - 1 ? 'Оформить' : 'Далее →';
  renderWizardDots();
  if (cur.id === 'summary') renderSummary();
  if (cur.id === 'decor') renderBentoPreview();
  if (scroll) scrollToBuilder();
}

function scheduleAdvance(fromStep) {
  clearTimeout(autoTimer);
  autoTimer = setTimeout(() => {
    if (state.step !== fromStep) return;
    if (!stepSelected(WIZARD_STEPS[fromStep].id)) return;
    showStep(fromStep + 1);
  }, AUTO_ADVANCE_MS);
}

function goNext() {
  const cur = WIZARD_STEPS[state.step];
  if (!stepSelected(cur.id)) {
    const el = dom.form.querySelector(`[data-step="${cur.id}"]`);
    el?.classList.add('is-invalid');
    if (dom.error) {
      dom.error.hidden = false;
      dom.error.textContent = `Сначала выберите: ${STEP_LABELS[cur.id] || cur.name.toLowerCase()}.`;
    }
    return;
  }
  if (state.step < WIZARD_STEPS.length - 1) showStep(state.step + 1);
  else dom.form.requestSubmit();
}

// ---------- Визитка заказа ----------
function buildOrder() {
  const now = new Date();
  const number = `${CONFIG.orderPrefix}-${pad(now.getDate())}${pad(now.getMonth() + 1)}-${Math.floor(1000 + Math.random() * 9000)}`;
  const fmt = byId(FORMATS, state.format);
  const weight = fmt && fmt.id === 'tort' ? (byId(TORT_WEIGHTS, state.tortWeight) || TORT_WEIGHTS[0]) : null;
  const extras = EXTRAS.filter((e) => state.extras.has(e.id));
  const delivery = byId(DELIVERY_MODES, state.deliveryMode) || DELIVERY_MODES[0];
  const timeSlot = byId(TIME_SLOTS, state.timeSlot);
  return {
    number,
    createdAt: now.toISOString(),
    format: fmt,
    tortWeight: weight ? { id: weight.id, label: weight.label, price: weight.price, suffix: weight.suffix || '' } : null,
    readyFlavor: state.readyFlavor,
    sponge: byId(SPONGES, state.sponge),
    cream: byId(CREAMS, state.cream),
    filling: byId(FILLINGS, state.filling),
    extras,
    date: state.date,
    deliveryMode: delivery.id,
    delivery: delivery.name,
    deliveryMeta: delivery.meta,
    timeSlot: timeSlot ? timeSlot.name : '',
    address: state.deliveryMode === 'delivery' ? state.address.trim() : '',
    inscription: state.inscription.trim(),
    creamColor: byId(CREAM_COLORS, state.creamColor) || CREAM_COLORS[0],
    inscriptionColor: byId(INSCRIPTION_COLORS, state.inscriptionColor) || INSCRIPTION_COLORS[0],
    referenceName: state.referenceName,
    total: currentBasePrice() + extras.reduce((sum, e) => sum + e.price, 0),
  };
}

function buildOrderText(order) {
  const lines = [
    'Здравствуйте, Елена! Хочу оформить заказ Bento_history.',
    `Заказ № ${order.number}`,
    '',
    order.format.id === 'tort'
      ? `Формат: ${order.format.name} (${order.format.meta})`
      : `Формат: ${order.format.name} (${order.format.meta}) — ${formatFromPrice(order.format.price, order.format.priceSuffix || '')}`,
    ...(order.tortWeight
      ? [`Вес торта: ${order.tortWeight.label}${order.tortWeight.id === 'other' ? ' (уточнить в чате)' : ''} — ${formatFromPrice(order.tortWeight.price, order.tortWeight.suffix)}`]
      : []),
    ...(order.readyFlavor ? [`Готовый вкус: ${order.readyFlavor.name} — ${order.readyFlavor.composition}`] : []),
    `Бисквит: ${order.sponge.name}`,
    `Крем: ${order.cream.name} (цвет крема: ${order.creamColor?.name || 'молочный'})`,
    `Начинка: ${order.filling.name}`,
    `Дата: ${formatLongDate(order.date)}`,
    `Получение: ${order.delivery || `Самовывоз (${CONFIG.pickupAddressShort})`}`,
    `Время: ${order.timeSlot || 'Уточнить в чате'}`,
  ];
  if (order.deliveryMode === 'pickup') {
    lines.push(`Адрес самовывоза: ${CONFIG.pickupAddress}`);
    lines.push(CONFIG.pickupConfirmNote);
  }
  if (order.date === tomorrowISO()) lines.push('Срочный заказ на завтра — подтвердим наличие и детали в чате.');
  if (order.deliveryMode === 'delivery' && order.address) lines.push(`Адрес/ориентир: ${order.address}`);
  if (order.inscription) {
    lines.push(`Надпись: «${order.inscription}» (цвет: ${order.inscriptionColor?.name || 'графит'})`);
  }
  if (order.extras.length) {
    lines.push(`Допы: ${order.extras.map((e) => `${e.name} (+${formatPrice(e.price)})`).join(', ')}`);
  }
  if (order.referenceName) lines.push('Референс: пришлю фото в чат');
  lines.push(`Итого: ${formatFromPrice(order.total)}`);
  lines.push('Точную стоимость с учётом декора Елена подтвердит в чате.');
  if (order.deliveryMode === 'delivery') lines.push('Стоимость доставки: уточним при подтверждении.');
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
  dom.orderTotal.textContent = formatFromPrice(order.total);
  const rows = [
    ['Формат', `${order.format.name} · ${order.format.meta}`,
      order.format.id === 'tort' ? '' : formatFromPrice(order.format.price, order.format.priceSuffix || '')],
    ...(order.tortWeight
      ? [['Вес торта',
        order.tortWeight.id === 'other' ? `${order.tortWeight.label} (уточнить в чате)` : order.tortWeight.label,
        formatFromPrice(order.tortWeight.price, order.tortWeight.suffix)]]
      : []),
    ...(order.readyFlavor ? [['Вкус', order.readyFlavor.name]] : []),
    ['Бисквит', order.sponge.name],
    ['Крем', `${order.cream.name} · ${(order.creamColor?.name || 'молочный').toLowerCase()}`],
    ['Начинка', order.filling.name],
    ['Дата', formatLongDate(order.date)],
    ['Получение', order.delivery || `Самовывоз (${CONFIG.pickupAddressShort})`],
    ['Время', order.timeSlot || 'Уточнить в чате'],
  ];
  if (order.deliveryMode === 'delivery' && order.address) rows.push(['Адрес', order.address]);
  if (order.inscription) {
    rows.push(['Надпись', `«${order.inscription}» · ${(order.inscriptionColor?.name || 'графит').toLowerCase()}`]);
  }
  for (const ex of order.extras) rows.push(['Доп', ex.name, `+${formatPrice(ex.price)}`]);
  if (order.referenceName) rows.push(['Референс', 'пришлю фото в чат']);
  dom.orderLines.innerHTML = rows
    .map(([label, value, price]) => `<div class="order-line">
        <dt>${escapeHtml(label)}</dt>
        <dd>${escapeHtml(value)}${price ? ` <span>${escapeHtml(price)}</span>` : ''}</dd>
      </div>`)
    .join('');
  dom.orderCopyStatus.textContent = 'Копируем текст заказа…';
  dom.orderCopyStatus.classList.remove('is-error');
  return text;
}

function loadRefImage() {
  if (!refObjectUrl) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = refObjectUrl;
  });
}

function resetOrderCard() {
  if (cardUrl) URL.revokeObjectURL(cardUrl);
  cardUrl = null;
  cardBlob = null;
  cardFile = null;
  shareFiles = null;
  if (dom.orderPreview) dom.orderPreview.hidden = true;
  if (dom.orderPreviewImg) dom.orderPreviewImg.removeAttribute('src');
  if (dom.orderShare) dom.orderShare.hidden = true;
  if (dom.orderDownload) dom.orderDownload.hidden = true;
}

function setupOrderActions(order, blob) {
  if (cardUrl) URL.revokeObjectURL(cardUrl);
  cardBlob = blob;
  cardUrl = URL.createObjectURL(blob);
  cardFile = new File([blob], orderCardFilename(order), { type: 'image/png' });

  // navigator.share с файлами: [карточка] или [карточка, референс]
  const canShareApi = typeof navigator.share === 'function' && typeof navigator.canShare === 'function';
  let files = null;
  if (canShareApi) {
    const candidates = refFile ? [[cardFile, refFile], [cardFile]] : [[cardFile]];
    files = candidates.find((list) => {
      try { return navigator.canShare({ files: list }); } catch { return false; }
    }) || null;
  }
  shareFiles = files;

  if (dom.orderPreviewImg) dom.orderPreviewImg.src = cardUrl;
  if (dom.orderPreview) dom.orderPreview.hidden = false;
  // «Поделиться файлом» — только если браузер умеет, «Скачать визитку» доступна всегда
  if (dom.orderShare) dom.orderShare.hidden = !files;
  if (dom.orderDownload) {
    dom.orderDownload.href = cardUrl;
    dom.orderDownload.download = cardFile.name;
    dom.orderDownload.hidden = false;
  }
  dom.orderCopyStatus.textContent = 'Текст заказа готов. Нажмите «Отправить в Telegram» или «Написать в MAX» — останется вставить его в чат.';
  dom.orderCopyStatus.classList.remove('is-error');
}

async function openOrderModal(order) {
  lastOrder = order;
  lastOrderText = buildOrderText(order);
  resetOrderCard();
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
    dom.orderCopyStatus.textContent = 'Текст заказа уже скопирован. Нажмите «Отправить в Telegram» или «Написать в MAX» — останется вставить его в чат.';
  } else {
    dom.orderCopyStatus.textContent = 'Нажмите «Написать в MAX» или «Отправить в Telegram» — текст заказа подставится или скопируется автоматически.';
    dom.orderCopyStatus.classList.add('is-error');
  }

  // PNG-карточка заказа (canvas) для «Поделиться» или скачивания
  try {
    const refImage = await loadRefImage();
    const blob = await renderOrderCardBlob(order, { refImage });
    if (!dom.orderModal.hidden && lastOrder === order) setupOrderActions(order, blob);
  } catch {
    dom.orderCopyStatus.textContent = 'Не удалось собрать карточку — отправьте текст заказа в MAX или Telegram.';
    dom.orderCopyStatus.classList.add('is-error');
  }
}

function closeOrderModal() {
  if (!dom.orderModal || dom.orderModal.hidden) return;
  dom.orderModal.classList.remove('is-open');
  dom.orderModal.hidden = true;
  document.body.classList.remove('is-locked');
  resetOrderCard();
  dom.submit?.focus({ preventScroll: true });
}

// ---------- Валидация и отправка ----------
function validate() {
  const missing = [];
  if (!byId(FORMATS, state.format)) missing.push('format');
  if (!flavorComplete()) missing.push('flavor');
  if (!state.date) missing.push('date');
  if (!state.timeSlot) missing.push('date');
  if (!state.deliveryMode) missing.push('date');
  return [...new Set(missing)];
}

function onSubmit(e) {
  e.preventDefault();
  dom.form.querySelectorAll('.step').forEach((s) => s.classList.remove('is-invalid'));
  const missing = validate();
  if (missing.length) {
    missing.forEach((step) => dom.form.querySelector(`[data-step="${step}"]`)?.classList.add('is-invalid'));
    dom.error.hidden = false;
    dom.error.textContent = `Осталось выбрать: ${missing.map((m) => STEP_LABELS[m]).join(', ')}.`;
    showStep(STEP_BY_ID[missing[0]] ?? 0);
    return;
  }
  dom.error.hidden = true;
  const order = buildOrder();
  saveOrder(order);
  openOrderModal(order);
}

// ---------- Внешний выбор формата и готовых вкусов ----------
export function scrollToConstructor() {
  scrollToBuilder();
}

export function selectFormat(id, { advance = true } = {}) {
  if (!dom.form || !byId(FORMATS, id)) return;
  state.format = id;
  dom.form.querySelectorAll('input[name="format"]').forEach((input) => {
    input.checked = input.value === id;
  });
  clearStepInvalid('format');
  syncSelections();
  renderTortWeight();
  syncTortWeightVisibility();
  renderSummary();
  syncInscriptionNote();
  // Для «Торт» не автопереходим: пользователь сначала выбирает вес (кнопка «К вкусу →»)
  if (advance && id !== 'tort') showStep(STEP_BY_ID.flavor);
}

// Выбор одного из 4 готовых вкусов: подставляем состав и остаёмся/переходим к декору
export function selectReadyFlavor(id, { advance = true } = {}) {
  const flavor = byId(READY_FLAVORS, id);
  if (!dom.form || !flavor) return;
  state.readyFlavor = flavor;
  state.flavorMode = 'ready';
  state.sponge = flavor.sponge;
  state.cream = flavor.cream;
  state.filling = flavor.filling;
  clearStepInvalid('flavor');
  dom.form.querySelectorAll('input[type="radio"]').forEach((input) => {
    if (input.name === 'sponge') input.checked = input.value === flavor.sponge;
    else if (input.name === 'cream') input.checked = input.value === flavor.cream;
    else if (input.name === 'filling') input.checked = input.value === flavor.filling;
  });
  state.visited.add(STEP_BY_ID.flavor);
  syncFlavorMode();
  syncSelections();
  renderSummary();
  if (advance) {
    showStep(STEP_BY_ID.decor);
    showToast(`Вкус «${flavor.name}» выбран — можно настроить декор`);
  } else {
    showToast(`Вкус «${flavor.name}» выбран`);
  }
}

// Фото-референс из галереи: качаем same-origin файл в blob, чтобы canvas PNG не травился
export async function setReferenceFromUrl(src, name = 'Фото-референс из галереи') {
  try {
    const res = await fetch(src);
    if (!res.ok) throw new Error('Фото недоступно');
    const blob = await res.blob();
    if (refObjectUrl) URL.revokeObjectURL(refObjectUrl);
    const file = new File([blob], 'gallery-reference.webp', { type: blob.type || 'image/webp' });
    refObjectUrl = URL.createObjectURL(blob);
    refFile = file;
    state.referenceName = name;
    renderReferencePreview();
    renderSummary();
    showToast('Фото из галереи добавлено как референс к заказу');
  } catch {
    showToast('Не удалось прикрепить фото — попробуйте ещё раз');
  }
}

// ---------- Инициализация ----------
export function initConstructor() {
  dom.form = document.getElementById('builder-form');
  if (!dom.form) return;

  dom.formatOptions = document.getElementById('format-options');
  dom.tortWeightWrap = document.getElementById('tort-weight-wrap');
  dom.tortWeightOptions = document.getElementById('tort-weight-options');
  dom.formatNextWrap = document.getElementById('format-next-wrap');
  dom.formatNext = document.getElementById('format-next');
  dom.readyFlavors = document.getElementById('ready-flavors-options');
  dom.flavorCustomToggle = document.getElementById('flavor-custom-toggle');
  dom.flavorCustomPanel = document.getElementById('flavor-custom-panel');
  dom.flavorStatus = document.getElementById('flavor-status');
  dom.spongeOptions = document.getElementById('sponge-options');
  dom.creamOptions = document.getElementById('cream-options');
  dom.fillingOptions = document.getElementById('filling-options');
  dom.extrasOptions = document.getElementById('extras-options');
  dom.inscription = document.getElementById('inscription');
  dom.inscriptionCount = document.getElementById('inscription-count');
  dom.inscriptionNote = document.getElementById('inscription-note');
  dom.refInput = document.getElementById('reference-input');
  dom.refPreview = document.getElementById('reference-preview');
  dom.calPrev = document.getElementById('cal-prev');
  dom.calNext = document.getElementById('cal-next');
  dom.calMonth = document.getElementById('cal-month');
  dom.calTomorrow = document.getElementById('cal-tomorrow');
  dom.calGrid = document.getElementById('cal-grid');
  dom.calSelected = document.getElementById('cal-selected');
  dom.calTomorrowHint = document.getElementById('cal-tomorrow-hint');
  dom.deliveryOptions = document.getElementById('delivery-options');
  dom.timeOptions = document.getElementById('time-options');
  dom.addressWrap = document.getElementById('address-wrap');
  dom.addressInput = document.getElementById('delivery-address');
  dom.deliveryNote = document.getElementById('delivery-note');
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
  dom.orderShare = document.getElementById('order-share');
  dom.orderDownload = document.getElementById('order-download');
  dom.orderPreview = document.getElementById('order-preview');
  dom.orderPreviewImg = document.getElementById('order-preview-img');
  dom.wizardBack = document.getElementById('wizard-back');
  dom.wizardCount = document.getElementById('wizard-count');
  dom.wizardName = document.getElementById('wizard-name');
  dom.wizardDots = document.getElementById('wizard-dots');
  dom.wizardFill = document.getElementById('wizard-fill');
  dom.wizardToSummary = document.getElementById('wizard-to-summary');
  dom.builderBarNext = document.getElementById('builder-bar-next');
  dom.bpTop = document.getElementById('bp-top');
  dom.bpText = document.getElementById('bp-text');
  dom.creamColors = document.getElementById('cream-colors');
  dom.inscriptionColors = document.getElementById('inscription-colors');
  dom.ideasToggle = document.getElementById('ideas-toggle');
  dom.ideasPanel = document.getElementById('ideas-panel');
  dom.ideasChips = document.getElementById('ideas-chips');
  dom.ideasList = document.getElementById('ideas-list');

  dom.formatOptions.innerHTML = FORMATS.map(formatOption).join('');
  renderTortWeight();
  syncTortWeightVisibility();
  if (dom.readyFlavors) dom.readyFlavors.innerHTML = READY_FLAVORS.map(readyFlavorOption).join('');
  dom.spongeOptions.innerHTML = SPONGES.map((s) => choiceOption(s, 'sponge')).join('');
  dom.creamOptions.innerHTML = CREAMS.map((c) => choiceOption(c, 'cream')).join('');
  dom.fillingOptions.innerHTML = FILLINGS.map((f) => choiceOption(f, 'filling')).join('');
  dom.extrasOptions.innerHTML = EXTRAS.map(extraOption).join('');
  if (dom.deliveryOptions) dom.deliveryOptions.innerHTML = DELIVERY_MODES.map(deliveryOption).join('');
  if (dom.timeOptions) dom.timeOptions.innerHTML = TIME_SLOTS.map(timeOption).join('');
  if (dom.orderMax) dom.orderMax.href = CONFIG.maxUrl;
  syncInscriptionNote();
  syncDeliveryVisibility();
  syncFlavorMode();

  // Выбор вариантов
  dom.form.addEventListener('change', (e) => {
    const t = e.target;
    if (!t || !t.name) return;
    if (t.name === 'format') state.format = t.value;
    else if (t.name === 'sponge') { state.sponge = t.value; state.readyFlavor = null; state.flavorMode = 'custom'; }
    else if (t.name === 'cream') { state.cream = t.value; state.readyFlavor = null; state.flavorMode = 'custom'; }
    else if (t.name === 'filling') { state.filling = t.value; state.readyFlavor = null; state.flavorMode = 'custom'; }
    else if (t.name === 'deliveryMode') {
      state.deliveryMode = t.value;
      clearStepInvalid('date');
      syncDeliveryVisibility();
      syncSelections();
      renderSummary();
      return;
    }
    else if (t.name === 'timeSlot') {
      state.timeSlot = t.value;
      clearStepInvalid('date');
      syncSelections();
      renderSummary();
      return;
    }
    else if (t.name === 'extras') {
      if (t.checked) state.extras.add(t.value);
      else state.extras.delete(t.value);
    } else if (t.name === 'reference') {
      handleReference(t);
      return;
    } else {
      return;
    }
    if (t.type === 'radio') clearStepInvalid(t.name === 'sponge' || t.name === 'cream' || t.name === 'filling' ? 'flavor' : t.name);
    syncSelections();
    renderSummary();
    if (t.name === 'format') {
      syncInscriptionNote();
      renderTortWeight();
      syncTortWeightVisibility();
    }
    if (t.name === 'sponge' || t.name === 'cream' || t.name === 'filling') syncFlavorMode();
    // Автопереход только для формата (кроме «Торт»: там сначала выбираем вес).
    // Вкус — один экран (сборный или готовый), переход вручную/по кнопке.
    if (t.type === 'radio' && t.name === 'format' && t.value !== 'tort') {
      scheduleAdvance(STEP_BY_ID.format);
    }
  });

  // Выбор веса «Торт» (только при формате tort)
  dom.tortWeightOptions?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tort-weight]');
    if (!btn || state.format !== 'tort') return;
    state.tortWeight = btn.dataset.tortWeight;
    renderTortWeight();
    renderSummary();
  });
  dom.formatNext?.addEventListener('click', () => {
    if (state.format === 'tort') showStep(STEP_BY_ID.flavor);
  });

  // Надпись + live-превью
  dom.inscription.addEventListener('input', () => applyInscription(dom.inscription.value));

  // Цвета крема и надписи
  dom.creamColors?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cream-color]');
    if (!btn) return;
    state.creamColor = btn.dataset.creamColor;
    renderSwatches();
    renderBentoPreview();
    renderSummary();
  });
  dom.inscriptionColors?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-inscription-color]');
    if (!btn) return;
    state.inscriptionColor = btn.dataset.inscriptionColor;
    renderSwatches();
    renderBentoPreview();
    renderSummary();
  });

  // Генератор идей для надписи
  dom.ideasToggle?.addEventListener('click', () => {
    state.ideasOpen = !state.ideasOpen;
    if (dom.ideasPanel) dom.ideasPanel.hidden = !state.ideasOpen;
    dom.ideasToggle.setAttribute('aria-expanded', String(state.ideasOpen));
    if (state.ideasOpen) renderIdeas();
  });
  dom.ideasChips?.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-idea-cat]');
    if (!chip) return;
    state.ideasCat = chip.dataset.ideaCat;
    renderIdeas();
  });
  dom.ideasList?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-idea]');
    if (!btn) return;
    applyInscription(btn.dataset.idea);
    showToast('Надпись подставлена — можно поправить под себя');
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
    refFile = file;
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

  // Готовые вкусы (1 тап)
  dom.readyFlavors?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-ready-flavor]');
    if (!btn) return;
    selectReadyFlavor(btn.dataset.readyFlavor, { advance: true });
  });

  // Переключатель «Собрать свой вкус»
  dom.flavorCustomToggle?.addEventListener('click', () => {
    state.flavorMode = state.flavorMode === 'custom' ? 'ready' : 'custom';
    syncFlavorMode();
  });

  // Адрес доставки
  dom.addressInput?.addEventListener('input', () => {
    state.address = dom.addressInput.value.slice(0, 120);
    renderSummary();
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
      ? 'Текст заказа скопирован — нажмите «Вставить» в чате.'
      : 'Не удалось скопировать автоматически — нажмите «Скопировать текст» и вставьте в чат MAX.';
    dom.orderCopyStatus.classList.toggle('is-error', !ok);
    if (ok) showToast('Текст заказа скопирован — нажмите «Вставить» в чате');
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

  // Визард: назад, точки шагов, кнопки «Далее»/«Пропустить»
  dom.wizardBack?.addEventListener('click', () => {
    if (state.step > 0) showStep(state.step - 1);
  });
  dom.wizardDots?.addEventListener('click', (e) => {
    const dot = e.target.closest('[data-wizard-dot]');
    if (!dot || dot.disabled) return;
    const idx = Number(dot.dataset.wizardDot);
    if (Number.isInteger(idx) && state.visited.has(idx)) showStep(idx);
  });
  dom.form.addEventListener('click', (e) => {
    const next = e.target.closest('[data-wizard-next]');
    if (next) {
      const target = STEP_BY_ID[next.dataset.wizardNext];
      if (target !== undefined) {
        if (target > state.step && !stepSelected(WIZARD_STEPS[state.step].id)) {
          goNext();
        } else {
          clearTimeout(autoTimer);
          showStep(target);
        }
      }
      return;
    }
    if (e.target.closest('[data-wizard-skip]')) {
      showStep(STEP_BY_ID.date);
    }
  });
  dom.builderBarNext?.addEventListener('click', goNext);

  // Поделиться PNG-карточкой через системное меню (MAX / Telegram и др.)
  dom.orderShare?.addEventListener('click', async () => {
    if (!shareFiles || !shareFiles.length) return;
    const payload = { title: 'Заказ Bento_history', text: lastOrderText };
    const tryShare = async (files) => {
      await navigator.share({ ...payload, files });
    };
    try {
      await tryShare(shareFiles);
      dom.orderCopyStatus.textContent = 'Карточка отправлена. Елена получит заказ в выбранном чате.';
      dom.orderCopyStatus.classList.remove('is-error');
    } catch (err) {
      if (err && err.name === 'AbortError') return; // пользователь закрыл меню
      // С референсом не получилось — пробуем только карточку
      if (shareFiles.length > 1) {
        try {
          await tryShare([cardFile]);
          dom.orderCopyStatus.textContent = 'Карточка отправлена. Референс пришлите отдельным сообщением.';
          dom.orderCopyStatus.classList.remove('is-error');
          return;
        } catch (err2) {
          if (err2 && err2.name === 'AbortError') return;
        }
      }
      dom.orderCopyStatus.textContent = 'Не удалось открыть «Поделиться» — скачайте PNG или отправьте текст в MAX / Telegram.';
      dom.orderCopyStatus.classList.add('is-error');
    }
  });

  renderSwatches();
  renderBentoPreview();
  renderIdeas();
  showStep(0, { scroll: false });
  renderSummary();
  loadMonth();
}
