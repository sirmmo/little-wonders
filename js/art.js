// The game's pictures, drawn here as SVG so that nothing but its own files is ever loaded: each
// room's sign (a picture, never a word), the players' animal tokens, and a few buttons. Every
// picture is a 100×100 viewBox; `svg(name)` gives its markup.

const S = (body, extra = '') => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" ${extra}>${body}</svg>`;

const splat = (fill) => `
  <path d="M50 10c8 0 11 9 18 8s14-6 17 2-4 12 0 19 12 10 8 18-13 5-16 12 1 16-7 19-12-4-20-2-12 10-20 6-3-12-10-16-17 0-17-8 7-11 5-18-11-10-6-17 13-2 16-9-2-15 5-18 11 5 17 0z" fill="${fill}"/>
  <ellipse cx="38" cy="36" rx="10" ry="6" fill="#fff" opacity=".45" transform="rotate(-30 38 36)"/>`;

export const ICONS = {
  animals: S(`
    <path d="M20 44 L24 12 L44 30 Z" fill="#e9963f"/><path d="M80 44 L76 12 L56 30 Z" fill="#e9963f"/>
    <path d="M26 38 L27 22 L38 32 Z" fill="#f7c9a8"/><path d="M74 38 L73 22 L62 32 Z" fill="#f7c9a8"/>
    <ellipse cx="50" cy="56" rx="34" ry="30" fill="#f0a24a"/>
    <path d="M36 32 q4 8 0 14 M50 28 q0 9 0 16 M64 32 q-4 8 0 14" stroke="#d47f2a" stroke-width="4" fill="none" stroke-linecap="round"/>
    <ellipse cx="50" cy="68" rx="16" ry="12" fill="#fff3e4"/>
    <circle cx="37" cy="52" r="6" fill="#2b2118"/><circle cx="63" cy="52" r="6" fill="#2b2118"/>
    <circle cx="39" cy="50" r="2" fill="#fff"/><circle cx="65" cy="50" r="2" fill="#fff"/>
    <path d="M46 62 h8 l-4 5 z" fill="#e5708a"/>
    <path d="M50 67 q-5 6 -10 2 M50 67 q5 6 10 2" stroke="#2b2118" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M30 64 h-16 M30 69 l-15 4 M70 64 h16 M70 69 l15 4" stroke="#2b2118" stroke-width="2" stroke-linecap="round"/>`),
  birds: S(`
    <path d="M18 70 q20 4 30 -8" stroke="#8a6a3a" stroke-width="5" fill="none" stroke-linecap="round"/>
    <ellipse cx="52" cy="54" rx="28" ry="24" fill="#4fa8dc"/>
    <circle cx="68" cy="36" r="16" fill="#4fa8dc"/>
    <path d="M82 34 l14 5 l-14 5 z" fill="#f5a623"/>
    <circle cx="71" cy="33" r="4.5" fill="#1d2b36"/><circle cx="72.5" cy="31.5" r="1.5" fill="#fff"/>
    <path d="M30 50 q14 -10 30 4 q-14 14 -30 -4z" fill="#2f7fb8"/>
    <path d="M26 52 l-16 -10 l4 14 z" fill="#2f7fb8"/>
    <ellipse cx="58" cy="64" rx="14" ry="9" fill="#bfe3f6"/>
    <path d="M46 78 v10 M58 78 v10" stroke="#f5a623" stroke-width="4" stroke-linecap="round"/>`),
  horses: S(`
    <path d="M30 92 C28 70 30 56 38 44 C32 40 30 30 36 22 L40 30 C44 22 50 18 56 18 C70 18 84 34 88 52 C90 60 84 66 76 62 C70 59 66 54 60 54 C58 66 62 80 66 92 Z" fill="#b5713b"/>
    <path d="M56 18 C50 22 44 26 40 36 C36 46 34 60 34 74 C30 60 28 46 34 34 C38 26 46 18 56 18Z" fill="#5a3418"/>
    <path d="M40 30 l-4 -12 l8 8z" fill="#5a3418"/>
    <circle cx="66" cy="34" r="4.5" fill="#21140a"/><circle cx="67.5" cy="32.5" r="1.4" fill="#fff"/>
    <ellipse cx="84" cy="56" rx="3" ry="2.2" fill="#21140a"/>
    <path d="M70 58 q6 4 12 2" stroke="#21140a" stroke-width="2" fill="none" stroke-linecap="round"/>`),
  creatures: S(`
    <path d="M30 30 l-6 -18 l14 12z M52 24 l2 -18 l8 16z" fill="#f2c94c"/>
    <path d="M14 60 C14 34 34 22 56 24 C78 26 92 40 92 58 C92 76 76 84 58 84 C40 84 30 92 18 86 C10 80 14 70 14 60Z" fill="#5fbf6a"/>
    <path d="M22 34 l-8 -8 M28 26 l-4 -12" stroke="#3f9a4c" stroke-width="0"/>
    <circle cx="44" cy="46" r="10" fill="#fff"/><circle cx="46" cy="47" r="6" fill="#1f2a1f"/><circle cx="48" cy="44.5" r="2" fill="#fff"/>
    <circle cx="80" cy="56" r="3" fill="#2d6b35"/><circle cx="88" cy="54" r="2.5" fill="#2d6b35"/>
    <path d="M54 68 q14 10 30 -2" stroke="#1f2a1f" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <circle cx="36" cy="64" r="5" fill="#f59fb0" opacity=".8"/>
    <path d="M16 54 l-10 -6 l2 10 M18 66 l-12 2 l8 6" fill="#3f9a4c"/>
    <circle cx="94" cy="30" r="6" fill="#fff" opacity=".9"/><circle cx="86" cy="22" r="4" fill="#fff" opacity=".8"/><circle cx="96" cy="16" r="3" fill="#fff" opacity=".7"/>`),
  sea: S(`
    <path d="M52 12 L52 58 L80 58 Z" fill="#fff"/><path d="M48 20 L48 58 L28 58 Z" fill="#ffe2a8"/>
    <path d="M50 10 V62" stroke="#7a4a24" stroke-width="3"/>
    <path d="M22 62 H82 L74 74 H30 Z" fill="#c0392b"/>
    <path d="M0 78 q12 -10 25 0 t25 0 t25 0 t25 0 V100 H0Z" fill="#2f86d6"/>
    <path d="M0 88 q12 -8 25 0 t25 0 t25 0 t25 0 V100 H0Z" fill="#1d5fa8"/>
    <path d="M14 90 q5 -5 10 0 q-5 5 -10 0z M24 90 l5 -4 v8z" fill="#f5a623"/>`),
  flowers: S(`
    <path d="M50 58 V96" stroke="#3f9a4c" stroke-width="5" stroke-linecap="round"/>
    <path d="M50 80 q-16 -2 -22 -14 q16 0 22 14z M50 86 q16 -2 22 -14 q-16 0 -22 14z" fill="#5fbf6a"/>
    <g fill="#f06d9b">
      <circle cx="50" cy="22" r="13"/><circle cx="68" cy="35" r="13"/><circle cx="61" cy="56" r="13"/><circle cx="39" cy="56" r="13"/><circle cx="32" cy="35" r="13"/>
    </g>
    <circle cx="50" cy="40" r="11" fill="#f9d649"/><circle cx="46" cy="37" r="3" fill="#fff" opacity=".6"/>
    <g transform="translate(76 70) rotate(-15)">
      <ellipse cx="-6" cy="-4" rx="7" ry="9" fill="#7ac6f0"/><ellipse cx="6" cy="-4" rx="7" ry="9" fill="#7ac6f0"/>
      <ellipse cx="-5" cy="7" rx="5" ry="6" fill="#4fa8dc"/><ellipse cx="5" cy="7" rx="5" ry="6" fill="#4fa8dc"/>
      <rect x="-1.5" y="-10" width="3" height="22" rx="1.5" fill="#2b2118"/>
    </g>`),
  fruit: S(`
    <path d="M50 26 C40 16 18 18 16 44 C14 70 32 92 44 90 C48 89 52 89 56 90 C68 92 86 70 84 44 C82 18 60 16 50 26Z" fill="#e24a3b"/>
    <path d="M50 26 C48 18 46 12 42 8" stroke="#6b3f1f" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M52 20 C58 8 74 8 78 14 C70 22 60 24 52 20Z" fill="#5fbf6a"/>
    <ellipse cx="32" cy="42" rx="6" ry="11" fill="#fff" opacity=".45" transform="rotate(20 32 42)"/>`),
  music: S(`
    <path d="M36 72 V22 L82 12 V62" stroke="#3a2a6b" stroke-width="6" fill="none" stroke-linejoin="round"/>
    <path d="M36 22 L82 12 V24 L36 34 Z" fill="#3a2a6b"/>
    <ellipse cx="26" cy="74" rx="13" ry="10" fill="#e2463f" transform="rotate(-20 26 74)"/>
    <ellipse cx="72" cy="64" rx="13" ry="10" fill="#e2463f" transform="rotate(-20 72 64)"/>
    <ellipse cx="22" cy="71" rx="4" ry="2.5" fill="#fff" opacity=".5" transform="rotate(-20 22 71)"/>
    <ellipse cx="68" cy="61" rx="4" ry="2.5" fill="#fff" opacity=".5" transform="rotate(-20 68 61)"/>`),
  faces: S(`
    <circle cx="50" cy="52" r="38" fill="#ffd166"/>
    <circle cx="36" cy="44" r="5.5" fill="#2b2118"/><circle cx="64" cy="44" r="5.5" fill="#2b2118"/>
    <circle cx="37.5" cy="42.5" r="1.8" fill="#fff"/><circle cx="65.5" cy="42.5" r="1.8" fill="#fff"/>
    <circle cx="28" cy="60" r="7" fill="#f59fb0" opacity=".85"/><circle cx="72" cy="60" r="7" fill="#f59fb0" opacity=".85"/>
    <path d="M34 62 q16 18 32 0" stroke="#2b2118" stroke-width="4.5" fill="none" stroke-linecap="round"/>
    <path d="M20 30 q10 -22 30 -20 q20 -2 30 20 q-14 -10 -30 -8 q-16 -2 -30 8z" fill="#8a5a3c"/>`),
  red: S(splat('#e2463f')),
  blue: S(splat('#3a6fd8')),
  yellow: S(splat('#f0c419')),
};

