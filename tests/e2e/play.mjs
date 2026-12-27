// A play-through in a real browser (Playwright's Chromium), on a tablet (1024×768, touch), a phone
// (390×844, touch) and a desktop (1440×900, mouse), in English and in Italian: choose a second
// player, play, fill two rooms (by dragging and by tap-tap), see each room's story and its star,
// see the turn pass, put a work in the wrong room and see it float back, pass the parent gate,
// read the works' cards, make the museum's picture. Along the way it checks that the child's
// screens have no words, that nothing but the game's own files is requested, that no link leaves
// the game outside the grown-ups' corner, that no class name looks like an advert, and that the
// page never prints "undefined", "NaN" or "[object …]". Screenshots go to tests/e2e/out/.
//
//   python3 -m http.server 18733 --bind 127.0.0.1        (in the repository, after tools/build.mjs)
//   docker run --rm --network host -v $PWD/tests/e2e:/w -w /w mcr.microsoft.com/playwright:v1.60.0-noble \
//     sh -c 'npm i --silent && BASE=http://127.0.0.1:18733/ node play.mjs'
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.env.BASE || 'http://127.0.0.1:18733/';
const OUT = new URL('./out/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const DEVICES = [
  { name: 'tablet', viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: false, touch: true },
  { name: 'phone', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, touch: true, deviceScaleFactor: 2 },
  { name: 'desktop', viewport: { width: 1440, height: 900 }, hasTouch: false, isMobile: false, touch: false },
];
const LANGS = (process.env.LANGS || 'en,it').split(',');
const only = process.env.DEVICE;
const failures = [];
const check = (ok, what) => { if (!ok) { failures.push(what); console.log(`  FAIL ${what}`); } else console.log(`  ok   ${what}`); };
const AD = /(^|[-_\s])(ad|ads|advert\w*|banner\w*|sponsor\w*)([-_\s]|$)/i;
const NUMBERS = {
  en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'],
  it: ['zero', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove'],
};

const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });

async function idle(page) {
  await page.waitForFunction(() => !window.__kids.busy && document.getElementById('story').hidden, null, { timeout: 20000 });
}

