// App controller: screens, input, sessions (vs computer / host / guest) and the frame loop.
import { PENS, penById, LEVELS, MODES, DESKS, AVATARS, CLASSMATES, QUICK_CHAT, ROUND_REASON, SHEET_WEBHOOK_URL, pick, clamp } from './config.js';
import { Scene3D } from './scene.js';
import { Match } from './match.js';
import { RemoteMatch } from './remote.js';
import { hostRoom, joinRoom, cleanCode } from './net.js';
import { Sfx } from './audio.js';
import { $, $$, store, avatarSVG, penThumb, penSpecs, renderPenRow, toast, copyText } from './ui.js';

const DRAG_MAX = 28;
const sfx = new Sfx();
const scene = new Scene3D($('#gl'));

const S = {
  name: store.get('name', ''),
  avatar: parseInt(store.get('avatar', '0'), 10) || 0,
  pen: store.get('pen', 'butterflow'),
  level: store.get('level', 'medium'),
  mode: store.get('mode', 'classic'),
  desk: store.get('desk', 'bench'),
  bestOf: parseInt(store.get('bestOf', '3'), 10) || 3,
  screen: 'home',
  pickPurpose: 'bot',
  pickSel: 'butterflow',
  pendingBot: null,
  topView: false,
  session: null,
  paused: false,
  flicks: 0,
};
if (!PENS.some((p) => p.id === S.pen)) S.pen = 'butterflow';
if (!LEVELS[S.level]) S.level = 'medium';
if (!MODES[S.mode]) S.mode = 'classic';
if (!DESKS[S.desk]) S.desk = 'bench';

const IDLE_VIEW = {
  phase: 'idle', turn: 0, aim: null,
  pens: [{ x: -15, z: 9, a: 0.28, lift: 0, fallen: false, fallT: 0 }, { x: 13, z: -8, a: -2.75, lift: 0, fallen: false, fallT: 0 }],
};
let currentView = IDLE_VIEW;
let localAim = null;

