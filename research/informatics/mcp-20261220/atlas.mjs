import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const url='https://informatics-universal-one-staging.universalmind.workers.dev/mcp';
async function call(name,args){
 const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','MCP-Protocol-Version':'2025-11-25',Accept:'application/json, text/event-stream'},body:JSON.stringify({id:1,jsonrpc:'2.0',method:'tools/call',params:{name,arguments:args}})});
 assert.equal(res.status,200);const rpc=await res.json();assert(!rpc.result.isError);return rpc.result.structuredContent;
}
const rows=[];
for(let offset=0;offset!==null;){
 const d=await call('list_atlas_records',{limit:100,offset});assert.equal(d.page.total,1001);
 for(const r of d.records){
  const n=rows.length+1;
  const file=fs.readFileSync('Informatics/pilot-v1/m'+n+'.json');
  const data=JSON.parse(file);
  assert.equal(r.modulus,n);assert.equal(r.id,data.id);assert.equal(r.period,data.pisano_period);assert(Number.isInteger(r.period));
  rows.push([n,r.period,r.sha256===createHash('sha256').update(file).digest('hex')]);
 }
 offset=d.page.nextOffset;
}
assert.equal(rows.length,1001);
const samples=[];
for(const id of [1,9,1001]){
 const record=await call('get_atlas_record',{id:'M'+id,section:'pisano_period'});
 assert.equal(record.data,rows[id-1][1]);samples.push({modulus:id,pisano_period:record.data});
}
assert(rows.every(r=>r[2]),'One or more published Atlas hashes differ');
const updated=await call('get_atlas_record',{id:'M9',section:'e8_geometry.version'});
assert.equal(updated.data,JSON.parse(fs.readFileSync('Informatics/pilot-v1/m9.json')).e8_geometry.version);
const report={url,geometry:updated.data,records:rows.length,periodsMatched:rows.length,sourceHashesMatched:rows.filter(r=>r[2]).length,samples};
console.log(report);fs.writeFileSync(new URL('./atlas.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