async function centre(page, sel) {
  const b = await page.locator(sel).first().boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

/** Puts a work in a room the way a finger does: by dragging, or by tapping the work then the room. */
async function move(page, dev, id, i, how) {
  const card = `#basket .work[data-id="${id}"]`;
  const room = `#rooms .room[data-i="${i}"]`;
  if (how === 'drag') {
    const a = await centre(page, card);
    const b = await centre(page, room);
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    for (let k = 1; k <= 8; k++) await page.mouse.move(a.x + ((b.x - a.x) * k) / 8, a.y + ((b.y - a.y) * k) / 8);
    await page.mouse.up();
  } else if (dev.touch) {
    await page.tap(card, { force: true });
    await page.waitForTimeout(150);
    await page.tap(room, { position: { x: 20, y: 20 }, force: true });
  } else {
    await page.click(card, { force: true });
    await page.waitForTimeout(150);
    await page.click(room, { position: { x: 20, y: 20 }, force: true });
  }
}

async function textProblems(page) {
  return page.evaluate(() => {
    const bad = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) if (/\[object |undefined|NaN|\{[a-z]+\}/.test(n.nodeValue)) bad.push(n.nodeValue.trim().slice(0, 60));
    return bad;
  });
}

async function run(dev, lang) {
  const tag = `${dev.name}-${lang}`;
  console.log(`\n${tag}`);
  const context = await browser.newContext({ viewport: dev.viewport, hasTouch: dev.hasTouch, isMobile: dev.isMobile, deviceScaleFactor: dev.deviceScaleFactor || 1, locale: lang === 'it' ? 'it-IT' : 'en-GB' });
  const page = await context.newPage();
  const errors = [];
  const foreign = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('request', (r) => { const u = r.url(); if (!u.startsWith(BASE) && !u.startsWith('blob:') && !u.startsWith('data:')) foreign.push(u); });
  page.on('popup', (p) => foreign.push(`popup ${p.url()}`));

  await page.goto(`${BASE}?fresh=1&seed=e2e-${tag}&lang=${lang}`);
  await page.waitForFunction(() => window.__kids?.ready, null, { timeout: 30000 });
  await page.screenshot({ path: `${OUT}${tag}-1-start.png` });
  const startWords = await page.evaluate(() => {
    const s = document.getElementById('start').cloneNode(true);
    s.querySelector('.grown-note')?.remove();
    return s.innerText.trim();
  });
  check(startWords === '', `${tag}: the first screen has no words for the child (outside the grown-ups' note)`);

  // A second player: the bear.
  await page.locator('.token-btn[data-player="bear"]').click();
  check(await page.locator('.token-btn[data-player="bear"]').getAttribute('aria-pressed') === 'true', `${tag}: tapping the bear adds a player`);
  check((await page.evaluate(() => window.__kids.st.players)).join() === 'fox,bear', `${tag}: two players, fox and bear`);

  await page.locator('#play').click({ force: true });
  await page.waitForSelector('#game:not([hidden])');
  await page.waitForTimeout(1600);
  await page.screenshot({ path: `${OUT}${tag}-2-game-hand.png` });
  check(await page.evaluate(() => !document.getElementById('hand').hidden), `${tag}: a hand shows how to play`);
  const gameWords = await page.evaluate(() => document.getElementById('game').innerText.trim());
  check(gameWords === '', `${tag}: the game screen has no words (found "${gameWords.slice(0, 40)}")`);
  check(await page.locator('#turn .token[data-player="fox"]').count() === 1, `${tag}: the fox's turn first`);
  await page.waitForTimeout(2600);

  // A wrong room: the work floats back, the turn stays.
  const wrong = await page.evaluate(() => {
    const k = window.__kids;
    for (const id of k.st.basket) for (let i = 0; i < k.st.open.length; i++) if (!k.roomsFor(id).includes(i) && !k.data.byId.get(id).rooms.includes(k.st.open[i].room)) return { id, i };
    return null;
  });
  if (wrong) {
    await move(page, dev, wrong.id, wrong.i, 'drag');
    await page.waitForTimeout(500);
    check(await page.locator('#rooms .room.show-me').count() >= 1, `${tag}: after a miss, the right room lights up`);
    await page.screenshot({ path: `${OUT}${tag}-3-floats-back.png` });
    await idle(page);
    const after = await page.evaluate(() => ({ basket: window.__kids.st.basket, turn: window.__kids.st.turn, played: window.__kids.played.slice(-4) }));
    check(after.basket.includes(wrong.id) && after.turn === 0 && after.played.includes('back'), `${tag}: a work in the wrong room floats back, the turn stays`);
  }

  // Fill two rooms. Alternate drag and tap-tap; check the turn passes and each room tells its story.
  let stories = 0;
  let turnsSeen = new Set();
  let shotPlaced = false;
  for (let step = 0; step < 12 && stories < 2; step++) {
    await idle(page);
    const next = await page.evaluate(() => {
      const k = window.__kids;
      // Fill the fullest room first, so that two rooms finish soon.
      const order = k.st.open.map((o, i) => ({ i, n: o.works.length })).sort((a, b) => b.n - a.n);
      for (const { i } of order) for (const id of k.st.basket) if (k.roomsFor(id).includes(i)) return { id, i, word: k.data.byId.get(id).word, turn: k.st.turn };
      return null;
    });
    if (!next) break;
    const before = await page.evaluate(() => window.__kids.st.stars);
    await move(page, dev, next.id, next.i, step % 2 ? 'tap' : 'drag');
    if (step === 0) {
      const moment = await page.waitForSelector('.turn-moment', { timeout: 4000 }).then(() => true, () => false);
      const seen = await page.evaluate(async () => { let max = 0; for (let k = 0; k < 12; k++) { const t = document.querySelector('.turn-moment .token'); if (t) max = Math.max(max, Number(getComputedStyle(t).opacity)); await new Promise((r) => setTimeout(r, 80)); } return max; });
      check(moment && seen > 0.9, `${tag}: the bear comes to the middle of the screen for its turn, plainly visible (opacity ${seen})`);
      await page.waitForTimeout(100);
      await page.screenshot({ path: `${OUT}${tag}-4b-turn-moment.png` });
    }
    const saidWord = await page.evaluate((w) => window.__kids.said.some((s) => s.toLowerCase().includes(w)), next.word[lang].toLowerCase());
    if (step < 2) check(saidWord, `${tag}: the voice names "${next.word[lang]}" when it is picked`);
    // The story, if the room is full now.
    const storyShown = await page.waitForSelector('#story:not([hidden])', { timeout: 1600 }).then(() => true, () => false);
    if (storyShown) {
      await page.waitForTimeout(stories ? 2000 : 1500);
      await page.screenshot({ path: `${OUT}${tag}-5-story-${stories + 1}.png` });
      await page.waitForSelector('#story .big-star.show', { timeout: 8000 });
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${OUT}${tag}-6-star-${stories + 1}.png` });
      stories++;
    }
    await idle(page);
    await page.waitForTimeout(1600);
    const now = await page.evaluate(() => ({ stars: window.__kids.st.stars, turn: window.__kids.st.turn, token: document.querySelector('#turn .token')?.dataset.player }));
    turnsSeen.add(now.token);
    if (step === 0) check(now.turn !== next.turn && now.token === 'bear', `${tag}: after the fox's move, "your turn, bear!"`);
    if (step === 0) check(await page.evaluate(() => window.__kids.said.some((t) => /bear|orso/i.test(t))), `${tag}: the bear's turn is announced`);
    if (storyShown) check(now.stars === before + 1, `${tag}: a finished room gives a star (${now.stars})`);
    if (!shotPlaced) { await page.screenshot({ path: `${OUT}${tag}-4-placed-turn.png` }); shotPlaced = true; }
  }
  check(stories === 2, `${tag}: two rooms filled, two stories`);
  check(turnsSeen.has('fox') && turnsSeen.has('bear'), `${tag}: the turn went to both players`);
  const said = await page.evaluate(() => window.__kids.said);
  check(said.some((s) => /bear|orso/i.test(s)), `${tag}: the voice says whose turn it is`);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}${tag}-7-two-stars.png` });
  check(await page.locator('#hall .sticker').count() === 2, `${tag}: two stickers in the hall`);
  check(await page.locator('#rooms .room').count() >= 3, `${tag}: more rooms open as rooms are finished`);

  // No link anywhere outside the grown-ups' corner.
  check(await page.evaluate(() => [...document.querySelectorAll('a[href]')].filter((a) => !a.closest('#parent')).length) === 0, `${tag}: no links outside the grown-ups' corner`);

  // The parent gate.
  await page.locator('#lock').click();
  await page.waitForSelector('#gate:not([hidden])');
  await page.screenshot({ path: `${OUT}${tag}-8-gate.png` });
  // A wrong answer first: a new question, still closed.
  const ask1 = await page.locator('#gate-ask').innerText();
  const words = NUMBERS[lang];
  const found = (text) => words.map((w, n) => ({ n, at: text.search(new RegExp(`\\b${w}\\b`)) })).filter((x) => x.n > 0 && x.at >= 0).sort((a, b) => a.at - b.at).map((x) => x.n);
  const [a1] = found(ask1);
  await page.locator(`#pad button[data-d="${a1 === 9 ? 1 : a1 + 1}"]`).click();
  check(await page.locator('#parent').isHidden(), `${tag}: a wrong number keeps the gate closed`);
  const ask = await page.locator('#gate-ask').innerText();
  const answer = found(ask);
  check(answer.length === 3, `${tag}: the gate asks for three numbers in words`);
  for (const d of answer) await page.locator(`#pad button[data-d="${d}"]`).click();
  await page.waitForSelector('#parent:not([hidden])');
  await page.screenshot({ path: `${OUT}${tag}-9-parent-settings.png` });
  check(true, `${tag}: the gate opens for "${ask}"`);

  await page.locator('.tabs button[data-tab="works"]').click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}${tag}-10-parent-works.png` });
  const links = await page.evaluate(() => [...document.querySelectorAll('#parent a[href^="http"]')].map((a) => ({ href: a.href, target: a.target, rel: a.rel })));
  check(links.length >= 8 && links.every((l) => l.target === '_blank' && /noopener/.test(l.rel) && /noreferrer/.test(l.rel)), `${tag}: the works' cards link to their museums (${links.length}), in a new tab, noopener noreferrer`);
  check((await page.locator('#parent .about-card').count()) >= 8, `${tag}: a card for every work in the museum`);

  await page.locator('.tabs button[data-tab="picture"]').click();
  await page.locator('#make-picture').click();
  await page.waitForFunction(() => window.__kids.picture, null, { timeout: 15000 });
  await page.waitForTimeout(400);
  const pic = await page.evaluate(() => window.__kids.picture);
  check(pic.width >= 700 && pic.bytes > 50000 && /\.png$/.test(pic.name), `${tag}: the museum's picture, a PNG of ${pic.width}×${pic.height} (${Math.round(pic.bytes / 1024)} kB)`);
  check(await page.locator('#picture-download[download]').count() === 1, `${tag}: the picture can be saved`);
  const lay = await page.evaluate(() => window.__kids.pictureLayout);
  const ov = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  const keys = Object.keys(lay.boxes);
  const clash = keys.flatMap((k, i) => keys.slice(i + 1).filter((j) => ov(lay.boxes[k], lay.boxes[j])).map((j) => `${k}×${j}`));
  check(!clash.length && keys.every((k) => lay.boxes[k][2] <= lay.W), `${tag}: nothing overlaps in the picture's header (${lay.W}px wide) ${clash.join(' ')}`);
  await page.screenshot({ path: `${OUT}${tag}-11-parent-picture.png` });
  if (dev.name === 'tablet') {
    const dataUrl = await page.evaluate(async () => { const b = await (await fetch(document.getElementById('picture-preview').src)).blob(); return new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); });
    writeFileSync(`${OUT}${tag}-museum-picture.png`, Buffer.from(dataUrl.split(',')[1], 'base64'));
  }

  // A setting: rooms on screen down to 2 (a started room stays), and the voice off.
  await page.locator('.tabs button[data-tab="settings"]').click();
  await page.locator('.choice[data-setting="voice"] button[data-value="false"]').click();
  check(await page.evaluate(() => window.__kids.settings.voice === false), `${tag}: the voice can be switched off`);
  await page.locator('.choice[data-setting="voice"] button[data-value="true"]').click();
  await page.locator('#parent-close').click();
  check(await page.locator('#parent').isHidden(), `${tag}: back to the game`);

  // The museum is kept: a reload brings it back.
  const stars = await page.evaluate(() => window.__kids.st.stars);
  await page.goto(`${BASE}?lang=${lang}`);
  await page.waitForFunction(() => window.__kids?.ready, null, { timeout: 30000 });
  check(await page.evaluate(() => window.__kids.st.stars) === stars, `${tag}: the museum is kept in the browser after a reload`);

  const bad = await textProblems(page);
  check(!bad.length, `${tag}: no "undefined", "NaN" or "[object" on the page ${bad.join(' | ')}`);
  const adNames = await page.evaluate((src) => { const re = new RegExp(src, 'i'); return [...document.querySelectorAll('*')].flatMap((e) => [...e.classList, e.id]).filter((c) => c && re.test(c)); }, AD.source);
  check(!adNames.length, `${tag}: no class or id looks like an advert ${adNames.join(' ')}`);
  check(!foreign.length, `${tag}: nothing requested but the game's own files ${foreign.slice(0, 3).join(' ')}`);
  check(!errors.length, `${tag}: no errors in the console ${errors.slice(0, 3).join(' | ')}`);
  await context.close();
}

for (const dev of DEVICES) {
  if (only && dev.name !== only) continue;
  for (const lang of LANGS) await run(dev, lang);
}
await browser.close();
console.log(failures.length ? `\n${failures.length} FAILED:\n${failures.join('\n')}` : '\nall passed');
process.exit(failures.length ? 1 : 0);
