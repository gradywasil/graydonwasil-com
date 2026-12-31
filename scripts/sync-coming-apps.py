#!/usr/bin/env python3
"""Bring in what the main site plays from the apps that are not out yet, out of each app's own site.

    python3 scripts/sync-coming-apps.py [projects folder, default ~/.t3/projects]

SortSwiper    its camera roll, every photo drawn as an SVG        src/vendor/sortswiper/art.js
Wristfob      the icons on its keys (Phosphor, MIT)               src/vendor/wristfob/icons.ts
Sleepmaster   the game itself, the app's Swift as WebAssembly     public/sleepmaster/dozer.wasm.gz
              and what talks to it, its type and its frames       src/vendor/sleepmaster/, src/assets/sleepmaster/
Psycho Split  the stairs, filmed in both worlds at once           src/assets/psycho-split/

Needs ffmpeg and Pillow (with WebP). Run it again when one of those apps changes.
"""
import gzip, json, re, shutil, subprocess, sys
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent.parent
FROM = Path(sys.argv[1] if len(sys.argv) > 1 else '~/.t3/projects').expanduser()
SORT, FOB, SLEEP, SPLIT = (FROM / p / 'site' for p in ('picplacer-2', 'quick-codes', 'sleepmaster', 'psycho-split'))


def folder(path):
    (HERE / path).mkdir(parents=True, exist_ok=True)
    return HERE / path


# SortSwiper: the same file, handed over as a module instead of a global.
art = (SORT / 'art.js').read_text()
art = art.replace('(() => {\n', '/* Copied from sortswiper.arrangedgodly.com by scripts/sync-coming-apps.py. Do not edit here. */\nexport const ART = (() => {\n', 1)
art = art.replace('window.ART = {', 'return {', 1)
(folder('src/vendor/sortswiper') / 'art.js').write_text(art)

# Wristfob: only the icons its demo wears.
want = ['bank', 'buildings', 'house', 'vault', 'bell', 'coffee', 'door', 'money', 'garage', 'key', 'wifi-high']
script = f"import('{(FOB / 'icons.js').as_uri()}').then((m) => console.log(JSON.stringify(Object.fromEntries({json.dumps(want)}.map((k) => [k, m.ICONS[k].fill])))))"
icons = json.loads(subprocess.run(['node', '-e', script], check=True, capture_output=True, text=True).stdout)
paths = {k: re.findall(r'd="([^"]+)"', v) for k, v in icons.items()}
lines = [f"  '{k}': '{' '.join(v)}'," for k, v in paths.items()]
(folder('src/vendor/wristfob') / 'icons.ts').write_text(
    '/* Phosphor icons (MIT, see phosphor-LICENSE.txt), as Wristfob uses them. Written by scripts/sync-coming-apps.py. */\n'
    'export const FOB_ICONS = {\n' + '\n'.join(lines) + '\n} as const;\nexport type FobIcon = keyof typeof FOB_ICONS;\n')
shutil.copy(FOB / 'assets/icons/phosphor-LICENSE.txt', folder('src/vendor/wristfob'))

# Sleepmaster: the game, squeezed (the page unpacks it), its two weights of type, and the frames of its default world.
with open(SLEEP / 'assets/dozer.wasm', 'rb') as f:
    (folder('public/sleepmaster') / 'dozer.wasm.gz').write_bytes(gzip.compress(f.read(), 9, mtime=0))
shutil.copy(SLEEP / 'dozer.js', folder('src/vendor/sleepmaster') / 'dozer.js')
out = folder('src/assets/sleepmaster')
for name in ('dozer-bold.woff2', 'dozer-regular.woff2', 'room.png'):
    shutil.copy(SLEEP / 'assets' / name, out)
for name in ('backdrop', 'panel', 'plate', 'window', 'button', 'button-down', 'well', 'well-lit'):
    shutil.copy(SLEEP / f'assets/skin/fantasy-{name}.png', out / f'{name}.png')

# Psycho Split: the upright film (both worlds side by side) at the size the page's phone shows it, its first picture,
# where the road is in every fifth of a second, and every picture of the runner at half size.
out = folder('src/assets/psycho-split')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SPLIT / 'assets/video/tall.mp4', '-an', '-vf', 'scale=760:-2:flags=lanczos',
                '-c:v', 'libx264', '-preset', 'veryslow', '-crf', '36', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out / 'stairs.mp4'], check=True)
first = Image.open(SPLIT / 'assets/img/tall.webp').convert('RGB')
first.resize((760, round(first.height * 760 / first.width)), Image.LANCZOS).save(out / 'stairs.webp', quality=72, method=6)
shutil.copy(SPLIT / 'assets/tall.json', out / 'road.json')
you = Image.open(SPLIT / 'assets/img/you.webp').convert('RGBA')
you.resize((you.width // 2, you.height // 2), Image.LANCZOS).save(out / 'you.webp', quality=78, method=6)

for path in ('public/sleepmaster', 'src/vendor/sortswiper', 'src/vendor/wristfob', 'src/vendor/sleepmaster', 'src/assets/sleepmaster', 'src/assets/psycho-split'):
    for f in sorted((HERE / path).iterdir()):
        print(f'{f.stat().st_size / 1024:8.1f} KB  {f.relative_to(HERE)}')
