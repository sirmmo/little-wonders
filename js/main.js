// The page: shows the museum (js/museum.js) and turns touches into moves. The child's screens have
// no words: rooms are pictures, the basket holds three works, a hand shows what to do, a voice (if
// on) names things, the animals show whose turn it is. Grown-ups have their corner behind the gate
// (js/parent.js).
import { prepare, newMuseum, load, save, place, roomsFor, fits, setOptions, setPlayers, freshSeed } from './museum.js';
import { ICONS, TOKENS, UI, BITS } from './art.js';
import { play, tune, unlock, sound } from './sound.js';
import { say, voice, refreshVoices, hush } from './voice.js';
import { loadImages, imageUrl } from './assets.js';
import { TEXT, langOf } from './i18n.js';
import { openGate, openParent, closeParent } from './parent.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const KEY_MUSEUM = 'little-wonders.museum.v1';
const KEY_SETTINGS = 'little-wonders.settings.v1';
// The prototype's keys, from before the game had its name: moved once to the new ones.
const OLD_KEYS = { [KEY_MUSEUM]: 'wk-kids.museum.v1', [KEY_SETTINGS]: 'wk-kids.settings.v1' };

const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } },
  migrate() {
    try {
      for (const [now, old] of Object.entries(OLD_KEYS)) {
        const v = localStorage.getItem(old);
        if (v !== null && localStorage.getItem(now) === null) localStorage.setItem(now, v);
        if (v !== null) localStorage.removeItem(old);
      }
    } catch { /* storage unavailable: nothing to move */ }
  },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode: the museum lasts this visit */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } },
};

store.migrate();
const DEFAULTS = { voice: true, sound: true, lang: langOf(navigator.language), hints: true, help: true, hand: true, motion: 'full', rooms: 4 };
const settings = { ...DEFAULTS, ...(store.get(KEY_SETTINGS) || {}) };
if (params.get('lang')) settings.lang = langOf(params.get('lang'));
if (matchMedia('(prefers-reduced-motion: reduce)').matches && !store.get(KEY_SETTINGS)) settings.motion = 'calm';

let data = null;
let st = null;
let busy = false;          // one action at a time: true while a work flies or a story plays
let picked = null;         // the work lifted from the basket (tap-tap), its id
let drag = null;           // a drag in progress
let lastOpen = [];         // the rooms on screen at the last drawing, to animate new ones
let idleTimer = 0;
let handRun = null;

