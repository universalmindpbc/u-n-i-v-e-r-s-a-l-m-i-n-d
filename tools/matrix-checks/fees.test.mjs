import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync(new URL('../../invest/matrix/matrix.js',import.meta.url),'utf8');
const {compare,grossRange}=vm.runInNewContext(src.slice(src.indexOf('    const bookValue='),src.indexOf('    function metric('))+';({compare,grossRange})',{fx:{GBP:1.28,USD:1}});
const row=(raw,fee,currency,shows=0)=>({raw,intel:{fee,currency},artist:true,shows});
test('one cross-currency ranking with unpriced artists last',()=>{
  for(const key of ['annual','fee']){
    const rows=[row('unknown'),row('low',[8000,18000],'GBP'),row('high',[100000,280000]),row('pounds',[35000,70000],'GBP'),row('dollars',[40000,70000])];
    assert.deepEqual(rows.sort((a,b)=>compare(a,b,key)).map(r=>r.raw),['high','pounds','dollars','low','unknown']);
  }
});
test('show scenarios use saved counts first and never invent a missing fee',()=>{
  assert.deepEqual([...grossRange(row('saved',[15000,25000],'USD',5))],[75000,125000]);
  assert.deepEqual([...grossRange(row('default',[15000,25000]))],[588000,682500]);
  assert.equal(grossRange(row('unknown')),null);
});
