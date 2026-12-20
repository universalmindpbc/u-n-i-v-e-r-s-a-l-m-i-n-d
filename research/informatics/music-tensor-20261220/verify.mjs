// Node 24. Public only. The optional --staging run uses read-only MCP and the inventory API.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {musicInventory,musicEvidence,musicReference} from '../../../cloudflare/informatics-music-graph.js';
import {portalKnowledge} from '../../../cloudflare/iam-public-knowledge.js';
import {createGraph} from '../../../cloudflare/informatics-graph.js';
import {quantumEvidence} from '../../../cloudflare/informatics-quantum-ontology.js';
import {graphCall} from '../../../cloudflare/informatics-connector-graph.js';
const stage=process.argv.includes('--staging');
const site='https://staging.universalmind.tv';
const api='https://informatics-universal-one-staging.universalmind.workers.dev';
const manifest=new Map(fs.readFileSync('.panthur-staging-deploy-manifest.tsv','utf8').trim().split('\n').map(l=>l.split('\t').reverse()));
const hashes=[];
function source(name){
 const bytes=fs.readFileSync('i  a m/'+name);
 const hash=createHash('sha256').update(bytes).digest('hex');
 assert.equal(hash,manifest.get(name));hashes.push(hash);
 return JSON.parse(bytes);
}
const catalogue=source('adaptive-music-video-catalogue-v1.11.json');
const stations=source(catalogue.radio_stations.source_json);
const data=musicInventory();
assert.equal(data.indexed,68);
assert.equal(data.sourceType.includes('JSON'),true);
assert.deepEqual(data.byMedium,{musicVideo:25,djSet:30,radioStation:13});
assert.deepEqual(data.approvedByMedium,{musicVideo:2,djSet:30,radioStation:13});
assert.equal(data.approved,45);assert.equal(data.scoreDimensions,37);assert.equal(data.observedScores,1350);
assert.equal(data.dimensions.length,new Set(data.dimensions).size);
assert.deepEqual(catalogue.radio_stations.station_ids.slice().sort(),stations.records.map(x=>x.id).sort());
assert.equal(new Set([...catalogue.tracks,...stations.records].map(r=>r.id)).size,68);
assert.equal(data.musicAtlas.models.length,6);
assert.equal(data.musicAtlas.relationship,'published_phrase_model_matches_m9');
assert.deepEqual(data.musicAtlas.phraseRotation,[4,8,7,5,1,2]);
const question='Music tensor kernel fields, Calm and Recovery with M9';
const portal=portalKnowledge(question).musicTensor;
assert.deepEqual(quantumEvidence(question,site).musicTensor,portal);
assert.equal(portal.version,data.version);
assert(!portalKnowledge('How do I sign in?').musicTensor);
assert(!portal.editorialComparison);
assert.throws(()=>quantumEvidence(question,site,createGraph({filters:{target:['OXTR']}})),/selected/);
const scores=catalogue.tracks.filter(t=>t.tensor_profile.human_review_flow.Status==='Approved').map(t=>t.tensor_profile.citizen_needs_scores)
 .concat(stations.records.filter(t=>t.status==='Approved').map(t=>t.need_scores));
const counts=data.dimensions.map(name=>scores.filter(r=>Number.isFinite(r[name])).length);
assert.equal(counts.reduce((a,b)=>a+b,0),data.observedScores);
for(const field of portal.fields)assert.equal(field.observed,counts[data.dimensions.indexOf(field.name)]);
assert.equal(musicEvidence('DJ sets Calm Recovery').editorialComparison,undefined);
assert(!musicEvidence('DJ sets Calm',{planning:true}).editorialComparison);
assert.equal(musicEvidence('Music joyfulness').fields.length,0);
const research=createGraph();
const topics=research.rows.filter(p=>musicReference(p));
assert.equal(topics.length,132);
assert.deepEqual(data.relatedResearch.map(x=>x.total),[132,7,18]);
const safe=obj=>{
 const encoded=JSON.stringify(obj);
 assert.doesNotMatch(encoded,/notion[.]|https?:|stream_url|[.]mp4|youtube|tensor_profile|editorialComparison|need_scores|source_record|rawScore/i);
 for(const r of [...catalogue.tracks,...stations.records])assert(!encoded.includes(JSON.stringify(r.id)));
};
safe(data);safe(portal);
let calls=0;
async function call(name,args){
 if(!stage)return graphCall(name,args,site);
 const response=await fetch(api+'/mcp',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream','MCP-Protocol-Version':'2025-11-25'},
  body:JSON.stringify({jsonrpc:'2.0',id:++calls,method:'tools/call',params:{name,arguments:args}})});
 assert.equal(response.status,200);const rpc=await response.json();
 assert(rpc.result&&!rpc.result.isError);
 return rpc.result.structuredContent;
}
let auth;
if(stage){
 const apiResult=await fetch(api+'/api/v1/inventory');assert.equal(apiResult.status,200);
 const apiData=(await apiResult.json()).musicTensor;
 assert.deepEqual(apiData,data);safe(apiData);
 const mcp=(await call('get_inventory',{})).musicTensor;
 assert.deepEqual(mcp,data);safe(mcp);
 const locked=await fetch(api+'/agent/memory',{method:'POST',headers:{Origin:site,'Content-Type':'application/json'},body:'{}'});
 auth=locked.status;assert.equal(auth,401);
}
for(const edge of data.relatedResearch){
 const scope={collection:edge.collection,filters:edge.filters};
 const selected=await call('graph_search',scope);assert.equal(selected.total,edge.total);
 for(const id of edge.examples){
  const paper=await call('graph_publication',{...scope,id});
  assert.equal(paper.record.id,id);assert.equal(paper.record.musicTensor.version,data.version);
  assert.equal(paper.record.musicTensor.relationship,'research_topic_only');
 }
}
if(stage){
 const atlas=await call('graph_atlas',{modulus:9});assert.equal(atlas.period,data.musicAtlas.period);
 const m9=await call('get_atlas_record',{id:'M9',section:'beta.display_cycle'});
 assert.deepEqual(m9.data,data.musicAtlas.phraseRotation);
 const sheet=await fetch(site+'/informatics/music-atlas/music-atlas.json');assert.equal(sheet.status,200);
 const model=await sheet.json();assert.equal(model.version,data.musicAtlas.version);
 assert.deepEqual(model.geometry.phrase_rotation,m9.data);
}
const report={passed:true,stage,sourceHashes:hashes,version:data.version,indexed:data.indexed,byMedium:data.byMedium,
 approved:data.approved,approvedByMedium:data.approvedByMedium,scoreDimensions:data.scoreDimensions,observedScores:data.observedScores,
 sharedTopicRecords:topics.length,relatedResearch:data.relatedResearch,geometry:data.musicAtlas,anonymousMemory:auth,remoteCalls:calls};
if(stage)fs.writeFileSync(new URL('staging.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log('PASS',report.indexed,'JSON items,',report.approved,'approved,',report.observedScores,'observed scores,',calls,'live MCP checks');
