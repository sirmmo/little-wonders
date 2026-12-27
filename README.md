# Little Wonders · Piccole meraviglie

A little museum of real works from the world's open collections, for children of four to six.
No reading at all: the child picks a picture from the basket and puts it in the room whose sign
matches: the animals' room, the birds', the sea's, the red room... When a room is full it comes alive
for a moment (the animals wake up, the waves move, the flowers open) and gives a star. Nobody
loses: no timer, no failing, no score but stars and stickers. One child alone, or two to four
taking turns on the same screen: a parent and a child, brothers and sisters.

Play: https://ingmmo.com/little-wonders/ · Made from [Wunderkammer](https://ingmmo.com/wunderkammer/)

## How it plays

- **The first screen**: four animals (fox, bear, owl, frog). Tap them to choose who plays; tap
  the big green button to start. A hand then shows what to do, and comes back if nothing happens
  for a while.
- **The rooms**: two at first, more as rooms are finished (up to four on screen). Each is shown
  by a picture (a paw print, a bird, a horse, a dragon, a boat on the sea, a flower, an apple,
  music notes, a smiling face, a pot of red, blue or yellow paint) and never by a word. Its empty frames
  show the same picture, faintly.
- **The basket** holds three works, each of which belongs in one of the open rooms. Drag a work
  to a room, or tap it and then tap the room. A work picked up is named aloud ("a cat!", "un
  gatto!") and the rooms it belongs in glow.
- **A wrong room is never punished**: the work floats gently back to the basket and the rooms it
  belongs in light up and wave, whatever the settings (with *gentle help* off, it simply stays
  where it was put).
- **A full room** tells its little story: an animation over the works (the works themselves never
  change) and a tune, then a big star flies to the corner. The room's sticker goes to the
  museum's hall at the top; a new room opens in its place.
- **Playing together**: at each turn the animal whose turn it is comes big to the middle of the
  screen, then sits by the basket, in its colour, and the voice says "Your turn, bear!" ("Tocca all'orso!"). A work that floats back leaves the turn
  where it is. The stars are everyone's.

## The grown-ups' corner

The padlock in the corner opens a gate a pre-reader cannot pass: "tap seven, two, then five",
in words, on a shuffled keypad (1 chance in 504 for random taps). Behind it:

- **settings**, every feature switchable: the voice, the sounds, English or Italian, rooms on
  screen (2 to 4), who is playing, gentle help, glowing rooms, the showing hand, full or calm
  story animations, and a new museum;
- **about the works**: every work in the museum and in the basket, with its real title, maker,
  date, museum, accession number, image licence, and links to the museum's page and Wikidata
  (the only links in the game, opening in a new tab);
- **our museum's picture**: the museum as it is now, as a PNG to save or print;
- **about**: what the game is, how the works were chosen, privacy, licences.

## Privacy

No accounts, no tracking, no advertising, no network calls but the game's own files (a
Content-Security-Policy in the page enforces it). The voice is the browser's speech synthesis,
and only voices that speak on the device are used (some browsers' online voices send the text
to a server: those are never chosen); when there is none, a little tune stands in. No recordings
of anyone. The museum and the settings are kept in this browser only (`localStorage`). No link
leaves the game outside the grown-ups' corner.

## The works

180 works, chosen for young children from Wunderkammer's 3,482, by rules and then by looking at
every picture: see [CURATION.md](CURATION.md). Only images in the public domain (CC0 from the Met
and the Art Institute of Chicago, public domain on Wikimedia Commons, the Rijksmuseum's Public
Domain Mark), only works made by 1880.

The works come from Wunderkammer's dataset at build time, at the commit pinned in `source.json`:

```sh
node tools/build.mjs            # fetch the pinned commit's data/ into .cache/, curate, write
                                # data/works.json, curation/candidates.tsv, curation/excluded.tsv
                                # and the packed images in data/packs/
WUNDERKAMMER=../wunderkammer node tools/build.mjs     # from a local checkout instead
node tools/build.mjs --check    # fails if data/works.json is not what the source makes
npm test                        # the set's rules, the game's rules (Node 18 or later)
```

The images are packed as Wunderkammer packs its own (twelve to a file, `data/packs/index.json`
says where each is): 16 files, about 2.4 MB, all loaded at the start.

## The code

Plain files, no build step but the data: `index.html`, `kids.css`, and `js/`:

| File | Is |
|---|---|
| `js/museum.js` | the rules, pure and deterministic: rooms, basket, turns, stars; a museum is saved as its seed and moves, and replayed |
| `js/main.js` | the page: drawing the museum, touch (drag and tap-tap), the stories, the showing hand |
| `js/parent.js` | the gate, the grown-ups' corner, the museum's picture |
| `js/art.js` | every picture of the game, as SVG: room signs, animal tokens, buttons |
| `js/sound.js`, `js/voice.js` | gentle sounds made in the browser; the optional voice |
| `js/i18n.js` | the grown-ups' words, in English and Italian |
| `js/assets.js` | loading the packed images |
| `js/rng.js` | the seeded generator, from [OpenCurator](https://github.com/sirmmo/opencurator) |
| `game/rooms.json` | the rooms (picture, colour, story, words that put a work in them, in EN and IT), the players, the numbers |

```sh
python3 -m http.server 8000      # then open http://localhost:8000/
# the play-through (Playwright): tablet, phone and desktop, English and Italian
docker run --rm --network host -v $PWD/tests/e2e:/w -w /w mcr.microsoft.com/playwright:v1.60.0-noble \
  sh -c 'npm i --silent && BASE=http://127.0.0.1:8000/ node play.mjs && BASE=http://127.0.0.1:8000/ node picture.mjs'
```

`picture.mjs` makes the museum's picture with one to four players in both languages and checks
that nothing in its header overlaps.

`.github/workflows/pages.yml` builds the set from the pinned source, checks it is the one
committed, runs the tests and the play-through, and deploys the site to GitHub Pages. Every path
is relative, so the site works under `/little-wonders/` or any other base path.

`patches/wunderkammer-title-link.patch` is a small, unapplied patch for Wunderkammer's title page:
a one-way link, "For children aged four to six: Little Wonders" (applied in Wunderkammer).

## Licence

The code is under GPL-3.0-or-later (`LICENSE`). The works' records are CC0 from their museums; their
images are in the public domain as the museums mark them.