// ---------- helpers ----------
const cleanName = (s) => String(s || '').replace(/[<>&"]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
const me = () => (S.session ? S.session.me : 0);
const isOnline = () => S.session && S.session.kind !== 'bot';

function show(name) {
  S.screen = name;
  $$('.screen').forEach((s) => s.classList.toggle('active', s.id === name));
  scene.setMode(name === 'pick' ? 'pick' : name === 'hud' ? 'game' : 'menu');
}

function modal(id, on = true) { $(id).hidden = !on; }
function closeModals() { $$('.modal').forEach((m) => { m.hidden = true; }); }

function menuPens() {
  scene.setDesk(S.desk);
  scene.setPens([penById(S.pen), penById(S.pen === 'trimax' ? 'butterflow' : 'trimax')]);
  scene.applyLayout([], [], 'menu');
}

let lastSyncedName = '';
let inFlightName = '';
let nameSyncTimer = 0;

async function syncNameToSheet(name, source = 'manual') {
  clearTimeout(nameSyncTimer);
  const clean = cleanName(name);
  if (!SHEET_WEBHOOK_URL) {
    console.warn('[SheetSync] Skipped: SHEET_WEBHOOK_URL is empty');
    return;
  }
  if (!clean) {
    console.log('[SheetSync] Skipped: empty name', { source });
    return;
  }
  if (clean === lastSyncedName || clean === inFlightName) {
    console.log('[SheetSync] Skipped duplicate name:', clean, { source });
    return;
  }

  inFlightName = clean;
  const payload = JSON.stringify({ name: clean });
  const isAppsScript = SHEET_WEBHOOK_URL.includes('script.google.com');
  console.log('[SheetSync] Sending POST before fetch:', {
    url: SHEET_WEBHOOK_URL,
    source,
    mode: isAppsScript ? 'no-cors' : 'cors',
    payload,
  });

  try {
    if (isAppsScript) {
      const res = await fetch(SHEET_WEBHOOK_URL, {
        method: 'POST',
        mode: 'no-cors',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: payload,
      });
      lastSyncedName = clean;
      console.log('[SheetSync] POST completed (opaque no-cors response):', {
        name: clean,
        type: res.type,
        status: res.status,
      });
    } else {
      const res = await fetch(SHEET_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
      });
      lastSyncedName = clean;
      console.log('[SheetSync] POST completed:', { name: clean, status: res.status, ok: res.ok });
    }
  } catch (err) {
    console.error('[SheetSync] POST failed:', err);
    if (!isAppsScript) {
      try {
        console.log('[SheetSync] Retrying with no-cors fallback:', { url: SHEET_WEBHOOK_URL, payload });
        const fallbackRes = await fetch(SHEET_WEBHOOK_URL, {
          method: 'POST',
          mode: 'no-cors',
          redirect: 'follow',
          body: payload,
        });
        lastSyncedName = clean;
        console.log('[SheetSync] Fallback POST completed:', { name: clean, type: fallbackRes.type });
      } catch (fallbackErr) {
        console.error('[SheetSync] Fallback POST failed:', fallbackErr);
      }
    }
  } finally {
    if (inFlightName === clean) inFlightName = '';
  }
}

function scheduleNameSync(name, inputId = 'unknown') {
  clearTimeout(nameSyncTimer);
  const clean = cleanName(name);
  if (!clean || clean === lastSyncedName || clean === inFlightName) return;
  console.log('[SheetSync] Debounce scheduled (900ms):', { clean, inputId });
  nameSyncTimer = setTimeout(() => syncNameToSheet(clean, `debounce:${inputId}`), 900);
}

function requireName(input) {
  S.name = cleanName(S.name);
  if (S.name) {
    syncNameToSheet(S.name, 'requireName');
    return true;
  }
  const el = input || $('#name');
  el.classList.remove('bad'); void el.offsetWidth; el.classList.add('bad');
  el.focus();
  toast('Type your name first');
  return false;
}

// ---------- name + avatar ----------
function syncName(v, from) {
  S.name = v; store.set('name', v);
  $$('input[data-name]').forEach((i) => { if (i !== from) i.value = v; });
}
$$('input[data-name]').forEach((i) => {
  i.value = S.name;
  i.addEventListener('input', () => { i.classList.remove('bad'); syncName(i.value, i); scheduleNameSync(i.value, i.id); });
  i.addEventListener('blur', () => syncNameToSheet(i.value, `blur:${i.id}`));
  i.addEventListener('keydown', (e) => { if (e.key === 'Enter') syncNameToSheet(i.value, `enter:${i.id}`); });
});
const normAvatar = (n) => ((n | 0) % AVATARS.length + AVATARS.length) % AVATARS.length;
function randomAvatar(role = null) {
  const pool = AVATARS.map((a, i) => (!role || a.role === role ? i : -1)).filter((i) => i >= 0);
  return pool[Math.floor(Math.random() * pool.length)];
}
function makeBotOpponent() {
  const b = pick(CLASSMATES);
  return { name: b.name, pen: pick(PENS).id, avatar: randomAvatar(b.role), bot: true };
}
function paintAvatar() { $('#avatar-btn').innerHTML = avatarSVG(S.avatar); }
S.avatar = normAvatar(S.avatar);
paintAvatar();
$('#avatar-btn').addEventListener('click', () => {
  let next = S.avatar;
  while (next === S.avatar && AVATARS.length > 1) next = randomAvatar();
  S.avatar = next;
  store.set('avatar', S.avatar);
  paintAvatar(); sfx.unlock(); sfx.click();
});

// ---------- option builders ----------
function buildOptions() {
  $('#opt-level').innerHTML = Object.entries(LEVELS).map(([k, v]) => `<button class="card-opt${k === S.level ? ' on' : ''}" data-v="${k}"><strong>${v.label}</strong><span>${v.blurb}</span></button>`).join('');
  const modeHTML = Object.entries(MODES).map(([k, v]) => `<button class="card-opt${k === S.mode ? ' on' : ''}" data-v="${k}"><strong>${v.label}</strong><span>${v.blurb}</span></button>`).join('');
  $('#opt-mode').innerHTML = modeHTML; $('#opt-mode-f').innerHTML = modeHTML;
  const deskHTML = Object.entries(DESKS).map(([k, v]) => `<button class="card-opt${k === S.desk ? ' on' : ''}" data-v="${k}"><strong>${v.label}</strong><span>${v.blurb}</span></button>`).join('');
  $('#opt-desk').innerHTML = deskHTML; $('#opt-desk-f').innerHTML = deskHTML;
  const segHTML = [1, 3, 5].map((n) => `<button data-v="${n}" class="${n === S.bestOf ? 'on' : ''}">Best of ${n}</button>`).join('');
  $('#opt-rounds').innerHTML = segHTML; $('#opt-rounds-f').innerHTML = segHTML;
}
buildOptions();
function bindGroup(sel, key, cls, num, onChange) {
  sel.forEach((id) => $(id).addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    S[key] = num ? Number(b.dataset.v) : b.dataset.v; store.set(key, S[key]);
    sel.forEach((i) => $$('button', $(i)).forEach((x) => x.classList.toggle(cls, x.dataset.v === String(S[key]))));
    if (onChange) onChange(S[key]);
    sfx.unlock(); sfx.click();
  }));
}
bindGroup(['#opt-level'], 'level', 'on');
bindGroup(['#opt-mode', '#opt-mode-f'], 'mode', 'on');
bindGroup(['#opt-desk', '#opt-desk-f'], 'desk', 'on', false, (d) => scene.setDesk(d));
bindGroup(['#opt-rounds', '#opt-rounds-f'], 'bestOf', 'on', true);

