// The children's set of works (data/works.json, built by tools/build.mjs from Wunderkammer's
// dataset): its size, its licences, nothing the curation excludes (tabletop policy, the visual
// review, the word lists), works made by 1880 only, real records and links on every work, every
// room with enough works. When Wunderkammer's dataset is at hand (WUNDERKAMMER=<folder>, or the
// pinned commit fetched into .cache/), the build is also re-run and must give data/works.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { LICENCES, MADE_BY, WORDS_OUT, matcher, readPolicy, readReview, readFixes, ROOMS, TYPES_OUT } from '../tools/curate.mjs';

const root = new URL('../', import.meta.url).pathname;
const doc = JSON.parse(readFileSync(join(root, 'data/works.json'), 'utf8'));
const works = doc.works;
const policy = readPolicy();
const review = readReview();
const candidates = readFileSync(join(root, 'curation/candidates.tsv'), 'utf8').trim().split('\n').slice(1).map((l) => l.split('\t'));
const candidateIds = new Set(candidates.map((c) => c[0]));
const excluded = new Map(readFileSync(join(root, 'curation/excluded.tsv'), 'utf8').trim().split('\n').slice(1).map((l) => l.split('\t')));

test('every work of the source is a candidate or excluded with a reason', () => {
  for (const [id, reason] of excluded) assert.ok(reason && !candidateIds.has(id), id);
  assert.ok(excluded.size + candidateIds.size >= 3000, `${excluded.size} + ${candidateIds.size}`);
});

test('150 to 300 works, each once', () => {
  assert.ok(works.length >= 150 && works.length <= 300, `${works.length} works`);
  assert.equal(new Set(works.map((w) => w.id)).size, works.length);
});

test('only CC0 or public-domain images, from the four open sources', () => {
  for (const w of works) {
    assert.ok(LICENCES.includes(w.image_licence), `${w.id}: ${w.image_licence}`);
    assert.ok(['met', 'aic', 'wikidata', 'rijksmuseum'].includes(w.source), `${w.id}: ${w.source}`);
    assert.ok(w.image_credit, `${w.id}: image credit`);
  }
  const by = {};
  for (const w of works) by[w.image_licence] = (by[w.image_licence] || 0) + 1;
  console.log('licences:', by);
  assert.deepEqual(doc.licences, Object.keys(by).sort());
});

test('nothing made after 1880 (free everywhere, not only in the United States)', () => {
  for (const w of works) assert.ok(w.year_end <= MADE_BY, `${w.id}: made ${w.year_end}`);
});

test('no work the tabletop policy flags (provenance, sacred, Benin, funerary, human remains, claims)', () => {
  assert.ok(policy.size > 400, `${policy.size} policy rows read`);
  for (const w of works) assert.ok(!policy.has(w.id), `${w.id}: ${policy.get(w.id)}`);
});

test('no work the visual review took out; every review row is a candidate (or excluded since by a rule), with a reason', () => {
  assert.ok(review.size > 200, `${review.size} works taken out on review`);
  for (const w of works) assert.ok(!review.has(w.id), `${w.id}: ${review.get(w.id)}`);
  for (const [id, reason] of review) {
    assert.ok(candidateIds.has(id) || excluded.has(id), `${id} in review.tsv is neither a candidate nor excluded`);
    assert.ok(reason && reason.length > 5, `${id}: a reason`);
  }
  for (const [id, fx] of readFixes()) {
    assert.ok(candidateIds.has(id) || excluded.has(id), `${id} in fixes.tsv is neither a candidate nor excluded`);
    assert.ok(fx.reason, `${id}: a reason for the fix`);
  }
});

test('every kept work was a candidate of the automatic filter, and none of its excluded words is in its title', () => {
  const ms = Object.entries(WORDS_OUT).map(([k, v]) => [k, matcher(v)]);
  for (const w of works) {
    assert.ok(candidateIds.has(w.id), `${w.id} is not in curation/candidates.tsv`);
    for (const [k, m] of ms) assert.equal(m(w.title), null, `${w.id} "${w.title}": ${k}`);
  }
});

