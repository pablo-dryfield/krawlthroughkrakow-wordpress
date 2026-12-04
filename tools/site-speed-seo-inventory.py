"""Read-only bounded discovery and HTML/SEO baseline for the public KTK website.

No browser execution, authentication, cookies, POST, collection, purge or publisher.
Raw documents go only to a caller-selected new evidence directory. Discovery does
not mark a route accepted and never guesses private or transactional URLs.
"""
from __future__ import annotations

import argparse
import concurrent.futures
import datetime
import hashlib
import json
import re
import subprocess
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path

ORIGIN = 'https://krawlthroughkrakow.com'
ROOT = Path(__file__).resolve().parents[1]
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/158.0.0.0 Safari/537.36'


def public_url(url):
    u = urllib.parse.urlsplit(url)
    if u.scheme != 'https' or u.netloc != 'krawlthroughkrakow.com' or u.query or u.fragment:
        raise ValueError('Canonical same-origin public URL required: ' + url)
    if re.search(r'/(?:staging|wp-admin|wp-login|checkout|confirmation|cart)(?:/|\.|$)', u.path, re.I):
        raise ValueError('Protected/non-production route excluded: ' + url)
    if '/wp-json/' in u.path and u.path != '/wp-json/ktk-storefront/v1/products':
        raise ValueError('Only the known public catalogue API is permitted')
    return url


class LocalRedirects(urllib.request.HTTPRedirectHandler):
    def __init__(self):
        super().__init__()
        self.chain = []

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        public_url(newurl)
        self.chain.append({'from': req.full_url, 'status': code, 'to': newurl})
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def fetch(url):
    public_url(url)
    request = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': 'text/html,application/json,application/xml,text/plain;q=0.9'})
    redirects = LocalRedirects()
    opener = urllib.request.build_opener(redirects)
    try:
        response = opener.open(request, timeout=30)
    except urllib.error.HTTPError as error:
        response = error
    with response:
        raw = response.read(4_000_001)
        if len(raw) > 4_000_000:
            raise ValueError('Bounded public document exceeded')
        return raw, {'status': response.code, 'finalURL': response.url, 'contentType': response.headers.get('Content-Type', ''),
                     'xRobotsTag': response.headers.get('X-Robots-Tag', ''), 'cache': response.headers.get('CF-Cache-Status', ''),
                     'bytes': len(raw), 'sha256': hashlib.sha256(raw).hexdigest(), 'redirects': redirects.chain}