export const TOKENS = {
  fox: S(`
    <circle cx="50" cy="50" r="48" fill="#fff6ea"/>
    <path d="M18 22 L36 44 L22 52Z M82 22 L64 44 L78 52Z" fill="#e8813a"/>
    <path d="M22 30 L32 44 L25 47Z M78 30 L68 44 L75 47Z" fill="#3a2516"/>
    <path d="M14 46 C20 36 34 34 50 34 C66 34 80 36 86 46 C80 62 66 80 50 84 C34 80 20 62 14 46Z" fill="#e8813a"/>
    <path d="M14 46 C26 52 38 56 50 84 C34 80 20 62 14 46Z M86 46 C74 52 62 56 50 84 C66 80 80 62 86 46Z" fill="#fff"/>
    <circle cx="38" cy="52" r="5" fill="#2b2118"/><circle cx="62" cy="52" r="5" fill="#2b2118"/>
    <circle cx="39.5" cy="50.5" r="1.6" fill="#fff"/><circle cx="63.5" cy="50.5" r="1.6" fill="#fff"/>
    <ellipse cx="50" cy="76" rx="5" ry="4" fill="#2b2118"/>`),
  bear: S(`
    <circle cx="50" cy="50" r="48" fill="#fff6ea"/>
    <circle cx="24" cy="26" r="12" fill="#8a5a3c"/><circle cx="76" cy="26" r="12" fill="#8a5a3c"/>
    <circle cx="24" cy="26" r="6" fill="#d9a77e"/><circle cx="76" cy="26" r="6" fill="#d9a77e"/>
    <circle cx="50" cy="54" r="34" fill="#8a5a3c"/>
    <ellipse cx="50" cy="66" rx="16" ry="12" fill="#d9a77e"/>
    <circle cx="37" cy="48" r="5" fill="#2b2118"/><circle cx="63" cy="48" r="5" fill="#2b2118"/>
    <circle cx="38.5" cy="46.5" r="1.6" fill="#fff"/><circle cx="64.5" cy="46.5" r="1.6" fill="#fff"/>
    <ellipse cx="50" cy="61" rx="6" ry="4.5" fill="#2b2118"/>
    <path d="M44 70 q6 5 12 0" stroke="#2b2118" stroke-width="2.5" fill="none" stroke-linecap="round"/>`),
  owl: S(`
    <circle cx="50" cy="50" r="48" fill="#fff6ea"/>
    <path d="M22 26 L30 38 L36 28Z M78 26 L70 38 L64 28Z" fill="#6c63b5"/>
    <ellipse cx="50" cy="58" rx="32" ry="32" fill="#6c63b5"/>
    <ellipse cx="50" cy="72" rx="18" ry="14" fill="#b9b3e6"/>
    <circle cx="36" cy="48" r="12" fill="#fff"/><circle cx="64" cy="48" r="12" fill="#fff"/>
    <circle cx="36" cy="48" r="6" fill="#2b2118"/><circle cx="64" cy="48" r="6" fill="#2b2118"/>
    <circle cx="38" cy="46" r="2" fill="#fff"/><circle cx="66" cy="46" r="2" fill="#fff"/>
    <path d="M46 56 L54 56 L50 64Z" fill="#f5a623"/>`),
  frog: S(`
    <circle cx="50" cy="50" r="48" fill="#fff6ea"/>
    <circle cx="32" cy="32" r="13" fill="#4f9a52"/><circle cx="68" cy="32" r="13" fill="#4f9a52"/>
    <circle cx="32" cy="31" r="8" fill="#fff"/><circle cx="68" cy="31" r="8" fill="#fff"/>
    <circle cx="33" cy="32" r="4.5" fill="#2b2118"/><circle cx="69" cy="32" r="4.5" fill="#2b2118"/>
    <ellipse cx="50" cy="62" rx="36" ry="26" fill="#4f9a52"/>
    <ellipse cx="50" cy="72" rx="22" ry="12" fill="#a8d89a"/>
    <path d="M32 60 q18 14 36 0" stroke="#24502a" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <circle cx="26" cy="64" r="5" fill="#f59fb0" opacity=".7"/><circle cx="74" cy="64" r="5" fill="#f59fb0" opacity=".7"/>`),
};

