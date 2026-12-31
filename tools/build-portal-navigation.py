"""Build public chapter routes and maps from the shared navigation definition."""
from pathlib import Path
from html import escape, unescape
import json,re,hashlib,sys,xml.etree.ElementTree as ET
from urllib.parse import urljoin
import investor_portal
import informatics_links
ROOT=Path(__file__).resolve().parents[1]
ORIGIN='https://universalmind.tv'
config=json.loads((ROOT/'site-navigation/portals.json').read_text())
portals={p['id']:p for p in config['portals']}
def write(path,text):
 p=ROOT/path;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(text)
def flat(portal):return [item for entry in portal['entries'] for item in [entry,*entry.get('children',[])]]
# Refresh the shared runtime and its Informatics cache keys without rebuilding
# independently maintained page content or the publication datasets.
if '--informatics-runtime-only' in sys.argv:
 runtime='window.UniversalPortalNavigation='+json.dumps(config,ensure_ascii=False,separators=(',',':'))+';\n'+(ROOT/'site-navigation/runtime.js').read_text()
 write('site-navigation/routes.js',runtime)
 token=hashlib.sha256(runtime.encode()).hexdigest()[:12]
 changed=[]
 for path in (ROOT/'Informatics').rglob('*.html'):
  original=path.read_text()
  updated=re.sub(r'(/site-navigation/routes\.js\?v=)[^"\s]+',lambda m:m[1]+token,original)
  if updated!=original:path.write_text(updated);changed.append(path.relative_to(ROOT).as_posix())
 print(json.dumps({'runtime_version':token,'informatics_pages':changed}))
 sys.exit(0)
# Refresh readable Informatics content without regenerating other portal work.
if '--informatics-reading-only' in sys.argv:
 for entry in portals['informatics']['entries']:
  if entry['id'] in ['about','partners']:continue
  destination=ROOT/'Informatics/chapters'/f"{entry['id']}.html"
  if entry['id']=='research':
   source=ROOT/'Informatics/read/research/index.html';source_url=ORIGIN+'/informatics/'
  elif entry['id']=='connect':
   source=ROOT/'Informatics/connect.html';source_url=ORIGIN+'/informatics/connect.html'
  else:
   source=ROOT/entry['wiki'].replace('/informatics/','Informatics/').lstrip('/');source_url=ORIGIN+entry['wiki']
   if source.is_dir():source=source/'index.html'
  if not source.is_file():continue
  text=source.read_text();match=re.search(r'<main\b[^>]*>([\s\S]*?)</main>',text)
  if not match:continue
  explanation=match[1]
  explanation=re.sub(r'(href|src)="([^"]+)"',lambda m:m[0]if m[2].startswith(('#','data:'))else m[1]+'="'+escape(urljoin(source_url,unescape(m[2])).removeprefix(ORIGIN),quote=True)+'"',explanation)
  article='<noscript><style>#landing,#experience{display:none!important}body{overflow:auto!important}</style><main style="max-width:1000px;margin:40px auto;padding:20px"><h1>'+escape(entry['label'])+'</h1>'+explanation+'<p><a href="/informatics/read/">LLM wiki / reading room</a></p></main></noscript>'
  html=destination.read_text();html=re.sub(r'<noscript>[\s\S]*?</noscript>',lambda _:article,html,count=1)
  destination.write_text(html)
 print(json.dumps({'informatics_reading_refresh':True}))
 sys.exit(0)
