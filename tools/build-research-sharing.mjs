// Build readable research and permanent exports from the interactive reader.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {researchCorpus} from './research-corpus.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),site=path.join(root,'Informatics');
const corpus=researchCorpus(),origin='https://universalmind.tv',base='/informatics/';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const write=(rel,content)=>{const dest=path.join(site,rel);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,/\.(html|txt)$/.test(rel)?content.replace(/[ \t]+$/gm,''):content);};
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const clean=r=>{const {_search,soundEntries,...rest}=r;return JSON.parse(JSON.stringify(rest));};
const records=corpus.records.map(clean),byId=new Map();
for(const r of records)for(const id of [r.id,...r.aliases])byId.set(id,r);
const legend={paper:{1:'Peer-reviewed publication',2:'Randomized controlled or verified single-blind study',3:'Verified double-blind study'},chapter:'A chapter or subchapter needs at least three distinct qualifying studies for its corresponding Trust Factor. Study-design scores are separate from overall certainty and the A–C assessment.'};
const rawFiles=['library.js','library-model.js','library-communities.js',...fs.readdirSync(path.join(site,'library-data')).filter(n=>n.endsWith('.json')).map(n=>'library-data/'+n)];
const sources=rawFiles.map(p=>({path:base+p,sha256:sha(fs.readFileSync(path.join(site,p)))}));
const version=sha(JSON.stringify(sources));
const metadata={schema:'universal-informatics/research-sharing/v1',updatedAt:'2026-12-30',version,trustLegend:legend,rights:'Approved research records, attributed extracts and source links. Original articles retain their licences and access restrictions.',sources};
const titles={sound:'Sound',vision:'Vision',language:'Language',general:'General',all:'All research'};
const index={...metadata,collections:[],records:{},recordCount:records.length,chapterCount:0};
const publications=new Map();
for(const r of records){const file=r.id.replace(/[^a-zA-Z0-9._-]/g,'-')+'-'+sha(r.id).slice(0,8)+'.html';for(const id of [r.id,...r.aliases])publications.set(id,file);}
function readable(html){
  html=html.replaceAll('https://universalmind.tv/informatics/library.html?','/informatics/research/?');
  html=html.replaceAll('href="https://universalmind.tv/informatics/','href="/informatics/');
  html=html.replace(/<span class="trust-score"([^>]*aria-label="([^"]+)"[^>]*)>([\s\S]*?)<\/span>/g,(m,a,label)=>m+`<span class="trust-text">${label}</span>`);
  html=html.replace(/<button\b([^>]*data-(?:paper-detail|record)="([^"]+)"[^>]*)>([\s\S]*?)<\/button>/g,(m,attrs,id,text)=>{
    const paper=Object.values(corpus.books).flatMap(b=>b.chapters).flatMap(c=>c.topics).flatMap(t=>t.papers).find(p=>p.id===id);
    const target=publications.get(paper?.recordId||id);return target?`<a href="${base}read/publications/${target}">${text}</a>`:text;
  });
  return html;
}
function text(html){return html.replace(/<aside\b[\s\S]*?<\/aside>/g,'').replace(/<svg\b[\s\S]*?<\/svg>/g,'').replace(/<(script|style)\b[\s\S]*?<\/\1>/g,'').replace(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g,(_,href,label)=>label+' ('+href+')').replace(/<\/(?:h[1-6]|p|li|section|article|div|summary|blockquote|dd|dt)>/g,'\n\n').replace(/<[^>]+>/g,'').replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g,x=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'",'&nbsp;':' '})[x]).replace(/[ \t]+/g,' ').replace(/\n\s*\n(?:\s*\n)+/g,'\n\n').trim();}
const csvCell=v=>{let s=typeof v==='object'?JSON.stringify(v):String(v??'');if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
function exportsFor(key,title,chapters,selected,html){
  // Preserve the original provenance of unchanged individual downloads.
  // Aggregate indexes always describe the current complete reader.
  let source=metadata;
  const priorPath=path.join(site,'exports/research',key+'.json');
  if(key.startsWith('records/') && fs.existsSync(priorPath)){
    const {title:previousTitle,records:previous,recordCount,chapters:priorChapters,...stamp}=JSON.parse(fs.readFileSync(priorPath,'utf8'));
    if(previousTitle===title && recordCount===1 && !priorChapters.length &&
        stamp.schema===metadata.schema && stamp.rights===metadata.rights &&
        JSON.stringify(stamp.trustLegend)===JSON.stringify(metadata.trustLegend) &&
        JSON.stringify(previous)===JSON.stringify(selected)) source=stamp;
  }
  const pack={...source,title,recordCount:selected.length,chapters,records:selected};
  write('exports/research/'+key+'.json',JSON.stringify(pack)+'\n');
  const fields=['record_type','id','title','year','doi','trust_score','summary','limitations','source_urls','record_json'];
  const rows=[['metadata','__metadata__',title,'','','','','','',source],...chapters.map(c=>['chapter',String(c.number),c.title,'','',c.trustScore??'',(c.overview||[]).join('\n'),'','',c]),...selected.map(r=>['publication',r.id,r.title,r.year,r.doi,corpus.score(r)||'',r.summary,r.limitation,r.urls,r])];
  write('exports/research/'+key+'.csv',fields.join(',')+'\r\n'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n');
  const readingPath=key.startsWith('records/')?'read/publications/'+publications.get(selected[0].id):'read/research/'+key+'.html';
  write('exports/research/'+key+'.txt',title+'\nUpdated '+source.updatedAt+'\n'+origin+base+readingPath+'\n\n'+legend.chapter+'\n\n'+text(html)+'\n');
  return {json:base+'exports/research/'+key+'.json',csv:base+'exports/research/'+key+'.csv',text:base+'exports/research/'+key+'.txt'};
}
function page(key,title,html,downloads,interactive){
  const url=base+'read/research/'+key+'.html';
  const links=`<nav class="research-access-links" aria-label="Research formats"><a href="${esc(interactive)}">Interactive research</a><a href="${base}read/">LLM wiki</a><a href="${downloads.json}">JSON</a><a href="${downloads.csv}">CSV</a><a href="${downloads.text}">Text for AI</a></nav>`;
  write('exports/research/'+key+'.fragment.html',html);
  write('read/research/'+key+'.html',`<!doctype html><html lang="en" data-reading-background="white"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/informatics/"><title>${esc(title)} · Universal Informatics</title><meta name="robots" content="index,follow,max-snippet:-1"><meta name="description" content="${esc(title)}: approved research, study-design Trust Factors, citations and source records."><link rel="canonical" href="${origin+url}"><link rel="alternate" type="application/json" href="${downloads.json}"><link rel="alternate" type="text/csv" href="${downloads.csv}"><link rel="alternate" type="text/plain" href="${downloads.text}"><link rel="stylesheet" href="library.css?v=learning-20261205"><link rel="stylesheet" href="research-sharing.css?v=20261203-2"></head><body class="research-reading-page"><main class="research-reading-document"><p class="eyebrow">Universal Informatics · Research reading room</p><h1>${esc(title)}</h1>${links}<details class="research-trust-key"><summary>How to read the blue and white crosses</summary><p>${Object.entries(legend.paper).map(([n,label])=>`${n} of 3: ${label}`).join('. ')}.</p><p>${legend.chapter}</p></details>${html}<footer>${links}<p>Updated ${metadata.updatedAt}. Original records retain their own review dates and evidence status.</p></footer></main></body></html>\n`);
  return url;
}
let directory='<p>Explore the approved research by collection and chapter. Each chapter includes its publication records, source links, limitations and study-design Trust Factors. JSON, CSV and text exports retain the chapter explanations alongside the records.</p>';
for(const [name,book] of Object.entries(corpus.books)){
  const collection={id:name,title:titles[name],chapters:[]};
  directory+=`<section><h2><a href="${base}research/?collection=${name}">${titles[name]} research</a></h2><ol>`;
  for(const chapter of book.chapters){
    const key=name+'/'+chapter.number,html=readable(corpus.chapter(name,chapter.number));
    const ids=new Set(chapter.topics.flatMap(t=>t.papers.map(p=>byId.get(p.recordId)?.id)).filter(Boolean));
    const selected=records.filter(r=>ids.has(r.id)),title=chapter.title,interactive=base+'research/?collection='+name+'&chapter='+chapter.number;
    const downloads=exportsFor(key,title,[chapter],selected,html),reading=page(key,title,html,downloads,interactive);
    collection.chapters.push({number:chapter.number,title,trustScore:chapter.trustScore,recordCount:selected.length,key,interactive,reading,downloads,topics:chapter.topics.map(t=>({id:t.id,title:t.title,trustScore:t.trustScore,recordCount:new Set(t.papers.map(p=>byId.get(p.recordId)?.id||p.recordId)).size}))});
    index.chapterCount++;directory+=`<li><a href="${interactive}">${esc(title)}</a> ${corpus.crosses(chapter.trustScore,false,'Chapter')}${chapter.footnote ? ' <small>'+esc(chapter.footnote)+'</small>' : ''}</li>`;
  }
  directory+='</ol></section>';
  const key=name+'/index',selected=records.filter(r=>r.collections.includes(name)),html=readable(corpus.contents(name));
  collection.downloads=exportsFor(key,titles[name]+' research',book.chapters,selected,book.chapters.map(c=>readable(corpus.chapter(name,c.number))).join('\n'));
  collection.reading=page(key,titles[name]+' research',html,collection.downloads,base+'research/?collection='+name);
  index.collections.push(collection);
}
const allHTML=Object.entries(corpus.books).map(([name,book])=>book.chapters.map(c=>readable(corpus.chapter(name,c.number))).join('\n')).join('\n');
index.downloads=exportsFor('index','Universal Research',Object.values(corpus.books).flatMap(b=>b.chapters),records,allHTML);
index.reading=page('index','Universal Research',directory,index.downloads,base+'research/');
const search=[];
for(const r of records){
  const key='records/'+sha(r.id).slice(0,20),html=readable(corpus.paper(r));
  const downloads=exportsFor(key,r.title,[],[r],html);write('exports/research/'+key+'.fragment.html',html);
  const pointer={id:r.id,title:r.title,key,reading:base+'read/publications/'+publications.get(r.id),downloads};
  for(const id of [r.id,...r.aliases])index.records[id]=pointer;
  const kinds=[...fs.readFileSync(path.join(site,'library.html'),'utf8').match(/<select[^>]*id="kind"[\s\S]*?<\/select>/)[0].matchAll(/value="([^"]+)"/g)].map(m=>m[1]);
  const jadads=[...fs.readFileSync(path.join(site,'library.html'),'utf8').match(/<select[^>]*id="jadad"[\s\S]*?<\/select>/)[0].matchAll(/value="([^"]+)"/g)].map(m=>m[1]);
  search.push({...pointer,aliases:r.aliases,year:r.year,collections:r.collections,topics:r.topics,journalKey:r.journalKey,publisherFamily:r.publisherFamily,categories:r.categories,targets:r.targets,conditions:r.conditions,ageGroups:r.ageGroups,communityMatches:r.communityMatches,studyKinds:kinds.filter(k=>corpus.model.matchesStudy(r,k)),jadadFilters:jadads.filter(k=>corpus.model.matchesJadad(r,k)),priority:r.priority,design:r.design,trustScore:corpus.score(r),summary:r.summary,search:corpus.records.find(v=>v.id===r.id)._search});
  // Existing publication pages retain their layout and gain the same badges.
  const file=path.join(site,'read/publications',publications.get(r.id));
  if(fs.existsSync(file)){
    let s=fs.readFileSync(file,'utf8').replace(/<!-- RESEARCH TRUST START -->[\s\S]*?<!-- RESEARCH TRUST END -->/g,'');
    s=s.replace('</h1>','</h1><!-- RESEARCH TRUST START -->'+corpus.crosses(corpus.score(r),false,'Paper')+'<p>'+esc(corpus.score(r)?'Paper Trust Factor: '+corpus.score(r)+' of 3 · '+legend.paper[corpus.score(r)]:'Paper Trust Factor: no qualifying study-design score recorded')+'</p><!-- RESEARCH TRUST END -->');
    if(!s.includes('research-sharing.css'))s=s.replace('</head>','<link rel="stylesheet" href="/informatics/research-sharing.css?v=20261203-2"></head>');
    fs.writeFileSync(file,s);
  }
}
write('exports/research/index-map.json',JSON.stringify(index)+'\n');write('exports/research/search.json',JSON.stringify(search)+'\n');
// Older reading-room topic URLs retain their contents and gain paper badges.
const fileScores=new Map(records.map(r=>[publications.get(r.id),corpus.score(r)]));
for(const rel of fs.readdirSync(path.join(site,'read'),{recursive:true}).filter(p=>p.endsWith('.html')&&!p.startsWith('publications/')&&!p.startsWith('research/'))){
  const dest=path.join(site,'read',rel);let html=fs.readFileSync(dest,'utf8').replace(/<!-- PAPER TRUST START -->[\s\S]*?<!-- PAPER TRUST END -->/g,'');
  html=html.replace(/(<h[234][^>]*><a href="[^\"]*publications\/([^"/]+)"[^>]*>[\s\S]*?<\/a>)(<\/h[234]>)/g,(m,start,file,end)=>start+'<!-- PAPER TRUST START --> '+corpus.crosses(fileScores.get(file),false,'Paper')+'<!-- PAPER TRUST END -->'+end);
  if(html.includes('<!-- PAPER TRUST START -->')&&!html.includes('research-sharing.css'))html=html.replace('</head>','<link rel="stylesheet" href="/informatics/research-sharing.css?v=20261203-2"></head>');
  fs.writeFileSync(dest,html);
}
const links=index.collections.map(c=>`<li><a href="${c.reading}">${c.title} research · ${c.chapters.length} chapters</a></li>`).join('');
const block=`<!-- RESEARCH ACCESS START --><section id="research-access"><h2>Research chapters and AI access</h2><p>Share the ordinary <a href="/informatics/research/">research page</a> or a selected chapter URL. The same approved chapter text and study-design scores are available as readable HTML, JSON, CSV and plain text, without a connector or an account.</p><ul>${links}</ul><p><a href="${index.reading}">All research chapters</a> · <a href="${index.downloads.json}">Complete publication library · JSON</a> · <a href="${index.downloads.csv}">CSV</a> · <a href="${index.downloads.text}">Text</a></p><p>${legend.chapter}</p></section><!-- RESEARCH ACCESS END -->`;
// Keep the project introduction first, including after a standalone chapter rebuild.
for(const rel of ['read/index.html','read/data.html']){
  const s=fs.readFileSync(path.join(site,rel),'utf8').replace(/<!-- RESEARCH ACCESS START -->[\s\S]*?<!-- RESEARCH ACCESS END -->/g,'');
  const overview=rel==='read/index.html';
  const anchor=overview?'<h2>Research status</h2>':'</h1>';
  if(!s.includes(anchor))throw Error('Missing research section in '+rel);
  write(rel,s.replace(anchor,()=>overview?block+anchor:anchor+block));
}
const llms=fs.readFileSync(path.join(site,'llms.txt'),'utf8').replace(/<!-- RESEARCH ACCESS START -->[\s\S]*?<!-- RESEARCH ACCESS END -->\n*/g,'').trimEnd()+'\n';
const chapters='<!-- RESEARCH ACCESS START -->\n## Complete research access\n\n'+index.chapterCount+' chapters across Sound, Vision, Language and General; '+records.length+' publication records. Ordinary research links return readable chapter text and Trust Factors before JavaScript.\n\n'+index.collections.map(c=>`- [${c.title} research](${origin+c.reading}): all ${c.chapters.length} chapters, with permanent JSON, CSV and text exports.`).join('\n')+'\n\n- [Complete library JSON]('+origin+index.downloads.json+')\n- [Complete library CSV]('+origin+index.downloads.csv+')\n\n'+legend.chapter+'\n<!-- RESEARCH ACCESS END -->\n\n';
const guideAnchor='## Read without a connector';
if(!llms.includes(guideAnchor))throw Error('Missing research directory in llms.txt');
write('llms.txt',llms.replace(guideAnchor,()=>chapters+guideAnchor));
// Preserve all existing sitemap entries and add every generated chapter.
const publicationMap=path.join(root,'sitemaps/informatics-publications.xml');
let publicationXML=fs.readFileSync(publicationMap,'utf8');
const published=new Set([...publicationXML.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]));
for(const url of new Set(Object.values(index.records).map(record=>esc(origin+record.reading)))){
  if(!published.has(url))publicationXML=publicationXML.replace('</urlset>',`  <url><loc>${url}</loc></url>\n</urlset>`);
}
fs.writeFileSync(publicationMap,publicationXML);
const paths=[index.reading,...index.collections.flatMap(c=>[c.reading,...c.chapters.map(ch=>ch.reading),...c.chapters.map(ch=>ch.interactive)])];
const map=path.join(root,'sitemaps/informatics-records.xml');let xml=fs.readFileSync(map,'utf8');
for(const p of paths)if(!xml.includes(esc(origin+p)+'</loc>'))xml=xml.replace('</urlset>',`  <url><loc>${esc(origin+p)}</loc></url>\n</urlset>`);fs.writeFileSync(map,xml);
const reportFile=path.join(root,'research/informatics/discovery-20261026/build.json');const report=JSON.parse(fs.readFileSync(reportFile));
const pages=fs.readdirSync(path.join(site,'read'),{recursive:true}).filter(p=>p.endsWith('.html')).map(p=>'read/'+p);
report.pages=pages.length;report.canonicalPaths=[...new Set([...report.canonicalPaths,...pages])];fs.writeFileSync(reportFile,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({chapters:index.chapterCount,publications:records.length,collections:index.collections.length,version}));

import {execFileSync as buildCrimson} from 'node:child_process';
buildCrimson('python3',['-B',path.join(root,'tools/build_crimson.py'),'--discovery'],{stdio:'inherit'});