export const UI = {
  play: S(`<circle cx="50" cy="50" r="46" fill="#3fa34d"/><path d="M40 28 L74 50 L40 72Z" fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>`),
  star: S(`<path d="M50 6 L62 36 L94 38 L69 58 L78 90 L50 72 L22 90 L31 58 L6 38 L38 36Z" fill="#ffc83d" stroke="#e09a12" stroke-width="4" stroke-linejoin="round"/><path d="M40 34 L50 14 L54 34Z" fill="#fff" opacity=".5"/>`),
  grownups: S(`<rect x="22" y="44" width="56" height="44" rx="10" fill="#8b6f5a"/><path d="M34 44 V32 a16 16 0 0 1 32 0 V44" stroke="#8b6f5a" stroke-width="8" fill="none"/><circle cx="50" cy="62" r="7" fill="#f6ecdc"/><rect x="47" y="64" width="6" height="12" rx="3" fill="#f6ecdc"/>`),
  back: S(`<circle cx="50" cy="50" r="46" fill="#e8813a"/><path d="M60 26 L34 50 L60 74" stroke="#fff" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`),
  hand: S(`<path d="M40 92 C30 84 18 70 16 60 C14 52 22 50 28 56 L36 64 V20 C36 13 46 13 46 20 V48 V14 C46 7 56 7 56 14 V48 V18 C56 11 66 11 66 18 V50 V28 C66 21 76 21 76 28 V62 C76 78 68 88 60 92Z" fill="#fff" stroke="#3a2516" stroke-width="4" stroke-linejoin="round"/>`),
  check: S(`<circle cx="50" cy="50" r="46" fill="#3fa34d"/><path d="M28 52 L44 68 L74 34" stroke="#fff" stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`),
};

