// The little museum's rules (js/museum.js): the basket always offers works that fit a room with a
// free place, a work goes in a room it belongs to, or floats back (help on) or stays (help off),
// a full room gives one star to everyone and opens the next, more rooms open as rooms are
// finished, the turn passes round the players, and a museum replays exactly from its save.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { prepare, newMuseum, place, roomsFor, fits, save, load, setOptions, setPlayers } from '../js/museum.js';

const root = new URL('../', import.meta.url);
const data = prepare(JSON.parse(readFileSync(new URL('data/works.json', root), 'utf8')), JSON.parse(readFileSync(new URL('game/rooms.json', root), 'utf8')));

/** A move that fits: the basket work for the fullest open room. */
function goodMove(st) {
  const order = st.open.map((o, i) => ({ i, n: o.works.length })).sort((a, b) => b.n - a.n);
  for (const { i } of order) for (const id of st.basket) if (roomsFor(data, st, id).includes(i)) return [id, i];
  return null;
}

/** A move a child might make: any basket work, into any open room it fits (seeded). */
let lcg = 12345;
function anyMove(st) {
  const moves = [];
  for (const id of st.basket) for (const i of roomsFor(data, st, id)) moves.push([id, i]);
  lcg = (lcg * 1103515245 + 12345) % 2147483648;
  return moves[lcg % moves.length];
}

/** A move that does not fit, if the basket has one. */
function badMove(st) {
  for (const id of st.basket) for (let i = 0; i < st.open.length; i++) if (!fits(data, st, id, i) && st.open[i].works.length < st.slots) return [id, i];
  return null;
}

const snapshot = (st) => JSON.stringify({ open: st.open, basket: st.basket, hall: st.hall, stars: st.stars, turn: st.turn, players: st.players, rng: st.rng });

test('a new museum: two rooms, a basket of three that all fit an open room', () => {
  const st = newMuseum(data, { seed: 'a' });
  assert.equal(st.open.length, 2);
  assert.notEqual(st.open[0].room, st.open[1].room);
  assert.equal(st.basket.length, 3);
  assert.equal(new Set(st.basket).size, 3);
  for (const id of st.basket) assert.ok(roomsFor(data, st, id).length, `${id} fits no open room`);
  assert.equal(st.stars, 0);
});

test('the same seed makes the same museum; another seed another', () => {
  const a = newMuseum(data, { seed: 'same' });
  const b = newMuseum(data, { seed: 'same' });
  assert.equal(snapshot(a), snapshot(b));
  for (let k = 0; k < 30; k++) { const m = goodMove(a); place(data, a, ...m); place(data, b, ...m); }
  assert.equal(snapshot(a), snapshot(b));
  const seeds = new Set(['x1', 'x2', 'x3', 'x4', 'x5'].map((s) => { const st = newMuseum(data, { seed: s }); return st.open.map((o) => o.room).join() + st.basket.join(); }));
  assert.ok(seeds.size > 1, 'different seeds, different museums');
});

test('a work that fits goes in, the turn passes; one that does not floats back with help, the turn stays', () => {
  const st = newMuseum(data, { seed: 'turns', players: ['fox', 'bear', 'owl'] });
  const bad = badMove(st);
  if (bad) {
    const before = snapshot(st);
    const r = place(data, st, ...bad);
    assert.equal(r.placed, false);
    assert.equal(r.back, true);
    assert.equal(snapshot(st), before, 'nothing changed, the same player again');
  }
  const [id, i] = goodMove(st);
  const r = place(data, st, id, i);
  assert.equal(r.placed, true);
  assert.equal(r.fits, true);
  assert.ok(st.open[i].works.includes(id) || r.full);
  assert.ok(!st.basket.includes(id));
  assert.equal(st.basket.length, 3);
  assert.equal(r.turn, 'bear');
  place(data, st, ...goodMove(st));
  assert.equal(st.players[st.turn], 'owl');
  place(data, st, ...goodMove(st));
  assert.equal(st.players[st.turn], 'fox');
});

