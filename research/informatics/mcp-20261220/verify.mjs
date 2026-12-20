// Run from the checkout root. No account access or AI charges.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {setTimeout as wait} from 'node:timers/promises';
import {createHash} from 'node:crypto';
import {cases} from '../../../tools/research-graph-cases.mjs';
import {createGraph,inventory,resolve,patternFields} from '../../../cloudflare/informatics-graph.js';
import {connectors} from '../../../cloudflare/informatics-connectors.js';
const stage=process.argv.includes('--staging');
const base='https://informatics-universal-one-staging.universalmind.workers.dev';
const origin='https://staging.universalmind.tv';
const env={ALLOWED_ORIGIN:origin,DATASET_VERSION:'test',CONNECTOR_LIMIT:{limit:async()=>({success:true})}};
const db={query:async sql=>sql.includes('research.atlas) atlas')?[{atlas:1001}]:[]};
const reference=JSON.parse(fs.readFileSync(new URL('../families-20261220/comparison.json',import.meta.url))).paired;
const hash=ids=>createHash('sha256').update(JSON.stringify(ids)).digest('hex').slice(0,16);
let serial=0,last=0;
const send=async(method,params={})=>{
 const id=++serial;
 const req=new Request(base+'/mcp',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream','MCP-Protocol-Version':'2025-11-25'},body:JSON.stringify({jsonrpc:'2.0',id,method,params})});
 if(stage)await wait(Math.max(0,last+705-Date.now()));
 last=Date.now();
 const r=stage?await fetch(req,{signal:AbortSignal.timeout(35000)}):await connectors(req,env,db,()=>assert.fail('No AI calls'));
 assert.equal(r.status,200,method+' '+id);const j=await r.json();assert(!j.error,JSON.stringify(j.error));assert.equal(j.id,id);return j.result;
};
const call=async(name,args={},error=false)=>{
 const r=await send('tools/call',{name,arguments:args});
 assert.equal(!!r.isError,error,name+' '+JSON.stringify(args).slice(0,300)+' '+r.content[0].text.slice(0,155));
 if(error)return;
 const value=JSON.parse(r.content[0].text);
 if(!['search','fetch'].includes(name))assert.deepEqual(value,r.structuredContent);
 return value;
};
const report={stage,base:stage?base:'offline',checkedAt:new Date().toISOString(),checks:[],examples:[]};
const save=()=>{if(stage)fs.writeFileSync(new URL('./staging.json',import.meta.url),JSON.stringify(report,null,2)+'\n')};
const init=await send('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'research-parity',version:'1.0'}});
assert.equal(init.serverInfo.version,'1.2.0');
const {tools}=await send('tools/list');
report.tools=tools.map(t=>t.name);
assert.equal(tools.length,15);assert(tools.every(t=>t.annotations.readOnlyHint&&!t.annotations.destructiveHint));
const inv=await call('get_inventory');
assert.equal(inv.counts.publications,inventory.records);assert.equal(inv.counts.atlas,1001);
assert.equal(inv.graph.version,inventory.version);report.counts=inv.counts;report.version=inventory.version;
const resources=await send('resources/read',{uri:'informatics://inventory'});
assert.equal(JSON.parse(resources.contents[0].text).graph.version,inventory.version);
for(const field of patternFields){
 const v=await call('graph_vocabulary',{field});
 assert(v.total>0);
}
const vocab=await call('graph_vocabulary',{field:'journal',text:'family:'});
assert(vocab.options.some(([id])=>id==='family:nature'));
for(const [journal,n] of [['family:frontiers',80],['family:nature',137],['Frontiers in Psychology',29]]){
 const r=await call('search_publications',{filters:{journals:[journal]},limit:1});
 assert.equal(r.page.total,n);assert.equal(r.records[0].id,r.records[0].research.citation.id);
}
await call('graph_search',{filters:{journal:['wrong-family']}},true);
await call('graph_search',{filters:{unpublished:['x']}},true);
await call('graph_search',{includeRelated:'false'},true);
await call('graph_search',{where:[{field:'trust'}]},true);
await call('graph_search',JSON.parse('{"filters":{"__proto__":["private"]}}'),true);
await call('graph_search',{private:true},true);
await call('graph_publication',{id:'23847555',filters:{jadad:['5']}},true);
const atlas=await call('graph_atlas',{modulus:9});
assert.equal(atlas.period,24);assert.equal(atlas.atlas.records,1001);
assert.deepEqual(atlas.records.map(r=>r.modulus),[6,9,12,16,18,24,36,48,72,144]);
assert.equal((await call('graph_atlas',{period:24,family:'m9'})).total,5);
assert.equal(atlas.register.exactDoiLinks.length,3);
for(const edge of atlas.register.exactDoiLinks){
 const linked=await call('graph_publication',{id:edge.doi});
 assert.equal(linked.record.id,edge.publicationId);assert.deepEqual(linked.record.atlasLinks,[edge]);
}
await call('graph_atlas',{modulus:9,period:23},true);
assert.equal((await call('graph_atlas',{modulus:1001})).period,560);
report.atlas=atlas.atlas;
const scope={collection:'sound',filters:{physiology:['Heart rate & autonomic']}};
const selection=createGraph({...scope,view:'search'});
const pairs=await call('graph_patterns',{...scope,left:'intervention',right:'measurement'});
assert.deepEqual(pairs.results,selection.patterns('intervention','measurement').results);assert(pairs.results.length);
for(const pair of pairs.results)assert(pair.examples.every(id=>selection.lookup(id)));
report.patternExample=pairs.results[0];
const seed=await call('graph_publication',{id:'masked-language-vickhoff2013'});
assert.equal(seed.record.id,'pmid-23847555');assert(seed.record.limitation);
const cited=await call('get_publication',{id:'https://doi.org/'+seed.record.citation.doi});
assert.equal(cited.record.id,seed.record.id);
const fetched=await call('fetch',{id:'publication:'+seed.record.id});
assert.equal(JSON.parse(fetched.text).record.research.id,seed.record.id);
const sparse=await call('graph_search',{query:'zzzzz-no-such-paper'});
assert.equal(sparse.total,0);assert.equal(sparse.records.length,0);
const all=createGraph();
if(stage){
 const atlas=await call('get_atlas_record',{id:'M9',section:'summary'});assert.equal(atlas.modulus,9);
 const music=await call('search',{query:'music gene expression'});assert(music.results.some(r=>r.id.startsWith('publication:')));
 const passages=await call('get_passages',{id:seed.record.id,limit:1});
 for(const p of passages.passages)assert(p.rights&&p.source_url);
}
const complete=[];
for(let offset=0;offset!==null;){
 const page=await call('search_publications',{limit:100,offset,format:'ids'});
 complete.push(...page.records.map(r=>r.id));offset=page.page.nextOffset;
}
assert.deepEqual(complete,all.rows.map(p=>p.id));
report.allRecords=complete.length;report.unique=new Set(complete).size;report.orderedDigest=hash(complete);
assert.equal(report.allRecords,report.unique);
console.log('Inventory, lookup, scopes, patterns, compatibility and pagination pass',complete.length);save();
const evidence=[];
for(const {id,question,library} of cases){
 const {view,...scope}=library;
 const g=createGraph(library,question),expected=reference[id-1],ordered=[];
 const result=await call('graph_search',{...scope,text:question,order:'relevance'});
 assert.equal(result.total,expected.expected);assert.equal(result.selection.version,inventory.version);
 assert.deepEqual(result.records.map(r=>r.id),g.query().hits.map(h=>h.p.id),'rank '+id);
 for(let offset=0;offset!==null;){
  const page=await call('search_publications',{...scope,offset,limit:100,format:'ids'});
  ordered.push(...page.records.map(p=>p.id));offset=page.page.nextOffset;
 }
 assert.equal(hash(ordered),expected.orderedDigest,'order '+id);
 assert.deepEqual(ordered,g.rows.map(p=>p.id));assert.equal(new Set(ordered).size,ordered.length);
 for(const paper of result.records){
  const p=g.lookup(paper.id);assert(p&&resolve(p.id)===p);
  assert.equal(paper.citation.title,p.title);assert.equal(paper.citation.id,p.id);
  assert.equal(paper.citation.doi,p.doi);assert.equal(paper.citation.pmid,p.pmid);
  assert.match(paper.citation.url,/^https?:\/\//);assert.equal(paper.summary,p.summary);
  assert.equal(paper.limitation,p.limitation);assert.deepEqual(paper.assessment,p.assessment);
  if(paper.path)assert(g.lookup(paper.path.from));
 }
 if(ordered.length){
  const r=await call('graph_publication',{...scope,id:result.records[0].id});
  assert.equal(r.record.id,result.records[0].id);assert.deepEqual(r.record.citation,result.records[0].citation);
 }
 const check={id,question,total:ordered.length,digest:hash(ordered),sources:result.records.map(p=>p.id),matches:true};
 report.checks.push(check);evidence.push({id,question,result});
 if(stage)fs.writeFileSync('.git/mcp-evidence.json',JSON.stringify(evidence));
 save();if(id%5===0)console.log(id,'questions verified,',serial,'requests');
}
assert.equal(report.checks.length,50);report.requests=serial;report.passed=true;save();
console.log('PASS',report.checks.length,report.checks.reduce((sum,row)=>sum+row.sources.length,0),'citation checks');
