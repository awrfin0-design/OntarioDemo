"""Build self-contained Screen A-E pages from src/ (each output file works on its own).

Edit src/shared/*.css|js and src/screen-*.html, then run:  python3 build.py
"""
import pathlib, re

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / 'src'
css = (SRC / 'shared/screens.css').read_text()
js = {name: (SRC / 'shared' / name).read_text() for name in ('fire.js', 'screens.js')}

for page in sorted(SRC.glob('screen-*.html')):
    html = page.read_text()
    html = html.replace('<link rel="stylesheet" href="shared/screens.css">', '<style>\n' + css + '</style>')
    for name, code in js.items():
        html = html.replace(f'<script src="shared/{name}"></script>', '<script>\n' + code + '</script>')
    assert 'shared/' not in html, page.name
    (ROOT / page.name).write_text(html)
    print('built', page.name, len(html))
