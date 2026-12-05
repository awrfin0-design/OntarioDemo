"""Build self-contained pages from src/ (each output file works on its own).

Edit src/shared/* and src/*.html, then run:  python3 build.py
"""
import pathlib, re, colorsys

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / 'src'

def inline(html):
    html = re.sub(r'<link rel="stylesheet" href="shared/([\w.-]+\.css)">',
                  lambda m: '<style>\n' + (SRC / 'shared' / m.group(1)).read_text() + '</style>', html)
    html = re.sub(r'<script src="shared/([\w.-]+\.js)"></script>',
                  lambda m: '<script>\n' + (SRC / 'shared' / m.group(1)).read_text() + '</script>', html)
    return html

# colour skins of version A: every blue in the page (CSS, inline styles, scripts, the 3D scene) is moved,
# greens, golds and reds are left alone so Yes, No and money still read the same
def remap(r, g, b, skin):
    h, l, sat = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    deg = h * 360
    if skin != 'blackglass' and (sat < .12 or not (185 <= deg <= 250)): return None
    if skin == 'blackglass':                                # black version: purple accents become black glass (dark) or silver (light); blues stay
        if not (250 <= deg <= 310) or sat < .15: return None
        if l < .8: sat, l = .14, .06 + l * .22
        else: sat = .1
        h = 222 / 360
    elif skin == 'purple':
        h = (deg + 50) / 360                               # navy -> deep violet, sky blue -> lilac
    else:                                                   # black: dark blues go neutral near-black, bright blues become the purple accent
        if l < .38: sat, l = sat * .1, l * .62
        elif l > .72: sat = sat * .18
        else: h = 266 / 360
    r2, g2, b2 = colorsys.hls_to_rgb(h, l, min(1, sat))
    return round(r2 * 255), round(g2 * 255), round(b2 * 255)

def skin(html, name):
    def hx(m):
        pre, v = m.group(1), m.group(2)
        if len(v) == 3: v = ''.join(c * 2 for c in v)
        o = remap(int(v[0:2], 16), int(v[2:4], 16), int(v[4:6], 16), name)
        if not o: return m.group(0)
        out = '%02X%02X%02X' % o
        return pre + (out if m.group(2).isupper() or len(m.group(2)) == 6 else out.lower())
    html = re.sub(r'(?<![&\w])(#)([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})(?![0-9A-Za-z_-])', hx, html)
    html = re.sub(r'\b(0x)([0-9A-Fa-f]{6})\b', hx, html)
    def rg(m):
        o = remap(int(m.group(2)), int(m.group(3)), int(m.group(4)), name)
        return m.group(0) if not o else f'{m.group(1)}({o[0]},{o[1]},{o[2]}{m.group(5)}'
    html = re.sub(r'\b(rgba?)\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*([,)])', rg, html)
    return re.sub(r'<html\b', f'<html data-skin="{name}"', html, count=1)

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
                sv = skin(pv, 'purple'); (ROOT / 'version-a-purple.html').write_text(sv); print('built version-a-purple.html', len(sv))
                # black: the app stays blue, only the road and its bubbles go black (see path.css, data-skin="black")
                sv = skin(pv, 'blackglass').replace('data-skin="blackglass"', 'data-skin="black"', 1); (ROOT / 'version-a-black.html').write_text(sv); print('built version-a-black.html', len(sv))
