// Точка входа лендинга: шапка, меню, FAQ, анимации появления, мобильные CTA, медиа.
import { CONFIG, escapeHtml, formatPrice, icon } from './config.js';
import { EXTRAS, FAQ, MENU, STEPS } from './data.js';
import {
  initGallery, initLightbox, loadManifest, renderReviews, setAboutPhoto, setHeroPhoto,
} from './gallery.js';
import { initConstructor, selectFormat } from './constructor.js';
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
      burger.focus();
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
  }, { threshold: 0.1, rootMargin: '0px 0px -36px 0px' });
  nodes.forEach((n) => io.observe(n));
}

function initMenu() {
  const grid = document.getElementById('menu-grid');
  if (grid) {
    grid.innerHTML = MENU.map((item, i) => `
      <article class="menu-card reveal${item.tone === 'sage' ? ' menu-card--sage' : ''}" style="--d:${i * 45}ms">
        <div class="menu-card__top">
          <span class="menu-card__icon">${icon(item.icon)}</span>
          ${item.badge ? `<span class="badge ${item.tone === 'sage' ? 'badge--sage' : ''}">${escapeHtml(item.badge)}</span>` : ''}
        </div>
        <h3 class="menu-card__name">${escapeHtml(item.name)}</h3>
        <p class="menu-card__meta">${escapeHtml(item.meta)}</p>
        <p class="menu-card__desc">${escapeHtml(item.desc)}</p>
        <div class="menu-card__foot">
          <span class="menu-card__price">${formatPrice(item.price)}</span>
          <a class="menu-card__pick" href="#constructor" data-pick-format="${item.id}">Собрать ${icon('arrow')}</a>
        </div>
      </article>`).join('');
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
  };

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

async function initMedia() {
  const items = await loadManifest();
  setHeroPhoto(items);
  setAboutPhoto(items);
  initGallery(items);
  renderReviews(items);
}

initHeader();
initMenu();
initSteps();
initFaq();
initContacts();
initMobileBars();
initLightbox();
initConstructor();
initCertificate();
initYear();
initMedia();
initReveal();

// PWA: регистрация Service Worker (только по http/https, файловый протокол пропускаем)
function initServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (!/^https?:$/.test(location.protocol)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

initServiceWorker();
