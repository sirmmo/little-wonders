// The children's selection, as code: which of Wunderkammer's works a four-year-old may meet, and
// in which picture rooms each one belongs. CURATION.md explains every rule; this file is the rule.
// Two steps:
//   1. automatic: kidsReason(work, record, policy) — null when a work may be shown, else why not
//      (licence, copyright, the tabletop policy's sensitive objects, provenance flags, kinds of
//      thing, subjects, and a list of words: nudity, violence, weapons, death, sacred, frightening);
//      roomsOf(work, record, colour) — the rooms it fits and the word that names it aloud;
//   2. visual: curation/review.tsv — every work that passed step 1 was looked at, in contact
//      sheets (tools/sheets.py); those listed there with `out` are removed, each with its reason.
// Plain Node (16 or later), no dependencies.
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const here = new URL('../', import.meta.url).pathname;
export const ROOMS = JSON.parse(readFileSync(join(here, 'game/rooms.json'), 'utf8'));

// ── 1. Licence and copyright ──────────────────────────────────────────────────────────────
// Wunderkammer's digital rules: images of public-domain works only, as their sources mark them:
// CC0 (the Met, the AIC), public domain on Wikimedia Commons (per file), and the Rijksmuseum's
// Public Domain Mark. Nothing in copyright, nothing without an image.
export const LICENCES = ['CC0', 'Public domain', 'Public Domain Mark'];
export const licenceOk = (w) => !!w.image && w.rights === 'public domain' && LICENCES.includes(w.image_licence);
// The sources mark works public domain by United States law, where anything published before 1929
// is free; elsewhere a work is free 70 years after its maker died. Works made by 1880 are free
// everywhere (a maker of 1880 would have died before 1956), so the children's set stops there.
export const MADE_BY = 1880;
// Ancient works of the Americas (Mesoamerica, the Andes, before 1550) come mostly from burials:
// whistles, vessels, figures and ornaments the open records rarely say were not grave goods.
export const AMERICAS_EARLY = new Set(['mesoamerica', 'south-america']);
export const AMERICAS_BEFORE = 1550;

// ── 2. Kinds of thing ─────────────────────────────────────────────────────────────────────
// Arms and armour never. Coins and medals are small grey discs a child cannot make out.
export const TYPES_OUT = new Set(['arms', 'coin']);
// Religion is left out whole (sacred and ritual objects, devotional images).
export const SUBJECTS_OUT = new Set(['religion']);
// The dataset's own provenance flags: anything taken in war or a colonial expedition, excavated
// (most excavated objects came from graves), restituted or claimed.
export const FLAGS_OUT = new Set(['colonial-era-acquisition', 'wartime-displacement', 'excavated', 'restituted']);

