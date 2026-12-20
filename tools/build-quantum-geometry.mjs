// Reduce the published geometry summaries without changing native or M9 values.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import atlas from '../Informatics/pilot-v1/m1-m1001.json' with {type:'json'};
const output=new URL('../cloudflare/informatics-native-geometry.json',import.meta.url);
const counts={},names=[];
for(const entry of atlas.records){
 const raw=fs.readFileSync(new URL('../Informatics/'+entry.file,import.meta.url));
 assert.equal(createHash('sha256').update(raw).digest('hex'),entry.sha256);
 const record=JSON.parse(raw);
 for(const key of ['id','modulus','pisano_period'])assert.equal(record[key],entry[key]);
 const shapes=record.geometry_summary.shapes;
 if(!names.length)names.push(...shapes.map(s=>s.name));
 assert.deepEqual(shapes.map(s=>s.name),names);
 assert(!Object.hasOwn(counts,entry.modulus));
 counts[entry.modulus]=shapes.map(s=>{
  assert(Number.isSafeInteger(s.count)&&s.count>=0);
  assert.equal(s.status,s.count?'Present':'Absent');
  return s.count;
 });
}
const content=JSON.stringify({version:atlas.version,names,counts})+'\n';
if(process.argv.includes('--check'))assert.equal(fs.readFileSync(output,'utf8'),content);
else fs.writeFileSync(output,content);
console.log(Object.keys(counts).length,'verified native geometry summaries',names);
