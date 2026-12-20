import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {researchCorpus} from './research-corpus.mjs';
import {cases} from './research-graph-cases.mjs';
import {compactResearchRequest,researchFacets} from '../Informatics/universal-one-context.js';
import {createGraph,graphRecord,inventory,resolve,vocabulary} from '../cloudflare/informatics-graph.js';
const {records,model}=researchCorpus();
const source=fs.readFileSync(new URL('../Informatics/library.js',import.meta.url),'utf8');
const communityModel=await import('../Informatics/library-communities.js').then(()=>globalThis.UniversalResearchCommunities);
// Run the reader's actual predicate and sort unmodified in a separate context.
const ref=vm.runInNewContext('((library)=>{'+source.slice(source.indexOf('  const normalize ='),source.indexOf('  const model ='))+
 'const collection=library.collection||"all",multi={values:key=>library.filters?.[key]||[]},$=key=>({value:key==="#query"?library.query||"":library.sort,checked:!!library.includeRelated});let filtered;'+
 source.slice(source.indexOf("    const q = normalize($('#query')"),source.indexOf("    const overview=$('#dv-overview')"))+
 source.slice(source.indexOf("    const sort = $('#sort')"),source.indexOf('    const active = Object.values(chosen)'))+
 'return filtered.map(r=>r.id)})',{records,model,multiFields:researchFacets,communityModel});
const same=(lib,g)=>assert.deepEqual(Array.from(g.rows,p=>p.id),Array.from(ref(lib)),JSON.stringify(lib));
const digest=arr=>createHash('sha256').update(JSON.stringify(arr)).digest('hex').slice(0,16);
const checks={};
for(const k of [...researchFacets,'collection']){
 const values=Object.keys(vocabulary[k]);
 checks[k]=values.length;
 for(const v of values){
  const l=k==='collection'?{collection:v,view:'search'}:{filters:{[k]:[v]}};
  same(l,createGraph(l));
  if(k==='community')same({...l,includeRelated:true},createGraph({...l,includeRelated:true}));
 }
}
assert.equal(cases.length,50);
const paired=[];
for(const {question,library,id} of cases){
 const compact=compactResearchRequest(compactResearchRequest({question,context:{library}})).context.library;
 const g=createGraph(compact,question);
 same(library,g);
 const ids=g.rows.map(p=>p.id);
 // Isolate the loss at the old context boundary, keeping the same reader on both sides.
 const prior={...library,sort:'genomics',filters:Object.fromEntries(['community','age','condition'].map(k=>[k,library.filters[k]||[]]))};
 const before=Array.from(ref(prior));
 const {hits,total}=g.query();
 assert.equal(total,ids.length);
 for(const {p,path} of hits){
  assert(ids.includes(p.id));
  if(path)assert(ids.includes(path.from));
  assert.equal(graphRecord(p).id,p.id);
 }
 assert.equal(hits.length,Math.min(ids.length,6));
 paired.push({id,priorSelection:before.length,expected:ids.length,priorOrderAndSelectionMatch:digest(before)===digest(ids),graphMatchesReader:true,orderedDigest:digest(ids),retrieved:hits.map(h=>h.p.id)});
}
const all=createGraph();
const pairedCollections=all.patterns('collection','collection');
assert.equal(pairedCollections.pairs,6);
for(const pair of pairedCollections.results){
 assert.equal(pair.joint,records.filter(p=>p.collections.includes(pair.first[0])&&p.collections.includes(pair.second[0])).length);
}
const narrow=createGraph({filters:{target:['OXTR']}});
for(const pair of narrow.patterns('condition','kind').results)assert(pair.examples.every(id=>narrow.lookup(id)));
assert.deepEqual(inventory.records,1621);
assert.equal(all.rows.filter(p=>!p.edges.chapter.length).length,128);
assert.equal(all.rows.filter(p=>p.edges.collection.length>1).length,247);
assert.equal(resolve('masked-language-vickhoff2013'),resolve('pmid-23847555'));
assert.match(resolve('23847555').limitation,/vocalisation/i);
assert.equal(all.query({where:[{field:'target',value:'IL6'},{field:'kind',value:'trial'}]}).total,ref(cases[35].library).length);
assert.equal(all.query({where:[{field:'target',value:'OXT'},{field:'target',value:'OXTR'}]}).total,ref(cases[34].library).length);
assert(all.query({where:[{field:'age',value:'unknown code'}]}).error);
assert.equal(createGraph({filters:{jadad:['5']}}).lookup('23847555'),null);
assert.equal(createGraph({filters:{jadad:['5']}}).query().hits.length,0);
assert.equal(createGraph({filters:{topic:['language:masked-context']}}).query({where:[{field:'topic',value:'sound:vii'}]}).total,1);
assert(compactResearchRequest({context:{library:{filters:{topic:['x'.repeat(16000)]}}}}).context.library.overflow);
const multi=Object.fromEntries(researchFacets.map(k=>[k,Object.keys(vocabulary[k]).slice(0,15)]));
const transported=compactResearchRequest({context:{library:{filters:multi}}}).context.library;
assert.deepEqual(transported.filters,multi);
const sample=all.query({text:'Does a sub-audible mantra in music influence heart rate variability?'});
assert(sample.hits.some(h=>h.p.id==='pmid-2608414'));
assert(sample.hits.some(h=>h.p.id==='pmid-23847555'));
assert(sample.hits.some(h=>h.path));
const summary={inventory,checks,pairedSelections:paired.length,priorExact:paired.filter(p=>p.priorOrderAndSelectionMatch).length,graphExact:paired.length,scope:'Offline context and retrieval comparison against the reader. No generated-answer or provider scores.'};
console.log(JSON.stringify(summary));
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify({summary,paired},null,2)+'\n');
