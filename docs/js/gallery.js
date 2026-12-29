// Галерея работ: manifest.json, карусель scroll-snap, сетка 3×3, лайтбокс и «Хочу похожий».
import { CONFIG, escapeHtml, icon } from './config.js';
import { CATEGORY_LABELS, GALLERY_FILTERS } from './data.js';

const CAROUSEL_MAX = 12;
const WORK_CATEGORIES = GALLERY_FILTERS.filter((f) => f.id !== 'all').map((f) => f.id);
const NEUTRAL_ALT = 'Бенто-торт Bento_history';

const state = {
  works: [],
  reviews: [],
  filter: 'all',
  list: [],
  index: 0,
  lbKind: 'work',
  opener: null,
  modalOpener: null,
  onWantSimilar: null,
};

const el = {};

function cacheEls() {
  el.filters = document.getElementById('gallery-filters');
  el.galleryWrap = document.getElementById('gallery-wrap');
  el.grid = document.getElementById('gallery-grid');
  el.prev = document.getElementById('gallery-prev');
  el.next = document.getElementById('gallery-next');
  el.moreWrap = document.getElementById('gallery-more');
  el.allBtn = document.getElementById('gallery-all-btn');
  el.allCount = document.getElementById('gallery-all-count');
  el.empty = document.getElementById('gallery-empty');
  el.reviews = document.getElementById('reviews');
  el.reviewsRail = document.getElementById('reviews-rail');
  el.modal = document.getElementById('gallery-modal');
  el.modalBox = el.modal?.querySelector('.gallery-modal__box');
  el.modalFilters = document.getElementById('gallery-modal-filters');
  el.modalGrid = document.getElementById('gallery-modal-grid');
  el.lightbox = document.getElementById('lightbox');
  el.img = document.getElementById('lightbox-img');
  el.count = document.getElementById('lightbox-count');
  el.want = document.getElementById('lightbox-want');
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
  const order = ['bento_art', 'bento_min', 'bento_xl', 'cake_to_go', 'tiramisu'];
  const img = document.querySelector('[data-hero-photo]');
  if (!img) return;
  // Приоритет — кадр с флагом hero:true в manifest, иначе первое фото из порядка категорий.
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
  img.alt = NEUTRAL_ALT;
  img.hidden = false;
  img.closest('.hero__frame')?.classList.add('has-photo');
}

export function setAboutPhoto(items) {
  const wrap = document.querySelector('[data-about-photo]');
  const img = wrap?.querySelector('img');
  if (!wrap || !img) return;
  const item = items.find((i) => i.about === true && i.variants?.['4x5']);
  if (!item) return;
  const v = item.variants['4x5'];
  img.src = v.src;
  img.srcset = `${v.thumb} ${v.thumbWidth}w, ${v.src} ${v.width}w`;
  img.sizes = '(min-width: 900px) 400px, 92vw';
  img.width = v.width;
  img.height = v.height;
  img.alt = 'Елена Шахрай, кондитер Bento_history';
  img.loading = 'lazy';
  img.decoding = 'async';
  wrap.hidden = false;
  wrap.closest('.about__card')?.classList.add('has-photo');
}

function buildList(filter) {
  if (filter !== 'all') return state.works.filter((i) => i.category === filter);
  // В «Все» чередуем категории, чтобы в карусели не было 12 одинаковых тортов подряд.
  const groups = new Map(WORK_CATEGORIES.map((cat) => [cat, state.works.filter((i) => i.category === cat)]));
  const result = [];
  let hasItems = true;
  while (hasItems) {
    hasItems = false;
    for (const cat of WORK_CATEGORIES) {
      const item = groups.get(cat)?.shift();
      if (item) {
        result.push(item);
        hasItems = true;
      }
    }
  }
  return result;
}

function filtersHtml() {
  const present = new Set(state.works.map((i) => i.category));
  return GALLERY_FILTERS
    .filter((f) => f.id === 'all' || present.has(f.id))
    .map((f) => {
      const active = state.filter === f.id;
      return `<button class="chip${active ? ' is-active' : ''}" type="button" data-filter="${f.id}" aria-pressed="${active}">${escapeHtml(f.label)}</button>`;
    })
    .join('');
}

function renderFilters() {
  const html = filtersHtml();
  if (el.filters) el.filters.innerHTML = html;
  if (el.modalFilters) el.modalFilters.innerHTML = html;
}