// ── 3. Words ──────────────────────────────────────────────────────────────────────────────
// Matched as whole words, in lower case, on the title and every subject, kind, department and
// medium word the museum's record gives. One group per reason, so a removal says why.
export const WORDS_OUT = {
  nudity: ['nude', 'nudes', 'naked', 'nudity', 'venus', 'aphrodite', 'bath', 'bather', 'bathers', 'bathing', 'nymph', 'nymphs', 'satyr', 'satyrs', 'bacchus', 'bacchant', 'bacchante', 'bacchanal', 'dionysus', 'cupid', 'cupids', 'putto', 'putti', 'eros', 'leda', 'danae', 'susanna', 'adam', 'eve', 'erotic', 'shunga', 'courtesan', 'courtesans', 'toilette', 'female nudes', 'male nudes', 'faun'],
  violence: ['battle', 'battles', 'war', 'wars', 'warrior', 'warriors', 'soldier', 'soldiers', 'army', 'military', 'siege', 'fight', 'fighting', 'fights', 'combat', 'attack', 'attacked', 'attacking', 'duel', 'conquest', 'struggle', 'rape', 'abduction', 'massacre', 'murder', 'kill', 'killing', 'killed', 'slay', 'slaying', 'slain', 'slaughter', 'blood', 'wound', 'wounded', 'execution', 'beheading', 'decapitation', 'punishment', 'torture', 'captive', 'captives', 'prisoner', 'prisoners', 'slave', 'slaves', 'slavery', 'chains', 'judith', 'holofernes', 'perseus', 'hercules', 'heracles', 'samson', 'goliath', 'cain', 'bullfight', 'cockfight', 'gladiator', 'gladiators', 'hunt', 'hunting', 'hunter', 'hunters', 'huntsman', 'chase', 'trap', 'falconry', 'prey', 'devouring', 'dead game', 'game piece', 'warship', 'man-of-war', 'naval', 'fleet', 'cavalry', 'knight', 'knights', 'trophy', 'mars'],
  weapons: ['sword', 'swords', 'dagger', 'daggers', 'knife', 'knives', 'sabre', 'saber', 'spear', 'spears', 'lance', 'arrow', 'arrows', 'arrowhead', 'bow', 'archer', 'archers', 'gun', 'guns', 'rifle', 'musket', 'pistol', 'cannon', 'firearm', 'firearms', 'armor', 'armour', 'helmet', 'shield', 'shields', 'weapon', 'weapons', 'axe', 'halberd', 'mace', 'arms and armor', 'powder horn', 'gunpowder', 'dolk', 'zwaard'],
  death: ['dead', 'death', 'dying', 'die', 'skull', 'skulls', 'skeleton', 'skeletons', 'bones', 'bone', 'corpse', 'cadaver', 'coffin', 'tomb', 'tombs', 'grave', 'graves', 'gravestone', 'funerary', 'funeral', 'burial', 'mummy', 'mummies', 'mummy portrait', 'sarcophagus', 'cinerary', 'ossuary', 'memento mori', 'vanitas', 'mourning', 'mourner', 'mourners', 'requiem', 'epitaph', 'lament', 'lamentation', 'shabti', 'ushabti', 'canopic', 'book of the dead', 'cemetery', 'calavera', 'calaveras', 'graf', 'grafmonument', 'dood', 'hair', 'teeth', 'tooth', 'relic', 'relics', 'reliquary', 'human remains', 'post-mortem', 'memorial'],
  sacred: ['saint', 'saints', 'st', 'christ', 'jesus', 'virgin', 'madonna', 'mary', 'holy', 'apostle', 'apostles', 'prophet', 'pope', 'bishop', 'church', 'chapel', 'cathedral', 'altar', 'altarpiece', 'icon', 'angel', 'angels', 'archangel', 'cherub', 'cherubs', 'seraph', 'crucifix', 'crucifixion', 'cross', 'nativity', 'annunciation', 'resurrection', 'baptism', 'martyr', 'martyrdom', 'god', 'gods', 'goddess', 'goddesses', 'deity', 'deities', 'divine', 'buddha', 'buddhas', 'bodhisattva', 'buddhist', 'buddhism', 'arhat', 'lohan', 'hindu', 'hinduism', 'shiva', 'vishnu', 'krishna', 'ganesha', 'lakshmi', 'durga', 'kali', 'parvati', 'rama', 'jain', 'tirthankara', 'temple', 'shrine', 'ritual', 'rituals', 'ceremonial', 'ceremony', 'sacred', 'religious', 'religion', 'worship', 'devotional', 'devotion', 'prayer', 'quran', "qur'an", 'koran', 'bible', 'psalter', 'gospel', 'torah', 'mosque', 'kaaba', 'monk', 'monks', 'nun', 'nuns', 'priest', 'priests', 'lama', 'ascetic', 'kami', 'komainu', 'amulet', 'talisman', 'fetish', 'power figure', 'nkisi', 'mask', 'masks', 'masked', 'zeus', 'jupiter', 'apollo', 'athena', 'minerva', 'hermes', 'mercury', 'neptune', 'poseidon', 'diana', 'artemis', 'juno', 'osiris', 'isis', 'horus', 'anubis', 'thoth', 'bes', 'sekhmet', 'heilige', 'christus', 'maria', 'kerk', 'scroll amulet', 'sphinx', 'idol', 'oracle', 'zodiac'],
  frightening: ['demon', 'demons', 'devil', 'devils', 'hell', 'monster', 'monsters', 'ghost', 'ghosts', 'witch', 'witches', 'witchcraft', 'evil', 'nightmare', 'medusa', 'gorgon', 'serpent', 'serpents', 'snake', 'snakes', 'scorpion', 'spider', 'spiders', 'shark', 'wolf', 'wolves', 'crocodile', 'crocodiles', 'vampire', 'bat', 'bats', 'beast', 'beasts', 'grotesque', 'grotesques', 'chimera', 'harpy', 'harpies', 'centaur', 'centaurs', 'minotaur', 'cyclops', 'triton', 'tritons', 'mermaid', 'siren', 'sirens', 'sea monster', 'fire', 'burning', 'flood', 'storm', 'shipwreck', 'disaster', 'plague', 'sick', 'illness', 'disease', 'surgical', 'surgery', 'anatomy', 'anatomical', 'dissection', 'insane', 'asylum', 'crying', 'weeping', 'tears', 'fury', 'furies', 'rage', 'angry', 'oni', 'tengu', 'yokai', 'demonic', 'caricature', 'scream'],
  grown_up: ['wine', 'beer', 'drunk', 'drunken', 'drinking', 'tavern', 'brothel', 'smoking', 'smoker', 'tobacco', 'opium', 'pipe', 'cigar', 'cigarette', 'snuff', 'gambling', 'cards', 'dice', 'money', 'bank', 'politics', 'political', 'propaganda', 'satire', 'election', 'revolution', 'riot', 'strike', 'protest', 'poverty', 'beggar', 'beggars', 'tax', 'law', 'court', 'trial', 'judge', 'emblem', 'coat of arms', 'escutcheon', 'heraldry', 'heraldic', 'calligraphy', 'inscription', 'manuscript', 'letter', 'map', 'diagram', 'chart'],
};