const T = () => TEXT[settings.lang];
const word = (id) => data.byId.get(id)?.word?.[settings.lang] || '';
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const roomOf = (id) => data.roomById.get(id);
const playerOf = (id) => data.players.find((p) => p.id === id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function applySettings() {
  voice.on = settings.voice;
  voice.lang = settings.lang;
  sound.on = settings.sound;
  refreshVoices();
  document.documentElement.lang = settings.lang;
  document.title = T().title;
  $('t-title').textContent = T().title;
  $('t-tagline').textContent = T().tagline;
  for (const id of ['lock', 'lock-start']) {
    $(id).innerHTML = `${UI.grownups}${id === 'lock-start' ? `<span>${T().grownups}</span>` : ''}`;
    $(id).setAttribute('aria-label', T().grownups);
  }
  store.set(KEY_SETTINGS, settings);
}

function persist() { if (st) store.set(KEY_MUSEUM, save(st)); }

// ── The first screen ─────────────────────────────────────────────────────────────────────
function drawStart() {
  const icon = (name, x, y, s) => ICONS[name].replace('<svg ', `<svg x="${x}" y="${y}" width="${s}" height="${s}" `);
  $('start-art').innerHTML = `<svg viewBox="0 0 560 300" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <ellipse cx="280" cy="286" rx="250" ry="12" fill="#e8cfa6"/>
    <path d="M60 110 L280 18 L500 110 Z" fill="#c0463f"/><path d="M98 102 L280 34 L462 102 Z" fill="#e8665c"/>
    <rect x="70" y="108" width="420" height="22" rx="8" fill="#f6dcae"/>
    <rect x="80" y="128" width="400" height="150" rx="10" fill="#fff3dc"/>
    ${[100, 180, 340, 420].map((x) => `<rect x="${x}" y="134" width="40" height="140" rx="12" fill="#f3e2bf"/>`).join('')}
    <circle cx="120" cy="190" r="34" fill="#fff"/><circle cx="200" cy="190" r="34" fill="#fff"/>
    <circle cx="360" cy="190" r="34" fill="#fff"/><circle cx="440" cy="190" r="34" fill="#fff"/>
    ${icon('animals', 92, 162, 56)}${icon('birds', 172, 162, 56)}${icon('flowers', 332, 162, 56)}${icon('sea', 412, 162, 56)}
    <path d="M244 278 V200 a36 36 0 0 1 72 0 V278 Z" fill="#8f5a2e"/><circle cx="302" cy="242" r="5" fill="#f4d37b"/>
    ${icon('faces', 252, 44, 56)}
    <rect x="70" y="272" width="420" height="12" rx="6" fill="#e9cf9f"/>
  </svg>`;
  $('play-icon').innerHTML = UI.play;
  $('play').setAttribute('aria-label', T().title);
  const who = $('who');
  who.innerHTML = '';
  const playing = st ? st.players : ['fox'];
  for (const p of data.players) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'token-btn';
    b.dataset.player = p.id;
    b.style.setProperty('--tc', p.colour);
    b.setAttribute('aria-pressed', String(playing.includes(p.id)));
    b.setAttribute('aria-label', p.name[settings.lang]);
    b.innerHTML = TOKENS[p.id];
    b.addEventListener('click', () => {
      unlock();
      const on = b.getAttribute('aria-pressed') !== 'true';
      const now = [...who.querySelectorAll('.token-btn')].filter((x) => (x === b ? on : x.getAttribute('aria-pressed') === 'true')).map((x) => x.dataset.player);
      if (!now.length) { b.classList.add('wobble'); setTimeout(() => b.classList.remove('wobble'), 600); return; }
      b.setAttribute('aria-pressed', String(on));
      play(on ? 'open' : 'pick');
      if (on) say(cap(p.name[settings.lang]) + '!', { chirp: false });
      choosePlayers(now);
    });
    who.appendChild(b);
  }
}

function choosePlayers(list) {
  const order = data.players.map((p) => p.id).filter((id) => list.includes(id));
  if (st && order.join() !== st.players.join()) { setPlayers(st, order); persist(); }
}

// ── Drawing the museum ───────────────────────────────────────────────────────────────────
function frameHTML(id, wall, roomId, just) {
  if (!id) return `<div class="frame empty"><div class="mat"><div class="ghost">${ICONS[roomId] || ''}</div></div></div>`;
  return `<div class="frame${just ? ' just' : ''}" data-id="${id}"><div class="mat"><img src="${imageUrl(id)}" alt="${word(id)}" draggable="false"></div></div>`;
}

function roomEl(o, i, { justId, story } = {}) {
  const r = roomOf(o.room);
  const el = document.createElement('div');
  el.className = r.hue ? 'room hue' : 'room';
  el.dataset.i = i;
  el.dataset.room = o.room;
  el.style.setProperty('--wall', r.colour);
  el.setAttribute('aria-label', r.name[settings.lang]);
  const frames = [];
  for (let k = 0; k < st.slots; k++) frames.push(frameHTML(o.works[k], r.colour, o.room, o.works[k] && o.works[k] === justId));
  el.innerHTML = `<div class="sign">${ICONS[o.room] || ''}</div><div class="frames">${frames.join('')}</div>`;
  if (!story) el.addEventListener('click', () => onRoomTap(i));
  return el;
}

