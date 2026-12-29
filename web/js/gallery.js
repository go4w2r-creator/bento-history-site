// Галерея работ: читает public/media/manifest.json (результат process_media.py),
// фильтры по категориям, лайтбокс, фото для hero и отзывы.
import { CONFIG, escapeHtml, icon } from './config.js';
import { CATEGORY_LABELS, GALLERY_FILTERS } from './data.js';

const PAGE_SIZE = 8;
const state = {
  works: [],
  reviews: [],
  filter: 'all',
  list: [],
  shown: PAGE_SIZE,
  index: 0,
  opener: null,
};

const el = {};

function cacheEls() {
  el.filters = document.getElementById('gallery-filters');
  el.grid = document.getElementById('gallery-grid');
  el.moreWrap = document.getElementById('gallery-more');
  el.moreBtn = document.getElementById('gallery-more-btn');
  el.moreCount = document.getElementById('gallery-more-count');
  el.empty = document.getElementById('gallery-empty');
  el.reviews = document.getElementById('reviews');
  el.reviewsRail = document.getElementById('reviews-rail');
  el.lightbox = document.getElementById('lightbox');
  el.img = document.getElementById('lightbox-img');
  el.title = document.getElementById('lightbox-title');
  el.count = document.getElementById('lightbox-count');
}

export async function loadManifest() {
  try {
    const res = await fetch(CONFIG.mediaManifest, { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data.items)) return [];
    return data.items.filter(
      (item) => item && item.published !== false && item.variants && item.variants['4x5'],
    );
  } catch {
    return [];
  }
}

export function setHeroPhoto(items) {
  const order = ['bento_art', 'pp_bez_sahara', 'bento_min', 'bento_xl', 'cake_to_go', 'tiramisu'];
  const img = document.querySelector('[data-hero-photo]');
  if (!img) return;
  // Приоритет — кадр с флагом hero:true в manifest (префикс hero_ у исходника),
  // иначе первое фото из порядка категорий.
  const candidates = [
    items.find((i) => i.hero === true && i.variants?.['4x5']),
    ...order.map((cat) => items.find((i) => i.category === cat && i.variants?.['4x5'])),
  ].filter(Boolean);
  const item = candidates[0];
  if (!item) return;
  const v = item.variants['4x5'];
  img.src = v.src;
  img.srcset = `${v.thumb} ${v.thumbWidth}w, ${v.src} ${v.width}w`;
  img.sizes = '(min-width: 900px) 460px, 92vw';
  img.width = v.width;
  img.height = v.height;
  img.alt = `Бенто-торт Bento_history — ${item.title || 'работа кондитера'}`;
  img.hidden = false;
  img.closest('.hero__frame')?.classList.add('has-photo');
}

export function setAboutPhoto(items) {
  const wrap = document.querySelector('[data-about-photo]');
  const img = wrap?.querySelector('img');
  if (!wrap || !img) return;
  // Фото кондитера — запись с флагом about:true (префикс about_ у исходника)
  const item = items.find((i) => i.about === true && i.variants?.['4x5']);
  if (!item) return;
  const v = item.variants['4x5'];
  img.src = v.src;
  img.srcset = `${v.thumb} ${v.thumbWidth}w, ${v.src} ${v.width}w`;
  img.sizes = '(min-width: 900px) 400px, 92vw';
  img.width = v.width;
  img.height = v.height;
  img.alt = `Елена Шахрай, кондитер Bento_history${item.title ? ' — ' + item.title.toLowerCase() : ''}`;
  img.loading = 'lazy';
  img.decoding = 'async';
  wrap.hidden = false;
  wrap.closest('.about__card')?.classList.add('has-photo');
}

function renderFilters() {
  if (!el.filters) return;
  const present = new Set(state.works.map((i) => i.category));
  const chips = GALLERY_FILTERS.filter((f) => f.id === 'all' || present.has(f.id));
  el.filters.innerHTML = chips
    .map((f) => {
      const active = state.filter === f.id;
      return `<button class="chip${active ? ' is-active' : ''}" type="button" data-filter="${f.id}" aria-pressed="${active}">${escapeHtml(f.label)}</button>`;
    })
    .join('');
}

function cardHtml(item, index) {
  const v = item.variants['4x5'];
  const title = item.title || CATEGORY_LABELS[item.category] || 'Работа Bento_history';
  return `<button class="work-card" type="button" data-work-index="${index}" aria-label="Открыть работу: ${escapeHtml(title)}">
    <span class="work-card__media">
      <img src="${escapeHtml(v.thumb)}"
           srcset="${escapeHtml(v.thumb)} ${v.thumbWidth}w, ${escapeHtml(v.src)} ${v.width}w"
           sizes="(min-width: 1024px) 340px, (min-width: 640px) 44vw, 46vw"
           width="${v.width}" height="${v.height}" loading="lazy" decoding="async"
           alt="${escapeHtml(title)} — Bento_history">
    </span>
    <span class="work-card__caption">
      <span class="work-card__cat">${escapeHtml(CATEGORY_LABELS[item.category] || 'Работа')}</span>
      <span class="work-card__title">${escapeHtml(title)}</span>
    </span>
  </button>`;
}

function renderGrid() {
  if (!el.grid) return;
  state.list = state.filter === 'all'
    ? state.works
    : state.works.filter((i) => i.category === state.filter);
  const visible = state.list.slice(0, state.shown);
  el.grid.innerHTML = visible.map(cardHtml).join('');
  el.grid.hidden = state.list.length === 0;
  if (el.empty) el.empty.hidden = state.works.length > 0;
  renderMore();
}

