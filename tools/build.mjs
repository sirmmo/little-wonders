// Builds the children's set of works from Wunderkammer's dataset (tools/source.mjs: the pinned
// commit, or WUNDERKAMMER=<folder>):
//
//   node tools/build.mjs            curation/candidates.tsv, data/works.json and data/packs/
//   node tools/build.mjs --check    the same in memory; fails if data/works.json would change
//
// 1. Every work goes through the automatic filter (tools/curate.mjs, kidsReason) and is given its
//    rooms and its word (roomsOf, with curation/colours.json for the colour rooms). Those that pass
//    and fit a room are the candidates, written to curation/candidates.tsv with their rooms and
//    words; every other work is in curation/excluded.tsv with the reason.
// 2. The visual review's exclusions (curation/review.tsv) are removed and its corrections
//    (curation/fixes.tsv: a work's rooms or its word) applied.
// 3. Each room keeps at most its `cap` of works (game/rooms.json), the clearest first: works named
//    by the museum's own subject words before those named only by their title, then the more
//    colourful, then by id. A work in several rooms is kept when any of them has room for it.
// 4. data/works.json: each kept work's record (title, maker, date, museum, links, licence) and its
//    rooms and word; data/packs/: their images only, packed as Wunderkammer packs them (twelve to a
//    file, index.json saying where each is).
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { sourceDir, loadSource, PIN } from './source.mjs';
import { ROOMS, kidsReason, roomsOf, readPolicy, readReview, readFixes, subjectTerms } from './curate.mjs';

const root = new URL('../', import.meta.url).pathname;
export const IMAGES_PER_PACK = 12;
const hash = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 12);
/** A title as plain text: the sources' markup (<i>…</i>, entities) taken out. */
export const plain = (s) => String(s || '').replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

const colourfulness = (c) => (c ? Object.entries(c.shares).reduce((a, [k, v]) => a + (k === 'orange' ? v * 0.4 : v), 0) : 0);

export function build(src) {
  const { doc, raw } = loadSource(src.dir);
  const policy = readPolicy();
  const review = readReview();
  const fixes = readFixes();
  const colours = JSON.parse(readFileSync(join(root, 'curation/colours.json'), 'utf8'));
  const stats = { works: doc.works.length, reasons: {}, candidates: 0, reviewed_out: 0, kept: 0 };
  const candidates = [];
  const excluded = [];
  for (const w of doc.works) {
    const r = raw(w.id);
    const why = kidsReason(w, r, policy);
    if (why) { const k = why.split(':')[0]; stats.reasons[k] = (stats.reasons[k] || 0) + 1; excluded.push([w.id, why, plain(w.title)]); continue; }
    const { rooms, word } = roomsOf(w, r, colours[w.id]);
    if (!rooms.length) { stats.reasons['no room'] = (stats.reasons['no room'] || 0) + 1; excluded.push([w.id, 'no room: no room shows what it is', plain(w.title)]); continue; }
    const bySubject = word.from && subjectTerms(w, r).some((t) => t.toLowerCase().includes(word.from));
    candidates.push({ w, rooms, word, bySubject, colour: colours[w.id] });
  }
  stats.candidates = candidates.length;
  const caps = Object.fromEntries(ROOMS.rooms.map((r) => [r.id, r.cap ?? Infinity]));
  const counts = Object.fromEntries(ROOMS.rooms.map((r) => [r.id, 0]));
  const reviewed = [];
  for (const c of candidates) {
    if (review.has(c.w.id)) { stats.reviewed_out++; continue; }
    const fx = fixes.get(c.w.id);
    if (fx?.rooms) c.rooms = fx.rooms;
    if (fx?.en) c.word = { en: fx.en, it: fx.it, from: 'review' };
    if (c.rooms.length) reviewed.push(c);
  }
  reviewed.sort((a, b) => (b.bySubject - a.bySubject) || (colourfulness(b.colour) - colourfulness(a.colour)) || (a.w.id < b.w.id ? -1 : 1));
  const kept = [];
  for (const c of reviewed) {
    if (!c.rooms.some((id) => counts[id] < caps[id])) continue;
    for (const id of c.rooms) counts[id]++;
    kept.push(c);
  }
  kept.sort((a, b) => (a.w.id < b.w.id ? -1 : 1));
  stats.kept = kept.length;
  stats.rooms = counts;
  const works = kept.map(({ w, rooms, word, colour }) => ({
    id: w.id,
    title: plain(w.title),
    maker: plain(w.maker),
    date: w.date,
    year: w.year,
    year_end: w.year_end ?? w.year,
    museum: w.museum,
    source: w.source,
    source_url: w.source_url,
    image_page: w.image_page,
    image_licence: w.image_licence,
    image_credit: w.image_credit,
    credit: w.credit || '',
    accession: w.accession || '',
    qid: w.qid || '',
    rooms,
    word: { en: word.en, it: word.it },
    colour: colour ? colour.name : 'none',
  }));
  const out = {
    about: 'The works of Little Wonders (Piccole meraviglie), the children\'s museum game: a subset of Wunderkammer\'s open dataset (https://github.com/sirmmo/wunderkammer), chosen for children of four to six by tools/curate.mjs and a visual review (curation/), each with its real record and links. Built by tools/build.mjs; do not edit.',
    source: { repo: PIN.repo, commit: src.commit, built_from: src.local ? 'local checkout' : 'pinned commit' },
    licences: [...new Set(works.map((w) => w.image_licence))].sort(),
    stats,
    works,
  };
  const tsv = ['id\trooms\tword\tfrom\tsource\ttype\ttitle', ...candidates.map((c) => [c.w.id, c.rooms.join(','), c.word.en, c.word.from, c.w.source, c.w.tags.type, plain(c.w.title).replace(/\t/g, ' ')].join('\t'))].join('\n') + '\n';
  const excludedTsv = ['id\treason\ttitle', ...excluded.map((e) => e.map((x) => String(x).replace(/[\t\n]/g, ' ')).join('\t'))].join('\n') + '\n';
  return { out, tsv, excludedTsv, kept, doc };
}