function cardHtml(item, index) {
  const v = item.variants['4x5'];
  return `<button class="work-card" type="button" data-work-index="${index}" aria-label="Открыть фото: бенто-торт Bento_history">
    <span class="work-card__media">
      <img src="${escapeHtml(v.thumb)}"
           srcset="${escapeHtml(v.thumb)} ${v.thumbWidth}w, ${escapeHtml(v.src)} ${v.width}w"
           sizes="(min-width: 1024px) 360px, (min-width: 640px) 48vw, 76vw"
           width="${v.width}" height="${v.height}" loading="lazy" decoding="async"
           alt="${NEUTRAL_ALT}">
    </span>
  </button>`;
}

function tileHtml(item, index) {
  const v = item.variants['1x1'] || item.variants['4x5'];
  return `<button class="gallery-tile" type="button" data-work-index="${index}" aria-label="Открыть фото: бенто-торт Bento_history">
    <img src="${escapeHtml(v.thumb)}"
         srcset="${escapeHtml(v.thumb)} ${v.thumbWidth}w, ${escapeHtml(v.src)} ${v.width}w"
         sizes="(min-width: 900px) 300px, 33vw"
         width="${v.width}" height="${v.height}" loading="lazy" decoding="async"
         alt="${NEUTRAL_ALT}">
  </button>`;
}

function renderCarousel() {
  state.list = buildList(state.filter);
  const visible = state.list.slice(0, CAROUSEL_MAX);
  if (el.grid) el.grid.innerHTML = visible.map(cardHtml).join('');
  if (el.galleryWrap) el.galleryWrap.hidden = visible.length === 0;
  if (el.moreWrap) el.moreWrap.hidden = state.list.length === 0;
  if (el.allCount) el.allCount.textContent = String(state.list.length);
  if (el.grid) el.grid.scrollLeft = 0;
  if (el.empty) el.empty.hidden = state.works.length > 0;
}

function renderModalGrid() {
  if (el.modalGrid) el.modalGrid.innerHTML = state.list.map(tileHtml).join('');
}

function setFilter(id) {
  state.filter = id;
  renderFilters();
  renderCarousel();
  if (el.modal && !el.modal.hidden) renderModalGrid();
}

export function initGallery(items, { onWantSimilar = null } = {}) {
  cacheEls();
  state.onWantSimilar = onWantSimilar;
  // Исключаем process (насадки, коробки, фото Елены) и отзывы из витрины работ.
  state.works = items.filter(
    (i) => i.category !== 'reviews' && i.category !== 'process' && WORK_CATEGORIES.includes(i.category),
  );
  state.filter = 'all';
  if (state.works.length === 0) {
    if (el.filters) el.filters.hidden = true;
    if (el.galleryWrap) el.galleryWrap.hidden = true;
    if (el.moreWrap) el.moreWrap.hidden = true;
    if (el.empty) el.empty.hidden = false;
    return;
  }
  if (el.filters) el.filters.hidden = false;
  if (el.empty) el.empty.hidden = true;
  renderFilters();
  renderCarousel();
  bindGalleryEvents();
}

function bindGalleryEvents() {
  const onFilterClick = (e) => {
    const btn = e.target.closest('[data-filter]');
    if (btn) setFilter(btn.dataset.filter);
  };
  [el.filters, el.modalFilters].forEach((node) => {
    if (!node || node.dataset.bound) return;
    node.dataset.bound = '1';
    node.addEventListener('click', onFilterClick);
  });

  if (el.grid && !el.grid.dataset.bound) {
    el.grid.dataset.bound = '1';
    el.grid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-work-index]');
      if (!btn) return;
      openLightbox(state.list, Number(btn.dataset.workIndex), 'work');
    });
  }
  if (el.modalGrid && !el.modalGrid.dataset.bound) {
    el.modalGrid.dataset.bound = '1';
    el.modalGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-work-index]');
      if (!btn) return;
      openLightbox(state.list, Number(btn.dataset.workIndex), 'work');
    });
  }
  if (el.allBtn && !el.allBtn.dataset.bound) {
    el.allBtn.dataset.bound = '1';
    el.allBtn.addEventListener('click', openGalleryModal);
  }
  if (el.prev && !el.prev.dataset.bound) {
    el.prev.dataset.bound = '1';
    el.prev.addEventListener('click', () => scrollCarousel(-1));
  }
  if (el.next && !el.next.dataset.bound) {
    el.next.dataset.bound = '1';
    el.next.addEventListener('click', () => scrollCarousel(1));
  }
  if (el.modal && !el.modal.dataset.bound) {
    el.modal.dataset.bound = '1';
    el.modal.addEventListener('click', (e) => {
      if (e.target.closest('[data-gallery-modal-close]')) closeGalleryModal();
    });
  }
}

