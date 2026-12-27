"""Contact sheets of the candidates, for the visual review: each image with its number, id, word
and rooms, 36 to a sheet, in the order of curation/candidates.tsv.

  env -u PYTHONPATH uv run --isolated --no-project --python-preference only-managed --with pillow \\
      python tools/sheets.py <wunderkammer folder> <out folder> [kept]

With `kept`, the sheets show the works kept (data/works.json), room by room, for a second look.
"""
import json
import os, sys
from PIL import Image, ImageDraw, ImageFont

COLS, ROWS, TILE, LABEL = 6, 6, 210, 34

def main():
    src, out = sys.argv[1], sys.argv[2]
    here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    rows = [l.rstrip('\n').split('\t') for l in open(os.path.join(here, 'curation', 'candidates.tsv'))][1:]
    if len(sys.argv) > 3 and sys.argv[3] == 'kept':
        works = json.load(open(os.path.join(here, 'data', 'works.json')))['works']
        rows = sorted(([w['id'], ','.join(w['rooms']), w['word']['en']] for w in works), key=lambda r: (r[1], r[0]))
    os.makedirs(out, exist_ok=True)
    font = ImageFont.load_default(size=13)
    per = COLS * ROWS
    for s in range(0, len(rows), per):
        sheet = Image.new('RGB', (COLS * TILE, ROWS * (TILE + LABEL)), 'white')
        d = ImageDraw.Draw(sheet)
        for k, r in enumerate(rows[s:s + per]):
            x, y = (k % COLS) * TILE, (k // COLS) * (TILE + LABEL)
            im = Image.open(os.path.join(src, 'data', 'img', r[0] + '.webp')).convert('RGB')
            im.thumbnail((TILE - 8, TILE - 8))
            sheet.paste(im, (x + (TILE - im.width) // 2, y + (TILE - im.height) // 2))
            d.text((x + 3, y + TILE), f'{s + k} {r[0]}', fill='black', font=font)
            d.text((x + 3, y + TILE + 15), f'{r[2]} [{r[1]}]'[:34], fill='#a00', font=font)
        sheet.save(os.path.join(out, f'sheet-{s // per:02d}.jpg'), quality=80)
    print((len(rows) + per - 1) // per, 'sheets')

main()
