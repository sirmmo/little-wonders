// The grown-ups' corner, behind a gate a pre-reader cannot pass: three numbers asked for in words
// ("tap seven, two, then five") on a shuffled keypad. Inside: the settings (every feature can be
// switched), the real record of every work in the museum with its links (the only links that
// leave the game), a picture of the museum to save or print, and what the game is.
import { ICONS, TOKENS, UI } from './art.js';
import { imageUrl } from './assets.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const REPO = 'https://github.com/sirmmo/little-wonders';

let gateAnswer = [];
let gateGot = [];

function newQuestion(ctx) {
  const T = ctx.T();
  // Three different numbers, in words: 1 in 504 for random taps, and no way in without reading.
  const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5);
  gateAnswer = pool.slice(0, 3);
  gateGot = [];
  $('gate-ask').textContent = T.gateAsk(...gateAnswer.map((n) => T.numbers[n]));
  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5);
  $('pad').innerHTML = digits.map((d) => `<button type="button" data-d="${d}">${d}</button>`).join('');
}

export function openGate(ctx, onPass) {
  const T = ctx.T();
  $('gate-title').textContent = T.gateTitle;
  $('gate-msg').textContent = '';
  $('gate-back').innerHTML = UI.back;
  $('gate-back').setAttribute('aria-label', T.close);
  newQuestion(ctx);
  $('gate').hidden = false;
  $('pad').onclick = (e) => {
    const d = Number(e.target?.dataset?.d);
    if (!d) return;
    gateGot.push(d);
    if (gateGot[gateGot.length - 1] !== gateAnswer[gateGot.length - 1]) {
      $('gate-msg').textContent = T.gateWrong;
      newQuestion(ctx);
      return;
    }
    if (gateGot.length === gateAnswer.length) { $('gate').hidden = true; onPass(); }
  };
  $('gate-back').onclick = () => { $('gate').hidden = true; ctx.closed(); };
}

let tab = 'settings';

export function openParent(ctx, which) {
  if (which) tab = which;
  $('parent').hidden = false;
  draw(ctx);
}

export function closeParent() { $('parent').hidden = true; }