function scrollCarousel(dir) {
  if (!el.grid) return;
  const card = el.grid.querySelector('.work-card');
  const step = card ? card.getBoundingClientRect().width + 14 : el.grid.clientWidth * 0.8;
  el.grid.scrollBy({ left: dir * step, behavior: 'smooth' });
}

function openGalleryModal() {
  cacheEls();
  if (!el.modal) return;
  state.modalOpener = document.activeElement;
  renderModalGrid();
  el.modal.hidden = false;
  requestAnimationFrame(() => el.modal.classList.add('is-open'));
  document.body.classList.add('is-locked');
  el.modal.querySelector('.gallery-modal__close')?.focus({ preventScroll: true });
}

function closeGalleryModal({ restoreFocus = true } = {}) {
  if (!el.modal || el.modal.hidden) return;
  el.modal.classList.remove('is-open');
  el.modal.hidden = true;
  if (el.lightbox?.hidden) document.body.classList.remove('is-locked');
  if (restoreFocus && state.modalOpener && typeof state.modalOpener.focus === 'function') {
    state.modalOpener.focus({ preventScroll: true });
  }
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
      return `<button class="review-card" type="button" data-review-index="${index}" aria-label="Открыть отзыв">
        <img src="${escapeHtml(v.thumb)}"
             srcset="${escapeHtml(v.thumb)} ${v.thumbWidth}w, ${escapeHtml(v.src)} ${v.width}w"
             sizes="(min-width: 900px) 260px, 62vw"
             width="${v.width}" height="${v.height}" loading="lazy" decoding="async"
             alt="Отзыв о Bento_history">
      </button>`;
    })
    .join('');
  if (!el.reviewsRail.dataset.bound) {
    el.reviewsRail.dataset.bound = '1';
    el.reviewsRail.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-review-index]');
      if (!btn) return;
      openLightbox(state.reviews, Number(btn.dataset.reviewIndex), 'review');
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
  el.img.alt = state.lbKind === 'review' ? 'Отзыв о Bento_history' : NEUTRAL_ALT;
  el.count.textContent = `${state.index + 1} / ${state.list.length}`;
  el.lightbox.classList.toggle('is-single', state.list.length < 2);
  if (el.want) el.want.hidden = state.lbKind !== 'work';
}

function openLightbox(list, index, kind = 'work') {
  if (!el.lightbox || !list.length) return;
  cacheEls();
  state.list = list;
  state.index = index;
  state.lbKind = kind;
  state.opener = document.activeElement;
  el.lightbox.hidden = false;
  requestAnimationFrame(() => el.lightbox.classList.add('is-open'));
  document.body.classList.add('is-locked');
  showLightboxItem();
  el.lightbox.querySelector('.lightbox__close')?.focus({ preventScroll: true });
}

function closeLightbox({ restoreFocus = true } = {}) {
  if (!el.lightbox || el.lightbox.hidden) return;
  el.lightbox.classList.remove('is-open');
  el.lightbox.hidden = true;
  if (el.modal?.hidden) document.body.classList.remove('is-locked');
  el.img.removeAttribute('src');
  if (restoreFocus && state.opener && typeof state.opener.focus === 'function') {
    state.opener.focus({ preventScroll: true });
  }
}

function stepLightbox(delta) {
  if (state.list.length < 2) return;
  state.index = (state.index + delta + state.list.length) % state.list.length;
  showLightboxItem();
}

function onLightboxKey(e) {
  if (!el.lightbox || el.lightbox.hidden) {
    if (e.key === 'Escape' && el.modal && !el.modal.hidden) closeGalleryModal();
    return;
  }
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
    else if (e.target.closest('#lightbox-want')) {
      const item = state.list[state.index];
      closeLightbox({ restoreFocus: false });
      closeGalleryModal({ restoreFocus: false });
      if (item && state.lbKind === 'work' && typeof state.onWantSimilar === 'function') {
        state.onWantSimilar(item);
      }
    }
  });
  document.addEventListener('keydown', onLightboxKey);
}

// на случай будущих внешних вызовов
export { openLightbox, closeLightbox };
export const galleryIcon = icon;
export const categoryLabel = (category) => CATEGORY_LABELS[category] || 'Работа';
