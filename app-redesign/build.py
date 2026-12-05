"""Build self-contained pages from src/ (each output file works on its own).

Edit src/shared/* and src/*.html, then run:  python3 build.py
"""
import pathlib, re

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / 'src'

def inline(html):
    html = re.sub(r'<link rel="stylesheet" href="shared/([\w.-]+\.css)">',
                  lambda m: '<style>\n' + (SRC / 'shared' / m.group(1)).read_text() + '</style>', html)
    html = re.sub(r'<script src="shared/([\w.-]+\.js)"></script>',
                  lambda m: '<script>\n' + (SRC / 'shared' / m.group(1)).read_text() + '</script>', html)
    return html

for page in sorted(SRC.glob('*.html')):
    html = inline(page.read_text())
    assert 'shared/' not in html, page.name
    (ROOT / page.name).write_text(html)
    print('built', page.name, len(html))
    if page.name == 'welcome.html':   # the second prototype: the same app with the road running bottom to top
        v = re.sub(r'<html\b', '<html data-road="v"', html, count=1)
        assert v != html
        (ROOT / 'welcome-vertical.html').write_text(v)
        print('built welcome-vertical.html', len(v))
        # two ways to open a day on the road: A zooms in on it, B slides it left beside a card
        for name, pod in (('version-a-zoom.html', 'zoom'), ('version-b-side.html', 'side')):
            pv = re.sub(r'<html data-road="v"', f'<html data-road="v" data-pod="{pod}"', v, count=1)
            assert pv != v
            (ROOT / name).write_text(pv)
            print('built', name, len(pv))
            if pod == 'zoom':
                (ROOT / 'index.html').write_text(pv)   # the preferred prototype opens first
                print('built index.html (vertical road, zoom)', len(pv))
