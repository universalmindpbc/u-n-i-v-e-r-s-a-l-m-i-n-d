import concurrent.futures
import os
import hashlib
import json
import pathlib
import re
import subprocess
import urllib.parse

audit = pathlib.Path(__file__).resolve().parent
root = audit.parents[2]
origin = os.environ.get('QA_ORIGIN', 'https://staging.universalmind.tv').rstrip('/') + '/'

def fetch(url):
    raw = subprocess.check_output(['curl', '--fail', '--silent', '--show-error', '--max-time', '60', '-D', '-', url])
    headers, body = raw.split(b'\r\n\r\n', 1)
    while headers.startswith(b'HTTP/1.1 200 Connection established'):
        headers, body = body.split(b'\r\n\r\n', 1)
    return headers.decode().lower(), body

def normalize_email_protection(body):
    def decode(encoded):
        data = bytes.fromhex(encoded.decode())
        return bytes(value ^ data[0] for value in data[1:])
    body = re.sub(rb'<a href="/cdn-cgi/l/email-protection#([a-f0-9]+)">', lambda m: b'<a href="mailto:' + decode(m[1]) + b'">', body)
    body = re.sub(rb'<span class="__cf_email__" data-cfemail="([a-f0-9]+)">.*?</span>', lambda m: decode(m[1]), body)
    return re.sub(rb'<script data-cfasync="false" src="/cdn-cgi/scripts/[^"\s]+/cloudflare-static/email-decode.min.js"></script>', b'', body)

def check(relative):
    source = (root / relative).read_bytes()
    digest = hashlib.sha256(source).hexdigest()
    remote = relative.replace('i  a m/', 'vogue/iam/', 1)
    url = origin + urllib.parse.quote(remote) + '?navigationShell=1&qa=' + digest[:12]
    headers, body = fetch(url)
    assert headers.startswith('http/2 200'), (remote, headers)
    record = {'path': remote, 'status': 200}
    if relative.endswith('.php'):
        versions = re.findall(rb'shen-heart-rate\.js\?v=[^"\s]+', source)
        assert versions and all(version in body for version in versions)
        assert 'cross-origin-opener-policy: same-origin' in headers
        assert 'cross-origin-embedder-policy: require-corp' in headers
        assert 'cache-control: no-store' in headers
        record['dynamicPageHeadersAndScriptVerified'] = True
    else:
        normalized = normalize_email_protection(body)
        record['emailProtectionNormalized'] = normalized != body
        body = normalized
        actual = hashlib.sha256(body).hexdigest()
        assert digest == actual, (remote, digest, actual)
        record['sha256'] = actual
    return record

paths = (root / 'tools/iam-navigation-release-files.txt').read_text().splitlines()
if os.environ.get('QA_INCLUDE_SPLASH', '1') == '1': paths.append('index.html')
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
    results = list(pool.map(check, paths))
assets = {('/' + path.replace('i  a m/', 'vogue/iam/', 1)): path for path in paths if path.endswith(('.js', '.css'))}
asset_urls = set()
for path in paths:
    for reference in re.findall(r'["\']([^"\']+\.(?:js|css)\?v=[^"\']+)["\']', (root / path).read_text()):
        url = urllib.parse.urljoin(origin + 'vogue/iam/', reference)
        if urllib.parse.urlparse(url).path in assets:
            asset_urls.add(url)
for url in sorted(asset_urls):
    path = assets[urllib.parse.urlparse(url).path]
    headers, body = fetch(url)
    assert body == (root / path).read_bytes(), ('browser asset URL', url)
    results.append({'browserAssetUrl': url, 'exactSource': True})
for route in ('iam/tv/', 'iam/impact/'):
    headers, body = fetch(origin + route)
    expected = (root / route / 'index.html').read_bytes()
    assert normalize_email_protection(body) == expected, route
    results.append({'canonicalRoute': route, 'status': 200, 'exactSource': True})
(audit / ('http-' + os.environ.get('QA_LABEL', ('production' if origin == 'https://universalmind.tv/' else 'staging')) + '.json')).write_text(json.dumps({'passed': True, 'checks': results}, indent=2) + '\n')
print(f'{len(paths)} deployed files, {len(asset_urls)} exact browser asset URLs and 2 canonical routes verified')
