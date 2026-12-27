// Календарь свободных дат.
// Пытается взять данные из API (этап 4: GET /api/slots?month=YYYY-MM),
// пока API не поднят — работает локальное расписание (все дни от завтра, лимит 2).
import { CONFIG } from './config.js';

const LIMIT_PER_DAY = 2;
const MAX_ADVANCE_DAYS = 120;
const API_TIMEOUT_MS = 1500;
const MONTHS_NOM = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
];

let apiAvailable = true;

function pad(n) {
  return String(n).padStart(2, '0');
}

export function toISODate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function monthTitle(year, month) {
  return `${MONTHS_NOM[month - 1]} ${year}`;
}

// «2026-12-29» → «29 декабря 2026, вторник»
export function formatLongDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const text = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric', month: 'long', year: 'numeric', weekday: 'long',
  }).format(date);
  return text.replace(' г.,', ',').replace(' г.', '');
}

function localSlots(year, month) {
  const daysInMonth = new Date(year, month, 0).getDate();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const earliest = new Date(today);
  earliest.setDate(earliest.getDate() + 1); // ближайшее окошко — на завтра
  const latest = new Date(today);
  latest.setDate(latest.getDate() + MAX_ADVANCE_DAYS);

  const days = [];
  for (let d = 1; d <= daysInMonth; d += 1) {
    const date = new Date(year, month - 1, d);
    const open = date >= earliest && date <= latest;
    days.push({
      date: toISODate(date),
      open,
      left: open ? LIMIT_PER_DAY : 0,
      limit: LIMIT_PER_DAY,
    });
  }
  return days;
}

function isTomorrowOpenLocally() {
  const tomorrow = new Date();
  tomorrow.setHours(0, 0, 0, 0);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const latest = new Date(today);
  latest.setDate(latest.getDate() + MAX_ADVANCE_DAYS);
  return tomorrow <= latest;
}

// Возвращает { month: 'YYYY-MM', days: [{date, open, left, limit}], tomorrowAvailable, source }
export async function fetchSlots(year, month) {
  const monthKey = `${year}-${pad(month)}`;
  if (apiAvailable) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
    try {
      const res = await fetch(`${CONFIG.apiBase}/slots?month=${monthKey}`, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.days)) {
          return {
            month: monthKey,
            days: data.days,
            tomorrowAvailable: Boolean(data.tomorrowAvailable),
            source: 'api',
          };
        }
      } else if (res.status === 404 || res.status === 501) {
        apiAvailable = false; // API ещё не подключён — дальше без лишних запросов
      }
    } catch {
      clearTimeout(timer);
      // сеть/таймаут — используем локальное расписание
    }
  }
  return {
    month: monthKey,
    days: localSlots(year, month),
    tomorrowAvailable: isTomorrowOpenLocally(),
    source: 'local',
  };
}
