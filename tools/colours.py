"""Measures the colour of each work's image, for the colour rooms. Writes curation/colours.json,
{id: {name, share, shares}}, for the works given (default: every work in the source with an image).

  env -u PYTHONPATH uv run --isolated --no-project --python-preference only-managed --with pillow \\
      python tools/colours.py <wunderkammer folder> [file of ids]

The image is shrunk to 64 pixels. A pixel counts when it is coloured (HSV saturation >= 0.28,
value 0.22 to 0.98); its hue puts it in a band: red (below 14 or from 340 degrees), orange (to 38),
yellow (to 65), green (to 170), cyan (to 195), blue (to 260), purple (to 300), pink. `name` is the
band with the largest share of the whole image, `share` that share. A colour room (game/rooms.json,
`hue`) takes a work whose `name` is its hue with at least its `min_share` (tools/curate.mjs). Old
works are mostly brown (orange), so only red, yellow-and-gold and blue have rooms.
"""
import json, sys, colorsys, os
from PIL import Image

def band(d):
    return ('red' if d < 14 or d >= 340 else 'orange' if d < 38 else 'yellow' if d < 65 else 'green' if d < 170
            else 'cyan' if d < 195 else 'blue' if d < 260 else 'purple' if d < 300 else 'pink')

def measure(path):
    im = Image.open(path).convert('RGB')
    im.thumbnail((64, 64))
    px = list(im.getdata())
    counts = {}
    for r, g, b in px:
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        if s < 0.28 or v < 0.22 or v > 0.98:
            continue
        k = band(h * 360)
        counts[k] = counts.get(k, 0) + 1
    n = len(px)
    shares = {k: round(v / n, 3) for k, v in sorted(counts.items())}
    if not shares:
        return {'name': 'none', 'share': 0, 'shares': {}}
    name = max(shares, key=shares.get)
    return {'name': name, 'share': shares[name], 'shares': shares}

def main():
    src = sys.argv[1]
    doc = json.load(open(os.path.join(src, 'data', 'artworks-long.json')))
    works = {w['id']: w for w in doc['works'] if w.get('image')}
    ids = sorted(works)
    if len(sys.argv) > 2:
        ids = sorted(l.strip() for l in open(sys.argv[2]) if l.strip() in works)
    out = {i: measure(os.path.join(src, 'data', works[i]['image'])) for i in ids}
    here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    with open(os.path.join(here, 'curation', 'colours.json'), 'w') as f:
        f.write('{\n' + ',\n'.join(f'"{k}": {json.dumps(v, sort_keys=True)}' for k, v in out.items()) + '\n}\n')
    print(len(out), 'works measured')

main()