# Research-only refresh preserves independently maintained portal chapters.
if '--publication-sitemap-only' in sys.argv:
 records=json.loads((ROOT/'research/informatics/discovery-20261026/build.json').read_text())['canonicalPaths']
 urls=list(dict.fromkeys(ORIGIN+'/informatics/'+p for p in records if '/publications/' in p))
 xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join('  <url><loc>'+escape(url)+'</loc></url>\n' for url in urls)+'</urlset>\n'
 write('sitemaps/informatics-publications.xml',xml)
 record_map=ROOT/'sitemaps/informatics-records.xml'
 record_xml=record_map.read_text()
 reading_urls=[ORIGIN+'/informatics/'+p for p in records if (p.startswith('read/') or p.startswith('research/learning/')) and '/publications/' not in p]
 additions=[url for url in reading_urls if escape(url)+'</loc>' not in record_xml]
 if additions:
  record_xml=record_xml.replace('</urlset>',''.join('  <url><loc>'+escape(url)+'</loc></url>\n' for url in additions)+'</urlset>')
  write('sitemaps/informatics-records.xml',record_xml)
 print(json.dumps({'publication_sitemap_entries':len(urls),'reading_sitemap_additions':len(additions)}))
 sys.exit(0)

def plain(s):return re.sub(r'\s+',' ',unescape(re.sub('<[^>]+>',' ',s))).strip()
def page(title,body,url):
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escape(title)+' · Universal Mind</title><meta name="description" content="'+escape(title)+' · pages in navigation order"><link rel="canonical" href="'+ORIGIN+url+'"><link rel="stylesheet" href="/read/wiki.css"><script src="/site-navigation/routes.js?v='+runtime_hash+'"></script></head><body><header><a href="/home/">Universal Mind</a><nav><a href="/sitemap/">Website map</a><a href="/read/">AI / LLM guide</a></nav></header><main><h1>'+escape(title)+'</h1>'+body+'</main></body></html>\n'
def items(entries):
    def item(entry):
        nested = items(entry['children']) if entry.get('children') else ''
        if 'url' not in entry:
            return '<li style="list-style:none"><details><summary style="cursor:pointer">'+escape(entry['label'])+'</summary>'+nested+'</details></li>'
        extra = ' target="_blank" rel="noopener noreferrer"' if entry.get('target')=='_blank' else ''
        return '<li><a href="'+escape(entry['url'],quote=True)+'"'+extra+'>'+escape(entry['label'])+'</a>'+nested+'</li>'
    return '<ul>'+''.join(item(e) for e in entries)+'</ul>'
def map_entries(portal):
    return informatics_links.menu(portal) if portal['id']=='informatics' else portal['entries']
def portal_map(name):
    portal=portals[name]
    guide='/informatics/read/' if name=='informatics' else '/read/#iam'
    body=items(map_entries(portal))+'<p><a href="'+guide+'">AI / LLM guide</a></p>'
    write(('Informatics' if name=='informatics' else 'iam')+'/sitemap/index.html',page(portal['title']+' sitemap',body,portal['map']))
def business_sitemap():
    map_version = hashlib.sha256((ROOT/'sitemap/map.css').read_bytes()).hexdigest()[:12]
    iam, events = portals['iam'], portals['events']
    happiness, inf = portals['festivals'], portals['informatics']
    iam_labels = {
        'home': 'Livestream TV', 'about': 'About I AM', 'program': 'Program',
        'technology': 'Technology', 'science': 'Science', 'research': 'Research',
        'impact': 'Impact', 'our-team': 'Our team',
    }
    iam_links = [dict(entry, label=iam_labels[entry['id']], children=[])
                 for entry in iam['entries'] if entry['id'] in iam_labels]
    event_links = [
        {'label': 'athousandminds', 'url': '/events/?experience=1&event=athousandminds',
         'children': [{'label': 'About athousandminds', 'url': '/read/#events'}]},
        {'label': 'Universal Mind Lab', 'url': '/lab/',
         'children': [{'label': 'Event research for youth', 'url': '/lab/research.html'}]},
    ]
    groups = [
        (iam, 'I AM', iam_links),
        (events, 'Events', event_links),
        (happiness, 'Happiness', [{'label': 'About Happiness', 'url': '/read/#happiness'}]),
        (inf, 'Universal Informatics', map_entries(inf)),
    ]
    sections = []
    for portal, name, links in groups:
        more = ''
        if portal.get('map'):
            more = '<p class="chapter-map"><a href="' + escape(portal['map'], quote=True) + '">Full ' + name + ' sitemap</a></p>'
        sections.append('<section id="' + portal['id'] + '"><h2><a href="' + escape(portal['url'], quote=True)
                        + '">' + name + '</a></h2><p>' + escape(portal['description']) + '</p>'
                        + items(links) + more + '</section>')
    sections.append('<section id="invest"><h2><a href="' + escape(investor_portal.URL, quote=True)
                    + '">' + escape(investor_portal.TITLE) + '</a></h2><p>'
                    + escape(investor_portal.SUMMARY) + '</p></section>')
    return '''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Website sitemap · Universal Mind</title>
<meta name="description" content="Find I AM, athousandminds, Universal Mind Lab, Happiness and Universal Informatics.">
<link rel="canonical" href="https://universalmind.tv/sitemap/">
<link rel="stylesheet" href="/read/wiki.css"><link rel="stylesheet" href="/sitemap/map.css?v=''' + map_version + '''">
</head><body><header><nav aria-label="Universal Mind"><a href="/home/">Universal Mind home</a><a href="/read/">Wiki for AI / LLMs</a></nav></header>
<main><h1>Website sitemap</h1><div class="projects">''' + '\n'.join(sections) + '</div></main></body></html>\n'

