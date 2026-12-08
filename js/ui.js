// Small DOM helpers: avatars, pen thumbnails, stat bars, toasts, storage.
import { AVATARS, PENS } from './config.js';

export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => [...root.querySelectorAll(s)];

export const store = {
  get(k, d) { try { const v = localStorage.getItem('pf_' + k); return v == null ? d : v; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('pf_' + k, v); } catch { /* ignore */ } },
};

export function avatarSVG(i) {
  const idx = ((i % AVATARS.length) + AVATARS.length) % AVATARS.length;
  const a = AVATARS[idx];
  const hair = {
    short: `<path d="M18 30c0-11 7-17 14-17s14 6 14 17c-4-5-9-7-14-7s-10 2-14 7z" fill="${a.hair}"/>`,
    side: `<path d="M17 31c-1-12 7-19 16-18 8 1 14 7 13 17-3-3-6-7-9-8-6 3-14 4-20 9z" fill="${a.hair}"/>`,
    curly: `<g fill="${a.hair}"><circle cx="20" cy="26" r="6"/><circle cx="27" cy="19" r="7"/><circle cx="37" cy="19" r="7"/><circle cx="44" cy="26" r="6"/><circle cx="32" cy="17" r="7"/></g>`,
    long: `<path d="M16 42c-3-18 3-30 16-30s19 12 16 30c-2-9-5-15-6-17-6 2-14 2-20 0-1 2-4 8-6 17z" fill="${a.hair}"/>`,
    bun: `<circle cx="32" cy="11" r="6" fill="${a.hair}"/><path d="M18 31c0-11 6-17 14-17s14 6 14 17c-4-5-9-7-14-7s-10 2-14 7z" fill="${a.hair}"/>`,
  }[a.style];
  const svg = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="64" height="64" fill="${a.bg}"/>
    <path d="M6 64c1-10 10-15 26-15s25 5 26 15z" fill="${a.shirt}"/>
    <path d="M29 50l3 4 3-4-1-5h-4z" fill="${a.tie}"/>
    <rect x="27" y="38" width="10" height="10" rx="3" fill="${a.skin}"/>
    <ellipse cx="32" cy="30" rx="13" ry="14" fill="${a.skin}"/>
    ${hair}
    <circle cx="26.5" cy="31" r="1.6" fill="#1a1414"/><circle cx="37.5" cy="31" r="1.6" fill="#1a1414"/>
    <path d="M27 37.5q5 3.5 10 0" stroke="#7a3b2e" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  </svg>`;
  const img = a.img ? `<img src="${a.img}" class="${a.role || 'boy'}" alt="" onerror="this.remove()">` : '';
  return `<span class="av-wrap" style="--av-bg:${a.bg}">${svg}${img}</span>`;
}

const hex = (n) => '#' + n.toString(16).padStart(6, '0');

export function penThumb(def) {
  const c = def.c;
  const barrel = def.style === 'writometer'
    ? 'repeating-linear-gradient(90deg,#dce9f5 0 7px,#1748ad 7px 9px)'
    : def.style === 'nataraj'
      ? 'linear-gradient(180deg,rgba(234,242,250,0.6) 0 40%,#161922 40% 58%,rgba(234,242,250,0.6) 58% 100%)'
      : hex(c.barrel);
  return `<span class="pen" style="--b:${barrel};--g:${hex(c.grip)};--c:${hex(c.cap)};--k:${hex(c.clip)};--len:${def.L * 0.062}">
    <i class="pl"></i><i class="ba"></i><i class="ca"></i></span>`;
}

export function penSpecs(def) {
  return `${def.grams.toFixed(1)} g · ${def.L.toFixed(1)} cm · grip μ ${def.mu.toFixed(2)}`;
}

export function renderPenRow(container, selectedId, onPick) {
  container.innerHTML = PENS.map((p) => {
    const short = p.name.replace(/^(Cello|Reynolds|Flair|Parker)\s+/i, '').replace(/\s+Ball Pen$/i, '');
    return `<button class="pen-btn${p.id === selectedId ? ' sel' : ''}" data-id="${p.id}" aria-label="${p.name}" title="${p.name}">${penThumb(p)}<span class="pen-lbl">${short}</span></button>`;
  }).join('');
  container.onclick = (e) => {
    const b = e.target.closest('.pen-btn');
    if (!b) return;
    $$('.pen-btn', container).forEach((x) => x.classList.toggle('sel', x === b));
    onPick(b.dataset.id);
  };
}

let toastTimer = 0;
export function toast(msg, ms = 2600) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall through */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy'); ta.remove(); return ok;
  } catch { return false; }
}
