// Immutable projection of the public reader. Never mix in visitor or account data.
import graph from './informatics-graph-data.json' with {type:'json'};
import {researchFacets} from '../Informatics/universal-one-context.js';
export const fields=['collection','chapter',...researchFacets];
export const patternFields=[...fields,'family','approach','measuredGene','neurotransmitter','intervention','measurement','mechanism'];
export const inventory={...graph.counts,version:graph.version,coverage:graph.coverage};
export const vocabulary=graph.labels;
export const publicationDigest=graph.sourceSHA256;
const {papers,labels,topics,chapters}=graph;
const idMap=new Map(),adjacency=new Map();
const values=(p,k,related)=>k==='community'&&related?[...p.edges.community,...p.edges.related]:p.edges[k]||[];
const norm=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/interleukin[\s-]*6|il[\s-]+6/g,'il6').replace(/oxytocin receptor/g,'oxtr').replace(/serotonin transporter/g,'slc6a4').replace(/glucocorticoid receptor/g,'nr3c1').replace(/[^\p{L}\p{N}+]+/gu,' ').trim();
const tagged=[
 ['intervention',/\b(?:meditat\w*|mindfulness|chant\w*|mantras?|singing|emdr|music|yoga|binaural beats?|breathing|masked speech|subliminal|bilateral stimulation)\b/g],
 ['measurement',/\b(?:hrv|heart rate variability|heart rate|respiration|cortisol|blood pressure|eeg|rmssd|sdnn|methylation|anxiety|depression|ptsd)\b/g],
 ['mechanism',/\b(?:priming|entrainment|gene expression|neuroplasticity|baroreflex|autonomic regulation|inflammation|speech processing)\b/g]
];
const types=['topic','target','condition','measuredGene','family','approach','neurotransmitter','intervention','measurement','mechanism'];
const tag=(k,v)=>k+'|'+v;
const edgeWeight={family:9,measuredGene:5,target:3,topic:2,condition:1,intervention:2,measurement:2,mechanism:2,approach:1,neurotransmitter:1};
const nodeData=new Map();
for(const p of papers){
 for(const id of [p.id,...p.aliases,p.doi,p.pmid].filter(Boolean)){
  const key=String(id).toLowerCase();
  if(idMap.has(key)&&idMap.get(key)!==p)idMap.set(key,null);
  else idMap.set(key,p);
 }
 // Mentions are discovery links, never an asserted intervention or measured result.
 const text=norm([p.title,p.evidence.intervention,p.evidence.measurement,p.summary].join(' '));
 for(const [k,re] of tagged)p.edges[k]=[...new Set((text.match(re)||[]).map(s=>s==='heart rate variability'?'hrv':s))];
 const edges=types.flatMap(k=>p.edges[k].map(v=>tag(k,v)));
 for(const e of edges){if(!adjacency.has(e))adjacency.set(e,[]);adjacency.get(e).push(p);}
 const title=norm(p.title);
 const terms=norm([...p.edges.topic.map(t=>topics[t].title),...p.edges.target,...p.edges.condition,...p.edges.kind,...p.edges.age,...p.edges.measurement,...p.edges.approach].join(' '));
 nodeData.set(p,{title,terms,edges});
}
// Public concept codes are derived only from the published research projection.
export const conceptLabels={...labels};
for(const k of patternFields)if(!Object.hasOwn(labels,k)){
 const codes=new Set(papers.flatMap(p=>p.edges[k]));
 conceptLabels[k]=Object.fromEntries([...codes].sort().map(code=>[code,code]));
}
export const resolve=id=>idMap.get(String(id).toLowerCase().replace(/^https?:\/\/(?:dx\.)?doi\.org\//,''))||null;
const display=(k,v)=>labels[k]?.[v]||v;
const stop=new Set('have when from were what which with have that this about between studies study papers describe relate tell please these their there clinical research records been shown publications compare evidence results their does using than answer where find into trial trials library show selected groups what many different paper list'.split(' '));
function tokens(q){
 return [...new Set(norm(q).replace(/heart rate variability/g,'hrv').replace(/randomised/g,'randomized').split(' ').filter(x=>x.length>=3&&!stop.has(x)))].slice(0,24);
}
function matchesText(p,q){
 if(!q)return true;
 const ref=q.trim().match(/^(NPL|PAT)[- ]?(\d+[a-z]?)$/i);
 if(ref)return p.refs.some(s=>s.toUpperCase()===(ref[1]+'-'+ref[2]).toUpperCase());
 return norm(q).split(' ').filter(Boolean).every(word=>p.search.includes(word));
}
function select(rows,f,related){
 return rows.filter(p=>Object.entries(f).every(([k,vs])=>!vs.length||values(p,k,related).some(v=>vs.includes(v))));
}
function counts(rows,k,related){
 const n=new Map();
 for(const p of rows)for(const id of new Set(values(p,k,related)))n.set(id,(n.get(id)||0)+1);
 return [...n].map(([id,count])=>({id,label:display(k,id),count})).sort((a,b)=>b.count-a.count||String(a.id).localeCompare(String(b.id)));
}
function rank(rows,query,seeds,focus,offset,order){
 const words=tokens(query), scores=new Map(), paths=new Map();
 const seedScores=new Map();
 for(const [i,id] of seeds.entries()){const p=resolve(id);if(p&&!seedScores.has(p))seedScores.set(p,8/(1+i/4));}
 const requested=resolve(focus);
 for(const p of rows){
  const {title,terms}=nodeData.get(p);
  let s=seedScores.get(p)||0;
  if(p===requested||query.includes(p.id)||(p.doi&&query.toLowerCase().includes(p.doi.toLowerCase()))||(p.pmid&&query.includes(String(p.pmid))))s+=60;
  for(const w of words){
   const direct=title.includes(w);
   s+=direct?5:p.search.includes(w)?1:0;
   if(terms.includes(w))s+=2;
  }
  if(words.includes('hrv')&&p.edges.measurement.includes('hrv'))s+=4;
  // Resolve ambiguous modalities via the published evidence map, retaining the test conditions.
  if(/(?:masked|sub.?audible|subliminal)/i.test(query)&&/mantra|chant|hrv|heart.rate/i.test(query)){
   if(p.edges.topic.includes('language:masked-context')&&p.edges.measurement.length)s+=9;
   if(/masked|subliminal/i.test(p.title)&&p.edges.measurement.length)s+=12;
   if(/auditory|audio/i.test(p.title)&&/masked|subliminal/i.test(p.title)&&p.edges.measurement.length)s+=18;
   if(/respirat|breathing/i.test(p.summary)&&/singing|recit/i.test(p.summary))s+=16;
  }
  if(words.length&&words.every(w=>title.includes(w)||terms.includes(w)))s+=3;
  scores.set(p,s);
 }
 const best=[...rows].sort((a,b)=>scores.get(b)-scores.get(a)).slice(0,5);
 // Traverse record -> shared concept -> record only within the permitted cohort.
 const bonuses=new Map();
 for(const seed of best){
  if(scores.get(seed)<3)continue;
  const shared=new Map();
  for(const e of nodeData.get(seed).edges){
   const peers=adjacency.get(e);
   if(peers.length<2||peers.length>500)continue;
   const [k,v]=e.split('|');
   for(const other of peers){
    if(other===seed||!scores.has(other))continue;
    if(!shared.has(other))shared.set(other,[]);
    shared.get(other).push({via:k,value:display(k,v),weight:edgeWeight[k]*Math.log(1+papers.length/peers.length)});
   }
  }
  for(const [other,links] of shared){
   const weight=links.reduce((n,l)=>n+l.weight,0);
   if(weight<=(bonuses.get(other)||0))continue;
   bonuses.set(other,weight);
   paths.set(other,{from:seed.id,via:links.sort((a,b)=>b.weight-a.weight).slice(0,3).map(({via,value})=>[via,value])});
  }
 }
 const score=p=>scores.get(p)+Math.min(8,(bonuses.get(p)||0)/3);
 const candidates=[...rows];
 if(order==='relevance')candidates.sort((a,b)=>score(b)-score(a));
 return candidates.slice(offset,offset+6).map(p=>({p,path:paths.get(p)}));
}
export function createGraph(library={},question='',seeds=[]){
 const filters=Object.fromEntries(patternFields.filter(k=>library.filters?.[k]?.length).map(k=>[k,library.filters[k]]));
 const searching=library.view==='search'||Object.keys(filters).length>0||!!library.query;
 if(searching&&library.collection&&library.collection!=='all')filters.collection=[library.collection];
 const related=library.includeRelated===true;
 const scoped=!!(Object.keys(filters).length||library.query||related||searching&&library.sort&&library.sort!=='genomics');
 const rows=select(papers,filters,related).filter(p=>matchesText(p,library.query));
 const sort=library.sort||'genomics';
 rows.sort((a,b)=>sort==='title'?a.title.localeCompare(b.title):sort==='newest'?(b.year||0)-(a.year||0):a.priority-b.priority||(b.year||0)-(a.year||0)||a.title.localeCompare(b.title));
 const permitted=new Set(rows);
 const info={version:graph.version,scoped,total:rows.length,filters,query:library.query||'',includeRelated:related,sort};
 function query({text=question,where=[],groupBy='collection',offset=0,order='relevance',includeRelated=false}={}){
  const extra={};
  for(const {field,value} of where){
   if(!fields.includes(field))return {error:'Unknown facet'};
   const ids=Object.keys(labels[field]);
   const same=ids.filter(id=>norm(labels[field][id])===norm(value));
   const key=Object.hasOwn(labels[field],value)?value:ids.find(id=>norm(id)===norm(value))||(same.length===1?same[0]:null);
   if(!key)return {error:'Unknown filter value. Use graph_vocabulary.',field,value};
   (extra[field]??=[]).push(key);
  }
  const infer=scoped?related:related||includeRelated;
  const subset=select(rows,extra,infer);
  const groups=counts(subset,groupBy,infer);
  const hits=rank(subset,text,seeds,library.record,offset,order);
  return {total:subset.length,groupBy,groups:groups.slice(0,24),groupCount:groups.length,
   missingGroup:subset.filter(p=>!values(p,groupBy,infer).length).length,
   includeRelated:infer,additionalFilters:extra,order,offset,hits};
 }
 // Marginal and joint counts are by unique record, including the denominator.
 function patterns(left,right,offset=0){
  if(!patternFields.includes(left)||!patternFields.includes(right))return {error:'Unknown field'};
  const pairs=new Map();
  const margins=k=>new Map(counts(rows,k,related).map(g=>[g.id,g.count]));
  const l=margins(left),r=margins(right);
  for(const p of rows){
   for(const x of new Set(values(p,left,related)))for(const y of new Set(values(p,right,related))){
    if(left===right&&x>=y)continue;
    const key=JSON.stringify([x,y]);
    if(!pairs.has(key))pairs.set(key,{x,y,count:0,examples:[]});
    const pair=pairs.get(key);pair.count++;
    if(pair.examples.length<3)pair.examples.push(p.id);
   }
  }
  const list=[...pairs.values()].sort((a,b)=>b.count-a.count);
  return {left,right,total:rows.length,pairs:list.length,offset,
   results:list.slice(offset,offset+12).map(({x,y,count,examples})=>({
    first:[x,display(left,x),l.get(x)],second:[y,display(right,y),r.get(y)],joint:count,examples}))};
 }
 return {info,query,patterns,rows,lookup:id=>{const p=resolve(id);return permitted.has(p)?p:null;}};
}
export function graphRecord(p){
 const {id,title,quotes,authors,year,design,assessment,summary,limitation,evidence,familyUncertain,age,community,conditionBasis,citations}=p;
 return {id,title,quotes,authors,year,design,assessment,summary,limitation,evidence,age,community,conditionBasis,citations,
  familyUncertain,links:Object.fromEntries(Object.entries(p.edges).filter(([k,v])=>v.length&&!['related','community','intervention','mechanism','measurement'].includes(k))),
  placement:p.edges.topic.map(t=>({topic:t,name:topics[t].title,chapter:chapters[topics[t].chapter].title,
   topicTrust:topics[t].trust,chapterTrust:chapters[topics[t].chapter].trust})),
  mentions:{intervention:p.edges.intervention,measurement:p.edges.measurement,mechanism:p.edges.mechanism}};
}
export function options(field,text='',offset=0){
 if(!patternFields.includes(field))return {error:'Unknown facet'};
 const results=Object.entries(conceptLabels[field]).filter(([id,label])=>norm(id+' '+label).includes(norm(text)));
 return {field,total:results.length,options:results.slice(offset,offset+40)};
}
