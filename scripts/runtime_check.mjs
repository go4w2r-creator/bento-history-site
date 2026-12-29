// Быстрая runtime-проверка собранного docs/ (или web/) через Node + jsdom и реальные ES-модули.
// Запуск: node scripts/runtime_check.mjs  |  CHECK_ROOT=web node scripts/runtime_check.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const jsdomCandidates = [
  process.env.JSDOM_PATH,
  'jsdom',
  '/data/data/com.termux/files/usr/tmp/opencode/runtime-check/node_modules/jsdom',
  '/data/data/com.termux/files/usr/tmp/opencode/koto-tools/node_modules/jsdom',
].filter(Boolean);
let JSDOM;
for (const candidate of jsdomCandidates) {
  try { ({ JSDOM } = require(candidate)); break; } catch { /* пробуем следующий */ }
}
if (!JSDOM) {
  console.error('jsdom не найден: установите jsdom или задайте JSDOM_PATH');
  process.exit(1);
}

const cwd = process.cwd();
const target = process.env.CHECK_ROOT || 'docs';
const isWeb = target === 'web';
const pageDir = path.resolve(cwd, target);
const jsDir = isWeb ? path.resolve(cwd, 'web/js') : path.join(pageDir, 'js');
const mediaRoot = isWeb ? path.resolve(cwd, 'public') : pageDir;
const html = fs.readFileSync(path.join(pageDir, 'index.html'), 'utf8');

const uncaught = [];
const consoleErrors = [];
const dom = new JSDOM(html, {
  url: 'http://localhost:5173/',
  pretendToBeVisual: true,
  runScripts: 'outside-only',
});
const { window } = dom;
window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
window.IntersectionObserver = class {
  constructor(cb) { this.cb = cb; }
  observe(target) { this.cb([{ target, isIntersecting: true }], this); }
  unobserve() {}
  disconnect() {}
};
window.scrollTo = () => {};
window.fetch = async (input) => {
  const url = new URL(typeof input === 'string' ? input : input.url, window.location.href);
  if (url.pathname.includes('/api/')) return new Response('not implemented', { status: 501 });
  const local = path.join(mediaRoot, decodeURIComponent(url.pathname.replace(/^\.?\//, '')));
  if (fs.existsSync(local) && fs.statSync(local).isFile()) {
    const ext = path.extname(local);
    const type = ext === '.json' ? 'application/json' : ext === '.webp' ? 'image/webp' : ext === '.jpg' ? 'image/jpeg' : 'application/octet-stream';
    return new Response(fs.readFileSync(local), { status: 200, headers: { 'Content-Type': type } });
  }
  return new Response('not found', { status: 404 });
};
window.Response = Response;
window.AbortController = AbortController;
window.addEventListener('error', (e) => uncaught.push(`window.error: ${e.message}`));
window.addEventListener('unhandledrejection', (e) => uncaught.push(`unhandledrejection: ${e.reason?.stack || e.reason}`));
window.console.error = (...args) => consoleErrors.push(args.map(String).join(' '));

for (const key of [
  'window', 'document', 'location', 'fetch', 'Response', 'AbortController',
  'IntersectionObserver', 'URL', 'CustomEvent', 'Event', 'HTMLElement', 'Element', 'Node',
  'Image', 'FileReader', 'Blob', 'File', 'DOMParser', 'getComputedStyle',
  'requestAnimationFrame', 'cancelAnimationFrame', 'matchMedia', 'console',
]) {
  if (key in window) {
    try { globalThis[key] = window[key]; } catch { /* readonly */ }
  }
}
globalThis.window = window;
globalThis.document = window.document;
globalThis.fetch = window.fetch;
globalThis.IntersectionObserver = window.IntersectionObserver;
globalThis.matchMedia = window.matchMedia;
globalThis.scrollTo = window.scrollTo;
globalThis.requestAnimationFrame = (cb) => setTimeout(cb, 0);
globalThis.cancelAnimationFrame = clearTimeout;
globalThis.getComputedStyle = window.getComputedStyle.bind(window);

await import(pathToFileURL(path.join(jsDir, 'main.js')).href);
await new Promise((r) => setTimeout(r, 1600));

const d = window.document;
const text = (id) => d.getElementById(id)?.textContent?.trim() || '';
const q = (sel) => d.querySelectorAll(sel).length;
const report = {
  target,
  uncaught,
  consoleErrors,
  visibleReveal: `${q('.reveal.is-visible')}/${q('.reveal')}`,
  menuCards: q('#menu-grid .menu-card'),
  heroPhoto: d.querySelector('[data-hero-photo]')?.getAttribute('src'),
  heroSlotBadge: text('hero-slot-badge'),
  calMonth: text('cal-month'),
  calCells: q('#cal-grid button.cal-cell'),
  deliveryOptions: q('#delivery-options .option'),
  timeOptions: q('#time-options .option'),
  scrollTopButtons: q('#scroll-top'),
  manualRefInputs: q('input[type="file"]'),
  deliveryNote: text('delivery-note'),
  calTomorrowHint: text('cal-tomorrow-hint'),
};

const checks = [
  ['Net errors', uncaught.length === 0 && consoleErrors.length === 0],
  ['Reveal visible', q('.reveal') > 0 && q('.reveal.is-visible') === q('.reveal')],
  ['Menu rendered', report.menuCards === 7],
  ['Calendar rendered', report.calCells > 0 && report.deliveryOptions >= 2 && report.timeOptions > 0],
  ['One scroll-top', report.scrollTopButtons === 1],
  ['No manual ref upload', report.manualRefInputs === 0],
  ['Pickup address', report.deliveryNote.includes('подъезд 3')],
  ['Tomorrow hint', report.calTomorrowHint === 'Забрать можно уже завтра — готовность подтвердим в чате'],
];
for (const [name, ok] of checks) if (!ok) console.error(`FAIL: ${name}`);
console.log(JSON.stringify({ ...report, ok: checks.every(([, ok]) => ok) }, null, 2));
if (!checks.every(([, ok]) => ok)) process.exit(1);