function layoutCols(n) {
  const wide = innerWidth > innerHeight * 1.05;
  return wide ? n : n <= 2 ? 1 : 2;
}

function render({ justId = null } = {}) {
  const rooms = $('rooms');
  const n = st.open.length;
  const cols = layoutCols(n);
  rooms.style.setProperty('--cols', cols);
  rooms.innerHTML = '';
  st.open.forEach((o, i) => {
    const el = roomEl(o, i, { justId });
    if (lastOpen[i] !== o.room) el.classList.add('enter');
    if (cols === 2 && n === 3 && i === 2) el.style.gridColumn = 'span 2';
    rooms.appendChild(el);
  });
  lastOpen = st.open.map((o) => o.room);
  drawBasket();
  drawHall();
  drawTurn(false);
}

function drawBasket(fresh = []) {
  const b = $('basket');
  const had = new Set([...b.querySelectorAll('.work')].map((x) => x.dataset.id));
  b.innerHTML = '';
  for (const id of st.basket) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = `work${had.has(id) && !fresh.includes(id) ? '' : ' enter'}${picked === id ? ' picked' : ''}`;
    el.dataset.id = id;
    el.setAttribute('aria-label', word(id));
    el.innerHTML = `<div class="mat"><img src="${imageUrl(id)}" alt="" draggable="false"></div>`;
    el.addEventListener('pointerdown', onWorkDown);
    b.appendChild(el);
  }
  const p = playerOf(st.players[st.turn]);
  b.style.setProperty('--tc', st.players.length > 1 ? p.colour : '#7a4a24');
}

function drawHall() {
  const hall = $('hall');
  hall.innerHTML = st.hall.map((h) => {
    const r = roomOf(h.room);
    return `<div class="sticker" style="--sc:${r.colour}" data-room="${h.room}">${ICONS[h.room] || ''}<span class="mini-star">${UI.star}</span></div>`;
  }).join('');
  hall.scrollLeft = hall.scrollWidth;
  const stars = $('stars');
  const n = st.stars;
  stars.setAttribute('aria-label', String(n));
  stars.dataset.count = n;
  if (n <= 5) stars.innerHTML = Array.from({ length: n }, () => `<span class="star">${UI.star}</span>`).join('');
  else stars.innerHTML = `<span class="more">${UI.star}<b>${n}</b></span>`;
}

function drawTurn(arrive) {
  const t = $('turn');
  if (st.players.length < 2) { t.innerHTML = ''; return; }
  const p = playerOf(st.players[st.turn]);
  t.innerHTML = `<div class="token${arrive ? ' arrive' : ''}" style="--tc:${p.colour}" data-player="${p.id}" aria-label="${p.name[settings.lang]}">${TOKENS[p.id]}</div>`;
  $('basket').style.setProperty('--tc', p.colour);
}

function announceTurn() {
  if (st.players.length < 2) return;
  const p = playerOf(st.players[st.turn]);
  // The animal whose turn it is comes to the middle of the screen, big, then goes to the basket.
  document.querySelector('.turn-moment')?.remove();
  const m = document.createElement('div');
  m.className = 'turn-moment';
  m.dataset.player = p.id;
  m.innerHTML = `<div class="token" style="--tc:${p.colour}">${TOKENS[p.id]}</div>`;
  document.body.appendChild(m);
  setTimeout(() => { m.remove(); drawTurn(true); }, 1600);
  play('turn');
  say(p.turn[settings.lang]);
}

// ── Touch ────────────────────────────────────────────────────────────────────────────────
function glow(id) {
  for (const el of document.querySelectorAll('#rooms .room')) el.classList.remove('glow', 'over');
  if (!id || !settings.hints) return;
  for (const i of roomsFor(data, st, id)) document.querySelector(`#rooms .room[data-i="${i}"]`)?.classList.add('glow');
}

