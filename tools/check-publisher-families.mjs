import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createGraph} from '../cloudflare/informatics-graph.js';
import {researchCorpus} from './research-corpus.mjs';
const read=k=>JSON.parse(fs.readFileSync(new URL('../Informatics/exports/research/'+k+'.json',import.meta.url)));
const {records,model}=researchCorpus(),exports=read('index').records,search=read('search');
const byId=rows=>new Map(rows.map(r=>[r.id,r]));
const index=byId(exports), server=byId(search);
assert.equal(index.size,records.length);
const query=(j,p)=>createGraph({view:'search',collection:'all',filters:{journal:[j],...(p?{period:[p]}:{})}}).rows;
for(const [name,total,recent] of [['frontiers',80,26],['nature',137,51]]){
 const key='family:'+name,all=query(key);
 assert.equal(all.length,total);
 assert.equal(query(key,'recent').length,recent);
 assert.equal(query(key,'older').length+recent+all.filter(p=>!p.year).length,total);
 const expected=new Set(records.filter(r=>r.publisherFamily===name).map(r=>r.id));
 assert.deepEqual(new Set(all.map(p=>p.id)),expected);
 for(const r of records){
   assert.equal(index.get(r.id).publisherFamily,r.publisherFamily);
   assert.equal(server.get(r.id).publisherFamily,r.publisherFamily);
   if(!expected.has(r.id))continue;
   assert.equal(read(server.get(r.id).key).records[0].publisherFamily,name);
   assert.equal(query(r.journalKey).every(p=>expected.has(p.id)),true,r.journalKey);
 }
 console.log(name,total,recent);
}
assert.equal(query('frontiersinpsychology').length,29);
assert.equal(query('nature').length,17);
for(const journalKey of ['americanjournalofhypertension','neoplasia','unknown']){
 assert.equal(model.assignPublisherFamily({journalKey,doi:'10.1038/legacy'}).publisherFamily,undefined);
}
for(const t of ['naturegenetics','naturenanotechnology','internationaljournaloforalscience','lightscienceandapplications','npjmentalhealthresearch']){
 assert(query(t).length&&query(t).every(r=>r.edges.journal.includes('family:nature')));
}
assert.equal(model.assignPublisherFamily({journalKey:'nature',doi:'10.10380/other'}).publisherFamily,undefined);
assert.equal(model.assignPublisherFamily({journalKey:'nature',doi:'https://doi.org/10.1038/nature'}).publisherFamily,'nature');
console.log('Reader, graph, server search and publication downloads agree.');
