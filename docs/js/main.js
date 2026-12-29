// Точка входа лендинга: шапка, меню, FAQ, анимации появления, мобильные CTA, медиа.
import { CONFIG, escapeHtml, formatFromPrice, formatPrice, icon } from './config.js';
import { CATEGORY_TO_FORMAT, EXTRAS, FAQ, MENU, READY_FLAVORS, STEPS } from './data.js';
import {
  initGallery, initLightbox, loadManifest, renderReviews, setAboutPhoto, setHeroPhoto,
} from './gallery.js';
import {
  initConstructor, scrollToConstructor, selectFormat, selectReadyFlavor, setReferenceFromUrl,
} from './constructor.js';
import { fetchSlots } from './slots.js';
import { initCertificate } from './certificate.js';

function initHeader() {
  const header = document.querySelector('.header');
  const burger = document.querySelector('.burger');
  const menu = document.getElementById('mobile-menu');
  if (!header || !burger || !menu) return;

  const setOpen = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    menu.hidden = !open;
    header.classList.toggle('is-menu-open', open);
  };
  burger.addEventListener('click', () => setOpen(menu.hidden));
  menu.addEventListener('click', (e) => {
    if (e.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) {
      setOpen(false);
      burger.focus({ preventScroll: true });
    }
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth >= 900 && !menu.hidden) setOpen(false);
  });

  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 12);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

function initReveal() {
  const nodes = document.querySelectorAll('.reveal');
  if (!nodes.length) return;
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    nodes.forEach((n) => n.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.01, rootMargin: '0px 0px 80px 0px' });
  nodes.forEach((n) => io.observe(n));
}

// Страховка: даже если observer не сработал/задержался, ни одна секция не останется невидимой.
setTimeout(() => {
  document.querySelectorAll('.reveal:not(.is-visible)').forEach((n) => n.classList.add('is-visible'));
}, 1200);

const MENU_PHOTOS = {
  bento_min:      { src: './media/bento_min/s-dnem-rozhdeniya-mamochka-4x5.webp', alt: 'Бенто-торт с надписью' },
  bento_art:      { src: './media/bento_art/devushka-za-stolom-4x5.webp', alt: 'Бенто-торт с рисунком кремом' },
  bento_xl:       { src: './media/bento_xl/belyy-s-yagodami-4x5.webp', alt: 'Большой белый бенто-торт XL с ягодами' },
  // Временное фото до отдельной категории тортов: самый крупный аккуратный кадр из bento_xl
  tort:           { src: './media/bento_xl/dvuhyarusnyy-s-vishney-4x5.webp', alt: 'Двухъярусный торт с вишней' },
  cake_to_go:     { src: './media/bento_min/lyubov-4x5.webp', alt: 'Десерт cake to go в стаканчике' },
  cake_to_go_mini:{ src: './media/cake_to_go/mini-nabor-6-sht-4x5.webp', alt: 'Набор мини-десертов cake to go' },
  tiramisu:       { src: './media/tiramisu/v-stakanchikah-4x5.webp', alt: 'Тирамису в стаканчике' },
};

function initMenu() {
  const grid = document.getElementById('menu-grid');
  if (grid) {
    grid.innerHTML = MENU.map((item, i) => {
      const photo = MENU_PHOTOS[item.id];
      const media = photo
        ? `<span class="menu-card__photo"><img src="${escapeHtml(photo.src)}" alt="${escapeHtml(photo.alt)}" width="1080" height="1350" loading="lazy" decoding="async"></span>`
        : `<span class="menu-card__icon">${icon(item.icon)}</span>`;
      return `
      <article class="menu-card reveal${item.tone === 'sage' ? ' menu-card--sage' : ''}" style="--d:${i * 45}ms">
        <div class="menu-card__top${photo ? ' menu-card__top--photo' : ''}">
          ${media}
          ${item.badge ? `<span class="badge ${item.tone === 'sage' ? 'badge--sage' : ''} menu-card__badge">${escapeHtml(item.badge)}</span>` : ''}
        </div>
        <h3 class="menu-card__name">${escapeHtml(item.name)}</h3>
        <p class="menu-card__meta">${escapeHtml(item.meta)}</p>
        <p class="menu-card__desc">${escapeHtml(item.desc)}</p>
        <div class="menu-card__foot">
          <span class="menu-card__price">${formatFromPrice(item.price, item.priceSuffix || '')}</span>
          <a class="menu-card__pick" href="#constructor" data-pick-format="${item.id}">Собрать ${icon('arrow')}</a>
        </div>
      </article>`;
    }).join('');
    grid.addEventListener('click', (e) => {
      const pick = e.target.closest('[data-pick-format]');
      if (pick) selectFormat(pick.dataset.pickFormat);
    });
  }

  const extrasList = document.getElementById('extras-list');
  if (extrasList) {
    extrasList.innerHTML = EXTRAS.map((ex) => `
      <div class="extra-item">
        <span class="extra-item__icon">${icon(ex.icon)}</span>
        <span class="extra-item__text">
          <strong>${escapeHtml(ex.name)}</strong>
          <small>${escapeHtml(ex.meta)}</small>
        </span>
        <span class="extra-item__price">+${formatPrice(ex.price)}</span>
      </div>`).join('');
  }
}

