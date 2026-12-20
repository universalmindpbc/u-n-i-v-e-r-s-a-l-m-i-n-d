// Verify public read paths only. Never create a compute request.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const base='https://informatics-universal-one-staging.universalmind.workers.dev/mcp';
let id=0;
const locked=await fetch(new URL('/agent/memory',base),{method:'POST',headers:{Origin:'https://staging.universalmind.tv','Content-Type':'application/json'},body:'{}'});
assert.equal(locked.status,401);
async function read(name,args){
 await new Promise(resolve=>setTimeout(resolve,2550));
 const res=await fetch(base,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream','MCP-Protocol-Version':'2025-11-25'},body:JSON.stringify({jsonrpc:'2.0',id:++id,method:'tools/call',params:{name,arguments:args}})});
 assert.equal(res.status,200);
 const data=await res.json();assert(!data.result.isError);
 return data.result.structuredContent;
}
const one=await read('get_quantum_study',{id:'oxtr-qrc-01',section:'summary'});
assert.match(one.data.question,/OXTR/);assert.match(one.data.question,/M9/);
const archive=JSON.parse(fs.readFileSync('Informatics/quantum/experiments/index.json'));
const source=archive.experiments.find(r=>one.data.links.json.endsWith('/'+r.json));
assert(source);
const sequences=await read('get_quantum_study',{section:'sequences'});
assert.deepEqual(sequences.data.definitions.beta.display_cycle,[4,8,7,5,1,2]);
const results=await read('get_quantum_study',{section:'measurements',offset:0});
assert.equal(results.data.records.length,2);
const atlas=await read('graph_atlas',{modulus:9});assert.equal(atlas.period,24);
const research=await read('graph_search',{filters:{target:['OXTR']},text:'oxytocin receptor'});
assert.equal(research.total,71);
assert.equal(atlas.snapshot.version,research.selection.version);
let verified=0;
const totals={};
for(let offset=0;offset!==null;){
 const page=await read('graph_atlas',{offset});
 assert.equal(page.total,1001);assert.equal(page.snapshot.version,research.selection.version);
 for(const r of page.records){
  assert.equal(r.modulus,++verified);
  const record=JSON.parse(fs.readFileSync('Informatics/pilot-v1/m'+verified+'.json'));
  const shapes=Object.fromEntries(record.geometry_summary.shapes.map(s=>[s.name,s.count]));
  assert.deepEqual(r.nativeShapes,shapes);
  assert.equal(r.pisano_period,record.pisano_period);
  for(const [name,count] of Object.entries(shapes))totals[name]=(totals[name]||0)+Number(count>0);
 }
 offset=page.nextOffset;
 if(offset===null)assert.deepEqual(page.recordsWithNativeShape,totals);
}
assert.equal(verified,1001);
const report={readCalls:id,anonymousMemory:locked.status,verifiedNativeRecords:verified,totals,source:source.id,revision:source.revision,phase:one.data.phase,
 measurementRowsChecked:results.data.records.length,period:atlas.period,oxtrRecords:research.total,
 scope:'Separate read-only calls for the stored study, Atlas and publication graph. No study started and no causal inference.'};
fs.writeFileSync(new URL('quantum.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(report);