ns='http://www.sitemaps.org/schemas/sitemap/0.9'
def xml_urls(paths):return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="'+ns+'">\n'+''.join('  <url><loc>'+escape(u if u.startswith('http')else ORIGIN+u)+'</loc></url>\n'for u in dict.fromkeys(paths))+'</urlset>\n'
files=['portals','informatics','iam','informatics-records','informatics-publications','other-public-pages','invest']
def write_sitemap_index():
    # The investor host references its single-host URL set from its robots.txt.
    write('sitemaps/invest.xml', xml_urls([investor_portal.URL]))
    write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="'+ns+'">\n'+''.join('  <sitemap><loc>'+ORIGIN+'/sitemaps/'+name+'.xml</loc></sitemap>\n'for name in files)+'</sitemapindex>\n')

if sys.argv[1:] == ['--informatics-maps']:
    runtime_hash=hashlib.sha256((ROOT/'site-navigation/routes.js').read_bytes()).hexdigest()[:12]
    write('sitemap/index.html',business_sitemap())
    portal_map('informatics')
    sys.exit(0)
if sys.argv[1:] == ['--business-sitemap']:
    write_sitemap_index()
    write('sitemap/index.html', business_sitemap())
    sys.exit(0)
runtime='window.UniversalPortalNavigation='+json.dumps(config,ensure_ascii=False,separators=(',',':'))+';\n'+(ROOT/'site-navigation/runtime.js').read_text()
write('site-navigation/routes.js',runtime);runtime_hash=hashlib.sha256(runtime.encode()).hexdigest()[:12]
# Install the shared lookup before each portal's existing navigation controller.
for folder in ['Informatics','i  a m']:
 for path in [*(ROOT/folder).glob('*.html'), *([] if folder!='Informatics' else [*(ROOT/folder/'molecular').glob('*.html'),*(ROOT/folder/'quantum').glob('*.html')])]:
  s=path.read_text()
  if 'global-navigation.js' not in s and path.name!='index.html' and path.name not in [e.get('source') for e in flat(portals['iam'])]:continue
  s=re.sub(r'<script src="/site-navigation/routes.js[^\"]*"></script>\n?','',s)
  base='/informatics/'+('' if path.parent==ROOT/folder else path.parent.relative_to(ROOT/folder).as_posix()+'/')if folder=='Informatics'else'/vogue/iam/'
  if '<base 'not in s:s=s.replace('<head>','<head>\n<base href="'+base+'">',1)
  s=s.replace('<head>','<head><script src="/site-navigation/routes.js?v='+runtime_hash+'"></script>',1)
  # Synchronous I AM scripts appear in the body; Informatics scripts are deferred.
  path.write_text(s)