function pick(id) {
  picked = id;
  for (const el of document.querySelectorAll('#basket .work')) el.classList.toggle('picked', el.dataset.id === id);
  glow(id);
  if (id) { play('pick'); say(`${cap(word(id))}!`); }
}

function onWorkDown(e) {
  if (busy) return;
  poke();
  unlock();
  const el = e.currentTarget;
  const id = el.dataset.id;
  el.setPointerCapture?.(e.pointerId);
  drag = { id, el, x0: e.clientX, y0: e.clientY, moved: false, ghost: null, pointerId: e.pointerId };
  el.addEventListener('pointermove', onWorkMove);
  el.addEventListener('pointerup', onWorkUp);
  el.addEventListener('pointercancel', onWorkCancel);
}

function roomAt(x, y) {
  const el = document.elementsFromPoint(x, y).find((n) => n.classList?.contains('room') && n.closest('#rooms'));
  return el ? Number(el.dataset.i) : -1;
}

function onWorkMove(e) {
  if (!drag) return;
  const dx = e.clientX - drag.x0;
  const dy = e.clientY - drag.y0;
  if (!drag.moved && Math.hypot(dx, dy) < 12) return;
  if (!drag.moved) {
    drag.moved = true;
    if (picked !== drag.id) pick(drag.id);
    const r = drag.el.getBoundingClientRect();
    const g = drag.el.cloneNode(true);
    g.classList.remove('picked', 'enter');
    g.classList.add('drag-ghost');
    g.style.width = `${r.width}px`;
    g.style.height = `${r.height}px`;
    document.body.appendChild(g);
    drag.ghost = g;
    drag.el.classList.add('dragging');
  }
  drag.ghost.style.left = `${e.clientX}px`;
  drag.ghost.style.top = `${e.clientY}px`;
  const i = roomAt(e.clientX, e.clientY);
  for (const el of document.querySelectorAll('#rooms .room')) el.classList.toggle('over', Number(el.dataset.i) === i);
}

function endDrag() {
  if (!drag) return;
  drag.el.removeEventListener('pointermove', onWorkMove);
  drag.el.removeEventListener('pointerup', onWorkUp);
  drag.el.removeEventListener('pointercancel', onWorkCancel);
}

function onWorkCancel() {
  if (!drag) return;
  endDrag();
  drag.ghost?.remove();
  drag.el.classList.remove('dragging');
  drag = null;
}

function onWorkUp(e) {
  if (!drag) return;
  endDrag();
  const d = drag;
  drag = null;
  if (!d.moved) {
    // A tap: lift it (and name it), or put it down if it was already lifted.
    pick(picked === d.id ? null : d.id);
    return;
  }
  const i = roomAt(e.clientX, e.clientY);
  const from = d.ghost.getBoundingClientRect();
  d.ghost.remove();
  d.el.classList.remove('dragging');
  if (i < 0) { flyBack(d.id, from); return; }
  attempt(d.id, i, from);
}

function onRoomTap(i) {
  if (busy) return;
  poke();
  unlock();
  if (!picked) {
    // Nothing in hand: the basket wiggles to say "take one from here".
    play('hint');
    for (const el of document.querySelectorAll('#basket .work')) { el.classList.remove('wobble'); void el.offsetWidth; el.classList.add('wobble'); }
    return;
  }
  const el = document.querySelector(`#basket .work[data-id="${picked}"]`);
  attempt(picked, i, el ? el.getBoundingClientRect() : null);
}

