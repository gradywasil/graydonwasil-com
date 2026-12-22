"""Copy Watch Match's own engine and face art into this site, from its live site.

The Watch Match section (and the app in the hero's phone) runs the app's own
color engine instead of a redrawing. watch.arrangedgodly.com ships it as plain
scripts that hang themselves on `window`; this script turns them into ES
modules the site can import:

  * fitlab.js   FitLab: reads an outfit's colors from a photo or a camera
                frame, matches them to the Apple Watch face colors by name,
                and draws the Dress and Dot Matrix faces live.
  * clocks.js   WMClocks: the time layer the site draws over each face loop.
  * data.json   The four sample outfits and the app's own counts and faces
                (generated from the app by its SiteAssets test).

and copies the face loops (a poster and a seamless 24 fps mp4 each), the
three typefaces the time layers use, and the app icon.

Usage:

    python scripts/sync-watch-match.py [https://watch.arrangedgodly.com]

Writes src/vendor/watch-match/ and src/assets/watch-match/. Run it again when
the app's site changes (new faces, new counts).
"""
import json
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = (sys.argv[1] if len(sys.argv) > 1 else 'https://watch.arrangedgodly.com').rstrip('/')
VENDOR = ROOT / 'src' / 'vendor' / 'watch-match'
ASSETS = ROOT / 'src' / 'assets' / 'watch-match'

# The faces the section shows: the free showpieces, then the living faces that loop.
# (Trip and Pixel are left out: their loops are 2.3 MB and 0.8 MB.)
LOOPS = [
    'sp-copper-track', 'sp-lightspeed', 'sp-glass-hive', 'sp-amber-signal', 'sp-night-words',
    'sp-snow-globe', 'sp-sea-glass', 'sp-low-tide',
    'prism', 'tide', 'skeleton', 'gradient', 'solstice', 'kinetic',
]
FONTS = ['BebasNeue', 'Orbitron', 'VT323']
HEADER = '// Synced from {url} by scripts/sync-watch-match.py. Do not edit here: change the app\'s site and sync.\n'


def get(path: str) -> bytes:
    req = urllib.request.Request(f'{SITE}/{path}', headers={'User-Agent': 'Mozilla/5.0 (site sync)'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def text(path: str) -> str:
    return get(path).decode('utf-8')


def main():
    VENDOR.mkdir(parents=True, exist_ok=True)
    (ASSETS / 'loops').mkdir(parents=True, exist_ok=True)
    (ASSETS / 'fonts').mkdir(parents=True, exist_ok=True)

    # FitLab ends `})(typeof window !== 'undefined' ? window : globalThis);` and sets root.FitLab.
    fitlab = text('fitlab.js')
    tail = re.search(r"\}\)\(typeof window !== 'undefined' \? window : globalThis\);\s*$", fitlab)
    if not tail:
        sys.exit('fitlab.js no longer ends the way this script expects; update the wrapper below.')
    fitlab = fitlab[:tail.start()] + '})(root);\n'
    (VENDOR / 'fitlab.js').write_text(
        HEADER.format(url=f'{SITE}/fitlab.js') + '/* eslint-disable */\nconst root = {};\n' + fitlab + 'export const FitLab = root.FitLab;\n',
        encoding='utf-8')

    # WMClocks is `window.WMClocks = (() => { ... })();`.
    clocks = text('clocks.js')
    if 'window.WMClocks = (() =>' not in clocks:
        sys.exit('clocks.js no longer starts the way this script expects; update the wrapper below.')
    clocks = clocks.replace('window.WMClocks = (() =>', 'export const WMClocks = (() =>', 1)
    (VENDOR / 'clocks.js').write_text(HEADER.format(url=f'{SITE}/clocks.js') + '/* eslint-disable */\n' + clocks, encoding='utf-8')

    # data.js is `window.WM = {...};` after a comment line.
    data = text('data.js')
    m = re.search(r'window\.WM\s*=\s*(\{.*\})\s*;?\s*$', data, flags=re.S)
    if not m:
        sys.exit('data.js no longer looks like `window.WM = {...}`.')
    wm = json.loads(m.group(1))
    (VENDOR / 'data.json').write_text(json.dumps(wm, indent=1, ensure_ascii=False) + '\n', encoding='utf-8')

    (ASSETS / 'icon.svg').write_bytes(get('assets/icon.svg'))
    for name in FONTS:
        (ASSETS / 'fonts' / f'{name}.woff2').write_bytes(get(f'assets/fonts/{name}.woff2'))
    for face in LOOPS:
        for ext in ('webp', 'mp4'):
            (ASSETS / 'loops' / f'{face}.{ext}').write_bytes(get(f'assets/loops/{face}.{ext}'))

    counts = wm['app']['counts']
    print(f"Synced FitLab, WMClocks and data from {SITE}: {counts['faces']} faces, {counts['faceColors']} face colors, "
          f"{len(wm['fits'])} sample outfits, {len(LOOPS)} face loops.")


if __name__ == '__main__':
    main()