// ---------- navigation ----------
document.addEventListener('pointerdown', () => sfx.unlock(), { once: true });
document.addEventListener('keydown', () => sfx.unlock(), { once: true });
$$('[data-go]').forEach((b) => b.addEventListener('click', () => {
  sfx.unlock(); sfx.click();
  const go = b.dataset.go;
  syncNameToSheet(S.name, `nav:${go}`);
  if (go === 'home') { menuPens(); show('home'); }
  else if (go === 'setup') show('setup');
  else if (go === 'friend') openFriend('create');
  else if (go === 'collection') openPick('collection');
}));
$('#btn-how').addEventListener('click', () => { sfx.click(); modal('#m-how'); });
$('#how-close').addEventListener('click', () => modal('#m-how', false));

$('#setup-go').addEventListener('click', () => { if (requireName($('#name'))) { S.name = cleanName(S.name); openPick('bot'); } });

// ---------- pen picker ----------
function paintPick(id) {
  const def = penById(id);
  S.pickSel = id;
  $('#pick-name').textContent = def.name;
  $('#pick-specs').textContent = penSpecs(def);
  $('#pick-tag').textContent = def.tag;
  scene.setShowcase(def);
}
function openPick(purpose) {
  S.pickPurpose = purpose;
  const eb = { collection: 'Pen collection', bot: 'Pick your pen', host: 'Pick your pen', guest: 'Pick your pen' }[purpose];
  $('#pick-eyebrow').textContent = eb;
  $('#lock-in span').textContent = purpose === 'collection' ? 'Set as favourite' : 'Lock in';
  $('#lock-in').disabled = false; $('#pick-wait').hidden = true;
  renderPenRow($('#pen-row'), S.pen, (id) => { sfx.click(); paintPick(id); });
  scene.setShowcase(null);
  paintPick(S.pen);
  show('pick');
  scene.setShowcase(penById(S.pen));
  scene.setMode('pick');
}
$('#pick-back').addEventListener('click', () => {
  sfx.click();
  if (S.pickPurpose === 'collection') { menuPens(); show('home'); }
  else if (S.pickPurpose === 'bot') show('setup');
  else leaveToMenu();
});
$('#lock-in').addEventListener('click', () => {
  sfx.unlock(); sfx.bell();
  S.pen = S.pickSel; store.set('pen', S.pen);
  const p = S.pickPurpose;
  if (p === 'collection') { toast(`${penById(S.pen).name} is now your favourite`); menuPens(); show('home'); }
  else if (p === 'bot') openBotVs();
  else lockOnline();
});

// Drag the showcase pen to spin it.
(() => {
  const c = $('#gl'); let last = null;
  c.addEventListener('pointerdown', (e) => { if (S.screen === 'pick') { last = [e.clientX, e.clientY]; scene.showcaseRot.dragging = true; c.setPointerCapture(e.pointerId); } });
  c.addEventListener('pointermove', (e) => { if (last && S.screen === 'pick') { scene.rotateShowcase(e.clientX - last[0], e.clientY - last[1]); last = [e.clientX, e.clientY]; } });
  const end = () => { last = null; scene.showcaseRot.dragging = false; };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
})();

// ---------- VS face-off card + sessions ----------
function openVsCard(players, meIdx, mode, desk, bestOf, levelLabel, online = false) {
  const mi = meIdx, oi = 1 - mi;
  const pMe = players[mi], pOpp = players[oi];
  const dMe = penById(pMe.pen), dOpp = penById(pOpp.pen);
  const deskInfo = DESKS[desk] || DESKS.bench;
  $('#vs-mode').textContent = `${MODES[mode].label} Rules`;
  $('#vs-sub').textContent = levelLabel ? `${levelLabel} · Best of ${bestOf}` : `Best of ${bestOf}`;
  $('#vs-av-me').innerHTML = avatarSVG(pMe.avatar);
  $('#vs-av-opp').innerHTML = avatarSVG(pOpp.avatar);
  $('#vs-nm-me').textContent = pMe.name || 'You';
  $('#vs-nm-opp').textContent = pOpp.name;
  $('#vs-pen-me').innerHTML = `${penThumb(dMe)}<span>${dMe.name}</span>`;
  $('#vs-pen-opp').innerHTML = `${penThumb(dOpp)}<span>${dOpp.name}</span>`;
  $('#vs-desk-name').textContent = deskInfo.label;
  $('#vs-fight').hidden = online;
  $('#vs-wait').hidden = !online;
  scene.setDesk(desk);
  scene.setPens([penById(players[0].pen), penById(players[1].pen)]);
  scene.applyLayout([], [], 'menu');
  show('vs');
}

function openBotVs() {
  S.pendingBot = makeBotOpponent();
  const players = [{ name: S.name, pen: S.pen, avatar: S.avatar }, S.pendingBot];
  openVsCard(players, 0, S.mode, S.desk, S.bestOf, LEVELS[S.level].label, false);
}

$('#vs-back').addEventListener('click', () => {
  sfx.click();
  if (S.session) leaveToMenu();
  else openPick('bot');
});
$('#vs-fight').addEventListener('click', () => {
  sfx.unlock(); sfx.round();
  startBotMatch(S.pendingBot);
});