/** A flying copy of a work, from a rectangle to another; resolves when it lands. */
function fly(id, from, to, ms = 450) {
  return new Promise((resolve) => {
    if (!from || !to) { resolve(); return; }
    const f = document.createElement('div');
    f.className = 'work flyer';
    f.innerHTML = `<div class="mat"><img src="${imageUrl(id)}" alt=""></div>`;
    Object.assign(f.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px`, maxWidth: 'none', transition: `transform ${ms}ms cubic-bezier(.5,0,.3,1)` });
    $('fly-layer').appendChild(f);
    const sx = to.width / from.width;
    const sy = to.height / from.height;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      f.style.transformOrigin = '0 0';
      f.style.transform = `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${sx}, ${sy})`;
    }));
    setTimeout(() => { f.remove(); resolve(); }, ms + 30);
  });
}

async function flyBack(id, from) {
  const el = document.querySelector(`#basket .work[data-id="${id}"]`);
  busy = true;
  await fly(id, from, el?.getBoundingClientRect(), 350);
  busy = false;
  el?.classList.add('wobble');
  setTimeout(() => el?.classList.remove('wobble'), 650);
}

async function attempt(id, i, from) {
  if (busy) return;
  const target = document.querySelector(`#rooms .room[data-i="${i}"] .frame.empty`);
  const fitsHere = fits(data, st, id, i);
  const res = place(data, st, id, i);
  if (res.back) {
    // Not this room: the work floats home, and the rooms it belongs in wave.
    play('back');
    await flyBack(id, from);
    // Whatever the settings, a miss shows the way: the rooms it belongs in light up and wave.
    for (const j of roomsFor(data, st, id)) {
      const r = document.querySelector(`#rooms .room[data-i="${j}"]`);
      r?.classList.remove('show-me'); void r?.offsetWidth; r?.classList.add('show-me');
      setTimeout(() => r?.classList.remove('show-me'), 1700);
    }
    return;
  }
  if (!res.placed) { flyBack(id, from); return; }
  busy = true;
  picked = null;
  glow(null);
  play(fitsHere ? 'place' : 'pick');
  await fly(id, from, target?.getBoundingClientRect());
  persist();
  if (res.full) {
    // Show the finished room, full, while its story plays; the new room appears after.
    const fullRoom = { room: res.full.room, works: res.full.works };
    drawFrameInPlace(i, fullRoom);
    await sleep(350);
    await story(fullRoom);
    render();
    if (res.opened.length) play('open');
  } else {
    render({ justId: id });
  }
  busy = false;
  if (st.players.length > 1) { await sleep(300); announceTurn(); }
  poke();
}

function drawFrameInPlace(i, o) {
  const old = document.querySelector(`#rooms .room[data-i="${i}"]`);
  if (!old) return;
  const el = roomEl(o, i, { justId: o.works[o.works.length - 1], story: true });
  old.replaceWith(el);
}

// ── A finished room's little story ───────────────────────────────────────────────────────
const STORY_BITS = {
  wake: [['zzz', 'rise', 4], ['heart', 'rise', 6]],
  fly: [['bird', 'across', 5], ['note', 'rise', 3]],
  gallop: [['puff', 'rise', 6]],
  puff: [['puff', 'rise', 5], ['sparkle', 'rise', 6]],
  waves: [['bubble', 'rise', 8]],
  bloom: [['petal', 'fall', 8], ['butterfly', 'across', 3]],
  bounce: [['sparkle', 'rise', 6], ['heart', 'rise', 3]],
  notes: [['note', 'rise', 9]],
  smile: [['heart', 'rise', 8]],
  colour: [['sparkle', 'rise', 8]],
};

async function story(o) {
  const r = roomOf(o.room);
  const box = $('story');
  const calm = settings.motion === 'calm';
  box.className = `story s-${r.story}${calm ? ' calm' : ''}`;
  box.dataset.room = o.room;
  box.innerHTML = '<div class="stage"></div>';
  const stage = box.firstChild;
  const el = roomEl(o, 0, { story: true });
  stage.appendChild(el);
  const fx = document.createElement('div');
  fx.className = 'fx';
  if (!calm) {
    if (r.story === 'waves') fx.innerHTML += `<div class="waves">${BITS.wave}</div><div class="waves two">${BITS.wave}</div>`;
    if (r.story === 'colour') fx.innerHTML += '<div class="wash"></div>';
    let k = 0;
    for (const [bit, how, n] of STORY_BITS[r.story] || []) {
      for (let j = 0; j < n; j++, k++) {
        const b = document.createElement('div');
        b.className = `bit ${how}`;
        b.innerHTML = BITS[bit];
        const left = how === 'across' ? -10 : 6 + ((k * 37) % 84);
        const top = how === 'rise' ? 70 + ((k * 13) % 20) : how === 'fall' ? -10 : 20 + ((k * 23) % 50);
        Object.assign(b.style, { left: `${left}%`, top: `${top}%`, animationDelay: `${0.5 + (k % 6) * 0.35}s` });
        if (bit === 'sparkle' && r.hue) b.style.filter = `drop-shadow(0 0 0 ${r.colour})`;
        fx.appendChild(b);
      }
    }
  }
  el.appendChild(fx);
  const star = document.createElement('div');
  star.className = 'big-star';
  star.innerHTML = UI.star;
  stage.appendChild(star);
  box.hidden = false;
  tune(r.story);
  say(r.tale[settings.lang], { chirp: false });
  let skip = null;
  const skipped = new Promise((res) => { skip = res; });
  const allowSkip = setTimeout(() => box.addEventListener('pointerdown', skip, { once: true }), 1200);
  await Promise.race([sleep(calm ? 1600 : 4200), skipped]);
  clearTimeout(allowSkip);
  star.classList.add('show');
  play('star');
  await sleep(900);
  // The star flies to the stars in the corner: everyone's.
  const from = star.getBoundingClientRect();
  const to = $('stars').getBoundingClientRect();
  const f = document.createElement('div');
  f.className = 'star-fly';
  f.innerHTML = UI.star;
  Object.assign(f.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
  document.body.appendChild(f);
  star.style.visibility = 'hidden';
  box.hidden = true;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    f.style.transformOrigin = '0 0';
    f.style.transform = `translate(${to.right - 30 - from.left}px, ${to.top - from.top}px) scale(${34 / from.width})`;
  }));
  await sleep(850);
  f.remove();
  box.innerHTML = '';
}