/** Packs the kept works' images, as Wunderkammer's tools/pack-assets.mjs does. */
export function packImages(srcDir, works, outDir) {
  if (existsSync(outDir)) for (const f of readdirSync(outDir)) if (/^img-|^index\.json$/.test(f)) rmSync(join(outDir, f));
  mkdirSync(outDir, { recursive: true });
  const ids = works.map((w) => w.id).sort();
  const index = { version: 1, works: ids.length, images: {}, imagePacks: [] };
  for (let i = 0; i < ids.length; i += IMAGES_PER_PACK) {
    const parts = []; let off = 0;
    const p = index.imagePacks.length;
    for (const id of ids.slice(i, i + IMAGES_PER_PACK)) {
      const b = readFileSync(join(srcDir, 'data', 'img', `${id}.webp`));
      index.images[id] = [p, off, b.length];
      parts.push(b); off += b.length;
    }
    const buf = Buffer.concat(parts);
    const name = `img-${hash(buf)}.bin`;
    writeFileSync(join(outDir, name), buf);
    index.imagePacks.push(name);
  }
  writeFileSync(join(outDir, 'index.json'), JSON.stringify(index));
  return index;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const src = sourceDir();
  const { out, tsv, excludedTsv } = build(src);
  const text = JSON.stringify(out, null, 1) + '\n';
  if (process.argv.includes('--check')) {
    const was = existsSync(join(root, 'data/works.json')) ? readFileSync(join(root, 'data/works.json'), 'utf8') : '';
    const strip = (t) => t.replace(/"built_from": "[^"]*"/, '');
    if (strip(was) !== strip(text)) { console.error('data/works.json is not what tools/build.mjs makes from the pinned source: run node tools/build.mjs'); process.exit(1); }
    console.log('data/works.json is up to date');
  } else {
    writeFileSync(join(root, 'curation/candidates.tsv'), tsv);
    writeFileSync(join(root, 'curation/excluded.tsv'), excludedTsv);
    writeFileSync(join(root, 'data/works.json'), text);
    const index = packImages(src.dir, out.works, join(root, 'data/packs'));
    console.log(`${out.stats.works} works; ${out.stats.candidates} candidates; ${out.stats.reviewed_out} out on review; ${out.works.length} kept, in ${index.imagePacks.length} image packs`);
    console.log(out.stats.rooms);
  }
}