function startBotMatch(botInfo = null) {
  const bot = botInfo || makeBotOpponent();
  const players = [
    { name: S.name, pen: S.pen, avatar: S.avatar },
    bot,
  ];
  const match = new Match({ mode: S.mode, desk: S.desk, bestOf: S.bestOf, level: S.level, players });
  S.session = { kind: 'bot', me: 0, match, players };
  enterGame();
}

function enterGame() {
  const { match } = S.session;
  const pl = match.players;
  const mi = S.session.me;
  scene.setDesk(match.desk);
  scene.setPens([penById(pl[0].pen), penById(pl[1].pen)]);
  scene.layoutId = -1;
  scene.setFlip(mi === 1);
  S.topView = false;
  scene.setTopView(false);
  $('#btn-topview').classList.remove('on');
  $('#btn-topview').setAttribute('aria-pressed', 'false');
  $('#av-me').innerHTML = avatarSVG(pl[mi].avatar); $('#av-opp').innerHTML = avatarSVG(pl[1 - mi].avatar);
  $('#nm-me').textContent = pl[mi].name; $('#nm-opp').textContent = pl[1 - mi].name;
  $('#tag-me').textContent = pl[mi].name; $('#tag-opp').textContent = pl[1 - mi].name;
  $('#mode-label').textContent = `${MODES[match.mode].label} · Best of ${match.bestOf}`;
  $('#btn-sound').classList.toggle('muted', sfx.muted);
  $('#pause-restart').hidden = isOnline();
  hud.reset();
  S.paused = false; S.flicks = 0; localAim = null;
  closeModals();
  if (match.phase === 'vs') {
    openVsCard(pl, mi, match.mode, match.desk, match.bestOf, null, true);
  } else {
    show('hud');
  }
}

function leaveToMenu() {
  const s = S.session;
  if (s && s.room) { try { s.room.send({ t: 'leave' }); } catch { /* ignore */ } setTimeout(() => s.room.close(), 120); }
  S.session = null; S.paused = false; S.topView = false; localAim = null; currentView = IDLE_VIEW;
  scene.setTopView(false);
  closeModals(); resetFriendUI();
  scene.setFlip(false); menuPens(); show('home');
}

// ---------- friend flow ----------
let friendTab = 'create';
function openFriend(tab) {
  const params = new URLSearchParams(location.search);
  setTab(tab);
  if (tab === 'join' && params.get('room')) $('#join-code').value = cleanCode(params.get('room'));
  show('friend');
}
function setTab(tab) {
  friendTab = tab;
  const waiting = S.session && S.session.kind === 'host' && !S.session.peer;
  $$('#friend-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  $('#tab-create').classList.toggle('hidden', tab !== 'create' || waiting);
  $('#tab-wait').classList.toggle('hidden', !(tab === 'create' && waiting));
  $('#tab-join').classList.toggle('hidden', tab !== 'join');
  $('#friend-tabs').classList.toggle('hidden', !!waiting);
}
function resetFriendUI() {
  $('#create-go').disabled = false; $('#join-go').disabled = false; $('#join-error').textContent = '';
  setTab('create');
}
$$('#friend-tabs button').forEach((b) => b.addEventListener('click', () => { sfx.click(); setTab(b.dataset.tab); }));
$('#friend-back').addEventListener('click', () => { sfx.click(); if (S.session) leaveToMenu(); else { menuPens(); show('home'); } });
$('#cancel-room').addEventListener('click', () => { sfx.click(); leaveToMenu(); });
$('#join-code').addEventListener('input', (e) => { e.target.value = cleanCode(e.target.value); $('#join-error').textContent = ''; });
$('#join-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#join-go').click(); });

$('#create-go').addEventListener('click', async () => {
  if (!requireName($('#name-friend'))) return;
  const btn = $('#create-go'); btn.disabled = true;
  try {
    const room = await hostRoom();
    S.session = { kind: 'host', me: 0, room, peer: null, pens: [null, null], locks: [false, false], rematch: [false, false], match: null, sendT: 0, pendingEv: [] };
    room.onMessage = hostOnMessage; room.onClose = onPeerLeft;
    $('#room-code').textContent = room.code;
    setTab('create');
  } catch (e) { toast(e.message); }
  btn.disabled = false;
});
$('#copy-code').addEventListener('click', async () => { sfx.click(); toast((await copyText(S.session.room.code)) ? 'Code copied' : 'Press and hold the code to copy'); });
$('#copy-link').addEventListener('click', async () => {
  sfx.click();
  const url = new URL(location.href); url.search = ''; url.hash = '';
  url.searchParams.set('room', S.session.room.code);
  if (new URLSearchParams(location.search).get('net') === 'local') url.searchParams.set('net', 'local');
  toast((await copyText(url.toString())) ? 'Invite link copied' : 'Could not copy the link');
});