class Facts(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title = []
        self.headings = []
        self.descriptions = []
        self.canonicals = []
        self.robots = []
        self.images = []
        self.forms = 0
        self._text = None
        self._script = None
        self.schemas = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'title' or re.fullmatch('h[1-6]', tag):
            self._text = [tag, []]
        if tag == 'meta':
            name = a.get('name', '').lower()
            if name == 'description': self.descriptions.append(a.get('content', ''))
            if name in ['robots', 'googlebot']: self.robots.append(a.get('content', ''))
        if tag == 'link' and 'canonical' in a.get('rel', '').lower().split(): self.canonicals.append(a.get('href', ''))
        if tag == 'img': self.images.append({k: a.get(k) for k in ['src', 'sizes', 'loading', 'fetchpriority', 'width', 'height', 'alt']})
        if tag == 'form': self.forms += 1
        if tag == 'script' and a.get('type') == 'application/ld+json': self._script = []

    def handle_data(self, data):
        if self._text is not None: self._text[1].append(data)
        if self._script is not None: self._script.append(data)

    def handle_endtag(self, tag):
        if self._text and tag == self._text[0]:
            value = ' '.join(''.join(self._text[1]).split())
            if tag == 'title': self.title.append(value)
            else: self.headings.append({'tag': tag, 'text': value})
            self._text = None
        if tag == 'script' and self._script is not None:
            try: self.schemas.append({'validJSON': True, 'value': json.loads(''.join(self._script))})
            except json.JSONDecodeError: self.schemas.append({'validJSON': False})
            self._script = None


def discover(evidence):
    registry = (ROOT / 'staging/wp-content/mu-plugins/ktk-code-pages-assets/registry.php').read_text(encoding='utf-8')
    registry = json.loads(re.search(r"json_decode\('(.*)', true\)", registry).group(1))
    routes = {}

    def add(url, source, kind='discovered'):
        public_url(url)
        row = routes.setdefault(url, {'url': url, 'kind': kind, 'sources': [], 'status': 'pending'})
        if source not in row['sources']: row['sources'].append(source)

    for path, entry in registry['routes'].items(): add(ORIGIN + path, 'code-page registry', entry['kind'])
    for path, entry in registry['redirects'].items():
        add(ORIGIN + path, 'registered redirect', 'redirect')
        routes[ORIGIN + path]['expectedRedirect'] = entry
    for path, kind in [('/', 'homepage'), ('/store/', 'catalogue alias'), ('/store2/', 'catalogue'), ('/krakow-pub-crawl/', 'homepage alias')]: add(ORIGIN + path, 'explicit public entry', kind)
    raw, receipt = fetch(ORIGIN + '/wp-json/ktk-storefront/v1/products')
    (evidence / 'products.json').write_bytes(raw)
    products = json.loads(raw)['products']
    for product in products:
        slug = product['slug']
        if not re.fullmatch('[a-z0-9-]+', slug): raise ValueError('Unexpected public product slug')
        add(ORIGIN + '/store2/' + slug + '/', 'public catalogue', 'product')
        routes[ORIGIN + '/store2/' + slug + '/']['productId'] = product['id']
    raw, robots_receipt = fetch(ORIGIN + '/robots.txt')
    (evidence / 'robots.txt').write_bytes(raw)
    todo = re.findall(r'^Sitemap:\s*(https://\S+)\s*$', raw.decode(), re.M | re.I)
    if not todo: raise ValueError('robots.txt must declare sitemap discovery')
    sitemaps = []
    for url in todo:
        if url in [s['url'] for s in sitemaps]: continue
        if len(sitemaps) >= 16: raise ValueError('Sitemap closure bound exceeded')
        body, receipt = fetch(url)
        if receipt['status'] != 200: raise ValueError('Declared sitemap unavailable: ' + url)
        node = ET.fromstring(body)
        locations = [n.text.strip() for n in node.findall('.//{*}loc')]
        (evidence / ('sitemap-' + str(len(sitemaps)) + '.xml')).write_bytes(body)
        sitemaps.append({'url': url, **receipt, 'locations': len(locations)})
        if node.tag.endswith('sitemapindex'): todo.extend(locations)
        elif node.tag.endswith('urlset'):
            for location in locations: add(location, 'declared sitemap')
        else: raise ValueError('Unexpected sitemap root')
    if len(routes) > 300: raise ValueError('Public route bound exceeded')
    priority = {ORIGIN + '/new-years-eve/': 1, ORIGIN + '/store/': 2, ORIGIN + '/store2/': 2,
                ORIGIN + '/store2/pub-crawl-28/': 3, ORIGIN + '/store2/nye-pub-crawl-32/': 4}
    return sorted([{**row, 'priority': priority.get(url, 5)} for url, row in routes.items()], key=lambda r: (r['priority'], r['url'])), sitemaps, len(products)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=False)
    (args.output / 'documents').mkdir()
    rows, sitemaps, products = discover(args.output)
    (args.output / 'DISCOVERY.json').write_text(json.dumps({'routes': rows, 'sitemaps': sitemaps, 'products': products}, indent=2))

    def inspect(row):
        try:
            body, receipt = fetch(row['url'])
            name = hashlib.sha256(row['url'].encode()).hexdigest()[:20] + '.html'
            (args.output / 'documents' / name).write_bytes(body)
            facts = Facts()
            if 'html' in receipt['contentType']: facts.feed(body.decode('utf-8', errors='replace'))
            visible = {k: getattr(facts, k) for k in ['title', 'headings', 'descriptions', 'canonicals', 'robots', 'images', 'forms', 'schemas']}
            result = {**row, 'baseline': receipt, 'html': visible, 'evidence': 'documents/' + name}
            (args.output / 'documents' / name.replace('.html', '.json')).write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding='utf-8')
            return result
        except Exception as error: return {**row, 'error': str(error)}

    captured = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        for result in pool.map(inspect, rows):
            captured.append(result)
            print(json.dumps({'done': len(captured), 'total': len(rows), 'url': result['url'], 'http': result.get('baseline', {}).get('status'), 'error': result.get('error')}), flush=True)
    result = {'version': 1, 'recordedUTC': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'sourceCommit': subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip(),
              'scope': 'Anonymous GET-only production discovery and static HTML facts. No browser, collection, authenticated/private content or acceptance claim.',
              'sitemaps': sitemaps, 'publicProducts': products, 'routes': captured, 'errors': sum('error' in row for row in captured), 'acceptedRoutes': 0}
    (args.output / 'INVENTORY.json').write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding='utf-8')
    print(json.dumps({'complete': True, 'routes': len(rows), 'products': products, 'errors': result['errors'], 'accepted': 0}))


if __name__ == '__main__': main()
