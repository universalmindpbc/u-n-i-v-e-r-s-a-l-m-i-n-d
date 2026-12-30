"""Build the Informatics shortcuts from the same five links that visitors see."""
from html import escape, unescape
from pathlib import Path
import json
import re

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://universalmind.tv'

def shortcuts():
    home = (ROOT/'Informatics/index.html').read_text()
    block = home.split('<div class="research-shortcuts">',1)[1].split('</div>',1)[0]
    pairs = re.findall(r'<a\b[^>]*href="([^"]+)"[^>]*>(.*?)</a>', block, re.S)
    links = [dict(label=unescape(re.sub('<[^>]+>', '', label)).strip(), url=path) for path,label in pairs]
    assert len(links)==5 and all(link['url'].startswith('/informatics/') for link in links)
    return links

def guide():
    links = shortcuts()
    html = '<nav aria-label="Universal Informatics quick links" class="informatics-shortcuts">' + ''.join(
        '<a href="'+escape(link['url'], quote=True)+'">'+escape(link['label'])+'</a>' for link in links) + '</nav>'
    absolute = [dict(link, url=ORIGIN+link['url']) for link in links]
    return dict(html=html, links=absolute,
                markdown='\n'.join('- [{label}]({url})'.format(**link) for link in absolute))

def menu(portal):
    items = {entry['id']:entry for entry in portal['entries']}
    atlas = [dict(entry, label=entry['label'].removesuffix(' Atlas'))
             for entry in portal['entries'] if entry['label'].endswith(' Atlas')]
    assert len(atlas)==7
    paths = shortcuts()
    return [items['about'],dict(id='atlas',label='Atlas',children=atlas),dict(items['research'],label='Research Center'),
            dict(paths[1],id='learning'),dict(paths[2],id='lab'),
            dict(id='results', label='Experiments and Results', url=paths[4]['url']),
            items['connect'],items['partners']]

def fallback(portal):
    def anchor(entry):
        key = entry['id']
        attr = ' data-about' if key == 'about' else '' if key in ('lab','learning','results') else ' data-area="'+key+'"'
        return '<a href="'+escape(entry['url'],quote=True)+'" role="menuitem"'+attr+'>'+escape(entry['label'])+'</a>'
    return ''.join('<details><summary>Atlas</summary>'+''.join(map(anchor,entry['children']))+'</details>'
                   if entry['id']=='atlas' else anchor(entry) for entry in menu(portal))

if __name__ == '__main__':
    print(json.dumps(guide(),ensure_ascii=False))