$('#join-go').addEventListener('click', async () => {
  if (!requireName($('#name-join'))) return;
  const code = cleanCode($('#join-code').value);
  const err = $('#join-error');
  if (code.length < 5) { err.textContent = 'Enter the 5-character room code.'; $('#join-code').focus(); return; }
  const btn = $('#join-go'); btn.disabled = true; err.textContent = '';
  try {
    const room = await joinRoom(code);
    S.session = { kind: 'guest', me: 1, room, peer: null, match: null };
    room.onMessage = guestOnMessage; room.onClose = onPeerLeft;
    room.send({ t: 'hello', name: S.name, avatar: S.avatar });
  } catch (e) { err.textContent = e.message; }
  btn.disabled = false;
});

function lockOnline() {
  const s = S.session;
  $('#lock-in').disabled = true;
  $('#pick-wait').hidden = false;
  $('#pick-wait').textContent = `Waiting for ${s.peer ? s.peer.name : 'your friend'} to lock in…`;
  if (s.kind === 'host') { s.pens[0] = S.pen; s.locks[0] = true; hostCheckStart(); }
  else s.room.send({ t: 'lock', pen: S.pen });
}

const validPen = (id) => PENS.some((p) => p.id === id);

function hostOnMessage(msg) {
  const s = S.session; if (!s || !msg) return;
  switch (msg.t) {
    case 'hello':
      s.peer = { name: cleanName(msg.name) || 'Friend', avatar: normAvatar(msg.avatar) };
      s.room.send({ t: 'hello', name: S.name, avatar: S.avatar, mode: S.mode, desk: S.desk, bestOf: S.bestOf });
      toast(`${s.peer.name} joined`); sfx.chat();
      openPick('host');
      break;
    case 'lock': if (validPen(msg.pen)) { s.pens[1] = msg.pen; s.locks[1] = true; hostCheckStart(); } break;
    case 'flick': if (s.match && msg.f) s.match.submitFlick(1, { u: clamp(+msg.f.u || 0, -1, 1), phi: +msg.f.phi || 0, power: clamp(+msg.f.power || 0, 0, 1) }); break;
    case 'aim': if (s.match) s.match.setAim(1, msg.aim ? { u: clamp(+msg.aim.u || 0, -1, 1), phi: +msg.aim.phi || 0, power: clamp(+msg.aim.power || 0, 0, 1) } : null); break;
    case 'chat': if (s.match && QUICK_CHAT.includes(msg.text)) s.match.say(1, msg.text); break;
    case 'rematch': s.rematch[1] = true; hostMaybeRematch(); break;
    case 'leave': onPeerLeft(); break;
    default: break;
  }
}

function hostCheckStart() {
  const s = S.session;
  if (s.locks[0] && s.locks[1] && !s.match) hostStartMatch();
}
function hostStartMatch() {
  const s = S.session;
  const players = [
    { name: S.name, pen: s.pens[0], avatar: S.avatar },
    { name: s.peer.name, pen: s.pens[1], avatar: s.peer.avatar },
  ];
  s.players = players;
  s.match = new Match({ mode: S.mode, desk: S.desk, bestOf: S.bestOf, players, showVs: true });
  s.rematch = [false, false]; s.pendingEv = []; s.sendT = 0;
  s.room.send({ t: 'start', players, mode: S.mode, desk: S.desk, bestOf: S.bestOf });
  enterGame();
}
function hostMaybeRematch() {
  const s = S.session;
  if (s && s.rematch[0] && s.rematch[1]) hostStartMatch();
}

function guestOnMessage(msg) {
  const s = S.session; if (!s || !msg) return;
  switch (msg.t) {
    case 'hello':
      s.peer = { name: cleanName(msg.name) || 'Friend', avatar: normAvatar(msg.avatar) };
      S.mode = MODES[msg.mode] ? msg.mode : 'classic';
      S.desk = DESKS[msg.desk] ? msg.desk : 'bench';
      S.bestOf = [1, 3, 5].includes(msg.bestOf) ? msg.bestOf : 3;
      scene.setDesk(S.desk);
      openPick('guest');
      break;
    case 'start':
      s.match = new RemoteMatch({ players: msg.players, mode: msg.mode, desk: msg.desk || 'bench', bestOf: msg.bestOf });
      s.players = msg.players; s.awaiting = false;
      enterGame();
      break;
    case 'snap': if (s.match) s.match.apply(msg.s); break;
    case 'full': toast('That room already has two players'); leaveToMenu(); break;
    case 'leave': onPeerLeft(); break;
    default: break;
  }
}

function onPeerLeft() {
  const s = S.session;
  if (!s || s.kind === 'bot') return;
  if (s.kind === 'host' && !s.peer) return;
  s.gone = true;
  modal('#m-pause', false); modal('#m-over', false);
  modal('#m-left');
}
$('#left-menu').addEventListener('click', () => { sfx.click(); leaveToMenu(); });
$('#left-bot').addEventListener('click', () => {
  sfx.click();
  const s = S.session; if (s && s.room) s.room.close();
  S.session = null; modal('#m-left', false); scene.setFlip(false);
  startBotMatch();
});