// ── The hand that shows how ──────────────────────────────────────────────────────────────
function poke() {
  clearTimeout(idleTimer);
  stopHand();
  if (settings.hand && !$('game').hidden) idleTimer = setTimeout(() => showHand(), 14000);
}

function stopHand() {
  if (handRun) { handRun.cancelled = true; handRun = null; }
  $('hand').hidden = true;
  for (const el of document.querySelectorAll('#rooms .room.glow')) if (!picked) el.classList.remove('glow');
}

async function showHand(times = 2) {
  if (!settings.hand || busy || !$('parent').hidden || !$('gate').hidden || $('game').hidden) return;
  const id = st.basket.find((b) => roomsFor(data, st, b).length);
  if (!id) return;
  const run = { cancelled: false };
  handRun = run;
  const hand = $('hand');
  hand.innerHTML = UI.hand;
  for (let k = 0; k < times && !run.cancelled; k++) {
    const card = document.querySelector(`#basket .work[data-id="${id}"]`);
    const i = roomsFor(data, st, id)[0];
    const room = document.querySelector(`#rooms .room[data-i="${i}"]`);
    if (!card || !room) break;
    const a = card.getBoundingClientRect();
    const b = room.getBoundingClientRect();
    const ax = a.left + a.width / 2 - 20;
    const ay = a.top + a.height / 2 - 10;
    const bx = b.left + b.width / 2 - 20;
    const by = b.top + b.height / 2 - 10;
    hand.hidden = false;
    card.classList.add('picked');
    room.classList.add('glow');
    const anim = hand.animate([
      { transform: `translate(${ax}px, ${ay + 40}px) scale(1)`, opacity: 0 },
      { transform: `translate(${ax}px, ${ay}px) scale(1)`, opacity: 1, offset: 0.15 },
      { transform: `translate(${ax}px, ${ay}px) scale(.85)`, opacity: 1, offset: 0.25 },
      { transform: `translate(${bx}px, ${by}px) scale(.85)`, opacity: 1, offset: 0.75 },
      { transform: `translate(${bx}px, ${by}px) scale(1)`, opacity: 0 },
    ], { duration: 2200, easing: 'ease-in-out' });
    await new Promise((res) => { anim.onfinish = res; anim.oncancel = res; const t = setInterval(() => { if (run.cancelled) { anim.cancel(); clearInterval(t); } }, 100); anim.finished.then(() => clearInterval(t), () => clearInterval(t)); });
    if (picked !== id) card.classList.remove('picked');
    if (!picked) room.classList.remove('glow');
    await sleep(300);
  }
  hand.hidden = true;
  if (handRun === run) handRun = null;
}

