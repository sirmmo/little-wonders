// Gentle sounds, made in the browser (Web Audio): no recordings, nothing fetched. Soft marimba-like
// notes on a pentatonic scale, so that any two sounds together are pleasant. `sound.on` switches
// them (the parent corner); every sound played is also noted in `sound.played` for the tests.

let ctx = null;
let master = null;

export const sound = { on: true, played: [] };

function audio() {
  if (!ctx) {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.18;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

/** Called on the first touch: browsers only let a page make sound after one. */
export function unlock() { audio(); }

const NOTE = { C4: 261.6, D4: 293.7, E4: 329.6, G4: 392, A4: 440, C5: 523.3, D5: 587.3, E5: 659.3, G5: 784, A5: 880, C6: 1046.5, E6: 1318.5, G3: 196, A3: 220 };

function tone(freq, at, dur = 0.35, { type = 'triangle', vol = 1, slide = 0 } = {}) {
  const a = ctx;
  const t = a.currentTime + at;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

const seq = (notes, step = 0.14, opts) => notes.forEach((n, i) => n && tone(NOTE[n] || n, i * step, opts?.dur || 0.4, opts));

const SOUNDS = {
  pick: () => tone(620, 0, 0.12, { type: 'sine', vol: 0.7, slide: 1.5 }),
  place: () => seq(['C5', 'E5', 'G5'], 0.09, { dur: 0.45 }),
  back: () => { tone(NOTE.G4, 0, 0.22, { type: 'sine', vol: 0.6, slide: 0.8 }); tone(NOTE.E4, 0.18, 0.3, { type: 'sine', vol: 0.5, slide: 1.05 }); },
  turn: () => seq(['G4', 'C5'], 0.12, { dur: 0.5, type: 'sine' }),
  star: () => seq(['C6', 'E6', 'G5', 'C6', 'E6'], 0.07, { dur: 0.35, type: 'sine', vol: 0.6 }),
  open: () => seq(['D5', 'A5'], 0.1, { dur: 0.5, type: 'sine', vol: 0.6 }),
  hint: () => seq(['E5', 'G5'], 0.12, { dur: 0.3, type: 'sine', vol: 0.5 }),
  // The voice's stand-in when no voice speaks the language: a little sung "da-da!".
  chirp: () => seq(['G4', 'C5', 'E5'], 0.11, { dur: 0.3, type: 'sine', vol: 0.6 }),
};

// Each room's story has its own little tune (game/rooms.json `story`).
const TUNES = {
  wake: ['C5', 'E5', 'G5', 'E5', 'C5', 'G4', 'C5'],
  fly: ['G5', 'A5', 'G5', 'E5', 'G5', 'A5', 'C6'],
  gallop: ['C5', null, 'C5', 'G4', 'C5', null, 'C5', 'E5'],
  puff: ['A4', 'C5', 'E5', 'A5', 'E5', 'C5', 'A5'],
  waves: ['G4', 'C5', 'E5', 'D5', 'C5', 'A4', 'G4'],
  bloom: ['E5', 'G5', 'A5', 'G5', 'E5', 'D5', 'E5'],
  bounce: ['C5', 'G4', 'C5', 'G4', 'E5', 'C5', 'G5'],
  notes: ['C5', 'D5', 'E5', 'G5', 'A5', 'G5', 'E5', 'C6'],
  smile: ['E5', 'D5', 'C5', 'D5', 'E5', 'E5', 'E5'],
  colour: ['C5', 'E5', 'G5', 'C6', 'G5', 'E5', 'C6'],
};

export function play(name) {
  sound.played.push(name);
  if (!sound.on || !audio()) return;
  try { (SOUNDS[name] || (() => {}))(); } catch { /* never let a sound break the game */ }
}

export function tune(story) {
  sound.played.push(`tune:${story}`);
  if (!sound.on || !audio()) return;
  try { seq(TUNES[story] || TUNES.colour, 0.2, { dur: 0.5 }); } catch { /* ignore */ }
}