test('every work: a real record and its links, a word in English and Italian, rooms that exist', () => {
  const rooms = new Set(ROOMS.rooms.map((r) => r.id));
  for (const w of works) {
    assert.ok(w.title && w.museum && w.date, `${w.id}: title, museum, date`);
    assert.match(w.source_url, /^https:\/\//, `${w.id}: source_url`);
    assert.ok(w.rooms.length >= 1, `${w.id}: no room`);
    for (const r of w.rooms) assert.ok(rooms.has(r), `${w.id}: room ${r}`);
    assert.ok(w.word.en && w.word.it, `${w.id}: word`);
    assert.doesNotMatch(w.title, /<|&[a-z]+;/, `${w.id}: title as plain text`);
  }
});

test('every room: a picture, a colour, its name and story in both languages, and enough works', () => {
  const counts = {};
  for (const r of ROOMS.rooms) {
    assert.ok(r.colour && r.story, `${r.id}: colour and story`);
    for (const k of ['name', 'say', 'tale']) assert.ok(r[k].en && r[k].it, `${r.id}: ${k}`);
    counts[r.id] = works.filter((w) => w.rooms.includes(r.id)).length;
  }
  console.log('works per room:', counts);
  const usable = Object.values(counts).filter((n) => n > ROOMS.params.slots).length;
  assert.ok(usable >= 10, `${usable} rooms can be filled`);
  for (const [id, n] of Object.entries(counts)) assert.ok(n > ROOMS.params.slots, `${id}: ${n} works`);
  for (const p of ROOMS.players) assert.ok(p.turn.en && p.turn.it && p.name.en && p.name.it, `${p.id}: words`);
});

test('the source is pinned to a Wunderkammer commit', () => {
  const pin = JSON.parse(readFileSync(join(root, 'source.json'), 'utf8'));
  assert.match(pin.commit, /^[0-9a-f]{40}$/);
  assert.equal(doc.source.repo, pin.repo);
});

const srcDir = process.env.WUNDERKAMMER || (() => {
  const pin = JSON.parse(readFileSync(join(root, 'source.json'), 'utf8'));
  const d = join(root, '.cache', `wunderkammer-${pin.commit.slice(0, 12)}`);
  return existsSync(join(d, 'data/artworks-long.json')) ? d : null;
})();

test('the build, re-run from the source, gives data/works.json; every kept work passes the filter there', { skip: !srcDir && 'no Wunderkammer dataset at hand' }, async () => {
  const { build } = await import('../tools/build.mjs');
  const { kidsReason, roomsOf } = await import('../tools/curate.mjs');
  const { loadSource } = await import('../tools/source.mjs');
  const { out } = build({ dir: srcDir, commit: doc.source.commit, local: true });
  assert.deepEqual(out.works, works);
  const { doc: src, raw } = loadSource(srcDir);
  const byId = new Map(src.works.map((w) => [w.id, w]));
  for (const w of works) {
    const s = byId.get(w.id);
    assert.equal(kidsReason(s, raw(w.id), policy), null, w.id);
    assert.ok(!TYPES_OUT.has(s.tags.type) && s.tags.subject !== 'religion', w.id);
    assert.equal(s.title.replace(/<[^>]*>/g, '').length > 0, true);
    assert.ok(roomsOf(s, raw(w.id), null), w.id);
  }
});

test('the images: every kept work in the packs, nothing else', { skip: !existsSync(join(root, 'data/packs/index.json')) && 'not built' }, () => {
  const index = JSON.parse(readFileSync(join(root, 'data/packs/index.json'), 'utf8'));
  assert.deepEqual(Object.keys(index.images).sort(), works.map((w) => w.id).sort());
  for (const name of index.imagePacks) assert.ok(existsSync(join(root, 'data/packs', name)), name);
});
