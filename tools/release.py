#!/usr/bin/env python3
"""Collects what the game loads into dist/ (used by .github/workflows/itch.yml).

    python3 tools/release.py [out]

Leaves out what nothing reads any more, and names every module in the page's head, so the
browser fetches them all at once and not level by level as it finds the imports.
"""
import re, shutil, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / 'dist')
UNUSED = ['models/train', 'models/buildings']  # (the train and the houses are built in code now)

def modules(page):
    """Every module the page reaches by import, nearest first."""
    seen, todo = [], [(ROOT, s) for s in re.findall(r"from '(\.[^']+)'", page)]
    while todo:
        base, spec = todo.pop(0)
        f = (base / spec).resolve()
        if f in seen or not f.exists():
            continue
        seen.append(f)
        todo += [(f.parent, s) for s in re.findall(r"^\s*(?:import|export)\b[^;]*?from '(\.[^']+)'", f.read_text(), re.M)]
    return [f.relative_to(ROOT).as_posix() for f in seen]

page = (ROOT / 'index.html').read_text()
mods = modules(page)
three = re.search(r'"three": "([^"]+)"', page).group(1)
links = f'  <link rel="modulepreload" href="{three}" />\n' + ''.join(f'  <link rel="modulepreload" href="./{m}" />\n' for m in mods)
end = page.index('</script>', page.index('type="importmap"')) + len('</script>\n')  # (after the import map: it must come first)

if OUT.exists():
    sys.exit(f'{OUT} is there already: move it away first')
OUT.mkdir(parents=True)
(OUT / 'index.html').write_text(page[:end] + links + page[end:])
shutil.copytree(ROOT / 'src', OUT / 'src')
for d in ('models', 'sounds'):
    shutil.copytree(ROOT / 'assets' / d, OUT / 'assets' / d)
for u in UNUSED:
    shutil.rmtree(OUT / 'assets' / u, ignore_errors=True)
files = [f for f in OUT.rglob('*') if f.is_file()]
print(f'{len(files)} files, {sum(f.stat().st_size for f in files) / 1e6:.1f} MB, {len(mods)} modules named in the page')