// ---------- HUD ----------
const hud = (() => {
  const c = {};
  let bubbleTimers = {};
  let lastChat = 0;
  const set = (id, key, text) => { if (c[key] !== text) { c[key] = text; $(id).textContent = text; } };
  const flash = (el) => { el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); };

  return {
    reset() { Object.keys(c).forEach((k) => delete c[k]); lastChat = 0; $('#hud').classList.remove('cinema'); $('#banner').classList.remove('show'); $('#turn').classList.remove('show'); $$('.bubble').forEach((b) => b.classList.remove('show')); modal('#m-over', false); },
    update(v) {
      const mi = me(), oi = 1 - mi, pl = v.players;
      set('#sc-me', 'sm', String(v.scores[mi])); set('#sc-opp', 'so', String(v.scores[oi]));
      set('#round-label', 'rl', `Round ${v.round}`);
      $('#hud').classList.toggle('cinema', v.phase === 'intro' && v.round === 1);

      // turn pill
      const turn = $('#turn');
      const showTurn = v.phase === 'aim';
      const mine = showTurn && v.turn === mi;
      const txt = mine ? 'Your flick' : showTurn ? `${pl[v.turn].name} is ${pl[v.turn].bot ? 'lining up' : 'aiming'}` : '';
      if (c.turnTxt !== txt) { c.turnTxt = txt; $('#turn-text').textContent = txt; if (showTurn) flash(turn); }
      turn.classList.toggle('show', showTurn); turn.classList.toggle('mine', mine);

      // banner
      const key = v.phase === 'intro' ? `i${v.round}` : v.phase === 'result' ? `r${v.round}` : '';
      if (c.banner !== key) {
        c.banner = key;
        const b = $('#banner');
        if (key) {
          const h = $('#banner-title'); h.className = '';
          if (v.phase === 'intro') {
            h.textContent = v.round === 1 && v.bestOf === 1 ? 'Sudden death' : `Round ${v.round}`;
            $('#banner-sub').textContent = `${pl[v.turn].name} flicks first`;
          } else {
            h.textContent = ROUND_REASON[v.reason] || '';
            h.classList.toggle('win', v.roundWinner === mi); h.classList.toggle('lose', v.roundWinner === oi);
            $('#banner-sub').textContent = v.roundWinner < 0
              ? 'Nobody scores'
              : v.reason === 'edge'
                ? (v.roundWinner === mi ? `${pl[oi].name} fell off — you take the round` : `You fell off — ${pl[oi].name} takes the round`)
                : (v.roundWinner === mi ? 'You take the round' : `${pl[oi].name} takes the round`);
          }
          flash(b);
        } else b.classList.remove('show');
      }

      // hint + power
      const hint = $('#hint');
      hint.classList.toggle('off', !(mine && S.flicks < 3 && !dragging));

      // chat bubble
      if (v.chat && v.chat.id !== lastChat) {
        lastChat = v.chat.id;
        const mineMsg = v.chat.from === mi;
        const el = $(mineMsg ? '#bubble-me' : '#bubble-opp');
        el.querySelector('.av').innerHTML = avatarSVG(pl[v.chat.from].avatar);
        el.querySelector('small').textContent = pl[v.chat.from].name;
        el.querySelector('p').textContent = v.chat.text;
        el.classList.add('show');
        clearTimeout(bubbleTimers[el.id]);
        bubbleTimers[el.id] = setTimeout(() => el.classList.remove('show'), 3400);
      }

      // match over
      if (v.phase === 'over' && !c.over) {
        c.over = true;
        const won = v.matchWinner === mi;
        $('#over-title').textContent = won ? 'You win' : `${pl[oi].name} wins`;
        $('#over-title').className = won ? 'win' : '';
        $('#over-eyebrow').textContent = won ? 'Top of the class' : 'Better luck next bell';
        $('#over-me').innerHTML = avatarSVG(pl[mi].avatar); $('#over-opp').innerHTML = avatarSVG(pl[oi].avatar);
        $('#over-score').textContent = `${v.scores[mi]} – ${v.scores[oi]}`;
        $('#over-stats').textContent = `${v.flicks[mi]} flicks from you, ${v.flicks[oi]} from ${pl[oi].name}`;
        $('#over-wait').hidden = true; $('#over-rematch').disabled = false;
        modal('#m-over');
      }
      if (v.phase !== 'over') c.over = false;
    },
  };
})();

