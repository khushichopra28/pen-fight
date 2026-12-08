// Small DOM helpers: expressive cartoon avatars, pen thumbnails, specs, toasts, storage.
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
  const girl = a.role === 'girl';
  const h = a.hair;

  // Back hair layer (behind ears/head/shoulders)
  const backHair = {
    waves: `<path d="M18 34 C14 48 13 66 19 80 L61 80 C67 66 66 48 62 34 C60 15 20 15 18 34 Z" fill="${h}"/>`,
    bob: `<path d="M19 33 C17 47 19 57 27 60 L53 60 C61 57 63 47 61 33 C59 16 21 16 19 33 Z" fill="${h}"/>`,
    ponytail: `<path d="M54 22 C67 24 72 41 65 58 C62 49 60 39 55 33 Z" fill="${h}"/><path d="M21 34 C20 18 60 18 59 34 Z" fill="${h}"/><rect x="53" y="24" width="5" height="4" rx="2" fill="${a.tie}" transform="rotate(24 55 26)"/>`,
    buns: `<path d="M18 22 C13 14 24 8 29 17 Z" fill="${h}"/><path d="M62 22 C67 14 56 8 51 17 Z" fill="${h}"/><path d="M21 34 C20 18 60 18 59 34 Z" fill="${h}"/><path d="M19 16 Q23 12 27 15" stroke="#fff" stroke-opacity="0.18" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M53 15 Q57 12 61 16" stroke="#fff" stroke-opacity="0.18" stroke-width="1.3" fill="none" stroke-linecap="round"/>`,
    pixie: `<path d="M20 35 C19 17 61 17 60 35 C58 29 54 26 40 26 C26 26 22 29 20 35 Z" fill="${h}"/>`,
    curly: `<path d="M18 35 C15 27 19 19 26 17 C30 12 40 11 46 15 C54 13 62 19 61 28 C64 33 62 39 58 41 L22 41 C18 39 16 37 18 35 Z" fill="${h}"/>`,
    messy: `<path d="M19 35 C17 22 25 14 40 14 C55 14 63 22 61 35 L56 38 L24 38 Z" fill="${h}"/>`,
    side: `<path d="M21 34 C20 17 60 17 59 34 Z" fill="${h}"/>`,
    crop: `<path d="M22 33 C22 18 58 18 58 33 Z" fill="${h}"/>`,
    buzz: '',
  }[a.hairStyle] || '';

  // Front hair / bangs layer
  const frontHair = {
    messy: `<path d="M22 33 C22 19 31 15 41 15 C51 15 58 21 58 33 C55 27 52 24 48 26 C46 21 41 24 38 28 C35 23 30 25 27 29 C25 26 23 29 22 33 Z" fill="${h}"/><path d="M30 20 Q40 16 50 20" stroke="#fff" stroke-opacity="0.16" stroke-width="1.4" fill="none" stroke-linecap="round"/>`,
    side: `<path d="M22 33 C22 18 32 16 42 16 C52 16 58 22 58 33 C54 26 46 23 35 25 C29 26 25 29 22 33 Z" fill="${h}"/><path d="M28 21 Q39 17 51 21" stroke="#fff" stroke-opacity="0.16" stroke-width="1.3" fill="none" stroke-linecap="round"/>`,
    curly: `<path d="M22 32 C21 22 27 17 34 19 C38 15 45 16 48 20 C54 19 59 25 58 32 C54 27 49 26 45 28 C41 25 36 26 33 28 C29 26 25 28 22 32 Z" fill="${h}"/>`,
    crop: `<path d="M23 31 C23 19 31 17 40 17 C49 17 57 19 57 31 C52 24 46 23 40 23 C34 23 28 24 23 31 Z" fill="${h}"/>`,
    buzz: `<path d="M23.5 31 C24 20 31 18 40 18 C49 18 56 20 56.5 31 C53 25 47 23.5 40 23.5 C33 23.5 27 25 23.5 31 Z" fill="${h}" opacity="0.92"/>`,
    waves: `<path d="M21 35 C21 19 30 16 40 16 C50 16 59 19 59 35 C56 27 48 22 41 25 C39 21 31 22 24 29 C23 31 22 33 21 35 Z" fill="${h}"/><path d="M22 33 C20 40 21 47 24 51 C23 44 23 38 24 33 Z" fill="${h}"/><path d="M58 33 C60 40 59 47 56 51 C57 44 57 38 56 33 Z" fill="${h}"/><rect x="49" y="23" width="6" height="2.2" rx="1" fill="${a.tie}" transform="rotate(14 52 24)"/>`,
    bob: `<path d="M21 34 C21 19 30 16 40 16 C50 16 59 19 59 34 C55 26 48 23 40 24 C32 23 25 26 21 34 Z" fill="${h}"/><path d="M29 26 L31 22 L33 26 M44 25 L46 22 L48 25" stroke="${a.bg}" stroke-width="1" fill="none" stroke-linecap="round" opacity="0.45"/>`,
    ponytail: `<path d="M22 34 C22 19 30 16 40 16 C50 16 58 19 58 34 C54 26 47 22 40 25 C33 22 26 26 22 34 Z" fill="${h}"/><path d="M22 33 C21 39 22 44 24 47" stroke="${h}" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M58 33 C59 39 58 44 56 47" stroke="${h}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
    buns: `<path d="M22 34 C22 19 30 16 40 16 C50 16 58 19 58 34 C55 26 47 22 40 25 C33 22 25 26 22 34 Z" fill="${h}"/>`,
    pixie: `<path d="M22 33 C22 19 31 16 41 16 C51 16 58 21 58 33 C53 26 45 23 36 25 C29 26 25 29 22 33 Z" fill="${h}"/>`,
  }[a.hairStyle] || '';

  // Facial hair (boys)
  const stachePath = `<path d="M32.5 45.4 Q36.5 42.6 40 44.5 Q43.5 42.6 47.5 45.4 Q44 46.2 40 45.2 Q36 46.2 32.5 45.4 Z" fill="${h}"/>`;
  const facialHair = {
    none: '',
    stache: stachePath,
    stubble: `<path d="M24.5 39 C25.5 48 31.5 54 40 54.5 C48.5 54 54.5 48 55.5 39 C53.5 45.5 47.5 49.5 40 49.5 C32.5 49.5 26.5 45.5 24.5 39 Z" fill="${h}" opacity="0.16"/><path d="M34 44.8 Q40 43.2 46 44.8" stroke="${h}" stroke-width="1.5" stroke-linecap="round" fill="none" opacity="0.72"/>`,
    goatee: `${stachePath}<path d="M36 50.5 Q40 54.8 44 50.5 Q42.5 55.2 40 55.4 Q37.5 55.2 36 50.5 Z" fill="${h}"/>`,
    beard: `<path d="M23.5 36.5 C24 47.5 31 55.5 40 56 C49 55.5 56 47.5 56.5 36.5 C54.5 44 48.5 48.2 40 48.2 C31.5 48.2 25.5 44 23.5 36.5 Z" fill="${h}"/><path d="M35 45.5 Q40 44 45 45.5 Q45.5 49 40 49.5 Q34.5 49 35 45.5 Z" fill="${a.skin}"/>${stachePath}`,
  }[a.facial] || '';

  // Mouth expressions
  const mouth = {
    smile: `<path d="M35.8 46.4 Q40 49.6 44.2 46.4" stroke="#8a4438" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
    smirk: `<path d="M36.5 47 Q41.5 48 44.8 45.4" stroke="#8a4438" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
    grin: `<path d="M35.5 45.8 Q40 50.4 44.5 45.8 Z" fill="#ffffff" stroke="#8a4438" stroke-width="1.2" stroke-linejoin="round"/>`,
    chill: `<path d="M37 46.8 Q40 48.3 43 46.8" stroke="#8a4438" stroke-width="1.5" fill="none" stroke-linecap="round"/>`,
  }[a.expr] || '';

  const lashL = girl ? `<path d="M27.8 34.4 Q31.5 32.4 35 34.5" stroke="#181416" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M27.8 34.4 L26.6 33.4" stroke="#181416" stroke-width="1.2" stroke-linecap="round"/>` : `<path d="M28.4 34.2 Q32 32.6 35 34.2" stroke="#1b1614" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
  const lashR = girl ? `<path d="M45 34.5 Q48.5 32.4 52.2 34.4" stroke="#181416" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M52.2 34.4 L53.4 33.4" stroke="#181416" stroke-width="1.2" stroke-linecap="round"/>` : `<path d="M45 34.2 Q48 32.6 51.6 34.2" stroke="#1b1614" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;

  const glasses = a.glasses
    ? `<g stroke="#252830" stroke-width="1.4" fill="rgba(255,255,255,0.12)"><circle cx="31.5" cy="36.2" r="5.3"/><circle cx="48.5" cy="36.2" r="5.3"/><path d="M36.8 36 Q40 35 43.2 36" fill="none"/></g>`
    : '';
  const freckles = a.freckles
    ? `<g fill="#b86b52" opacity="0.48"><circle cx="28.5" cy="40.5" r="0.65"/><circle cx="30.5" cy="41.4" r="0.65"/><circle cx="29.4" cy="42.2" r="0.55"/><circle cx="51.5" cy="40.5" r="0.65"/><circle cx="49.5" cy="41.4" r="0.65"/><circle cx="50.6" cy="42.2" r="0.55"/></g>`
    : '';

  const outfitNeck = girl
    ? `<path d="M13 80 C15 64 26 59 40 59 C54 59 65 64 67 80 Z" fill="#232734"/><path d="M29 59 L40 72 L51 59 Z" fill="${a.shirt}"/><path d="M35 61 L40 66 L45 61 L42 68 L40 66 L38 68 Z" fill="${a.tie}"/><circle cx="40" cy="64.5" r="1.8" fill="${a.tie}"/>`
    : `<path d="M13 80 C15 64 26 59 40 59 C54 59 65 64 67 80 Z" fill="${a.shirt}"/><path d="M32 59 L40 66 L48 59" fill="none" stroke="#cfd4de" stroke-width="1.2"/><path d="M37.5 62 L42.5 62 L41.8 78 L40 80 L38.2 78 Z" fill="${a.tie}"/><path d="M37 60 L43 60 L42 63.5 L38 63.5 Z" fill="${a.tie}"/>`;

  return `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="80" height="80" fill="${a.bg}"/>
    <circle cx="40" cy="36" r="34" fill="#ffffff" opacity="0.26"/>
    ${backHair}
    ${outfitNeck}
    <path d="M34.5 49 L45.5 49 L45.5 60.5 Q40 63.5 34.5 60.5 Z" fill="${a.skin}"/>
    <path d="M34.5 51 Q40 55.5 45.5 51 L45.5 54 Q40 57.5 34.5 54 Z" fill="#000000" opacity="0.11"/>
    <ellipse cx="23" cy="37" rx="3" ry="4.4" fill="${a.skin}"/><ellipse cx="57" cy="37" rx="3" ry="4.4" fill="${a.skin}"/>
    <path d="M23.5 34 C23.5 21 56.5 21 56.5 34 C56.5 45 49 53.5 40 54.5 C31 53.5 23.5 45 23.5 34 Z" fill="${a.skin}"/>
    <ellipse cx="29" cy="40.5" rx="3.4" ry="1.8" fill="#e57a70" opacity="0.2"/>
    <ellipse cx="51" cy="40.5" rx="3.4" ry="1.8" fill="#e57a70" opacity="0.2"/>
    ${freckles}
    <path d="M27.5 30.8 Q31.5 29.2 35.2 30.8" stroke="${h}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M44.8 30.8 Q48.5 29.2 52.5 30.8" stroke="${h}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <ellipse cx="31.5" cy="36.2" rx="2.7" ry="3.1" fill="${a.eye}"/>
    <ellipse cx="48.5" cy="36.2" rx="2.7" ry="3.1" fill="${a.eye}"/>
    <circle cx="32.4" cy="35.1" r="1.05" fill="#ffffff"/><circle cx="49.4" cy="35.1" r="1.05" fill="#ffffff"/>
    <circle cx="30.6" cy="37.2" r="0.45" fill="#ffffff" opacity="0.75"/><circle cx="47.6" cy="37.2" r="0.45" fill="#ffffff" opacity="0.75"/>
    ${lashL}${lashR}
    <path d="M39.6 39.2 Q38.7 41.6 40.6 42" stroke="#8a5242" stroke-opacity="0.55" stroke-width="1.2" fill="none" stroke-linecap="round"/>
    ${facialHair}
    ${mouth}
    ${glasses}
    ${frontHair}
  </svg>`;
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
