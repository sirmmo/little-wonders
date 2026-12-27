# How the works were chosen

Little Wonders (Piccole meraviglie) is played by children of four to six, mostly without a grown-up
reading along. So every work in it was chosen on purpose, in two steps: rules first, then a
person looking at every picture. Both steps are in this repository and are re-applied on every
build (`tools/build.mjs`), so the set can be checked and changed.

**The result:** 180 works out of Wunderkammer's 3,482, in twelve rooms.

## Where the works come from

From [Wunderkammer](https://github.com/sirmmo/wunderkammer)'s open dataset, at the commit pinned
in `source.json`. That dataset already carries Wunderkammer's curated corrections of its tags
(`data/overrides.tsv` there), so they come along. Each work keeps its real record: title, maker,
date, museum, accession number, the museum's page, Wikidata, and the image's licence and credit.
The grown-ups' corner shows them, with the links.

| Source | Works | Image licence |
|---|---|---|
| The Metropolitan Museum of Art | 112 | CC0 |
| Art Institute of Chicago | 50 | CC0 |
| Wikidata and Wikimedia Commons | 14 | public domain (per file) |
| Rijksmuseum | 4 | Public Domain Mark |

This follows Wunderkammer's digital rules, which show public-domain images as their sources mark
them. The tabletop edition is stricter: it prints only the Met and the AIC (CC0), and left the
Rijksmuseum's Public Domain Mark and Commons out pending a decision. To do the same here, set
`LICENCES` in `tools/curate.mjs` to `['CC0']`: the set loses 15 works (4 Rijksmuseum, 11 Commons)
and every room keeps enough (the fewest: six works, for the dragons, the horses and music).

## Step 1: the rules (`tools/curate.mjs`)

A work is left out, and `curation/excluded.tsv` says why, when:

1. **Licence.** Its image is not CC0 or public domain, or it has none (the works still in
   copyright: 382).
2. **Made after 1880** (488). The sources mark works public domain by United States law, where
   anything published before 1929 is free. Elsewhere a work is free 70 years after its maker
   died. A maker of a work of 1880 would have died before 1956, so the set stops there, and is
   free everywhere, not only in the United States.
3. **Likely from a burial** (148). Ancient works of the Americas (Mesoamerica and the Andes, made
   before 1550): whistles, vessels, figures and ornaments that open records rarely show were not
   grave goods.
4. **The tabletop policy** (375). Every work listed in `curation/policy-digital.tsv`: the
   tabletop edition's policy (`POLICY.md` in wunderkammer-tavolo), run over all the digital
   works: Benin court objects, sacred and ritual objects of living communities, funerary objects,
   human remains, known restitution claims, and early works with no ownership documented before
   1970.
5. **Provenance flags** in the dataset: colonial-era acquisition, wartime displacement,
   excavated, restituted, or a claim.
6. **Kinds of thing** (319). Arms and armour, always. Coins and medals: small grey discs a child
   cannot make out.
7. **Religion** (290). Wunderkammer's subject "religion" is left out whole: sacred and ritual
   objects, devotional images.
8. **Words** in the title or any subject, kind, department or medium word of the museum's record
   (whole words, in English and, for the Rijksmuseum, some Dutch):
   - nudity (66): nude, Venus, bathers, nymph, satyr, Cupid, putti...;
   - violence (66): battle, soldier, hunt, execution, Judith, Perseus...;
   - weapons (24): sword, dagger, spear, gun, armour, helmet, shield...;
   - death (44): skull, coffin, tomb, funerary, mummy, vanitas, mourning, calavera, relics...;
   - sacred (100): saint, Christ, Buddha, deity, temple, shrine, ritual, mask, amulet, the
     gods...;
   - frightening (13): demon, monster, ghost, snake, spider, wolf, shark, storm, shipwreck...;
   - grown-up matters (168): wine, tobacco, pipe, money, politics, satire, coats of arms,
     calligraphy, manuscripts, maps.
9. **No room.** Nothing in its record says it shows an animal, a bird, a horse, a dragon, the
   sea, a boat, flowers, fruit, music or a face, and its image is not clearly red, blue or yellow
   (486).

What passes is a **candidate**, with its rooms and the word that names it aloud
(`curation/candidates.tsv`): **512**.

### Rooms

A room takes a work when one of its words matches the museum's own subject terms (the Met's
tags, the AIC's subjects, Wikidata's "depicts"), or else the title. The music room also takes
every musical instrument. The colour rooms take a work whose image is mostly of that colour, as
`tools/colours.py` measures it (`curation/colours.json`). Old works are mostly brown, so only
red, blue and yellow-and-gold have rooms: green had too few. The first word that matches names
the work: "a cat!", "un gatto!". A work in a colour room only is named by what it is ("a
teapot", "a vase"), or greeted with "Look!".

## Step 2: looking at every picture

All 512 candidates were looked at, 36 to a contact sheet (`tools/sheets.py`), with their number,
id, word and rooms under each. Then the works kept were looked at again, room by room, in
the game itself, and after the context-free reviewer's reading of the screenshots. **332 were taken out** (`curation/review.tsv`, each with its reason):

- **unsuitable** (64): death (dead game and fish in still lifes, the cast of a body at Pompeii,
  a calavera broadside, a funerary lekythos, an effigy, vultures, ancestor portraits made for
  veneration of the dead); sacred or ritual (votive figures from sanctuaries, a temple bell with
  a deity, conch trumpets, ceremonial rattles and drums, a prayer niche and a prayer rug, a Zen
  priest, a dotaku); violence and weapons (actors and officials with swords, knights and riders
  in armour, a horseman trampling a man, a ledger drawing of a war party); frightening (a roaring
  lion's head, a fierce tiger, stern faces, Manet's raven for Poe's The Raven, human-headed
  guardians); nudity; cups carved from rhinoceros horn; smoke over ships that could be cannon fire; a broken
  conch that looks faintly like a skull;
- **unclear for a child of four** (268): too small, too faint, too dark, too crowded; grey
  engravings and studio photographs; pages of writing; and works whose word did not match the
  picture (a cabinet named for a butterfly no one can see, carpets whose flowers are only a
  pattern, celadons whose flowers are too faint, a melon-shaped teapot in the fruit room).

The review also corrected 20 works' rooms or words (`curation/fixes.tsv`): a boy riding a sheep
is not in the flower room, a round view of the sea is "the sea", not "a ship".

## The rooms and their works

| Room | Works | | Room | Works |
|---|---|---|---|---|
| Animals | 31 | | Fruit | 14 |
| Birds | 25 | | Music | 7 |
| Horses | 6 | | Faces and friends | 40 |
| Dragons and magic creatures | 6 | | Red | 22 |
| The sea and boats | 12 | | Blue | 13 |
| Flowers and butterflies | 41 | | Yellow and gold | 26 |

A work can be in more than one room (a blue bowl with a bird). A room needs more works than its
four places to be played; all twelve have. Boats were merged into the sea and butterflies into the
flowers, which had too few on their own.

## Changing it

- Take a work out: add a row to `curation/review.tsv` (`id`, `out`, reason) and run
  `node tools/build.mjs`.
- Change a work's rooms or word: a row in `curation/fixes.tsv`.
- Change a rule: `tools/curate.mjs`; then look at the new candidates: `tools/sheets.py`.
- A newer Wunderkammer: change the commit in `source.json`, run `node tools/build.mjs`, and look at
  any new candidate before committing (`curation/candidates.tsv` shows what changed).

`tests/data.test.mjs` checks the result: no excluded or flagged work, only CC0 and public-domain
images, nothing after 1880, every record with its links, every room with enough works, and (with
the source at hand) that the build gives exactly the committed set.