# Generate the visible menu markup from the same entries used by the maps.
def iam_nav_item(e,child=False):
 attr='data-nav-subitem'if child else'data-nav-item';cls=''if child else' class="global-nav-item"'
 extra=' target="_blank" rel="noopener noreferrer"'if e.get('target')=='_blank'else''
 if e.get('children'):extra+=' aria-expanded="false"'+(' aria-controls="global-nav-research"'if e['id']=='research'else'')
 if e['id']=='home':extra+='${shopReturn}'
 result='<a'+cls+' href="'+e['url']+'" '+attr+'="'+e['id']+'"'+extra+'>'+e['label']+'</a>'
 if e.get('children'):result+='\n<div class="global-nav-submenu"'+(' id="global-nav-research"'if e['id']=='research'else'')+' data-nav-submenu="'+e['id']+'">'+''.join(iam_nav_item(x,True)for x in e['children'])+'</div>'
 if not child and e['id']=='business-model':result='<button class="global-nav-item global-nav-more" type="button" data-nav-more aria-expanded="false" aria-controls="global-nav-more-items" aria-label="Show more navigation">\n  <svg viewBox="0 0 88 24" aria-hidden="true" focusable="false"><path d="M4 12h16M12 4v16M36 12h16M44 4v16M68 12h16M76 4v16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="square"/></svg>\n</button>\n<div class="global-nav-more-items" id="global-nav-more-items" data-nav-more-items hidden>\n'+result
 if not child and e['id']=='contact':result+='\n</div>'
 return result
p=ROOT/'i  a m/global-navigation.js';s=p.read_text();s=re.sub(r'(<nav class="global-nav-menu" aria-label="Primary">)[\s\S]*?(</nav>)',lambda m:m[1]+'\n'+ '\n'.join(iam_nav_item(x)for x in portals['iam']['entries'])+'\n'+m[2],s,count=1);p.write_text(s)
# Keep the existing content-hash convention for I AM controllers.
for name,pattern,prefix in [('global-navigation.js',r'global-navigation-canonical-14-[a-f0-9]{12}','global-navigation-canonical-14-'),('adaptive-environment-television.js',r'music-tv-[a-f0-9]{12}','music-tv-'),('script.js',r'adaptive-env-stream-[a-f0-9]{12}','adaptive-env-stream-'),('globe.js',r'globe-[a-f0-9]{12}','globe-'),('adaptive-environment.js',r'adaptive-env-[a-f0-9]{12}','adaptive-env-'),('mobile-editorial-surface.js',r'mobile-editorial-[a-f0-9]{12}','mobile-editorial-'),('shop.js',r'shop-[a-f0-9]{12}','shop-')]:
 token=prefix+hashlib.sha256((ROOT/'i  a m'/name).read_bytes()).hexdigest()[:12]
 for path in (ROOT/'i  a m').glob('*.html'):path.write_text(re.sub(pattern,token,path.read_text()))
# Content-address the modified Informatics controllers and Science collection links.
for folder,names in [('Informatics',['app.js','atlas.css','global-navigation.js','shared-experience.js','library.js','molecular-entry.js','quantum-entry.js']),('i  a m',['science-research-data-v1.js','science.js'])]:
 for name in names:
  token=hashlib.sha256((ROOT/folder/name).read_bytes()).hexdigest()[:12]
  for path in (ROOT/folder).rglob('*.html') if folder=='Informatics' else (ROOT/folder).glob('*.html'):
   if '/read/' in str(path) or '/chapters/' in str(path):continue
   pattern=r'((?:src|href)="(?:\.\./)*'+re.escape(name)+r')(?:(?:\?v=)[^" ]*)?("[^>]*>)'
   path.write_text(re.sub(pattern,lambda m:m[1]+'?v='+token+m[2],path.read_text()))
