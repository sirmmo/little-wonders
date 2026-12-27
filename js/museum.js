// The little museum: rooms to fill, a basket of three works, players taking turns, stars. Pure
// and deterministic: the same seed, players, options and moves always give the same museum, so a
// museum is saved as { seed, players, options, log } and replayed (load). Nothing here touches the
// page. The random numbers come from OpenCurator's generator (js/rng.js), kept in the state.
//
//   const st = newMuseum({ works, rooms, params }, { seed, players, rooms: 4, help: true });
//   st.basket            // three work ids
//   st.open              // [{ room, works: [ids] }]: the rooms on screen
//   fits(st, id, i)      // does that work belong in open room i?
//   place(st, id, i)     // -> { placed, back, full, opened, turn }: see below
//
// Nobody loses: no timer, no score but stars. A work that does not fit the room it is put in
// floats back to the basket when `help` is on (the same player tries again), or stays where it
// was put when it is off. A room whose places are all filled is complete: one star for everyone,
// the room goes to the museum's hall and a new one opens in its place; more rooms open as rooms
// are completed, up to `rooms` on screen. Then the next player takes the turn.
import { seedFrom, rand, randInt } from './rng.js';

export const SAVE_VERSION = 1;

function shuffle(st, list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(st, i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** The game's data, indexed: works by id, rooms by id, and which works each room takes. */
export function prepare(worksDoc, roomsDoc) {
  const rooms = roomsDoc.rooms.map((r) => ({ ...r }));
  const byId = new Map(worksDoc.works.map((w) => [w.id, w]));
  const members = new Map(rooms.map((r) => [r.id, worksDoc.works.filter((w) => w.rooms.includes(r.id)).map((w) => w.id)]));
  return { works: worksDoc.works, byId, rooms, roomById: new Map(rooms.map((r) => [r.id, r])), members, params: roomsDoc.params, players: roomsDoc.players };
}

/** A new museum. `options.rooms`: at most this many rooms on screen (2 to 4); `help`: works that do not fit float back. */
export function newMuseum(data, { seed = 'museum', players = ['fox'], rooms = data.params.max_rooms, help = true } = {}) {
  const p = data.params;
  const st = {
    v: SAVE_VERSION,
    seed: String(seed),
    rng: seedFrom(seed),
    players: players.length ? players.slice(0, p.players_max) : ['fox'],
    turn: 0,
    options: { rooms: Math.max(2, Math.min(4, rooms | 0 || p.max_rooms)), help: !!help },
    slots: p.slots,
    stars: 0,
    open: [],
    hall: [],
    basket: [],
    seen: [],
    queue: [],
    log: [],
    moves: 0,
  };
  st.start = { players: st.players.slice(), options: { ...st.options } };
  // Only rooms with more works than places (so the basket always has a choice); the first two are
  // among the roomiest, for an easy start.
  const usable = data.rooms.filter((r) => data.members.get(r.id).length > p.slots);
  st.usable = usable.map((r) => r.id);
  const big = shuffle(st, usable.filter((r) => !r.hue && data.members.get(r.id).length >= 12).map((r) => r.id));
  const first = big.slice(0, p.start_rooms);
  st.queue = shuffle(st, st.usable.filter((id) => !first.includes(id)));
  for (const id of first) st.open.push({ room: id, works: [] });
  fillBasket(data, st);
  return st;
}

const inPlay = (st) => new Set([...st.basket, ...st.open.flatMap((o) => o.works)]);

/** Does work `id` belong in open room `i`? */
export function fits(data, st, id, i) {
  const o = st.open[i];
  const w = data.byId.get(id);
  return !!(o && w && w.rooms.includes(o.room));
}

/** The open rooms work `id` belongs in, that still have a free place. */
export function roomsFor(data, st, id) {
  return st.open.map((o, i) => i).filter((i) => fits(data, st, id, i) && st.open[i].works.length < st.slots);
}

/** Next room from the queue that is not open; the queue refills, shuffled, when it runs out. */
function nextRoom(st) {
  for (let tries = 0; tries < 2; tries++) {
    const i = st.queue.findIndex((id) => !st.open.some((o) => o.room === id));
    if (i >= 0) return st.queue.splice(i, 1)[0];
    st.queue = shuffle(st, st.usable);
  }
  return null;
}

/**
 * Fills the basket to three: each new work belongs in an open room that still needs works:
 * first a room the basket offers nothing for (the one that has waited longest first), so
 * every room gets its turn and none waits long. Works not yet seen in
 * this museum come first; when a room's works have all been seen, they may come again.
 */
function fillBasket(data, st) {
  const want = data.params.basket;
  let guard = 0;
  while (st.basket.length < want && guard++ < 50) {
    // Rooms with nothing in the basket for them come first, the one that has waited longest
    // first (`since`: the move it was last offered a work), so no room waits long; then the
    // rooms with least on its way.
    const need = st.open
      .map((o, i) => ({ i, o, offered: st.basket.filter((id) => fits(data, st, id, i)).length }))
      .filter((x) => x.o.works.length + x.offered < st.slots || (x.o.works.length < st.slots && !x.offered))
      .sort((a, b) => (Math.min(a.offered, 1) - Math.min(b.offered, 1)) || ((a.o.since || 0) - (b.o.since || 0)) || ((a.o.works.length + a.offered) - (b.o.works.length + b.offered)) || (a.i - b.i));
    if (!need.length) break;
    const used = inPlay(st);
    let picked = null;
    for (const { o } of need) {
      const pool = data.members.get(o.room).filter((id) => !used.has(id));
      const fresh = pool.filter((id) => !st.seen.includes(id));
      const from = fresh.length ? fresh : pool;
      if (from.length) { picked = from[randInt(st, from.length)]; o.since = st.moves + 1; break; }
    }
    if (!picked) break;
    st.basket.push(picked);
    if (!st.seen.includes(picked)) st.seen.push(picked);
  }
}

/**
 * Puts basket work `id` in open room `i`. Returns what happened:
 * - `placed`: it is in the room now (false when it floated back, or the move was not possible);
 * - `back`: it did not fit and floated back to the basket (with help on); the turn stays;
 * - `fits`: whether it belongs in that room;
 * - `full`: the room it completed ({ room, works }), which earned a star and went to the hall;
 * - `opened`: the rooms that opened (ids);
 * - `turn`: the player whose turn it is now.
 */
export function place(data, st, id, i) {
  const res = { placed: false, back: false, fits: false, full: null, opened: [], turn: st.players[st.turn] };
  const o = st.open[i];
  if (!o || !st.basket.includes(id) || o.works.length >= st.slots) return res;
  res.fits = fits(data, st, id, i);
  if (!res.fits && st.options.help) { res.back = true; return res; }
  st.log.push([id, i]);
  st.moves++;
  st.basket.splice(st.basket.indexOf(id), 1);
  o.works.push(id);
  res.placed = true;
  if (o.works.length >= st.slots) {
    st.stars++;
    st.hall.push({ room: o.room, works: o.works.slice() });
    res.full = { room: o.room, works: o.works.slice() };
    const r = nextRoom(st);
    if (r) { st.open[i] = { room: r, works: [], since: st.moves }; res.opened.push(r); } else st.open.splice(i, 1);
    const target = Math.min(st.options.rooms, data.params.start_rooms + st.hall.length);
    while (st.open.length < target) {
      const more = nextRoom(st);
      if (!more) break;
      st.open.push({ room: more, works: [], since: st.moves });
      res.opened.push(more);
    }
  }
  // A basket work whose room was just finished, and that fits no other open room with a free
  // place, goes back to the pool: the basket only ever offers works a room on screen can take.
  st.basket = st.basket.filter((b) => roomsFor(data, st, b).length);
  fillBasket(data, st);
  st.turn = (st.turn + 1) % st.players.length;
  res.turn = st.players[st.turn];
  return res;
}

/** A museum as it is saved: enough to replay it. */
export function save(st) {
  return { v: SAVE_VERSION, seed: st.seed, players: st.start.players.slice(), options: { ...st.start.options }, log: JSON.parse(JSON.stringify(st.log)) };
}

/** A saved museum, replayed. Moves that no longer apply (a changed dataset) are skipped. */
export function load(data, saved) {
  const st = newMuseum(data, { seed: saved.seed, players: saved.players, rooms: saved.options?.rooms, help: saved.options?.help });
  for (const [a, b] of saved.log || []) {
    if (a === '@options') setOptions(data, st, b);
    else if (a === '@players') setPlayers(st, b);
    else place(data, st, a, b);
  }
  return st;
}

/** Changes the options of a museum in play (rooms on screen, help) without changing what is in it. */
export function setOptions(data, st, options) {
  st.log.push(['@options', { ...options }]);
  Object.assign(st.options, options);
  st.options.rooms = Math.max(2, Math.min(4, st.options.rooms | 0));
  while (st.open.length < Math.min(st.options.rooms, data.params.start_rooms + st.hall.length)) {
    const r = nextRoom(st);
    if (!r) break;
    st.open.push({ room: r, works: [], since: st.moves });
  }
  // Rooms beyond the limit close only if empty; a started room stays to be finished.
  for (let i = st.open.length - 1; i >= 0 && st.open.length > st.options.rooms; i--) {
    if (!st.open[i].works.length) { st.queue.unshift(st.open[i].room); st.open.splice(i, 1); }
  }
  st.basket = st.basket.filter((id) => roomsFor(data, st, id).length);
  fillBasket(data, st);
}

/** Changes the players (co-op on one screen); the turn goes to the first. */
export function setPlayers(st, players) {
  st.log.push(['@players', players.slice()]);
  st.players = players.length ? players.slice() : ['fox'];
  st.turn = 0;
}

/** A random seed for a new museum. */
export function freshSeed() {
  const a = new Uint32Array(2);
  (globalThis.crypto || { getRandomValues: (x) => { x[0] = Date.now(); x[1] = Math.random() * 1e9; return x; } }).getRandomValues(a);
  return `${a[0].toString(36)}${a[1].toString(36)}`;
}

export { rand };