/** Small pictures for the stories: a bird, a butterfly, a note, a heart, a bubble, a petal, a puff, a "z". */
export const BITS = {
  bird: S(`<path d="M10 50 q20 -24 40 0 q20 -24 40 0 q-20 -10 -40 6 q-20 -16 -40 -6z" fill="#2f5d7c"/>`),
  butterfly: S(`<ellipse cx="34" cy="40" rx="20" ry="24" fill="#f06d9b"/><ellipse cx="66" cy="40" rx="20" ry="24" fill="#f9d649"/><ellipse cx="36" cy="72" rx="14" ry="16" fill="#f59fb0"/><ellipse cx="64" cy="72" rx="14" ry="16" fill="#ffe27a"/><rect x="46" y="20" width="8" height="66" rx="4" fill="#2b2118"/>`),
  note: S(`<path d="M40 76 V20 L76 12 V30 L48 36 V76" fill="#3a2a6b"/><ellipse cx="32" cy="78" rx="14" ry="10" fill="#3a2a6b"/>`),
  heart: S(`<path d="M50 88 C20 64 8 48 12 32 C16 16 38 12 50 30 C62 12 84 16 88 32 C92 48 80 64 50 88Z" fill="#f06d7b"/>`),
  bubble: S(`<circle cx="50" cy="50" r="40" fill="#bfe3f6" opacity=".7" stroke="#fff" stroke-width="5"/><circle cx="36" cy="36" r="8" fill="#fff" opacity=".8"/>`),
  petal: S(`<path d="M50 10 C76 30 76 70 50 90 C24 70 24 30 50 10Z" fill="#f7a6c3"/>`),
  puff: S(`<circle cx="36" cy="56" r="22" fill="#fff"/><circle cx="60" cy="44" r="26" fill="#fff"/><circle cx="74" cy="62" r="18" fill="#fff"/>`),
  zzz: S(`<path d="M24 24 H64 L24 76 H72" stroke="#5a4fa0" stroke-width="10" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`),
  sparkle: S(`<path d="M50 4 L58 42 L96 50 L58 58 L50 96 L42 58 L4 50 L42 42Z" fill="#ffe27a"/>`),
  wave: `<svg viewBox="0 0 400 60" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M0 30 q25 -25 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 V60 H0Z" fill="#2f86d6" opacity=".85"/></svg>`,
};

export const svg = (name) => ICONS[name] || TOKENS[name] || UI[name] || BITS[name] || '';