// ---------- input: drag back, release to flick ----------
let dragging = false;
(() => {
  const canvas = $('#gl');
  let start = null, u = 0, lastSent = 0, pid = null;

  const canPlay = () => {
    const s = S.session;
    return s && s.match && !s.gone && S.screen === 'hud' && !S.paused && currentView.phase === 'aim' && currentView.turn === s.me && !s.awaiting;
  };
  const cancel = () => { dragging = false; start = null; localAim = null; $('#power').classList.remove('show'); if (S.session && S.session.match) sendAim(null, true); };
  const sendAim = (aim, force) => {
    const s = S.session; if (!s || !s.match) return;
    const now = performance.now();
    if (!force && now - lastSent < 60) return;
    lastSent = now;
    if (s.kind === 'guest') s.room.send({ t: 'aim', aim }); else s.match.setAim(s.me, aim);
  };

  canvas.addEventListener('pointerdown', (e) => {
    if (S.screen !== 'hud' || !canPlay() || dragging) return;
    const w = scene.pointerToBench(e.clientX, e.clientY); if (!w) return;
    const s = S.session, pen = currentView.pens[s.me], def = scene.penDefs[s.me];
    const ax = Math.cos(pen.a), az = Math.sin(pen.a), rx = w.x - pen.x, rz = w.z - pen.z;
    const along = rx * ax + rz * az, perp = -rx * az + rz * ax, h = def.L / 2;
    u = Math.abs(perp) < 4.5 && Math.abs(along) < h + 4 ? clamp(along / h, -1, 1) : 0;
    start = w; dragging = true; pid = e.pointerId;
    try { canvas.setPointerCapture(pid); } catch { /* ignore */ }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging || e.pointerId !== pid) return;
    const w = scene.pointerToBench(e.clientX, e.clientY); if (!w) return;
    const dx = start.x - w.x, dz = start.z - w.z, len = Math.hypot(dx, dz);
    if (len < 1.6) { localAim = null; $('#power').classList.remove('show'); sendAim(null); return; }
    const power = clamp((len - 1.6) / DRAG_MAX, 0, 1);
    const aim = { u, phi: Math.atan2(dz, dx), power };
    localAim = { p: S.session.me, ...aim };
    $('#power').style.setProperty('--p', power.toFixed(3)); $('#power').classList.add('show');
    sendAim(aim);
  });
  const release = (e) => {
    if (!dragging || e.pointerId !== pid) return;
    const a = localAim; const s = S.session;
    dragging = false; start = null; localAim = null; $('#power').classList.remove('show');
    if (a && a.power > 0.06 && canPlay()) {
      const f = { u: a.u, phi: a.phi, power: a.power };
      if (s.kind === 'guest') { s.room.send({ t: 'flick', f }); s.awaiting = true; }
      else s.match.submitFlick(s.me, f);
      S.flicks++;
    } else sendAim(null, true);
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', cancel);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (dragging) cancel(); else if (S.screen === 'hud' && !$('#m-over').hidden === false) togglePause(); } });
})();

// ---------- pause / sound / emotes ----------
function togglePause() {
  if (!S.session || S.screen !== 'hud') return;
  if (!$('#m-left').hidden || !$('#m-over').hidden) return;
  S.paused = $('#m-pause').hidden;
  modal('#m-pause', S.paused);
  if (S.session.kind !== 'bot') S.paused = false; // online games never freeze
}
$('#btn-pause').addEventListener('click', () => { sfx.click(); togglePause(); });
$('#pause-resume').addEventListener('click', () => { sfx.click(); S.paused = false; modal('#m-pause', false); });
$('#pause-restart').addEventListener('click', () => { sfx.click(); modal('#m-pause', false); const s = S.session; if (s && s.kind === 'bot') { S.session = null; startBotMatch(); } });
$('#pause-quit').addEventListener('click', () => { sfx.click(); leaveToMenu(); });
$('#btn-sound').addEventListener('click', () => { sfx.unlock(); sfx.setMuted(!sfx.muted); $('#btn-sound').classList.toggle('muted', sfx.muted); sfx.click(); });
$('#btn-topview').addEventListener('click', () => {
  sfx.click();
  S.topView = !S.topView;
  scene.setTopView(S.topView);
  $('#btn-topview').classList.toggle('on', S.topView);
  $('#btn-topview').setAttribute('aria-pressed', String(S.topView));
});

$('#emote-list').innerHTML = QUICK_CHAT.map((t) => `<button data-t="${t}">${t}</button>`).join('');
$('#btn-emote').addEventListener('click', () => { sfx.click(); $('#emote-list').classList.toggle('open'); });
let lastEmote = 0;
$('#emote-list').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  $('#emote-list').classList.remove('open');
  const s = S.session; if (!s || !s.match || performance.now() - lastEmote < 1200) return;
  lastEmote = performance.now();
  if (s.kind === 'guest') s.room.send({ t: 'chat', text: b.dataset.t }); else s.match.say(s.me, b.dataset.t);
});

// ---------- rematch / over ----------
$('#over-menu').addEventListener('click', () => { sfx.click(); leaveToMenu(); });
$('#over-rematch').addEventListener('click', () => {
  sfx.click();
  const s = S.session; if (!s) return;
  if (s.kind === 'bot') { S.session = null; startBotMatch(); return; }
  $('#over-rematch').disabled = true; $('#over-wait').hidden = false;
  if (s.kind === 'host') { s.rematch[0] = true; hostMaybeRematch(); }
  else s.room.send({ t: 'rematch' });
});