const fold = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`]/g, "'");
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** A matcher of whole words (or phrases) in folded text: the first that occurs, or null. */
export function matcher(words) {
  const sorted = [...new Set(words.map(fold))].sort((a, b) => b.length - a.length);
  if (!sorted.length) return () => null;
  const re = new RegExp(`(^|[^a-z0-9'-])(${sorted.map(esc).join('|')})(?=$|[^a-z0-9-])`, 'g');
  return (text) => {
    re.lastIndex = 0;
    const m = re.exec(fold(text));
    return m ? m[2] : null;
  };
}

const list = (x) => (Array.isArray(x) ? x : x ? [x] : []);
const label = (x) => (x && typeof x === 'object' ? x.label || x.id || '' : x);

/** The museum's own subject words for a work (what is shown in it), from its raw record. */
export function subjectTerms(w, r) {
  if (!r) return [];
  if (w.source === 'met') return list(r.tags).map((t) => t.term);
  if (w.source === 'aic') return list(r.subject_titles);
  if (w.source === 'wikidata') return list(r.claims?.P180).map(label);
  return [];
}

/** The rest of a record's words: kinds, departments, classifications, media, styles. */
export function otherTerms(w, r) {
  const t = [w.source_type, w.medium, w.source_medium, w.source_culture];
  if (r && w.source === 'met') t.push(r.objectName, r.classification, r.department, r.medium);
  if (r && w.source === 'aic') t.push(r.artwork_type_title, r.department_title, ...list(r.classification_titles), ...list(r.term_titles), ...list(r.theme_titles), ...list(r.category_titles));
  if (r && w.source === 'wikidata') t.push(...list(r.claims?.P31).map(label), ...list(r.claims?.P136).map(label), ...list(r.claims?.P921).map(label), ...list(r.claims?.P1476).map(label));
  if (r && w.source === 'rijksmuseum') t.push(...rijksTexts(r));
  return t.filter(Boolean).map(String);
}

/** The Rijksmuseum's Linked Art record: its English and Dutch names and descriptions. */
function rijksTexts(r) {
  const out = [];
  const walk = (o, depth) => {
    if (depth > 6 || !o || typeof o !== 'object') return;
    if (Array.isArray(o)) { for (const v of o) walk(v, depth + 1); return; }
    if (typeof o.content === 'string' && o.content.length < 400 && !/^https?:/.test(o.content)) out.push(o.content);
    for (const v of Object.values(o)) if (v && typeof v === 'object') walk(v, depth + 1);
  };
  walk({ identified_by: r.identified_by, referred_to_by: r.referred_to_by, classified_as: r.classified_as, shows: r.shows }, 0);
  return out;
}

const outMatchers = Object.fromEntries(Object.entries(WORDS_OUT).map(([k, v]) => [k, matcher(v)]));

/** Reads curation/policy-digital.tsv (the tabletop's policy run over the digital works): id -> rule. */
export function readPolicy(file = join(here, 'curation/policy-digital.tsv')) {
  const m = new Map();
  for (const line of readFileSync(file, 'utf8').split('\n').slice(1)) {
    const [id, , , rule, reason] = line.split('\t');
    if (id) m.set(id, `${rule}: ${reason}`);
  }
  return m;
}

/** Why a work may not be shown to a child (null if it may), step 1. */
export function kidsReason(w, r, policy) {
  if (!licenceOk(w)) return `licence: ${w.image ? w.image_licence || w.rights : 'no image (in copyright)'}`;
  if (!(Number(w.year_end ?? w.year) <= MADE_BY)) return `copyright caution: made ${w.year_end ?? w.year}, after ${MADE_BY}`;
  if (AMERICAS_EARLY.has(w.tags.place) && Number(w.year_end ?? w.year) < AMERICAS_BEFORE) return 'burial: an ancient work of the Americas, most likely a grave good';
  if (policy.has(w.id)) return `policy: ${policy.get(w.id)}`;
  const p = w.provenance || {};
  if (p.claim) return 'provenance: a restitution claim';
  for (const f of p.flags || []) if (FLAGS_OUT.has(f)) return `provenance: ${f}`;
  if (TYPES_OUT.has(w.tags.type)) return `kind: ${w.tags.type}`;
  if (SUBJECTS_OUT.has(w.tags.subject)) return `subject: ${w.tags.subject}`;
  const text = [w.title, ...subjectTerms(w, r), ...otherTerms(w, r)].join(' | ');
  for (const [k, m] of Object.entries(outMatchers)) {
    const hit = m(text);
    if (hit) return `${k}: "${hit}"`;
  }
  return null;
}

// ── 4. Rooms ──────────────────────────────────────────────────────────────────────────────
const roomMatchers = ROOMS.rooms.filter((r) => r.words.length).map((room) => ({
  room,
  words: room.words.map((wd) => ({ wd, m: matcher(wd.t) })),
}));
const thingMatchers = ROOMS.things.words.map((wd) => ({ wd, m: matcher(wd.t) }));

/** A colour room's hue from a work's measured colour (curation/colours.json), or null. */
export function colourRoom(c) {
  if (!c) return null;
  const room = ROOMS.rooms.find((r) => r.hue && r.hue === c.name);
  return room && c.share >= room.min_share ? room.id : null;
}

/**
 * The rooms a work belongs to and the word that names it: subject rooms from the museum's
 * subject words (then the title), the music room from the kind "musical instrument", a colour
 * room from its image. The word is the first room's first matching word, else what the thing
 * is (a teapot, a vase), else "Look!".
 */
export function roomsOf(w, r, colour) {
  const subjects = subjectTerms(w, r).join(' | ');
  const title = [w.title, ...(w.source === 'rijksmuseum' && r ? rijksTexts(r).slice(0, 4) : [])].join(' | ');
  const rooms = [];
  let word = null;
  for (const { room, words } of roomMatchers) {
    let hit = null;
    for (const { wd, m } of words) {
      const t = m(subjects) || m(title);
      if (t) { hit = { wd, t }; break; }
    }
    if (!hit && room.type && w.tags.type === room.type) hit = { wd: room.words[room.words.length - 1], t: `type:${room.type}` };
    if (hit) {
      rooms.push(room.id);
      if (!word) word = { en: hit.wd.en, it: hit.wd.it, from: hit.t };
    }
  }
  const hue = colourRoom(colour);
  if (hue) rooms.push(hue);
  if (!word) {
    const objText = [w.title, ...otherTerms(w, r)].join(' | ');
    for (const { wd, m } of thingMatchers) {
      const t = m(objText);
      if (t) { word = { en: wd.en, it: wd.it, from: t }; break; }
    }
  }
  if (!word) word = { ...ROOMS.things.fallback, from: '' };
  return { rooms, word };
}

/** Reads curation/review.tsv: id -> reason, for every work the visual review took out. */
export function readReview(file = join(here, 'curation/review.tsv')) {
  const m = new Map();
  if (!existsSync(file)) return m;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim() || line.startsWith('#') || line.startsWith('id\t')) continue;
    const [id, decision, reason] = line.split('\t');
    if (decision === 'out') m.set(id, reason || '');
  }
  return m;
}

/** Reads curation/word.tsv: id -> { en, it, rooms? } corrections the review made to a work's word or rooms. */
export function readFixes(file = join(here, 'curation/fixes.tsv')) {
  const m = new Map();
  if (!existsSync(file)) return m;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim() || line.startsWith('#') || line.startsWith('id\t')) continue;
    const [id, rooms, en, it, reason] = line.split('\t');
    m.set(id, { rooms: rooms ? rooms.split(',').map((s) => s.trim()).filter(Boolean) : null, en: en || null, it: it || null, reason });
  }
  return m;
}
