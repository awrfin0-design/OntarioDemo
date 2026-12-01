#!/usr/bin/env python3
"""
seo_monitor.py: live SEO + trust audit for a local-service website, optionally against a competitor.

It crawls the live site (sitemap first, link crawl as fallback), runs the checks from the
plumbing-toronto.ca vs plumbingtoronto.ca audit and writes a prioritised action list.

Usage:
  python3 tools/seo_monitor.py https://plumbing-toronto.ca \
      --competitor https://www.plumbingtoronto.ca \
      --keyword "toronto plumber" --out reports/plumbing-toronto [--lighthouse] [--max-pages 400]

Outputs (in --out):
  actions.md    checklist grouped Today / This week / Next 30 days
  issues.json   every finding with severity, phase, who can fix it and affected URLs
  summary.json  metrics for the site (and competitor), for dashboards or trend tracking

Requires: Python 3.9+, requests, beautifulsoup4, lxml. Optional: Node + lighthouse (with --lighthouse).
Read-only: it never changes the sites it audits.
"""
import argparse, collections, concurrent.futures as cf, datetime as dt, json, math, os, re, shutil, statistics as st, subprocess, sys
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup

UA = 'Mozilla/5.0 (compatible; seo-monitor/1.0; +https://example.invalid/seo-monitor)'
STOP = set('the a an and or of to in for on with your you we our is are be it at by as from that this can if not will have has more all any us its but they their than when what how which who do no so up out get service services'.split())
S = requests.Session(); S.headers['User-Agent'] = UA


# ---------------------------------------------------------------- fetching
def fetch(url, follow=True, timeout=20):
    try:
        r = S.get(url, allow_redirects=follow, timeout=timeout)
        return r
    except requests.RequestException as e:
        return None


def sitemap_urls(base):
    found, queue, seen = [], [], set()
    r = fetch(urljoin(base, '/robots.txt'))
    robots = r.text if r is not None and r.status_code == 200 else ''
    queue += re.findall(r'(?im)^sitemap:\s*(\S+)', robots) or [urljoin(base, '/sitemap.xml')]
    lastmods = []
    while queue and len(seen) < 50:
        sm = queue.pop(0)
        if sm in seen:
            continue
        seen.add(sm)
        r = fetch(sm)
        if r is None or r.status_code != 200 or '<urlset' not in r.text and '<sitemapindex' not in r.text:
            continue
        if '<sitemapindex' in r.text:
            queue += re.findall(r'<loc>\s*([^<\s]+)\s*</loc>', r.text)
        else:
            found += re.findall(r'<loc>\s*([^<\s]+)\s*</loc>', r.text)
            lastmods += re.findall(r'<lastmod>\s*([^<\s]+)\s*</lastmod>', r.text)
    return robots, found, lastmods


def crawl_links(base, limit):
    host = urlparse(base).netloc
    todo, seen, out = [base], set(), []
    while todo and len(out) < limit:
        u = todo.pop(0)
        if u in seen:
            continue
        seen.add(u)
        r = fetch(u)
        if r is None or r.status_code != 200 or 'html' not in r.headers.get('content-type', ''):
            continue
        out.append(u)
        for a in BeautifulSoup(r.text, 'lxml').find_all('a', href=True):
            f = urljoin(u, a['href']).split('#')[0]
            if urlparse(f).netloc == host and f not in seen:
                todo.append(f)
    return out


def norm_path(url):
    p = urlparse(url).path or '/'
    if p.endswith('/index.html'):
        p = p[:-10] or '/'
    if p.endswith('.html'):
        p = p[:-5]
    return p.rstrip('/') or '/'


