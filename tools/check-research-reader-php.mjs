import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {researchCorpus} from './research-corpus.mjs';
const runtime=process.env.PHP_WASM_MODULE_ROOT;
assert(runtime,'Set PHP_WASM_MODULE_ROOT to an installed @php-wasm node_modules directory.');
const {PHP}=await import(path.join(runtime,'@php-wasm/universal/index.js'));
const {loadNodeRuntime,createNodeFsMountHandler}=await import(path.join(runtime,'@php-wasm/node/index.js'));
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),site=path.join(root,'Informatics');
const php=new PHP(await loadNodeRuntime('8.3',{emscriptenOptions:{processId:process.pid}}));await php.mount('/site',createNodeFsMountHandler(site));
const corpus=researchCorpus(),index=JSON.parse(fs.readFileSync(path.join(site,'exports/research/index-map.json')));
async function request(query=''){
 const result=await php.run({scriptPath:'/site/research-reader.php',relativeUri:'/informatics/research/'+(query?'?'+query:''),$_SERVER:{HTTP_HOST:'staging.universalmind.tv',QUERY_STRING:query,REQUEST_URI:'/informatics/research/?'+query}});
 assert.equal(result.exitCode,0,result.errors);assert.equal(result.errors,'',result.errors);return result.text;
}
const findings=[];
try{
 for(const collection of index.collections)for(const chapter of collection.chapters){
  const query='collection='+collection.id+'&chapter='+chapter.number;
  const html=await request(query);assert(html.includes('id="research-readable"'));assert(html.includes('type="application/json"'));assert(html.includes(chapter.title.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll("'",'&#039;'))||html.includes(chapter.title));
  const fragment=fs.readFileSync(path.join(site,'exports/research',chapter.key+'.fragment.html'),'utf8');assert(html.includes(fragment),chapter.key);
  findings.push({chapter:chapter.key,bytes:html.length});
 }
 const variants=[['target=OXTR',r=>r.targets.includes('OXTR')],['condition=ptsd&trust=2',r=>r.conditions.includes('ptsd')&&corpus.score(r)===2],['kind=trial',r=>corpus.model.matchesStudy(r,'trial')],['jadad=unassessed',r=>corpus.model.matchesJadad(r,'unassessed')],['target=OXTR&target=OXT',r=>r.targets.includes('OXTR')||r.targets.includes('OXT')]];
 for(const [query,filter]of variants){
  const response=JSON.parse(await request('collection=all&format=json&'+query));
  assert.equal(response.records.map(r=>r.id).sort().join('\n'),Array.from(corpus.records.filter(filter),r=>r.id).sort().join('\n'),query);
  findings.push({query,records:response.records.length});
 }
 const record=corpus.records[0];const recordJson=JSON.parse(await request('record='+encodeURIComponent(record.id)+'&format=json'));assert.equal(recordJson.records[0].id,record.id);
 const text=await request('collection=sound&chapter=1&format=text');assert(text.includes('Paper Trust Factor'));
 const csv=await request('collection=sound&chapter=1&format=csv');assert(csv.includes('record_json'));
 const embedded=await request('embedded=1&collection=vision&chapter=1');assert(embedded.includes('id="reading-content"'));assert(!embedded.includes('id="research-readable"'));
 const reading=await request('collection=all&target=DOCK2&reading=1');assert(!reading.includes('id="research-frame"'));
 console.log(JSON.stringify({passed:true,chapterRequests:index.chapterCount,filterComparisons:variants.length,formats:3,embedded:true,reading:true}));
 if(process.env.QA_OUTPUT)fs.writeFileSync(path.join(process.env.QA_OUTPUT,'php-reader.json'),JSON.stringify(findings,null,2));
}finally{php.exit();}