function renderMore() {
  if (!el.moreWrap) return;
  const total = state.list.length;
  const shown = Math.min(state.shown, total);
  const hasMore = shown < total;
  el.moreWrap.hidden = total === 0;
  if (el.moreCount) el.moreCount.textContent = `Показано ${shown} из ${total}`;
  if (el.moreBtn) {
    el.moreBtn.hidden = !hasMore;
    el.moreBtn.disabled = !hasMore;
  }
}

export function initGallery(items) {
  cacheEls();
  state.works = items.filter((i) => i.category !== 'reviews');
  state.filter = 'all';
  state.shown = PAGE_SIZE;
  if (state.works.length === 0) {
    if (el.filters) el.filters.hidden = true;
    if (el.grid) el.grid.hidden = true;
    if (el.moreWrap) el.moreWrap.hidden = true;
    if (el.empty) el.empty.hidden = false;
    return;
  }
  if (el.filters) el.filters.hidden = false;
  if (el.empty) el.empty.hidden = true;
  renderFilters();
  renderGrid();
  bindGalleryEvents();
}

function bindGalleryEvents() {
  if (!el.filters || el.filters.dataset.bound) return;
  el.filters.dataset.bound = '1';
  el.filters.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    state.filter = btn.dataset.filter;
    state.shown = PAGE_SIZE;
    renderFilters();
    renderGrid();
  });
  if (el.moreBtn && !el.moreBtn.dataset.bound) {
    el.moreBtn.dataset.bound = '1';
    el.moreBtn.addEventListener('click', () => {
      state.shown += PAGE_SIZE;
      renderGrid();
    });
  }
  el.grid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-work-index]');
    if (!btn) return;
    openLightbox(state.list, Number(btn.dataset.workIndex), 'Работа');
  });
}

export function renderReviews(items) {
  cacheEls();
  state.reviews = items.filter((i) => i.category === 'reviews');
  if (!el.reviews || !el.reviewsRail) return;
  if (state.reviews.length === 0) {
    el.reviews.hidden = true;
    return;
  }
  el.reviews.hidden = false;
  el.reviewsRail.innerHTML = state.reviews
    .map((item, index) => {
      const v = item.variants['4x5'];
      const title = item.title || 'Отзыв';
      return `<button class="review-card" type="button" data-review-index="${index}" aria-label="Открыть отзыв: ${escapeHtml(title)}">
        <img src="${escapeHtml(v.thumb)}"
             srcset="${escapeHtml(v.thumb)} ${v.thumbWidth}w, ${escapeHtml(v.src)} ${v.width}w"
             sizes="(min-width: 900px) 260px, 62vw"
             width="${v.width}" height="${v.height}" loading="lazy" decoding="async"
             alt="Отзыв о Bento_history: ${escapeHtml(title)}">
      </button>`;
    })
    .join('');
  if (!el.reviewsRail.dataset.bound) {
    el.reviewsRail.dataset.bound = '1';
    el.reviewsRail.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-review-index]');
      if (!btn) return;
      openLightbox(state.reviews, Number(btn.dataset.reviewIndex), 'Отзыв');
    });
  }
}

// ---------- Лайтбокс ----------
function showLightboxItem() {
  const item = state.list[state.index];
  if (!item) return;
  const v = item.variants['4x5'];
  el.img.src = v.src;
  el.img.width = v.width;
  el.img.height = v.height;
  const title = item.title || CATEGORY_LABELS[item.category] || 'Работа Bento_history';
  el.img.alt = `${title} — Bento_history`;
  el.title.textContent = title;
  el.count.textContent = `${state.index + 1} / ${state.list.length}`;
  el.lightbox.classList.toggle('is-single', state.list.length < 2);
}

function openLightbox(list, index, prefix = 'Работа') {
  if (!el.lightbox || !list.length) return;
  cacheEls();
  state.list = list;
  state.index = index;
  state.opener = document.activeElement;
  el.lightbox.dataset.prefix = prefix;
  el.lightbox.hidden = false;
  requestAnimationFrame(() => el.lightbox.classList.add('is-open'));
  document.body.classList.add('is-locked');
  showLightboxItem();
  el.lightbox.querySelector('.lightbox__close')?.focus({ preventScroll: true });
  document.addEventListener('keydown', onLightboxKey);
}

function closeLightbox() {
  if (!el.lightbox || el.lightbox.hidden) return;
  el.lightbox.classList.remove('is-open');
  el.lightbox.hidden = true;
  document.body.classList.remove('is-locked');
  el.img.removeAttribute('src');
  document.removeEventListener('keydown', onLightboxKey);
  if (state.opener && typeof state.opener.focus === 'function') {
    state.opener.focus({ preventScroll: true });
  }
}

function stepLightbox(delta) {
  if (state.list.length < 2) return;
  state.index = (state.index + delta + state.list.length) % state.list.length;
  showLightboxItem();
}

function onLightboxKey(e) {
  if (e.key === 'Escape') closeLightbox();
  else if (e.key === 'ArrowRight') stepLightbox(1);
  else if (e.key === 'ArrowLeft') stepLightbox(-1);
}

export function initLightbox() {
  cacheEls();
  if (!el.lightbox || el.lightbox.dataset.bound) return;
  el.lightbox.dataset.bound = '1';
  el.lightbox.addEventListener('click', (e) => {
    if (e.target.closest('[data-lb-close]')) closeLightbox();
    else if (e.target.closest('[data-lb-prev]')) stepLightbox(-1);
    else if (e.target.closest('[data-lb-next]')) stepLightbox(1);
  });
}

// на случай будущих внешних вызовов
export { openLightbox, closeLightbox };
export const galleryIcon = icon;