# ---------------------------------------------------------------- page parsing
def parse_page(url, html):
    s = BeautifulSoup(html, 'lxml')
    d = {'url': url, 'path': norm_path(url)}
    d['title'] = ' '.join(s.title.get_text().split()) if s.title else ''
    m = s.find('meta', attrs={'name': 'description'}); d['desc'] = (m.get('content') or '').strip() if m else ''
    m = s.find('meta', attrs={'name': 'robots'}); d['robots'] = (m.get('content') or '').lower() if m else ''
    c = s.find('link', rel='canonical'); d['canonical'] = c.get('href', '') if c else ''
    d['meta_refresh'] = bool(s.find('meta', attrs={'http-equiv': re.compile('refresh', re.I)}))
    d['h1'] = [' '.join(h.get_text(' ').split()) for h in s.find_all('h1')]
    d['h2'] = [' '.join(h.get_text(' ').split()) for h in s.find_all('h2')]
    ld = ' '.join(x.string or '' for x in s.find_all('script', type='application/ld+json'))
    d['schema'] = sorted(set(re.findall(r'"@type"\s*:\s*"([A-Za-z]+)"', ld)))
    d['schema_raw'] = ld
    d['area_served'] = len(re.findall(r'"@type"\s*:\s*"(?:City|Place|AdministrativeArea)"', ld))
    imgs = s.find_all('img')
    d['imgs'] = len(imgs); d['img_noalt'] = sum(1 for i in imgs if not (i.get('alt') or '').strip())
    d['img_srcs'] = [urljoin(url, i.get('src') or '') for i in imgs]
    chrome = {id(a) for blk in s.find_all(['header', 'nav', 'footer']) for a in blk.find_all('a', href=True)}
    d['links'] = []
    d['tel'] = []
    d['external'] = []
    host = urlparse(url).netloc
    for a in s.find_all('a', href=True):
        h = a['href'].strip()
        if h.lower().startswith('tel:'):
            d['tel'].append(h); continue
        if h.startswith(('mailto:', '#', 'javascript:')):
            continue
        f = urljoin(url, h); pu = urlparse(f)
        if pu.netloc and pu.netloc != host:
            d['external'].append(f); continue
        d['links'].append({'to': norm_path(f), 'anchor': ' '.join(a.get_text(' ').split())[:80], 'contextual': id(a) not in chrome})
    for t in s(['script', 'style', 'noscript', 'svg']):
        t.decompose()
    d['visible'] = ' '.join(s.get_text(' ').split())
    main = s.find('main') or s.body or s
    for t in main.find_all(['header', 'footer', 'nav']):
        t.decompose()
    text = ' '.join(main.get_text(' ').split())
    d['words'] = len(re.findall(r"[A-Za-z']+", text))
    d['terms'] = collections.Counter(w for w in re.findall(r"[a-z]+", text.lower()) if w not in STOP and len(w) > 2)
    return d


def crawl(base, limit):
    robots, urls, lastmods = sitemap_urls(base)
    source = 'sitemap'
    if not urls:
        urls, source = crawl_links(base, limit), 'link crawl'
    urls = list(dict.fromkeys(urls))[:limit]
    def one(u):
        r = fetch(u)
        if r is None:
            return {'url': u, 'status': 0}
        d = parse_page(r.url, r.text) if 'html' in r.headers.get('content-type', '') else {'url': u, 'path': norm_path(u)}
        d['status'] = r.status_code; d['history'] = [h.status_code for h in r.history]
        return d
    with cf.ThreadPoolExecutor(8) as ex:
        pages = list(ex.map(one, urls))
    return {'base': base, 'robots': robots, 'source': source, 'lastmods': lastmods, 'pages': pages}


# ---------------------------------------------------------------- site-level probes
def probe_redirects(base):
    p = urlparse(base); host = p.netloc
    alt = host[4:] if host.startswith('www.') else 'www.' + host
    res = {}
    for label, u in [('http', f'http://{host}/'), ('alt_host', f'https://{alt}/')]:
        r = fetch(u, follow=False)
        res[label] = (r.status_code, r.headers.get('location')) if r is not None else (0, None)
    return res


def probe_url_variants(site):
    """Trailing slash and .html variants of a few real pages."""
    out = collections.Counter(); examples = {}
    sample = [pg for pg in site['pages'] if pg.get('status') == 200 and pg['path'] != '/'][:5]
    for pg in sample:
        u = pg['url']
        variants = {'no_slash': u.rstrip('/'), 'slash': u.rstrip('/') + '/', 'html': u.rstrip('/') + '.html'}
        for k, v in variants.items():
            if v == u:
                continue
            r = fetch(v, follow=False)
            code = r.status_code if r is not None else 0
            out[(k, code)] += 1; examples.setdefault((k, code), v)
    return out, examples


def probe_legacy(base):
    hits = []
    for path in ['about-us', 'contact-us', 'services-1', 'blank', 'book-online', 'copy-of-home', 'home', 'blog/page/2']:
        r = fetch(urljoin(base, '/' + path), follow=False)
        if r is not None and r.status_code == 200 and re.search(r'http-equiv=["\']?refresh', r.text, re.I):
            hits.append('/' + path)
    return hits


def domain_age_days(base):
    host = urlparse(base).netloc
    parts = host.split('.')
    dom = '.'.join(parts[-2:])
    r = fetch(f'https://rdap.org/domain/{dom}')
    try:
        ev = {e['eventAction']: e['eventDate'] for e in r.json().get('events', [])}
        reg = dt.datetime.fromisoformat(ev['registration'].replace('Z', '+00:00'))
        return (dt.datetime.now(dt.timezone.utc) - reg).days, reg.date().isoformat()
    except Exception:
        return None, None