function draw(ctx) {
  const T = ctx.T();
  const card = $('parent-card');
  card.innerHTML = `
    <div class="parent-head"><h2 id="parent-title">${esc(T.grownups)}</h2><button type="button" class="parent-close" id="parent-close">${esc(T.close)}</button></div>
    <div class="tabs" role="tablist">${Object.entries(T.tabs).map(([k, v]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${k === tab}">${esc(v)}</button>`).join('')}</div>
    <div class="parent-body" id="parent-body"></div>`;
  $('parent-close').onclick = () => { closeParent(); ctx.closed(); };
  card.querySelector('.tabs').onclick = (e) => { const k = e.target?.dataset?.tab; if (k) { tab = k; draw(ctx); } };
  const body = $('parent-body');
  if (tab === 'settings') settingsTab(ctx, body);
  else if (tab === 'works') worksTab(ctx, body);
  else if (tab === 'picture') pictureTab(ctx, body);
  else aboutTab(ctx, body);
}

function choice(name, options, value, onPick) {
  const wrap = document.createElement('div');
  wrap.className = 'choice';
  wrap.dataset.setting = name;
  for (const [v, label] of options) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.dataset.value = String(v);
    b.setAttribute('aria-pressed', String(v === value));
    b.onclick = () => onPick(v);
    wrap.appendChild(b);
  }
  return wrap;
}

function settingsTab(ctx, body) {
  const T = ctx.T();
  const S = T.settings;
  const s = ctx.settings;
  const onOff = [[true, S.on], [false, S.off]];
  const rows = [
    ['voice', S.voice, `${S.voiceHelp}${navigator && globalThis.speechSynthesis && !(globalThis.speechSynthesis.getVoices() || []).some((v) => v.localService && v.lang.toLowerCase().startsWith(s.lang)) ? ` ${S.voiceNone}` : ''}`, onOff],
    ['sound', S.sound, S.soundHelp, onOff],
    ['lang', S.lang, S.langHelp, [['en', 'English'], ['it', 'Italiano']]],
    ['rooms', S.rooms, S.roomsHelp, [[2, '2'], [3, '3'], [4, '4']]],
    ['players', S.players, S.playersHelp, null],
    ['help', S.help, S.helpHelp, onOff],
    ['hints', S.hints, S.hintsHelp, onOff],
    ['hand', S.hand, S.handHelp, onOff],
    ['motion', S.motion, S.motionHelp, [['full', S.full], ['calm', S.calm]]],
  ];
  for (const [key, name, help, opts] of rows) {
    const row = document.createElement('div');
    row.className = 'setting';
    row.innerHTML = `<span class="name">${esc(name)}</span>`;
    if (opts) {
      row.appendChild(choice(key, opts, s[key], (v) => { ctx.change(key, v); draw(ctx); }));
    } else {
      const pp = document.createElement('div');
      pp.className = 'pick-players';
      pp.dataset.setting = 'players';
      for (const p of ctx.data.players) {
        const b = document.createElement('button');
        b.type = 'button';
        b.style.setProperty('--tc', p.colour);
        b.dataset.player = p.id;
        b.setAttribute('aria-pressed', String(ctx.st.players.includes(p.id)));
        b.setAttribute('aria-label', p.name[s.lang]);
        b.innerHTML = TOKENS[p.id];
        b.onclick = () => {
          const now = ctx.data.players.map((x) => x.id).filter((id) => (id === p.id ? !ctx.st.players.includes(id) : ctx.st.players.includes(id)));
          if (!now.length) return;
          ctx.players(now);
          draw(ctx);
        };
        pp.appendChild(b);
      }
      row.appendChild(pp);
    }
    const h = document.createElement('div');
    h.className = 'help';
    h.textContent = help;
    row.appendChild(h);
    body.appendChild(row);
  }
  const reset = document.createElement('button');
  reset.type = 'button';
  reset.className = 'danger';
  reset.id = 'reset';
  reset.textContent = S.reset;
  reset.onclick = () => {
    const c = document.createElement('div');
    c.className = 'confirm';
    c.innerHTML = `<div>${esc(S.resetAsk)}</div><button type="button" class="btn" id="reset-yes">${esc(S.resetYes)}</button><button type="button" class="btn alt" id="reset-no">${esc(S.resetNo)}</button>`;
    reset.after(c);
    reset.disabled = true;
    $('reset-yes').onclick = () => { ctx.reset(); draw(ctx); };
    $('reset-no').onclick = () => draw(ctx);
  };
  body.appendChild(reset);
}

function workCard(ctx, id) {
  const T = ctx.T().works;
  const w = ctx.data.byId.get(id);
  const links = [`<a href="${esc(w.source_url)}" target="_blank" rel="noopener noreferrer">${esc(T.see)} ↗</a>`];
  if (w.qid) links.push(`<a href="https://www.wikidata.org/wiki/${esc(w.qid)}" target="_blank" rel="noopener noreferrer">${esc(T.wikidata)} ↗</a>`);
  return `<div class="about-card" data-id="${esc(id)}"><img src="${imageUrl(id)}" alt="">
    <div><div class="t">${esc(w.title)}</div>
    <div class="m">${esc(w.maker)}${w.date ? `, ${esc(w.date)}` : ''}</div>
    <div class="m">${esc(w.museum)}${w.accession ? ` · ${esc(w.accession)}` : ''}</div>
    <div class="m">${esc(T.licence)}: ${esc(w.image_licence)}</div>
    <div>${links.join(' · ')}</div></div></div>`;
}

function worksTab(ctx, body) {
  const T = ctx.T().works;
  const placed = [...ctx.st.hall.flatMap((h) => h.works), ...ctx.st.open.flatMap((o) => o.works)].reverse();
  body.innerHTML = `<p>${esc(T.intro)}</p>
    <h3>${esc(T.inMuseum)}</h3>${placed.length ? `<div class="cards">${placed.map((id) => workCard(ctx, id)).join('')}</div>` : `<p>${esc(T.empty)}</p>`}
    <h3>${esc(T.inBasket)}</h3><div class="cards">${ctx.st.basket.map((id) => workCard(ctx, id)).join('')}</div>`;
}

// ── The museum's picture ─────────────────────────────────────────────────────────────────
const loadImg = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
const svgImg = (markup) => loadImg(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`);

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** Draws the museum (finished rooms first, then the open ones) on a canvas; resolves to it. */
export async function museumPicture(ctx) {
  const T = ctx.T().picture;
  const st = ctx.st;
  const rooms = [...st.hall.map((h) => ({ ...h, done: true })), ...st.open.filter((o) => o.works.length).map((o) => ({ ...o, done: false }))];
  const cols = Math.min(4, Math.max(2, rooms.length));
  const tw = 360;
  const th = 410;
  const gap = 26;
  const W = cols * tw + (cols + 1) * gap;
  const rowsN = Math.max(1, Math.ceil(rooms.length / cols));
  const FONT = 'ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif';
  const inner = W - 2 * gap;
  const measure = document.createElement('canvas').getContext('2d');
  // The header, laid out before drawing so that nothing overlaps whatever the title's length,
  // the language or the number of players: the title (shrunk to the width if it must), the date
  // and stars in words, then a row with the stars on the left and the players' animals on the
  // right (as many stars as fit beside them; a number after them if there are more).
  let titleSize = 64;
  measure.font = `bold ${titleSize}px ${FONT}`;
  while (titleSize > 34 && measure.measureText(T.caption).width > inner) { titleSize -= 2; measure.font = `bold ${titleSize}px ${FONT}`; }
  const yTitle = 34;
  const yDate = yTitle + titleSize + 14;
  const yRow = yDate + 28 + 18;
  const tokenSize = 72;
  const tokensW = st.players.length * (tokenSize + 10) - 10;
  const rowH = tokenSize;
  const yRooms = yRow + rowH + 24;
  // The credit line, wrapped to the width.
  measure.font = `20px ${FONT}`;
  const creditLines = [];
  let line = '';
  for (const word of T.credit.split(' ')) {
    const tryLine = line ? `${line} ${word}` : word;
    if (measure.measureText(tryLine).width > inner && line) { creditLines.push(line); line = word; } else line = tryLine;
  }
  if (line) creditLines.push(line);
  const H = yRooms + rowsN * (th + gap) + 20 + creditLines.length * 28 + 24;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#fffaf0');
  grad.addColorStop(1, '#fde7c8');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  g.textBaseline = 'top';
  g.fillStyle = '#a3343a';
  g.font = `bold ${titleSize}px ${FONT}`;
  g.fillText(T.caption, gap, yTitle);
  g.fillStyle = '#6d5442';
  g.font = `28px ${FONT}`;
  const date = new Date().toLocaleDateString(ctx.settings.lang === 'it' ? 'it-IT' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  g.fillText(`${date} · ${T.stars(st.stars)}`, gap, yDate, inner);
  let x = W - gap - tokenSize;
  for (const p of st.players.slice().reverse()) {
    const im = await svgImg(TOKENS[p]);
    if (im) g.drawImage(im, x, yRow, tokenSize, tokenSize);
    x -= tokenSize + 10;
  }
  const star = await svgImg(UI.star);
  const starRoom = inner - tokensW - 30;
  const fit = Math.max(1, Math.floor((starRoom - 60) / 46));
  const shown = Math.min(st.stars, fit);
  for (let k = 0; k < shown; k++) if (star) g.drawImage(star, gap + k * 46, yRow + (rowH - 40) / 2, 40, 40);
  if (st.stars > shown) {
    g.fillStyle = '#6d5442';
    g.font = `bold 26px ${FONT}`;
    g.fillText(`+${st.stars - shown}`, gap + shown * 46 + 4, yRow + (rowH - 26) / 2);
  }
  // For the tests: the boxes drawn in the header, to check that none overlaps another.
  g.font = `bold ${titleSize}px ${FONT}`;
  const boxes = {
    title: [gap, yTitle, gap + g.measureText(T.caption).width, yTitle + titleSize],
    date: [gap, yDate, W - gap, yDate + 28],
    stars: [gap, yRow, gap + shown * 46 + (st.stars > shown ? 60 : 0), yRow + rowH],
    tokens: [x + tokenSize + 10, yRow, W - gap, yRow + rowH],
  };
  if (window.__kids) window.__kids.pictureLayout = { W, boxes };
  for (let n = 0; n < rooms.length; n++) {
    const o = rooms[n];
    const r = ctx.data.roomById.get(o.room);
    const rx = gap + (n % cols) * (tw + gap);
    const ry = yRooms + Math.floor(n / cols) * (th + gap);
    g.fillStyle = r.colour;
    roundRect(g, rx, ry, tw, th, 26);
    g.fill();
    g.fillStyle = '#fffaf2';
    roundRect(g, rx + 8, ry + 8, tw - 16, th - 16, 20);
    g.fill();
    g.fillStyle = r.colour + '33';
    roundRect(g, rx + 8, ry + 8, tw - 16, th - 16, 20);
    g.fill();
    const icon = await svgImg(ICONS[o.room]);
    g.fillStyle = '#fffaf2';
    g.beginPath(); g.arc(rx + tw / 2, ry + 52, 40, 0, Math.PI * 2); g.fill();
    if (icon) g.drawImage(icon, rx + tw / 2 - 32, ry + 20, 64, 64);
    if (o.done && star) g.drawImage(star, rx + tw - 66, ry + 14, 48, 48);
    const fw = (tw - 16 - 3 * 14) / 2;
    const fh = (th - 110 - 3 * 14) / 2;
    for (let k = 0; k < st.slots; k++) {
      const fx = rx + 8 + 14 + (k % 2) * (fw + 14);
      const fy = ry + 100 + 14 + Math.floor(k / 2) * (fh + 14);
      g.fillStyle = o.works[k] ? '#d9a93f' : r.colour + '44';
      roundRect(g, fx, fy, fw, fh, 14);
      g.fill();
      g.fillStyle = '#fff8ec';
      roundRect(g, fx + 7, fy + 7, fw - 14, fh - 14, 9);
      g.fill();
      const id = o.works[k];
      if (!id) continue;
      const im = await loadImg(imageUrl(id));
      if (!im) continue;
      const s = Math.min((fw - 24) / im.width, (fh - 24) / im.height);
      g.drawImage(im, fx + (fw - im.width * s) / 2, fy + (fh - im.height * s) / 2, im.width * s, im.height * s);
    }
  }
  g.fillStyle = '#6d5442';
  g.font = `20px ${FONT}`;
  creditLines.forEach((l, k) => g.fillText(l, gap, H - 24 - (creditLines.length - k) * 28));
  return c;
}

async function pictureTab(ctx, body) {
  const T = ctx.T().picture;
  body.innerHTML = `<p>${esc(T.intro)}</p><button type="button" class="btn" id="make-picture">${esc(T.make)}</button><div id="picture-out"></div>`;
  $('make-picture').onclick = async () => {
    const c = await museumPicture(ctx);
    const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
    const url = URL.createObjectURL(blob);
    const name = `${ctx.settings.lang === 'it' ? 'il-mio-museo' : 'my-museum'}-${new Date().toISOString().slice(0, 10)}.png`;
    $('picture-out').innerHTML = `<img class="picture-preview" id="picture-preview" src="${url}" alt="${esc(T.caption)}">
      <a class="btn" id="picture-download" href="${url}" download="${name}">${esc(T.download)}</a>
      <button type="button" class="btn alt" id="picture-print">${esc(T.print)}</button>`;
    $('picture-print').onclick = () => {
      $('print-area').innerHTML = `<img src="${url}" alt="">`;
      setTimeout(() => print(), 100);
    };
    window.__kids && (window.__kids.picture = { width: c.width, height: c.height, bytes: blob.size, name });
  };
}

function aboutTab(ctx, body) {
  const T = ctx.T();
  body.innerHTML = `${T.about.map((p) => `<p>${esc(p)}</p>`).join('')}
    <p>${esc(T.licence)}</p>
    <p><a href="${REPO}/blob/main/CURATION.md" target="_blank" rel="noopener noreferrer">${esc(T.curation)} ↗</a> ·
    <a href="${REPO}" target="_blank" rel="noopener noreferrer">${esc(T.source)} ↗</a> ·
    <a href="https://ingmmo.com/wunderkammer/" target="_blank" rel="noopener noreferrer">Wunderkammer ↗</a></p>
    <p>${esc(T.counts(ctx.data.works.length, ctx.data.rooms.length))}</p>`;
}
