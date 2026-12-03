"""Verify approved production responses against the committed research corpus."""
import concurrent.futures
import hashlib
import json
import os
import pathlib
import sys
import urllib.request
import urllib.parse
from html.parser import HTMLParser

ROOT = pathlib.Path(os.environ['QA_SOURCE_ROOT'])
SITE = ROOT / 'Informatics'
BASE = 'https://universalmind.tv'
INDEX = json.loads((SITE / 'exports/research/index-map.json').read_text())
HEADERS = {'User-Agent': 'UniversalInformaticsQA/1.0', 'Accept': 'text/html,application/json,text/plain,*/*'}


def request(url):
    with urllib.request.urlopen(urllib.request.Request(BASE + url, headers=HEADERS), timeout=60) as response:
        body = response.read()
        assert response.status == 200, (url, response.status)
        assert 'noindex' not in response.headers.get('X-Robots-Tag', '').lower(), url
        return body, response.headers.get_content_type()


def chapter_check(entry):
    html, mime = request(entry['interactive'])
    fragment = (SITE / ('exports/research/' + entry['key'] + '.fragment.html')).read_bytes()
    assert fragment in html, entry['key']
    assert b'id="research-readable"' in html and b'type="application/json"' in html
    assert mime == 'text/html'
    for kind, extension in [('json', 'json'), ('csv', 'csv'), ('text', 'txt')]:
        local = (SITE / ('exports/research/' + entry['key'] + '.' + extension)).read_bytes()
        for url in [entry['downloads'][kind], entry['interactive'] + '&format=' + kind]:
            body, content_type = request(url)
            assert hashlib.sha256(body).digest() == hashlib.sha256(local).digest(), url
            assert content_type == {'json': 'application/json', 'csv': 'text/csv', 'text': 'text/plain'}[kind], (url, content_type)
    reading, _ = request(entry['reading'])
    assert fragment.strip() in reading, entry['reading']
    return {'chapter': entry['key'], 'raw_html': True, 'static_formats': 3, 'shared_url_formats': 3, 'reading_room': True}


entries = [] if '--atlas-only' in sys.argv else [c for collection in INDEX['collections'] for c in collection['chapters']]
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    chapters = list(pool.map(chapter_check, entries))

routes = ['','about/','geometry/','transcription/','molecular/','quantum/','sound/','vision/','language/','research/','connect/','partners/','read/','read/data.html','llms.txt']
if '--atlas-only' in sys.argv:
    routes = []
route_results = []
for route in routes:
    body, mime = request('/informatics/' + route)
    assert len(body) > 500, route
    if route == 'connect/':
        assert b'/informatics/read/read/' not in body and b'exports/research/index.json' in body
    if route in ['read/', 'read/data.html', 'llms.txt']:
        assert b'RESEARCH ACCESS START' in body, route
    route_results.append({'path': '/informatics/' + route, 'bytes': len(body), 'mime': mime})

class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
    def handle_starttag(self, tag, attrs):
        if tag == 'a':
            value = dict(attrs).get('href', '')
            if urllib.parse.urlparse(value).path.endswith(('.json', '.csv', '.md', '.txt')):
                self.links.append(value)


atlas_results = []
for key in ['atlas','transcription','molecular','quantum','music','vision','language','computer-vision']:
    url = '/informatics/read/' + key + '/index.html'
    body, _ = request(url)
    parser = Links()
    parser.feed(body.decode())
    checked = []
    for href in sorted(set(parser.links)):
        absolute = urllib.parse.urlparse(urllib.parse.urljoin(BASE + url, href))
        if absolute.hostname not in ['staging.universalmind.tv', 'universalmind.tv']:
            continue
        local = SITE / absolute.path.removeprefix('/informatics/')
        data, _ = request(absolute.path + ('?' + absolute.query if absolute.query else ''))
        assert hashlib.sha256(data).digest() == hashlib.sha256(local.read_bytes()).digest(), href
        checked.append(absolute.path)
    atlas_results.append({'guide': url, 'verified_downloads': checked})

result = {'passed': True, 'chapters': chapters, 'routes': route_results, 'atlas_guides': atlas_results, 'production_modified': True}
output = pathlib.Path(os.environ['QA_OUTPUT'])
output.mkdir(parents=True, exist_ok=True)
(output / ('atlas-http.json' if '--atlas-only' in sys.argv else 'production-http.json')).write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps({'passed': True, 'chapters': len(chapters), 'chapter_requests': len(chapters) * 8, 'site_routes': len(routes), 'atlas_guides': len(atlas_results), 'atlas_downloads': sum(len(x['verified_downloads']) for x in atlas_results)}))