def lighthouse(url):
    lh = shutil.which('lighthouse') or (shutil.which('npx') and 'npx')
    if not lh:
        return None
    cmd = ([lh] if lh != 'npx' else ['npx', '-y', 'lighthouse@12.2.1']) + [url, '--quiet', '--output=json', '--output-path=stdout',
           '--only-categories=performance', '--chrome-flags=--headless=new --no-sandbox']
    try:
        j = json.loads(subprocess.run(cmd, capture_output=True, text=True, timeout=240).stdout)
        a = j['audits']
        return {'performance': round(j['categories']['performance']['score'] * 100),
                'lcp_s': round(a['largest-contentful-paint']['numericValue'] / 1000, 2),
                'fcp_s': round(a['first-contentful-paint']['numericValue'] / 1000, 2),
                'cls': round(a['cumulative-layout-shift']['numericValue'], 3)}
    except Exception:
        return None


# ---------------------------------------------------------------- analysis
def cosine(a, b):
    common = set(a) & set(b)
    num = sum(a[t] * b[t] for t in common)
    den = math.sqrt(sum(v * v for v in a.values())) * math.sqrt(sum(v * v for v in b.values()))
    return num / den if den else 0


def analyse(site, keyword, competitor=None, probes=None):
    pages = [p for p in site['pages'] if p.get('status') == 200 and 'title' in p]
    by_path = {p['path']: p for p in pages}
    home = by_path.get('/') or (pages[0] if pages else None)
    issues = []
    def add(id_, sev, phase, cat, who, title, detail, fix, urls=()):
        issues.append({'id': id_, 'severity': sev, 'phase': phase, 'category': cat, 'who': who, 'title': title,
                       'detail': detail, 'fix': fix, 'urls': list(urls)[:40], 'count': len(list(urls))})
    kw = [w for w in re.findall(r'[a-z]+', keyword.lower()) if w not in STOP]
    stem = lambda w: w[:-1] if w.endswith('s') else w
    def has_kw(text):
        t = {stem(w) for w in re.findall(r'[a-z]+', text.lower())}
        return all(stem(k) in t or (stem(k) == 'plumber' and 'plumbing' in t) for k in kw)
    m = {'pages': len(pages), 'crawl_source': site['source']}

    # --- crawl status
    bad = [p['url'] for p in site['pages'] if p.get('status') != 200]
    if bad:
        add('non200', 'high', 'today', 'Technical', 'site', 'Sitemap URLs not returning 200', f'{len(bad)} URLs in the sitemap fail.', 'Fix or remove them from the sitemap.', bad)
    noidx = [p['url'] for p in pages if 'noindex' in p['robots']]
    if noidx:
        add('noindex', 'high', 'today', 'Technical', 'site', 'Sitemap pages set to noindex', f'{len(noidx)} pages are in the sitemap but tell Google not to index them.', 'Remove noindex or drop them from the sitemap.', noidx)

    # --- homepage targeting
    main_of = lambda t: re.split(r'\s+[|–—]\s+|\s+-\s+', t)[0]
    if home:
        if not has_kw(main_of(home['title'])):
            add('home_title_kw', 'high', 'today', 'Titles', 'site', 'Homepage title does not target the main keyword',
                f'Title is "{home["title"]}"; the part before the brand lacks "{keyword}".', f'Lead the homepage title with "{keyword.title()}".', [home['url']])
        if not home['h1'] or not has_kw(home['h1'][0]):
            add('home_h1_kw', 'medium', 'today', 'Headings', 'site', 'Homepage H1 does not contain the main keyword',
                f'H1 is "{(home["h1"] or ["(none)"])[0]}".', 'Rewrite the H1 to include the head term naturally.', [home['url']])
        generic = {'repair', 'service', 'services', 'company', 'residential', 'local', 'best', 'professional', 'in', 'on', 'the'}
        kwset = {stem(k) for k in kw} | {'plumbing'}
        def head_target(t):
            toks = {stem(w) for w in re.findall(r'[a-z]+', t.lower())}
            return has_kw(t) and not (toks - kwset - generic)
        rivals = [p for p in pages if p is not home and (head_target(' '.join(p['h1'][:1])) or head_target(main_of(p['title'])))]
        if rivals and not (has_kw(main_of(home['title'])) and home['h1'] and has_kw(home['h1'][0])):
            add('head_cannibal', 'high', 'week', 'Cannibalisation', 'site', 'Head term split across several pages',
                f'{len(rivals)} other page(s) target "{keyword}" more directly than the homepage.', 'Make the homepage the single target; 301 or re-scope the others.', [p['url'] for p in rivals])
        home_ctx = [l for l in home['links'] if l['contextual']]
        mism = []
        for l in home_ctx:
            words = [stem(w) for w in re.findall(r'[a-z]+', l['anchor'].lower())[:3] if w not in STOP and w not in ('read', 'more', 'learn', 'call', 'quote', 'free', 'all', 'our', 'see')]
            slug = {stem(w) for w in re.findall(r'[a-z]+', l['to'])}
            if len(words) >= 2 and not re.search(r'^/$|contact|about|service-areas|blog|articles|privacy', l['to']) and sum(w in slug for w in words) / len(words) <= 0.5:
                mism.append(f'"{l["anchor"]}" → {l["to"]}')
        if mism:
            add('anchor_mismatch', 'medium', 'today', 'Internal links', 'site', 'Homepage link text does not match the page it points to',
                '; '.join(mism[:8]), 'Point each anchor at the matching page, or create that page.', [home['url']])

    # --- titles & descriptions
    titles = collections.Counter(p['title'] for p in pages)
    dup_t = [p['url'] for p in pages if titles[p['title']] > 1]
    if dup_t:
        add('dup_titles', 'medium', 'week', 'Titles', 'site', 'Duplicate titles', f'{len(dup_t)} pages share a title.', 'Give every page a unique title.', dup_t)
    long_t = [p['url'] for p in pages if len(p['title']) > 62]
    if long_t:
        add('long_titles', 'low', 'month', 'Titles', 'site', 'Titles longer than ~60 characters', 'They get truncated in results.', 'Shorten them.', long_t)
    nodesc = [p['url'] for p in pages if not p['desc']]
    if nodesc:
        add('no_desc', 'medium', 'week', 'Titles', 'site', 'Missing meta descriptions', '', 'Write a specific description for each.', nodesc)
    tails = collections.Counter(' '.join(p['desc'].split()[-7:]) for p in pages if len(p['desc'].split()) > 8)
    tmpl = [(t, c) for t, c in tails.items() if c >= 5]
    if tmpl:
        n = sum(c for _, c in tmpl)
        add('templated_desc', 'medium', 'week', 'Template signals', 'site', 'Templated meta descriptions',
            f'{n} descriptions end with the same words, e.g. "…{tmpl[0][0]}" ({tmpl[0][1]} pages).', 'Hand-write descriptions: specific problem, price anchor, neighbourhood.',
            [p['url'] for p in pages if ' '.join(p['desc'].split()[-7:]) in dict(tmpl)])
    ttails = collections.Counter(' '.join(re.split(r'\s+', re.sub(r'^[^|–-]*', '', p['title']))[:6]) for p in pages)
    pat = collections.Counter(re.sub(r'^.*?( in [A-Z][a-z]+(, [A-Z]{2})?)', r'X\1', p['h1'][0] if p['h1'] else '') for p in pages)
    title_pat = collections.Counter(re.sub(r'^.*?((?: in)? [A-Z][a-z]+(?:, [A-Z]{2})? \|.*)$', r'[X]\1', p['title']) for p in pages)
    top_pat, top_n = title_pat.most_common(1)[0] if title_pat else ('', 0)
    if top_n >= 20 and top_n >= 0.4 * len(pages) and top_pat.startswith('[X]'):
        add('templated_titles', 'medium' if top_n >= 40 else 'low', 'week', 'Template signals', 'site', 'One title formula on most pages',
            f'{top_n} of {len(pages)} titles follow "{top_pat}".', 'Write natural, varied titles per page.', [])
    h2s = [h for p in pages for h in p['h2']]
    city = kw[-1] if kw else ''
    if h2s and city:
        share = sum(1 for h in h2s if h.lower().rstrip('?').endswith(city)) / len(h2s)
        m['h2_city_suffix_share'] = round(share, 3)
        if share > 0.12:
            add('h2_formula', 'low', 'month', 'Template signals', 'site', f'{share:.0%} of H2s end with "{city.title()}"',
                'A repeated heading formula reads as generated.', 'Vary H2 wording; mention the place where it is natural.', [])

    # --- headings & depth
    h1bad = [p['url'] for p in pages if len(p['h1']) != 1]
    if h1bad:
        add('h1_count', 'low', 'month', 'Headings', 'site', 'Pages without exactly one H1', '', 'One H1 per page.', h1bad)
    words = [p['words'] for p in pages]
    m['median_words'] = st.median(words) if words else 0
    thin = [p['url'] for p in pages if p['words'] < 300 and not re.search(r'contact|sitemap|thank|privacy|search', p['path'])]
    if thin:
        add('thin', 'medium', 'month', 'Content', 'site', 'Thin pages (under 300 words)', '', 'Expand with specific, first-hand detail or merge.', thin)

    # --- duplicate intent (content similarity)
    df = collections.Counter(t for p in pages for t in set(p['terms']))
    cut = 0.5 * len(pages)
    util = re.compile(r'^/$|about|contact|privacy|sitemap|^/services$|service-areas$|^/articles$|^/blog$|thank')
    vec = {p['path']: {t: c for t, c in p['terms'].items() if df[t] < cut} for p in pages if p['words'] > 300 and not util.search(p['path'])}
    paths = sorted(vec); pairs = []
    for i in range(len(paths)):
        for j in range(i + 1, len(paths)):
            c = cosine(vec[paths[i]], vec[paths[j]])
            if c > 0.45:
                pairs.append((round(c, 2), paths[i], paths[j]))
    pairs.sort(reverse=True)
    m['overlap_pairs'] = len(pairs)
    if pairs:
        add('intent_overlap', 'medium', 'week', 'Cannibalisation', 'site', 'Pages competing for the same intent',
            '; '.join(f'{a} ↔ {b} ({c})' for c, a, b in pairs[:10]), 'Merge each pair into the stronger page and 301 the other.', [f'{a} ↔ {b}' for _, a, b in pairs])

    # --- internal links
    ctx = collections.Counter(); anyin = collections.Counter()
    for p in pages:
        for l in p['links']:
            if l['to'] == p['path']:
                continue
            anyin[l['to']] += 1
            if l['contextual']:
                ctx[l['to']] += 1
    m['median_contextual_inlinks'] = st.median(ctx[p['path']] for p in pages) if pages else 0
    starved = [p['url'] for p in pages if ctx[p['path']] <= 2 and p['path'] != '/' and not re.search(r'contact|privacy|sitemap|thank', p['path'])]
    total_ctx = sum(ctx[p['path']] for p in pages if not re.search(r'contact', p['path']))
    top6 = sum(c for path, c in ctx.most_common(8) if 'contact' not in path and path != '/')
    if starved:
        add('link_starved', 'high' if len(starved) > 0.3 * len(pages) else 'medium', 'week', 'Internal links', 'site',
            'Pages with 2 or fewer in-content links', f'{len(starved)} of {len(pages)} pages. ' +
            (f'Meanwhile the 6 most-linked pages take {top6 / total_ctx:.0%} of all in-content links.' if total_ctx else ''),
            'Replace fixed "featured services" blocks with contextual related-service and area links.', starved)
    orphans = [p['url'] for p in pages if anyin[p['path']] == 0 and p['path'] != '/']
    if orphans:
        add('orphans', 'high', 'week', 'Internal links', 'site', 'Orphan pages (no internal links at all)', '', 'Link them from relevant pages or remove them.', orphans)
    ext = sum(len(p['external']) for p in pages)
    m['external_links'] = ext
    if ext == 0:
        add('no_outbound', 'low', 'month', 'Trust', 'site', 'No outbound links anywhere',
            'Facts and figures are quoted without linking their sources.', 'Link official sources (city, health, building code) where cited.', [])

    # --- phones
    bad_tel = sorted({t for p in pages for t in p['tel'] if not re.fullmatch(r'tel:\+?[\d\-\s().]{7,20}', t, re.I)})
    if bad_tel:
        add('bad_tel', 'high', 'today', 'Conversion', 'site', 'Broken click-to-call links', ', '.join(bad_tel[:5]), 'Use tel:+1XXXXXXXXXX.',
            [p['url'] for p in pages if set(p['tel']) & set(bad_tel)])
    phones = collections.Counter(re.sub(r'\D', '', t)[-10:] for p in pages for t in p['tel'])
    m['phones'] = dict(phones)
    if len([ph for ph, c in phones.items() if len(ph) == 10]) > 1:
        add('multi_phone', 'medium', 'week', 'Trust', 'site', 'More than one phone number across the site', str(dict(phones)), 'Use one consistent number (NAP consistency).', [])

    # --- images
    imgs = sum(p['imgs'] for p in pages); noalt = sum(p['img_noalt'] for p in pages)
    m['images'] = imgs; m['images_missing_alt'] = noalt
    if noalt:
        add('alt', 'medium' if noalt / max(imgs, 1) > 0.2 else 'low', 'month', 'Images', 'site', f'{noalt} of {imgs} images have no alt text', '',
            'Describe content images; keep alt="" only for decoration.', [p['url'] for p in pages if p['img_noalt']])
    srcs = collections.Counter(s for p in pages for s in p['img_srcs'])
    reused = [(s.rsplit('/', 1)[-1], c) for s, c in srcs.most_common(5) if c > 0.5 * len(pages) and not re.search(r'logo|icon', s, re.I)]
    if reused:
        add('stock_images', 'low', 'month', 'Trust', 'owner', 'Same template images on most pages', ', '.join(f'{n} ×{c}' for n, c in reused),
            'Replace with original job photos.', [])
    third = {urlparse(s).netloc for s in srcs if urlparse(s).netloc and urlparse(s).netloc != urlparse(site['base']).netloc}
    if any('wix' in h for h in third):
        add('wix_images', 'medium', 'week', 'Technical', 'site', 'Images still hosted on Wix', ', '.join(sorted(third)),
            'Move images to your own domain; they break if the Wix account lapses.', [])

    # --- schema / identity / trust
    allschema = collections.Counter(t for p in pages for t in p['schema'])
    m['schema_types'] = dict(allschema)
    local_types = {'LocalBusiness', 'Plumber', 'HVACBusiness', 'Electrician', 'RoofingContractor', 'HomeAndConstructionBusiness', 'GeneralContractor', 'Locksmith', 'MovingCompany', 'HousePainter'}
    if not (set(allschema) & local_types):
        add('no_localbusiness', 'high', 'today', 'Structured data', 'site', 'No LocalBusiness schema', '', 'Add LocalBusiness (or the specific trade type) with real NAP.', [])
    raw = ' '.join(p['schema_raw'] for p in pages[:5]) + ' ' + ' '.join(e for p in pages for e in p['external'])
    gbp = bool(re.search(r'maps\?cid=|g\.page/|maps\.app\.goo\.gl|business\.google\.com|writereview\?placeid|google\.com/maps/place/', raw))
    m['gbp_linked'] = gbp
    if not gbp:
        add('no_gbp', 'high', 'week', 'Trust', 'owner', 'No Google Business Profile linked',
            'Nothing on the site or in its schema points to a verified profile.', 'Create/verify the profile for the real business; link it via hasMap and sameAs.', [])
    vis = ' '.join(p['visible'] for p in pages)
    sig = {'postal_code': bool(re.search(r'\b[A-Z]\d[A-Z] ?\d[A-Z]\d\b|\b\d{5}(-\d{4})?\b(?=.{0,40}(USA|United States))', vis)),
           'licence_number': bool(re.search(r'(licen[cs]e|lic\.|TSSA|ECRA|ESA)\s*(#|no\.?|number)\s*:?\s*[A-Z0-9-]{4,}', vis, re.I)),
           'reviews_on_site': bool(re.search(r'aggregateRating|"Review"', ' '.join(p['schema_raw'] for p in pages))) or bool(re.search(r'\b\d\.\d ?(out of 5|/5|stars?)\b|★', vis)),
           'named_people': bool(re.search(r'\b(owner|founder|master plumber|technician|lead plumber|licensed by)\b[^.]{0,30}\b[A-Z][a-z]+ [A-Z][a-z]+', vis))}
    m['trust_signals'] = sig
    for k, label, fix in [('licence_number', 'No licence number shown', 'Show licence/registration numbers in the footer and trust block.'),
                          ('reviews_on_site', 'No reviews or ratings on the site', 'Embed real Google reviews once the profile exists. Never write your own.'),
                          ('named_people', 'No named owner or technicians', 'Add a named owner/master plumber with photo and credentials.'),
                          ('postal_code', 'No address or postal code', 'Show the address, or the service-area base if no storefront.')]:
        if not sig[k]:
            add('trust_' + k, 'medium', 'week', 'Trust', 'owner', label, '', fix, [])
    big_area = [p['url'] for p in pages if p['area_served'] > 25]
    if big_area:
        add('area_bloat', 'low', 'month', 'Structured data', 'site', 'Schema lists 25+ served places on every page', '', 'List only the areas you really serve.', big_area[:3])

    # --- technical probes
    probes = probes or {}
    lm = site['lastmods']
    if site['source'] == 'sitemap' and not lm:
        add('no_lastmod', 'low', 'today', 'Technical', 'site', 'Sitemap has no lastmod dates', '', 'Add honest lastmod dates and resubmit in Search Console.', [])
    elif lm:
        top_date, cnt = collections.Counter(x[:10] for x in lm).most_common(1)[0]
        if cnt > 0.6 * len(lm) and len(lm) > 20:
            add('bulk_lastmod', 'low', 'month', 'Technical', 'site', f'{cnt} of {len(lm)} sitemap dates are the same day ({top_date})', '',
                'Only change lastmod when content really changes.', [])
    if site['source'] != 'sitemap':
        add('no_sitemap', 'medium', 'today', 'Technical', 'site', 'No usable sitemap.xml', '', 'Publish sitemap.xml and list it in robots.txt.', [])
    for label, (code, loc) in probes.get('redirects', {}).items():
        if code not in (301, 308):
            add(f'redir_{label}', 'medium', 'today', 'Technical', 'site', f'{"http→https" if label == "http" else "www/non-www"} redirect is {code or "missing"}', str(loc), 'Use a single 301 to the canonical host.', [])
    for (kind, code), n in probes.get('variants', {}).items():
        ex = probes.get('variant_examples', {}).get((kind, code), '')
        if code in (302, 307):
            add('temp_redirect', 'medium', 'today', 'Technical', 'site', f'URL variants use a temporary {code} redirect', f'e.g. {ex}', 'Make it a 301/308.', [ex])
        if code == 200 and kind == 'html':
            add('html_dupes', 'low', 'week', 'Technical', 'site', '.html variants return 200 (duplicate URLs)', f'e.g. {ex}', '301 .html to the clean URL.', [ex])
        if code == 404 and kind == 'slash':
            add('slash_404', 'low', 'week', 'Technical', 'site', 'Trailing-slash variants return 404', f'e.g. {ex}', '301 them to the canonical URL.', [ex])
    if probes.get('legacy'):
        add('meta_refresh', 'medium', 'week', 'Technical', 'site', 'Old URLs use meta-refresh pages instead of 301s', ', '.join(probes['legacy']),
            'Serve real 301 redirects (host that supports them, or Cloudflare rules).', probes['legacy'])
    age = probes.get('age_days')
    if age is not None:
        m['domain_age_days'] = age; m['domain_registered'] = probes.get('registered')
        if age < 365:
            add('young_domain', 'medium', 'week', 'Trust', 'owner', f'Domain is {age // 30} months old',
                'New domains need extra trust signals (profile, reviews, links) before they rank for competitive terms.', 'Prioritise identity and off-site trust work.', [])
    if probes.get('lighthouse'):
        m['lighthouse'] = probes['lighthouse']
        if probes['lighthouse']['lcp_s'] > 2.5:
            add('lcp', 'medium', 'week', 'Speed', 'site', f'Mobile LCP {probes["lighthouse"]["lcp_s"]}s (over 2.5s)', '', 'Self-host fonts, preload the hero image, serve WebP/AVIF.', [site['base']])

    # --- competitor
    if competitor:
        cm = competitor['metrics']
        def name_of(pp):
            for p in pp:
                mm = re.search(r'"@type"\s*:\s*"(?:Plumber|LocalBusiness|Organization|HVACBusiness|Electrician|RoofingContractor)"[^}]*?"name"\s*:\s*"([^"]+)"', p.get('schema_raw', ''))
                if mm:
                    return mm.group(1).strip().lower()
            return ''
        mine, theirs = name_of(pages[:3]), name_of([p for p in competitor['pages'] if p.get('status') == 200][:3])
        if mine and mine == theirs:
            add('name_collision', 'high', 'week', 'Trust', 'owner', f'Same business name as the competitor ("{mine.title()}")',
                'Google attributes the name to whichever entity it already trusts.', 'Trade under a distinct name. Get legal advice.', [])
        if cm.get('gbp_linked') and not m['gbp_linked']:
            add('gbp_gap', 'high', 'week', 'Trust', 'owner', 'Competitor has a Google Business Profile; you do not', '', 'This is the biggest local trust gap. See no_gbp.', [])
        if cm.get('domain_age_days') and m.get('domain_age_days') and cm['domain_age_days'] > m['domain_age_days'] + 365:
            add('age_gap', 'low', 'month', 'Trust', 'owner', 'Competitor domain is over a year older', '', 'Close the gap with reviews, citations and links.', [])
        # topics the competitor covers that you don't
        mine_slugs = {w for p in pages for w in re.findall(r'[a-z]+', p['path'])}
        gaps = [p['path'] for p in competitor['pages'] if p.get('status') == 200 and p.get('words', 0) > 250 and '/post/' not in p['path'] and '/blog' not in p['path']
                and len([w for w in re.findall(r'[a-z]+', p['path']) if w not in mine_slugs and w not in STOP]) >= 1 and p['path'].count('/') == 1]
        if gaps:
            add('topic_gaps', 'medium', 'month', 'Content', 'site', 'Competitor has service pages you lack', ', '.join(gaps[:12]),
                'Write a specific page for each real service you offer.', gaps)

    merged = {}
    for i in issues:
        if i['id'] in merged:
            merged[i['id']]['urls'] = (merged[i['id']]['urls'] + i['urls'])[:40]
            merged[i['id']]['count'] += i['count']
            merged[i['id']]['detail'] += '; ' + i['detail']
        else:
            merged[i['id']] = i
    issues = list(merged.values())
    sev = {'high': 0, 'medium': 1, 'low': 2}
    issues.sort(key=lambda x: ({'today': 0, 'week': 1, 'month': 2}[x['phase']], sev[x['severity']]))
    return issues, m


