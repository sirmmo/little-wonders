// The museum's picture (the grown-ups' corner): with one to four players, in English and Italian,
// nothing in its header overlaps (title, date, stars, the players' animals). Each picture is
// saved to tests/e2e/out/picture-<lang>-<n>.png to be looked at.
//   BASE=http://127.0.0.1:18733/ node picture.mjs
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.env.BASE || 'http://127.0.0.1:18733/';
const OUT = new URL('./out/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const NUMBERS = {
  en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'],
  it: ['zero', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove'],
};
const ALL = ['fox', 'bear', 'owl', 'frog'];
const overlap = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
let failed = 0;
const browser = await chromium.launch();
for (const lang of ['en', 'it']) {
  const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
  await page.goto(`${BASE}?fresh=1&seed=picture-${lang}&lang=${lang}`);
  await page.waitForFunction(() => window.__kids?.ready, null, { timeout: 30000 });
  await page.locator('#play').click({ force: true });
  await page.waitForSelector('#game:not([hidden])');
  // Fill rooms through the same moves a finger makes, until there are a dozen stars.
  for (let k = 0; k < 60 && (await page.evaluate(() => window.__kids.st.stars)) < 12; k++) {
    await page.waitForFunction(() => !window.__kids.busy && document.getElementById('story').hidden, null, { timeout: 20000 });
    await page.evaluate(() => {
      const kk = window.__kids;
      for (const id of kk.st.basket) { const r = kk.roomsFor(id); if (r.length) { kk.attempt(id, r[0]); return; } }
    });
    await page.waitForTimeout(200);
    if (await page.locator('#story:not([hidden])').count()) await page.locator('#story').click({ force: true, delay: 1300 }).catch(() => {});
  }
  await page.waitForFunction(() => !window.__kids.busy && document.getElementById('story').hidden, null, { timeout: 20000 });
  // Into the grown-ups' corner.
  await page.locator('#lock').click();
  const ask = await page.locator('#gate-ask').innerText();
  const words = NUMBERS[lang];
  const nums = words.map((w, n) => ({ n, at: ask.search(new RegExp(`\\b${w}\\b`)) })).filter((x) => x.n > 0 && x.at >= 0).sort((a, b) => a.at - b.at).map((x) => x.n);
  for (const d of nums) await page.locator(`#pad button[data-d="${d}"]`).click();
  await page.waitForSelector('#parent:not([hidden])');
  for (let n = 1; n <= 4; n++) {
    // Players: the first n animals.
    await page.locator('.tabs button[data-tab="settings"]').click();
    for (const id of ALL) {
      const want = ALL.indexOf(id) < n;
      const on = (await page.locator(`.pick-players button[data-player="${id}"]`).getAttribute('aria-pressed')) === 'true';
      if (want !== on) await page.locator(`.pick-players button[data-player="${id}"]`).click();
    }
    for (const id of ALL) {
      const want = ALL.indexOf(id) < n;
      const on = (await page.locator(`.pick-players button[data-player="${id}"]`).getAttribute('aria-pressed')) === 'true';
      if (want !== on) await page.locator(`.pick-players button[data-player="${id}"]`).click();
    }
    await page.locator('.tabs button[data-tab="picture"]').click();
    await page.evaluate(() => { delete window.__kids.picture; });
    await page.locator('#make-picture').click();
    await page.waitForFunction(() => window.__kids.picture, null, { timeout: 15000 });
    const { boxes, W } = await page.evaluate(() => window.__kids.pictureLayout);
    const players = await page.evaluate(() => window.__kids.st.players.length);
    const names = Object.keys(boxes);
    const bad = [];
    for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) if (overlap(boxes[names[i]], boxes[names[j]])) bad.push(`${names[i]}×${names[j]}`);
    for (const k of names) if (boxes[k][0] < 0 || boxes[k][2] > W) bad.push(`${k} outside`);
    const ok = !bad.length && players === n;
    if (!ok) failed++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${lang}, ${n} player(s): ${bad.join(' ') || 'nothing overlaps'} (${W}px wide)`);
    const dataUrl = await page.evaluate(async () => { const b = await (await fetch(document.getElementById('picture-preview').src)).blob(); return new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); });
    writeFileSync(`${OUT}picture-${lang}-${n}.png`, Buffer.from(dataUrl.split(',')[1], 'base64'));
  }
  await page.close();
}
await browser.close();
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
