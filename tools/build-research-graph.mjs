// Reuse the interactive reader's identity, evidence and assessment rules.
import {researchCorpus} from './research-corpus.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {researchFacets} from '../Informatics/universal-one-context.js';
const {records,books,model}=researchCorpus();
const read=path=>fs.readFileSync(new URL('../Informatics/'+path,import.meta.url),'utf8');
const raw=read('exports/research/index.json'), published=JSON.parse(raw);
assert.deepEqual(Array.from(records,r=>r.id).sort(),published.records.map(r=>r.id).sort());
const labels={},chapters={},topics={},keys=new Map(),papers=[];
const unique=items=>[...new Set(items.filter(v=>v!=null&&v!==''))];
const fields=read('library.js').match(/const fields = (\[.*?\]);/)[1].replaceAll("'",'"');
assert.deepEqual(JSON.parse(fields).filter(k=>!['query','sort'].includes(k)),researchFacets);
for(const k of [...researchFacets,'collection','chapter'])labels[k]={};
for(const [k,file] of Object.entries({age:'age-index',community:'community-index',condition:'clinical-conditions'})){
 for(const a of JSON.parse(read('library-data/'+file+'.json')).taxonomy)labels[k][a.id]=a.label;
}
const decode=s=>s.replaceAll('&amp;','&').replaceAll('&#39;',"'");
for(const [,key,markup] of read('library.html').matchAll(/<select id="(\w+)"[^>]*>(.*?)<\/select>/gs)){
 if(!labels[key])continue;
 for(const [,v,name] of markup.matchAll(/<option(?: value="([^"]*)")?>([^<]*)<\/option>/g)){
  if(v!=='')labels[key][decode(v??name)]=decode(name);
 }
}
for(const name of JSON.parse(read('library.js').match(/const targets = (\[.*?\]);/)[1].replaceAll("'",'"')))labels.target[name]=name;
let placements=0;
for(const [domain,book] of Object.entries(books)){
 labels.collection[domain]=domain;
 for(const ch of book.chapters){
  const id=domain+':'+ch.number;
  chapters[id]={title:ch.title,collection:domain,trust:ch.trustScore??null};
  labels.chapter[id]=ch.title;
  for(const t of ch.topics){
   const key=domain+':'+t.id;
   assert(!topics[key],key);
   topics[key]={title:t.title,chapter:id,trust:t.trustScore??null};
   labels.topic[key]=t.title;
   placements+=t.papers.length;
  }
 }
}
const evidenceFields=['intervention','comparator','sample','sampleSize','measurement','measuredGenes','relationshipNote','pathways','trialRegistries','evidenceType','researchRole','maskingRoles','harmsAndAttrition'];
const clip=(s,n=460)=>typeof s==='string'&&s.length>n?s.slice(0,n)+'…':s;
for(const r of records){
 for(const key of [r.id,...r.aliases]){assert(!keys.has(key)||keys.get(key)===r.id,key);keys.set(key,r.id);}
 const e=r.evidence||{},a=r.agePopulation;
 const j=model.jadadStatus(r),trust=model.paperTrustScore(r);
 const journal=unique([r.journalKey,r.publisherFamily?'family:'+r.publisherFamily:null]);
 if(r.journalKey)labels.journal[r.journalKey]=r.journalLabel||r.journal;
 if(r.publisherFamily)labels.journal['family:'+r.publisherFamily]=r.publisherFamilyLabel;
 for(const v of r.targets)labels.target[v]=v;
 const f={collection:r.collections,topic:unique(r.topics.map(t=>t.key)),journal,
  category:r.categories.filter(v=>Object.hasOwn(labels.category,v)),
  physiology:r.categories.filter(v=>Object.hasOwn(labels.physiology,v)),target:r.targets,condition:r.conditions,
  community:unique(r.communityMatches.filter(m=>['context','direct'].includes(m.relation)).map(m=>m.categoryId)),
  age:r.ageGroups,kind:Object.keys(labels.kind).filter(k=>model.matchesStudy(r,k)),
  period:r.year>=2022&&r.year<=2026?['recent']:r.year&&r.year<2022?['older']:[],
  trust:trust?[String(trust)]:[],jadad:[j.status==='assessed'?String(j.score):j.status]};
 f.chapter=unique(f.topic.map(key=>topics[key].chapter));
 const evidence=Object.fromEntries(evidenceFields.filter(k=>e[k]!=null&&e[k]!=='').map(k=>[k,clip(e[k])]));
 const details=unique([r.summary,...r.chapterEntries.map(p=>p.summary)]);
 const limits=unique([r.limitation,...r.chapterEntries.map(p=>p.limitation)]);
 const edges={...f,related:unique(r.communityMatches.filter(m=>m.relation==='related').map(m=>m.categoryId)),
  classification:r.categories,neurotransmitter:r.neurotransmitters,approach:r.approaches||[],
  family:unique([r.studyFamilyId,e.trialId,...(Array.isArray(e.trialRegistries)?e.trialRegistries:[])]),
  measuredGene:Array.isArray(e.measuredGenes)?e.measuredGenes:[]};
 papers.push({id:r.id,aliases:r.aliases,title:r.title,quotes:(r.quotes||[]).slice(0,2).map(q=>clip(q,330)),authors:clip(r.authors,240),doi:r.doi,pmid:r.pmid,url:r.urls?.[0],journal:r.journal,year:r.year,
  design:r.design,priority:r.priority,edges,search:r._search,refs:(r.sourceReferences||[]).map(s=>s.ref),
  summary:details.map(v=>clip(v,650)).join(' '),limitation:limits.map(v=>clip(v,650)).join(' '),evidence,
  familyUncertain:r.familyLinkageUncertain,age:{reported:a.reportedAges,scope:a.youthScope,basis:a.basisType},
  community:r.communityMatches.map(m=>[m.categoryId,m.relation]),conditionBasis:r.conditionEvidence.map(c=>[c.id,clip(c.evidence?.[0]?.text,200)]),
  assessment:{trust,blinding:r.paperTrustAssessment?.blinding,randomized:r.paperTrustAssessment?.randomizedControlledTrial,
   jadad:j.status,score:j.score},citations:r.citationCount});
}
const placed=Object.values(books).flatMap(b=>b.chapters.flatMap(c=>c.topics.flatMap(t=>t.papers.map(p=>keys.get(p.recordId)))));
assert(placed.every(Boolean));
const counts={records:papers.length,chapters:Object.keys(chapters).length,topics:Object.keys(topics).length,placements,
 outsideChapters:records.length-new Set(placed).size,multipleCollections:records.filter(r=>r.collections.length>1).length};
const coverage=Object.fromEntries(Object.keys(papers[0].edges).map(k=>[k,papers.filter(p=>p.edges[k].length).length]));
const data={schema:'universal-informatics/research-graph/v1',version:published.version,sourceSHA256:createHash('sha256').update(raw).digest('hex'),
 counts,coverage,labels,chapters,topics,papers};
const file=new URL('../cloudflare/informatics-graph-data.json',import.meta.url);
const encoded=JSON.stringify(data)+'\n';
if(process.argv.includes('--check'))assert(fs.readFileSync(file,'utf8')===encoded,'Rebuild the research graph from the current reader');
else fs.writeFileSync(file,encoded);
console.log({counts,coverage,bytes:Buffer.byteLength(encoded)});