function initFlavors() {
  const grid = document.getElementById('flavors-grid');
  if (!grid) return;
  grid.innerHTML = READY_FLAVORS.map((fl, i) => {
    const cut = fl.cutImage
      ? `<span class="flavor-card__cut"><img src="${escapeHtml(fl.cutImage)}" alt="Разрез: ${escapeHtml(fl.name)}" loading="lazy" decoding="async"></span>`
      : '';
    return `<article class="flavor-card reveal" style="--d:${i * 50}ms">
      ${cut}
      <div class="flavor-card__head">
        <span class="flavor-card__icon">${icon(fl.icon)}</span>
        <h3 class="flavor-card__name">${escapeHtml(fl.name)}</h3>
      </div>
      <p class="flavor-card__composition">${escapeHtml(fl.composition)}</p>
      <button class="btn btn--ghost flavor-card__pick" type="button" data-flavor="${escapeHtml(fl.id)}">Выбрать вкус ${icon('arrow')}</button>
    </article>`;
  }).join('');
  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-flavor]');
    if (btn) selectReadyFlavor(btn.dataset.flavor);
  });
}

async function initHeroSlotBadge() {
  const badge = document.getElementById('hero-slot-badge');
  if (!badge) return;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowKey = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`;
  for (let offset = 0; offset <= 1; offset += 1) {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const data = await fetchSlots(d.getFullYear(), d.getMonth() + 1);
    const first = data.days.find((day) => day.open && day.left > 0);
    if (!first) continue;
    const [y, m, day] = first.date.split('-').map(Number);
    const human = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(new Date(y, m - 1, day));
    const text = first.date === tomorrowKey ? 'Можно забрать завтра' : `Ближайшее окошко: ${human}`;
    badge.innerHTML = `${icon('sparkle')}<span>${escapeHtml(text)}</span>`;
    badge.hidden = false;
    return;
  }
}

function initSteps() {
  const list = document.getElementById('steps-list');
  if (!list) return;
  list.innerHTML = STEPS.map((s, i) => `
    <li class="how-step reveal" style="--d:${i * 70}ms">
      <span class="how-step__num">${escapeHtml(s.n)}</span>
      <h3 class="how-step__title">${escapeHtml(s.title)}</h3>
      <p class="how-step__text">${escapeHtml(s.text)}</p>
    </li>`).join('');
}

function initFaq() {
  const list = document.getElementById('faq-list');
  if (!list) return;
  list.innerHTML = FAQ.map((item) => `
    <details class="faq__item reveal">
      <summary class="faq__q">
        <span>${escapeHtml(item.q)}</span>
        <span class="faq__icon" aria-hidden="true"></span>
      </summary>
      <div class="faq__a"><p>${escapeHtml(item.a)}</p></div>
    </details>`).join('');
}

function initMobileBars() {
  const mobileBar = document.getElementById('mobile-bar');
  const builderBar = document.getElementById('builder-bar');
  const builder = document.getElementById('constructor');
  const scrollTop = document.getElementById('scroll-top');
  if (!mobileBar || !builderBar || !builder) return;

  const summaryCard = document.querySelector('.summary-card');
  const footer = document.querySelector('.footer');

  let builderVisible = false;
  let summaryVisible = false;
  let footerVisible = false;
  const update = () => {
    const showMobile = window.scrollY > 460 && !builderVisible && !footerVisible;
    mobileBar.classList.toggle('is-visible', showMobile);
    mobileBar.setAttribute('aria-hidden', String(!showMobile));
    // Нижняя панель конструктора прячется, когда видна тёмная карточка «Ваш заказ»,
    // чтобы не дублировать кнопку «Оформить».
    const showBuilder = builderVisible && !summaryVisible;
    builderBar.classList.toggle('is-visible', showBuilder);
    builderBar.setAttribute('aria-hidden', String(!showBuilder));
    // Единственная кнопка «Наверх»: поднимается над видимой нижней панелью через единый CSS-переменный отступ
    if (scrollTop) {
      const barHeight = Math.max(mobileBar.offsetHeight, builderBar.offsetHeight);
      const barVisible = showMobile || showBuilder;
      scrollTop.hidden = window.scrollY < 620;
      document.documentElement.style.setProperty(
        '--scroll-top-offset',
        barVisible
          ? `calc(${barHeight + 14}px + env(safe-area-inset-bottom))`
          : `calc(20px + env(safe-area-inset-bottom))`,
      );
    }
  };

  if (scrollTop) {
    scrollTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  }

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        builderVisible = entry.isIntersecting;
        update();
      });
    }, { threshold: 0.08 });
    io.observe(builder);

    if (summaryCard) {
      const summaryIo = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          summaryVisible = entry.isIntersecting;
          update();
        });
      }, { threshold: 0.15 });
      summaryIo.observe(summaryCard);
    }

    if (footer) {
      const footerIo = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          footerVisible = entry.isIntersecting;
          update();
        });
      }, { threshold: 0.05 });
      footerIo.observe(footer);
    }
  }
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}

function initYear() {
  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
}

function initContacts() {
  // ссылки на MAX/Telegram/телефон берём из конфига, чтобы не расползались по разметке
  document.querySelectorAll('[data-link="max"]').forEach((a) => { a.href = CONFIG.maxUrl; });
  document.querySelectorAll('[data-link="telegram"]').forEach((a) => { a.href = CONFIG.telegramUrl; });
  document.querySelectorAll('[data-link="phone"]').forEach((a) => {
    a.href = CONFIG.phoneHref;
    if (a.dataset.link === 'phone' && a.textContent.trim() === '') a.textContent = CONFIG.phone;
  });
}

function onWantSimilar(item) {
  const formatId = CATEGORY_TO_FORMAT[item.category];
  if (!formatId) return;
  selectFormat(formatId, { advance: false });
  const src = item.variants['4x5']?.src;
  if (src) setReferenceFromUrl(src, 'Фото-референс из галереи');
  scrollToConstructor();
}

async function initMedia() {
  const items = await loadManifest();
  setHeroPhoto(items);
  setAboutPhoto(items);
  initGallery(items, { onWantSimilar });
  renderReviews(items);
}

// Независимые блоки инициализируем изолированно: сбой одного не обрушивает рендер остальных.
function safeInit(name, fn) {
  try {
    const result = fn();
    if (result && typeof result.catch === 'function') {
      result.catch((err) => console.error(`[init:${name}]`, err));
    }
  } catch (err) {
    console.error(`[init:${name}]`, err);
  }
}

safeInit('header', initHeader);
safeInit('menu', initMenu);
safeInit('flavors', initFlavors);
safeInit('hero-slot-badge', initHeroSlotBadge);
safeInit('steps', initSteps);
safeInit('faq', initFaq);
safeInit('contacts', initContacts);
safeInit('mobile-bars', initMobileBars);
safeInit('lightbox', initLightbox);
safeInit('constructor', initConstructor);
safeInit('certificate', initCertificate);
safeInit('year', initYear);
safeInit('media', initMedia);
safeInit('reveal', initReveal);

// PWA: регистрация Service Worker (только по http/https, файловый протокол пропускаем)
function initServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (!/^https?:$/.test(location.protocol)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

initServiceWorker();

/* no-hash-constructor-scroll */
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href="#constructor"]');
  if (!link) return;
  e.preventDefault();
  scrollToConstructor();
});