// ---------- events -> sound + fx ----------
function handleEvents(list) {
  const mi = me();
  for (const e of list) {
    switch (e.type) {
      case 'flick': sfx.flick(e.power); break;
      case 'hit':
        if (e.obstacle) sfx.eraser(); else sfx.hit(e.v);
        scene.ring(e.x, e.z, 0xffffff, 3 + Math.min(5, e.v / 28));
        if (e.v > 70) scene.shake(0.5);
        break;
      case 'hop': sfx.hop(); scene.ring(e.x, e.z, 0xffd23f, 7); scene.shake(0.4); break;
      case 'edge': sfx.edge(); scene.ring(e.x, e.z, 0xff5a4a, 6.5); scene.shake(0.35); break;
      case 'round': sfx.round(); break;
      case 'roundEnd': if (e.winner < 0) sfx.bell(); else if (e.winner === mi) sfx.win(); else sfx.lose(); break;
      case 'matchEnd': if (e.winner === mi) scene.celebrate(); break;
      case 'chat': sfx.chat(); break;
      default: break;
    }
  }
}

// ---------- frame loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const s = S.session, m = s && s.match;
  let view = IDLE_VIEW;
  if (m && (S.screen === 'hud' || S.screen === 'vs')) {
    if (!S.paused && !s.gone) m.update(dt);
    const ev = m.drainEvents();
    if (ev.length) { handleEvents(ev); if (s.kind === 'host') s.pendingEv.push(...ev); }
    if (s.kind === 'host' && !s.gone) {
      s.sendT += dt;
      if (s.sendT >= (m.phase === 'moving' ? 1 / 30 : 0.12)) { s.sendT = 0; s.room.send({ t: 'snap', s: m.snapshot(s.pendingEv, true) }); s.pendingEv = []; }
    }
    view = m.view();
    if (S.screen === 'vs' && view.phase !== 'vs') show('hud');
    if (s.kind === 'guest' && view.phase !== 'aim') s.awaiting = false;
    if (localAim) view = { ...view, aim: localAim };
    currentView = view;
    if (S.screen === 'hud') {
      scene.applyLayout(view.obstacles, view.zones, view.layoutId);
      hud.update(view);
      sfx.slide(view.speed || 0);
    } else {
      sfx.slide(0);
    }
  } else {
    currentView = IDLE_VIEW;
    sfx.slide(0);
  }
  scene.sync(view, dt, me());
  placeTags(view);
  requestAnimationFrame(frame);
}

const tagMe = $('#tag-me'), tagOpp = $('#tag-opp');
const aimReadout = $('#aim-readout'), aimPct = $('#aim-pct'), aimAng = $('#aim-ang');
function placeTags(v) {
  const on = S.screen === 'hud' && v.pens && v.phase !== 'over' && v.phase !== 'intro';
  [[tagMe, me()], [tagOpp, 1 - me()]].forEach(([el, i]) => {
    const p = v.pens && v.pens[i];
    if (!on || !p || p.fallen) { el.classList.remove('show'); return; }
    const q = scene.project(p.x, 3.0, p.z);
    el.style.transform = `translate(${q.x.toFixed(1)}px, ${(q.y - 12).toFixed(1)}px) translate(-50%, -100%)`;
    el.classList.add('show');
  });

  const showAim = S.screen === 'hud' && v.aim && v.phase === 'aim' && v.turn === me() && v.aim.power > 0.03;
  const hPos = showAim ? scene.getAimHandleScreen() : null;
  if (showAim && hPos && hPos.visible) {
    const px = clamp(hPos.x, 54, window.innerWidth - 54);
    const py = clamp(hPos.y + 26, 70, window.innerHeight - 90);
    aimPct.textContent = `${Math.round(v.aim.power * 100)}%`;
    const deg = Math.round(((v.aim.phi * 180 / Math.PI) % 360 + 360) % 360);
    aimAng.textContent = Math.abs(v.aim.u || 0) > 0.25 ? `${deg}° · SPIN` : `${deg}°`;
    aimReadout.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, 0)`;
    aimReadout.classList.add('show');
  } else {
    aimReadout.classList.remove('show');
  }
}

window.addEventListener('resize', () => scene.resize());
window.addEventListener('orientationchange', () => setTimeout(() => scene.resize(), 250));
window.addEventListener('beforeunload', () => { const s = S.session; if (s && s.room) { try { s.room.send({ t: 'leave' }); } catch { /* ignore */ } } });

// ---------- boot ----------
menuPens();
scene.setMode('menu');
scene.snapCamera();
requestAnimationFrame(frame);

// Invite links (?room=ABCDE) jump straight to the join form.
if (new URLSearchParams(location.search).get('room')) openFriend('join');

window.__pf = { S, scene, sfx }; // handy for debugging in the console
