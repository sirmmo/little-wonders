// The optional voice: names what the child picks ("a cat!", "un gatto!"), the room it goes to and
// whose turn it is, with the browser's own speech synthesis, in English or Italian, using only voices
// that speak on the device itself (never a browser's online voices). Nothing is sent anywhere and no recording of anyone is used. When the browser has no voice for the
// language (or none at all), a little sung chirp (js/sound.js) stands in. Switched in the parent
// corner (`voice.on`). Everything said is noted in `voice.said` for the tests.
import { play } from './sound.js';

export const voice = { on: true, lang: 'en', said: [], available: false };

const synth = () => globalThis.speechSynthesis;

function pickVoice(lang) {
  const s = synth();
  if (!s) return null;
  const all = s.getVoices() || [];
  const mine = all.filter((v) => (v.lang || '').toLowerCase().startsWith(lang));
  // Only a voice that speaks on this device: some browsers offer voices that send the text to a
  // server to be spoken (localService false), and the game makes no calls to anyone.
  return mine.find((v) => v.localService) || null;
}

export function refreshVoices() {
  voice.available = !!pickVoice(voice.lang);
  return voice.available;
}

if (synth() && 'onvoiceschanged' in synth()) synth().addEventListener?.('voiceschanged', refreshVoices);

/** Says a line, in the current language, gently; or chirps if no voice can. */
export function say(text, { chirp = true } = {}) {
  if (!text) return;
  voice.said.push(text);
  if (!voice.on) return;
  const v = pickVoice(voice.lang);
  if (!v) { if (chirp) play('chirp'); return; }
  try {
    const s = synth();
    s.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = v;
    u.lang = v.lang;
    u.rate = 0.88;
    u.pitch = 1.15;
    u.volume = 0.9;
    s.speak(u);
  } catch { if (chirp) play('chirp'); }
}

export function hush() { try { synth()?.cancel(); } catch { /* ignore */ } }
