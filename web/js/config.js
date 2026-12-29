// Контакты, ссылки и мелкие утилиты бренда (единый источник для всех модулей)
export const CONFIG = Object.freeze({
  brand: 'Bento_history',
  city: 'Чехов',
  pickupAddress: 'Московская область, г. Чехов, ул. Мира, 7, подъезд 3',
  pickupAddressShort: 'г. Чехов, ул. Мира, 7, подъезд 3',
  pickupConfirmNote: 'Время встречи и готовность заказа Елена подтвердит в чате',
  phone: '+7 969 116-22-33',
  phoneHref: 'tel:+79691162233',
  maxUrl: 'https://max.ru/u/f9LHodD0cOL2_KRAy_2PGE5l8AlgdNVjkbwATxlfwxLDPVFBfDryxAQCSeY',
  telegramUrl: 'https://t.me/lenashakhray',
  telegramHandle: '@lenashakhray',
  // На GitHub Pages (демо без бэкенда) API относительный, чтобы не стучаться в корень домена
  apiBase: typeof location !== 'undefined' && /\.github\.io$/i.test(location.hostname) ? './api' : '/api',
  mediaManifest: './media/manifest.json',
  iconSprite: 'assets/icons.svg',
  orderPrefix: 'BH',
});

export function formatPrice(value) {
  return `${Math.round(Number(value) || 0).toLocaleString('ru-RU')} ₽`;
}

// Базовая цена всегда с префиксом «от» (точная стоимость с учётом декора подтверждается в чате)
export function formatFromPrice(value, suffix = '') {
  return `от ${formatPrice(value)}${suffix}`;
}

export function icon(name, cls = '') {
  return `<svg class="icon${cls ? ' ' + cls : ''}" aria-hidden="true" focusable="false"><use href="${CONFIG.iconSprite}#i-${name}"></use></svg>`;
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}