# ---------------------------------------------------------------- output
def write_actions(path, base, issues, m, comp_m=None):
    L = [f'# SEO actions for {base}', '', f'Generated {dt.date.today().isoformat()} by tools/seo_monitor.py · {m["pages"]} pages crawled ({m["crawl_source"]}).', '']
    if comp_m:
        L += ['| Metric | This site | Competitor |', '|---|---|---|']
        for k, lab in [('pages', 'Pages'), ('median_words', 'Median words/page'), ('median_contextual_inlinks', 'Median in-content links/page'),
                       ('gbp_linked', 'Google Business Profile linked'), ('domain_age_days', 'Domain age (days)'), ('images_missing_alt', 'Images missing alt')]:
            L.append(f'| {lab} | {m.get(k, "–")} | {comp_m.get(k, "–")} |')
        if m.get('lighthouse') or comp_m.get('lighthouse'):
            L.append(f'| Lighthouse mobile perf | {(m.get("lighthouse") or {}).get("performance", "–")} | {(comp_m.get("lighthouse") or {}).get("performance", "–")} |')
        L.append('')
    who = {'site': 'site fix', 'owner': 'owner action'}
    for phase, head in [('today', 'Today'), ('week', 'This week'), ('month', 'Next 30 days')]:
        items = [i for i in issues if i['phase'] == phase]
        if not items:
            continue
        L += [f'## {head}', '']
        for i in items:
            L.append(f'- [ ] **{i["title"]}** · {i["severity"]} · {who[i["who"]]} · `{i["id"]}`')
            if i['detail']:
                L.append(f'  - {i["detail"]}')
            L.append(f'  - Fix: {i["fix"]}')
            if i['urls']:
                L.append(f'  - {i["count"]} URL(s), e.g. ' + ', '.join(i['urls'][:3]))
        L.append('')
    L += ['---', 'Not checked automatically (needs owner access): Search Console manual actions and indexing, Business Profile status, backlinks, live rankings.']
    open(path, 'w').write('\n'.join(L))