# Readable portal maps, retaining the approved landing copy.
write('sitemap/index.html', business_sitemap())
for name in ['informatics','iam']:portal_map(name)
# Every chapter is a direct HTTP document using the original interactive source.
PROFILE_METADATA = {
 "our-team": [
  "Ben Korbel and the Universal Mind team | I AM",
  "Meet Ben Korbel, founder and CEO of Universal Mind, and explore his background in electronic music, festivals and mental health."
 ],
 "about": [
  "About I AM | Universal Mind",
  "Explore I AM, a Universal Mind project founded by Ben Korbel bringing electronic music, fashion and youth mental health together."
 ],
 "traction": [
  "Ben Korbel’s festival and project history | Universal Mind",
  "Explore Ben Korbel’s work from We Love Sounds, Space Ibiza and Playground Weekender to youth education and Universal Mind."
 ],
 "privacy-first": [
  "Privacy First | Universal Mind",
  "How I AM handles voluntary participation, personal data and privacy controls."
 ]
}
def chapter(source,e,base,explanation=''):
 s=source
 if base=='/informatics/':s=re.sub(r'<!-- (MUSIC ATLAS|QUANTUM ATLAS|ATLAS TOPICS|ATLAS NARRATIVE) (METADATA|MACHINE) START -->[\s\S]*?<!-- \1 \2 END -->\n?', '', s)
 s=re.sub(r'<base[^>]*>','',s)
 s=s.replace('<head>','<head><base href="'+base+'">',1)
 title=e['label']+(' · Universal Informatics'if base=='/informatics/'else' · I AM')
 if base=='/vogue/iam/' and e['id'] in PROFILE_METADATA:title=PROFILE_METADATA[e['id']][0]
 s=re.sub(r'<title>[\s\S]*?</title>','<title>'+escape(title)+'</title>',s,count=1)
 s=re.sub(r'<link\b(?=[^>]*rel="canonical")[^>]*>','',s)
 s=re.sub(r'<meta\b(?=[^>]*(?:name="description"|property="og:(?:title|description|url)"))[^>]*>','',s)
 description=plain(explanation)[:280]if explanation else plain(re.search(r'<main\b[^>]*>([\s\S]*?)</main>',source)[1])[:220]if re.search(r'<main\b[^>]*>([\s\S]*?)</main>',source)else title
 if base=='/vogue/iam/' and e['id'] in PROFILE_METADATA:description=PROFILE_METADATA[e['id']][1]
 metadata='<link rel="canonical" href="'+ORIGIN+e['url']+'"><meta name="description" content="'+escape(description,quote=True)+'"><meta property="og:title" content="'+escape(title,quote=True)+'"><meta property="og:url" content="'+ORIGIN+e['url']+'">'
 if base=='/informatics/':
  guide=ROOT/'Informatics'/({'sound':'music-atlas/music-atlas.json','quantum':'quantum/reading/quantum-atlas.json'}.get(e['id'],'atlas-guides/'+e['id']+'-atlas.json'))
  if guide.exists():
   payload=json.loads(guide.read_text())
   metadata+='<script type="application/json" id="chapter-guide-data">'+json.dumps(payload,ensure_ascii=False).replace('<','\\u003c')+'</script>'
   for fmt,url in payload.get('downloads',{}).items():
    metadata+='<link rel="alternate" type="'+{'json':'application/json','csv':'text/csv','markdown':'text/markdown','md':'text/markdown'}.get(fmt,'text/plain')+'" href="'+escape(url,quote=True)+'">'
 s=s.replace('</head>',metadata+'</head>',1)
 if explanation:
  article='<noscript><style>#landing,#experience{display:none!important}body{overflow:auto!important}</style><main style="max-width:1000px;margin:40px auto;padding:20px;color:#eee"><h1>'+escape(e['label'])+'</h1>'+explanation+'<p><a href="'+e.get('wiki','/informatics/read/')+'">AI / LLM guide</a> · <a href="/informatics/sitemap/">Informatics sitemap</a></p></main></noscript>'
  s=re.sub(r'(<body\b[^>]*>)',lambda m:m[1]+article,s,count=1)
 return re.sub(r'(?m)^[ \t]+$', '', s)