test('with help off, a work stays wherever it is put', () => {
  const st = newMuseum(data, { seed: 'free', help: false });
  let bad = badMove(st);
  for (let k = 0; !bad && k < 20; k++) { place(data, st, ...goodMove(st)); bad = badMove(st); }
  assert.ok(bad, 'found a work that does not fit');
  const r = place(data, st, ...bad);
  assert.equal(r.placed, true);
  assert.equal(r.fits, false);
});

test('a full room gives a star and goes to the hall; rooms open up to the limit, never twice at once', () => {
  for (const rooms of [2, 3, 4]) {
    const st = newMuseum(data, { seed: `full-${rooms}`, rooms });
    let stars = 0;
    for (let k = 0; k < 200; k++) {
      const m = goodMove(st);
      assert.ok(m, `move ${k}: the basket always has a work that fits`);
      const r = place(data, st, ...m);
      if (r.full) {
        stars++;
        assert.equal(r.full.works.length, st.slots);
        assert.ok(r.opened.length >= 1, 'a new room opens');
      }
      assert.equal(st.stars, stars);
      assert.equal(st.hall.length, stars);
      assert.equal(st.open.length, Math.min(rooms, 2 + stars));
      assert.equal(new Set(st.open.map((o) => o.room)).size, st.open.length, 'no room open twice');
      assert.equal(st.basket.length, 3);
      for (const id of st.basket) assert.ok(roomsFor(data, st, id).length, `${id} fits an open room`);
      const inRooms = st.open.flatMap((o) => o.works);
      assert.equal(new Set([...inRooms, ...st.basket]).size, inRooms.length + st.basket.length, 'no work twice in play');
    }
    assert.ok(stars >= 40, `${stars} stars in 200 moves`);
  }
});

test('no room waits long for its works: every open room is offered a work within three moves', () => {
  const st = newMuseum(data, { seed: 'wait', rooms: 4 });
  const waiting = new Map();
  for (let k = 0; k < 300; k++) {
    st.open.forEach((o, i) => {
      const offered = st.basket.some((id) => fits(data, st, id, i));
      const n = offered ? 0 : (waiting.get(o.room) || 0) + 1;
      waiting.set(o.room, n);
      assert.ok(n <= 3, `room ${o.room} offered nothing for ${n} moves`);
    });
    place(data, st, ...anyMove(st));
  }
});

test('every room is visited in a long game', () => {
  const st = newMuseum(data, { seed: 'long', rooms: 4 });
  for (let k = 0; k < 400; k++) place(data, st, ...anyMove(st));
  const seen = new Set(st.hall.map((h) => h.room));
  for (const id of st.usable) assert.ok(seen.has(id), `room ${id} was finished at least once`);
});

test('a saved museum replays exactly, with its changes of players and rooms', () => {
  const st = newMuseum(data, { seed: 'save', players: ['fox'] });
  for (let k = 0; k < 9; k++) place(data, st, ...goodMove(st));
  setPlayers(st, ['fox', 'frog']);
  for (let k = 0; k < 5; k++) place(data, st, ...goodMove(st));
  setOptions(data, st, { rooms: 2, help: false });
  for (let k = 0; k < 7; k++) place(data, st, ...goodMove(st));
  const again = load(data, JSON.parse(JSON.stringify(save(st))));
  assert.equal(snapshot(again), snapshot(st));
});

test('fewer rooms on screen: a started room stays to be finished', () => {
  const st = newMuseum(data, { seed: 'fewer', rooms: 4 });
  while (st.open.length < 4) place(data, st, ...goodMove(st));
  const [id, i] = goodMove(st);
  place(data, st, id, i);
  const started = st.open.filter((o) => o.works.length).map((o) => o.room);
  setOptions(data, st, { rooms: 2 });
  for (const r of started) assert.ok(st.open.some((o) => o.room === r), `${r} stays`);
  assert.ok(st.open.length <= Math.max(2, started.length));
  for (const b of st.basket) assert.ok(roomsFor(data, st, b).length);
});
