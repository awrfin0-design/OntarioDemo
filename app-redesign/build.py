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
        (ROOT / 'index.html').write_text(v)          # the preferred prototype opens first
        print('built index.html (vertical road)', len(v))