// ── Grown-ups ────────────────────────────────────────────────────────────────────────────
const ctx = {
  get data() { return data; },
  get st() { return st; },
  settings,
  T,
  change(key, value) {
    settings[key] = value;
    applySettings();
    if (key === 'rooms' || key === 'help') { setOptions(data, st, { rooms: settings.rooms, help: settings.help }); persist(); render(); }
    if (key === 'lang') drawStart();
  },
  players(list) { choosePlayers(list); drawStart(); render(); },
  reset() {
    st = newMuseum(data, { seed: freshSeed(), players: st.players, rooms: settings.rooms, help: settings.help });
    lastOpen = [];
    persist();
    render();
  },
  closed() { poke(); },
};

function grownUps() {
  hush();
  stopHand();
  openGate(ctx, () => openParent(ctx));
}

// ── Starting ─────────────────────────────────────────────────────────────────────────────
async function start() {
  const [worksDoc, roomsDoc] = await Promise.all([
    fetch('data/works.json').then((r) => r.json()),
    fetch('game/rooms.json').then((r) => r.json()),
  ]);
  data = prepare(worksDoc, roomsDoc);
  const saved = params.has('fresh') ? null : store.get(KEY_MUSEUM);
  try { st = saved && saved.v === 1 ? load(data, saved) : null; } catch { st = null; }
  if (!st) {
    st = newMuseum(data, { seed: params.get('seed') || freshSeed(), players: ['fox'], rooms: settings.rooms, help: settings.help });
    persist();
  }
  settings.rooms = st.options.rooms;
  settings.help = st.options.help;
  applySettings();
  drawStart();
  $('lock').addEventListener('click', grownUps);
  $('lock-start').addEventListener('click', grownUps);
  $('t-loading').textContent = T().loading;
  await loadImages((done, total) => $('play').style.setProperty('--p', Math.round((done / total) * 100)));
  $('t-loading').textContent = '';
  $('play').disabled = false;
  $('play').addEventListener('click', () => {
    unlock();
    play('open');
    $('start').hidden = true;
    $('game').hidden = false;
    render();
    if (st.players.length > 1) announceTurn();
    if (settings.hand) setTimeout(() => showHand(), 900);
    poke();
  });
  addEventListener('resize', () => { if (!$('game').hidden && !busy) render(); });
  document.addEventListener('pointerdown', () => { if (handRun) stopHand(); }, true);
  window.__kids.ready = true;
}

// A hook for the tests (and the curious): the state, and the same moves a finger makes.
window.__kids = {
  ready: false,
  get data() { return data; },
  get st() { return st; },
  settings,
  said: voice.said,
  played: sound.played,
  roomsFor: (id) => roomsFor(data, st, id),
  attempt: (id, i) => attempt(id, i, document.querySelector(`#basket .work[data-id="${id}"]`)?.getBoundingClientRect()),
  get busy() { return busy; },
  closeParent,
};

start().catch((err) => {
  console.error(err);
  $('t-loading').textContent = String(err.message || err);
});