ip=ROOT/'Informatics/index.html';inf_source=ip.read_text()
static_nav=informatics_links.fallback(portals['informatics'])
inf_source=re.sub(r'(<div[^>]*data-global-menu="main"[^>]*>)[\s\S]*?</div>',lambda m:m[1]+static_nav+'</div>',inf_source,count=1);ip.write_text(inf_source)
for e in portals['informatics']['entries']:
 wiki=ROOT/e['wiki'].replace('/informatics/','Informatics/').lstrip('/')
 if wiki.is_dir():wiki=wiki/'index.html'
 text=wiki.read_text()if wiki.exists()else''
 match=re.search(r'<main\b[^>]*>([\s\S]*?)</main>',text)
 explanation=match[1]if match else '<p>'+escape(e['label'])+'</p>'
 # Use only each chapter's source explanation; auxiliary pages use their native content.
 if e['id']in ['about','partners']:
  if e['id']=='about':explanation=re.search(r'<section id="wiki-about">([\s\S]*?)</section>',(ROOT/'Informatics/read/index.html').read_text())[1]
  else:
   m=re.search(r'<section[^>]+id="area-partners"[\s\S]*?</section>',inf_source);explanation=m[0]if m else'<h2>Partners</h2>'
 if e['id']in ['research','connect']:
  t=(ROOT/'Informatics'/e['source']).read_text();m=re.search(r'<main\b[^>]*>([\s\S]*?)</main>',t);explanation=m[1]if m else '<p>'+escape(e['label'])+'</p>'
 source_url=ORIGIN+'/informatics/'+e['source'] if e['id'] in ['research','connect'] else ORIGIN+e['wiki']
 explanation=re.sub(r'(href|src)="([^"]+)"',lambda m:m[0]if m[2].startswith(('#','data:'))else m[1]+'="'+escape(urljoin(source_url,unescape(m[2])).removeprefix(ORIGIN),quote=True)+'"',explanation).replace(' hidden','')
 write('Informatics/chapters/'+e['id']+'.html',chapter(inf_source,e,'/informatics/',explanation))
seen=set()
for e in flat(portals['iam']):
 if not e.get('source')or e['url']in seen:continue
 seen.add(e['url']);write(e['url'].strip('/')+'/index.html',chapter((ROOT/'i  a m'/e['source']).read_text(),e,'/vogue/iam/'))
# Sitemap index separates navigation pages from research records.
write('sitemaps/portals.xml',xml_urls(['/sitemap/','/home/','/read/','/ben-korbel/','/informatics/']))
for name in ['iam','informatics']:
 p=portals[name];urls=[e['url']for e in flat(dict(p,entries=map_entries(p)))if e.get('url','').startswith('/') and e.get('id')!='results']+[p['map'],'/informatics/read/'if name=='informatics'else'/read/#iam']
 urls=[u for u in urls if '#'not in u]
 if name=='iam':urls=[u for u in urls if u not in {'/study','/iam/shop/','/iam/research/computer-vision/','/informatics/'}]
 if name=='informatics':urls += ['/informatics/research/?collection='+collection for collection in ['vision','sound','language']]
 write('sitemaps/'+name+'.xml',xml_urls(urls))
records=json.loads((ROOT/'research/informatics/discovery-20261026/build.json').read_text())['canonicalPaths']
write('sitemaps/informatics-records.xml',xml_urls(['/informatics/'+p for p in records if p.startswith('read/')and '/publications/'not in p]))
write('sitemaps/informatics-publications.xml',xml_urls(['/informatics/'+p for p in records if '/publications/'in p]))
extra=json.loads((ROOT/'tools/website-extra-urls.json').read_text())
write('sitemaps/other-public-pages.xml',xml_urls(extra))
write_sitemap_index()
print(json.dumps({'maps':3,'informatics_chapters':len(portals['informatics']['entries']),'iam_chapters':len(seen),'sitemap_files':len(files),'runtime_version':runtime_hash}))