def run_site(url, keyword, limit, do_lh, competitor=None):
    print(f'· crawling {url}', file=sys.stderr)
    site = crawl(url, limit)
    probes = {'redirects': probe_redirects(url)}
    v, ex = probe_url_variants(site); probes['variants'] = v; probes['variant_examples'] = ex
    probes['legacy'] = probe_legacy(url)
    probes['age_days'], probes['registered'] = domain_age_days(url)
    if do_lh:
        print(f'· lighthouse {url}', file=sys.stderr)
        probes['lighthouse'] = lighthouse(url)
    issues, m = analyse(site, keyword, competitor, probes)
    return site, issues, m


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('url'); ap.add_argument('--competitor'); ap.add_argument('--keyword', default='plumber toronto')
    ap.add_argument('--out', default='seo-report'); ap.add_argument('--max-pages', type=int, default=400)
    ap.add_argument('--lighthouse', action='store_true')
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    comp = None
    if a.competitor:
        csite, cissues, cm = run_site(a.competitor, a.keyword, a.max_pages, a.lighthouse)
        comp = {'pages': csite['pages'], 'metrics': cm}
        json.dump({'issues': cissues, 'metrics': cm}, open(os.path.join(a.out, 'competitor.json'), 'w'), indent=1, default=str)
    site, issues, m = run_site(a.url, a.keyword, a.max_pages, a.lighthouse, comp)
    json.dump(issues, open(os.path.join(a.out, 'issues.json'), 'w'), indent=1, default=str)
    json.dump({'site': a.url, 'metrics': m, 'competitor': comp and comp['metrics']}, open(os.path.join(a.out, 'summary.json'), 'w'), indent=1, default=str)
    write_actions(os.path.join(a.out, 'actions.md'), a.url, issues, m, comp and comp['metrics'])
    c = collections.Counter((i['phase'], i['severity']) for i in issues)
    print(f'{len(issues)} issues · today {sum(v for (p, _), v in c.items() if p == "today")} · week {sum(v for (p, _), v in c.items() if p == "week")} · month {sum(v for (p, _), v in c.items() if p == "month")} → {a.out}/actions.md')


if __name__ == '__main__':
    main()
